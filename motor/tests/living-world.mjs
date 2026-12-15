import test from "node:test";
import assert from "node:assert/strict";
import { Session } from "../game/session.js";
import { dayLength, secondsAt, skyAt } from "../game/clock.js";
import { civicState, villageTargets, nightOutlook } from "../game/community.js";
import { fameTier } from "../game/social.js";
import { regions } from "../game/regions.js";
import { Menus } from "../game/menus.js";
import { nightSpawns } from "../game/night-watch.js";

function talk(s,id,choice) {
  const a=s.residents[id];
  s.player.x=a.x;s.player.y=a.y;
  const answer=s.interact(id,choice);
  assert.ok(answer,id);
  return answer;
}
// Crosses the next dawn in a single frame: the night was not played on the map.
function sleepThroughNight(s) {
  s.seconds=Math.ceil(s.seconds/dayLength)*dayLength-1/120;
  s.step(1/60);
}

test("as reservas da vila assentam no que ela sustenta e as obras elevam esse nível",()=>{
  const s=new Session({slot:"laboratorio"});
  s.campaign.quests.road="done";
  const state=civicState(s);
  Object.assign(state.metrics,{security:90,supplies:20,medicine:54,morale:60});
  const before=villageTargets(s);
  assert.equal(before.security,56);
  sleepThroughNight(s);
  assert.equal(state.metrics.security,88,"o reforço acima do nível de equilíbrio se desgasta aos poucos");
  assert.equal(state.metrics.supplies,32,"o piso do armazém continua valendo");
  assert.equal(state.metrics.medicine,53);
  state.works.palisade={progress:30,level:1};
  assert.equal(villageTargets(s).security,62);
  s.campaign.flags.housePledge={id:"falkenberg",metric:"security",amount:16};
  assert.equal(villageTargets(s).security,70,"o apoio de uma Casa sustenta a reserva escolhida");
  const view=s.view().community;
  assert.equal(view.targets.security,70);
  assert.equal(view.night.risk,"firme");
});

test("uma noite fora da vila com a defesa fraca chega à praça e fere um morador",()=>{
  const s=new Session({slot:"laboratorio"});
  s.campaign.quests.road="done";
  s.campaign.flags.konradDuty="follow";
  const state=civicState(s);
  state.metrics.security=36;
  assert.deepEqual(nightOutlook(s),{guard:false,strength:36,risk:"exposta"});
  s.lab.visit("city");
  sleepThroughNight(s);
  const night=state.lastNight;
  assert.equal(night.absent,true);
  assert.equal(night.guard,false);
  assert.deepEqual(night.wounded,["gerda"]);
  assert.equal(s.campaign.flags.nightBreaches,1);
  assert.ok(state.injuries.gerda);
  assert.ok(state.metrics.morale<66);
  assert.ok(!s.notices.some(n=>/sombras/.test(n.text)),"a notícia espera a volta a Grünwald");
  s.lab.setHour(8);
  s.lab.visit("village");
  s.lab.advance(.5);
  const raid=()=>s.notices.filter(n=>/feriram Gerda/.test(n.text)).length;
  assert.equal(raid(),1);
  s.lab.advance(.5);
  assert.equal(raid(),1,"o aviso aparece uma vez");
  s.campaign.flags.konradDuty="post";
  s.place("village",[s.player.x,s.player.y]);
  assert.match(talk(s,"konrad","social:watch").text,/Enquanto eu estava fora/);
  assert.match(s.view().social.memories[0].text,/Konrad fora da ronda/);
  s.save();
  assert.ok(s.load());
  assert.equal(civicState(s).lastNight.reported,true);
});

test("Konrad no posto segura a noite que a paliçada sozinha não seguraria",()=>{
  const s=new Session({slot:"laboratorio"});
  s.campaign.quests.road="done";
  const state=civicState(s);
  state.metrics.security=44;
  assert.equal(nightOutlook(s).risk,"firme");
  sleepThroughNight(s);
  assert.equal(state.lastNight,undefined);
  assert.equal(s.campaign.flags.nightBreaches,undefined);
  s.campaign.flags.konradDuty="follow";
  assert.equal(nightOutlook(s).risk,"frágil");
  assert.match(s.view().bonds[0].detail,/ronda noturna de Grünwald fica sem ele/);
  sleepThroughNight(s);
  assert.equal(state.lastNight.breaches,1);
  assert.deepEqual(state.lastNight.wounded,[],"uma defesa frágil não chega a ferir ninguém");
});

test("a noite vivida em Grünwald é resolvida no mapa e não pela ausência",()=>{
  const s=new Session({slot:"laboratorio"});
  const state=civicState(s);
  state.metrics.security=20;
  s.campaign.flags.konradDuty="follow";
  s.lab.setHour(3);
  for (const [id] of [...regions.village.enemies,...nightSpawns]) s.cleared[id]=true;
  s.lab.visit("village");
  s.lab.advance(40);
  assert.ok(s.hour>=6 && s.hour<7);
  assert.equal(state.lastNight,undefined);
});

test("de manhã Elsbeth visita o morador ferido e volta ao posto depois",()=>{
  const s=new Session({slot:"laboratorio"});
  civicState(s).injuries.gerda={severity:2,day:1,cause:"Ataque durante a retirada para casa"};
  s.lab.setHour(7.6);
  s.lab.visit("village");
  s.lab.advance(20);
  const elsbeth=s.residents.elsbeth,[x,y]=regions.village.residents.gerda.home;
  assert.match(elsbeth.activity,/visitando Gerda/);
  assert.ok(Math.hypot(elsbeth.x-x,elsbeth.y-y)<2);
  delete civicState(s).injuries.gerda;
  s.lab.advance(1);
  assert.doesNotMatch(s.residents.elsbeth.activity,/visitando/);
});

test("os moradores falam das reservas baixas e a reunião discute a mais urgente",()=>{
  const s=new Session({slot:"laboratorio"});
  const state=civicState(s);
  state.metrics.supplies=40;
  s.lab.visit("village");
  assert.match(talk(s,"otto","social:news").text,/despensa está mais vazia/);
  assert.doesNotMatch(talk(s,"elsbeth","social:news").text,/economizando/);
  state.metrics.medicine=85;
  assert.match(talk(s,"elsbeth","social:news").text,/bem abastecido/);
  s.lab.setHour(18.6);
  s.lab.visit("village");
  const heard=[];
  for (let i=0;i<60;i++) {s.lab.advance(.25);heard.push(s.view().chatter?.text);}
  assert.ok(heard.some(text=>/despensa não fecha a semana/.test(text??"")));
});

test("a mudança do tempo é avisada ao ar livre e não dentro do salão",()=>{
  const s=new Session({slot:"laboratorio"});
  let at=secondsAt(8);
  while (skyAt(at)===skyAt(at+1)) at++;
  s.seconds=at-.5;
  s.lab.visit("village");
  s.lab.advance(1);
  const text=s.notices.at(-1)?.text??"";
  assert.match(text,/Grünwald/);
  const hall=new Session({slot:"laboratorio"});
  hall.seconds=at-.5;
  hall.lab.visit("hall");
  hall.lab.advance(1);
  assert.ok(!hall.notices.some(n=>/Grünwald|Vadronia/.test(n.text)));
});

test("a fama ganha nome no Diário e a Vida da vila mostra tendência e defesa noturna",()=>{
  assert.deepEqual([-1,0,2,5,8].map(fameTier),["Malvisto","Forasteiro","Conhecido","Bem-visto","Protetor"]);
  const s=new Session({slot:"laboratorio"});
  const m=new Menus(s);
  m.key("Escape");assert.ok(m.action("journal"));assert.ok(m.action("community"));
  const model=m.model();
  assert.ok(model.targets && model.night);
  assert.equal(model.night.guard,true);
});

test("Konrad contorna a parede se o espaço ao lado do herói estiver ocupado",async()=>{
  const {CollisionWorld}=await import("../engine/collision.js");
  const {clearSegment}=await import("../game/routes.js");
  const s=new Session({slot:"laboratorio"});
  s.collision=new CollisionWorld();
  s.collision.bounds={x:-120,y:-100,w:240,h:200};
  s.collision.addRect(-28,-35,12,70);
  s.campaign.flags.konradDuty="follow";
  s.enemies=[];
  Object.assign(s.player,{x:0,y:0});
  const guard=s.residents.konrad;
  Object.assign(guard,{x:-70,y:0});
  for (let i=0;i<150;i++) {
    s.moveKonrad(guard,null,1/60,false);
    assert.ok(!s.collision.blocked(guard.x,guard.y,guard.r));
  }
  assert.ok(Math.hypot(guard.x,guard.y)<=29);
  assert.ok(clearSegment(s.collision,guard,s.player,guard.r));
});
