import test from "node:test";
import assert from "node:assert/strict";
import { curfewHour, dayAt, hoursLater, hourAt, secondsAt } from "../game/clock.js";
import { Session } from "../game/session.js";
import { Menus } from "../game/menus.js";
import { createEnemy } from "../game/combat.js";
import { civicState } from "../game/community.js";
import { regions } from "../game/regions.js";
import { villageAt } from "../game/data/districts.js";
import { nightSpawns, woundKonrad } from "../game/night-watch.js";
import { drawOutdoorAtmosphere } from "../game/atmosphere.js";

const moveTo=(s,id)=>Object.assign(s.player,{x:s.residents[id].x,y:s.residents[id].y});

test("relógio e céu seguem a viagem à meia-noite e a pausa até o amanhecer",()=>{
  const s=new Session({slot:"laboratorio"});
  s.lab.setHour(23);
  s.pendingTravel={allowed:true,to:"city",arrival:regions.city.spawn,hours:3};
  assert.ok(s.respondToTravel(true));
  assert.equal(s.view().environment.period,"madrugada");
  assert.equal(s.hour,2);
  assert.equal(dayAt(s.seconds),1);
  assert.ok(s.residents.signe.inside);
  const m=new Menus(s);
  m.key("Escape");m.action("map");
  const before=s.seconds;
  m.step(.04,{});
  assert.equal(s.seconds,before);
  assert.equal(m.model().environment.weather,s.weather);
  s.lab.visit("city","wait_morning");
  const next=s.interact("wait_morning","wait");
  assert.match(next.text,/sete da manhã/);
  assert.equal(dayAt(s.seconds),2);
  assert.ok(Math.abs(s.hour-7)<1e-9);
  assert.equal(s.residents.signe.inside,false);
  assert.equal(hourAt(hoursLater(secondsAt(3),3)),6);
  assert.equal(dayAt(hoursLater(secondsAt(3),3)),2);
});

test("chuva leva o encontro à cobertura e o castelo usa ambiente interno",()=>{
  const s=new Session({slot:"laboratorio"});
  s.seconds=420+secondsAt(17.8);
  s.lab.visit("village");
  assert.equal(s.weather,"chuva");
  assert.equal(s.residents.brunna.covered,true);
  assert.equal(s.residents.brunna.activity,"trabalhando sob a cobertura");
  s.lab.advance(22);
  assert.equal(s.view().environment.period,"entardecer");
  for (const [id,def] of Object.entries(regions.village.residents)) {
    const a=s.residents[id];
    assert.ok(Math.hypot(a.x-def.rainMeet[0],a.y-def.rainMeet[1])<=1.2,id);
    assert.equal(a.covered,true,id);
    assert.equal(a.inside,false,id);
  }
  s.lab.visit("city");
  assert.equal(s.localWeather,"chuva");
  assert.equal(s.residents.signe.covered,true);
  s.lab.visit("hall");
  assert.equal(s.weather,"chuva");
  assert.equal(s.view().environment.outdoors,false);
  assert.equal(s.view().environment.weather,null);
  assert.doesNotThrow(()=>drawOutdoorAtmosphere(null,s.worldView().environment,null,600,420));
  moveTo(s,"kian");
  assert.match(s.interact("kian").context.text,/margem ainda estiver molhada/);
  assert.ok(Object.values(s.residents).every(a=>!a.covered));
});

test("a luz muda aos poucos e a animação da chuva usa o relógio da jornada",()=>{
  const draw=(hour,weather,seconds,effects=true)=>{
    const fills=[],lines=[];
    const ctx={fillRect(){fills.push(this.fillStyle);},save(){},restore(){},beginPath(){},rect(){},clip(){},
      moveTo(x,y){lines.push([x,y]);},lineTo(){},stroke(){}};
    drawOutdoorAtmosphere(ctx,{outdoors:true,hour,weather,seconds},null,600,420,effects);
    return {fills,lines};
  };
  assert.deepEqual(draw(12,"limpo",420),{fills:[],lines:[]});
  assert.ok(draw(18.5,"limpo",420).fills.some(color=>color.startsWith("rgba(248,151,82,")));
  const darkness=hour=>Number(draw(hour,"limpo",420).fills[0].slice(14,-1));
  assert.ok(Math.abs(darkness(19.99)-darkness(20.01))<.01);
  assert.ok(darkness(23)>darkness(20));
  assert.ok(draw(12,"chuva",420).lines.length>0);
  assert.deepEqual(draw(12,"chuva",420),draw(12,"chuva",420));
  assert.notDeepEqual(draw(12,"chuva",420).lines,draw(12,"chuva",420.15).lines);
  assert.deepEqual(draw(12,"chuva",420,false),draw(12,"limpo",420));
  assert.deepEqual(draw(23,"chuva",420,false),draw(23,"limpo",420));
});

test("uma sombra à vista faz o morador correr para se abrigar",()=>{
  const s=new Session({slot:"laboratorio"});
  s.lab.setHour(20.2);
  s.lab.visit("village");
  for (const [id] of nightSpawns) s.cleared[id]=true;
  const [x,y]=villageAt(403,558);
  const brunna=s.residents.brunna;
  Object.assign(brunna,{x,y,inside:false});
  const shadow=createEnemy(["shade-fixture","shadow",x+28,y]);
  s.enemies=[shadow];
  s.step();
  assert.equal(brunna.activity,"correndo para se abrigar");
  assert.equal(brunna.inside,false);
  assert.equal(civicState(s).injuries.brunna,undefined);
  s.enemies=[];
  s.step();
  assert.equal(brunna.activity,"voltando para casa");
});

test("morador ferido caminha ao portal da casa e só então fica fora do mapa",()=>{
  const s=new Session({slot:"laboratorio"});
  s.lab.setHour(20.2);
  s.lab.visit("village");
  for (const [id] of nightSpawns) s.cleared[id]=true;
  const [fixtureX,fixtureY]=villageAt(403,558);
  Object.assign(s.residents.brunna,{x:fixtureX,y:fixtureY,inside:false});
  s.enemies=[createEnemy(["shade-fixture","shadow",fixtureX+12,fixtureY])];
  s.step();
  assert.ok(civicState(s).injuries.brunna);
  assert.equal(s.residents.brunna.inside,false);
  assert.match(s.residents.brunna.activity,/voltando ferido/);
  assert.ok(s.view().targets.some(target=>target.id==="brunna"));
  s.lab.advance(8);
  const a=s.residents.brunna;
  const [x,y]=regions.village.residents.brunna.home;
  assert.ok(Math.hypot(a.x-x,a.y-y)<=1.2);
  assert.equal(a.inside,true);
  assert.equal(a.activity,"ferido");
  assert.ok(!s.view().targets.some(target=>target.id==="brunna"));
});

test("vigia já está fora ao chegar de noite e sombras cessam antes de clarear",()=>{
  const s=new Session({slot:"laboratorio"});
  s.lab.setHour(20.2);
  s.lab.visit("village");
  assert.equal(s.residents.konrad.inside,false);
  assert.ok(s.view().targets.some(target=>target.id==="konrad"));
  s.step();
  woundKonrad(s,s.residents.konrad,100);
  s.seconds=414.8;
  s.lab.advance(.5);
  assert.equal(s.view().status.shadowsDissipating,true);
  const live=s.enemies.filter(e=>e.kind==="shadow");
  assert.ok(live.length>0);
  const positions=live.map(e=>({x:e.x,y:e.y}));
  const hp=s.player.hp;
  s.lab.advance(3.5);
  assert.deepEqual(live.map(e=>({x:e.x,y:e.y})),positions);
  assert.equal(s.player.hp,hp);
  assert.ok(live.every(e=>e.fading));
  s.lab.advance(3);
  assert.equal(s.view().environment.period,"amanhecer");
  assert.ok(s.enemies.every(e=>e.kind!=="shadow"));
  assert.equal(s.view().companion.hp,60);
  assert.equal(civicState(s).injuries.konrad,undefined);
});

test("carregar um morador recolhido de uma versão antiga não o faz reaparecer na rua",()=>{
  const s=new Session({slot:"laboratorio"});
  s.lab.setHour(21);
  s.lab.visit("village");
  const old=s.snapshot();
  Object.assign(old.residents.brunna,{x:-188,y:-9,inside:true});
  s.saves.save(s.slot,old);
  assert.ok(s.load());
  s.step();
  assert.equal(s.residents.brunna.inside,true);
  assert.deepEqual([s.residents.brunna.x,s.residents.brunna.y],regions.village.residents.brunna.home);
});


test("com o jogador parado na praça, nenhum morador é ferido pelas sombras ao voltar para casa",()=>{
  const s=new Session({slot:"laboratorio"});
  s.lab.visit("village");
  const [x,y]=villageAt(731,527);
  Object.assign(s.player,{x,y});
  s.lab.setHour(17.5);
  for (let day=0;day<3;day++) for (let i=0;i<7;i++) {
    s.lab.advance(60);
    s.player.hp=s.player.maxHp;
  }
  assert.deepEqual(civicState(s).injuries,{});
});

test("moradores sadios vão à porta ao escurecer e voltam ao trabalho ao clarear",()=>{
  const s=new Session({slot:"laboratorio"});
  s.lab.setHour(curfewHour-.01);
  s.lab.visit("village");
  for (const [id] of [...regions.village.enemies,...nightSpawns]) s.cleared[id]=true;
  const brunna=s.residents.brunna;
  assert.equal(brunna.activity,"na reunião");
  s.lab.advance(.4);
  assert.equal(s.view().environment.period,"entardecer");
  assert.equal(brunna.inside,false);
  assert.equal(brunna.activity,"voltando para casa");
  s.lab.advance(10);
  assert.ok(brunna.inside);
  const home=regions.village.residents.brunna.home;
  assert.ok(Math.hypot(brunna.x-home[0],brunna.y-home[1])<=1.2);
  s.lab.setHour(5.99);
  s.lab.advance(.4);
  assert.equal(s.view().environment.period,"amanhecer");
  assert.equal(brunna.inside,false);
  s.lab.advance(6);
  assert.ok(Math.hypot(brunna.x-home[0],brunna.y-home[1])>20);
});

test("a previsão da viagem respeita recolhimento, meia-noite, cancelamento e chegada",()=>{
  for (const [from,arrival,afterHours] of [[16,"19:00",false],[16.5,"19:30",true],[23,"02:00",true],[4,"07:00",false]]) {
    const s=new Session({slot:"laboratorio"}),menu=new Menus(s);
    s.lab.setHour(from);
    const time=s.seconds;
    const trip={allowed:true,to:"city",arrival:regions.city.spawn,hours:3};
    s.pendingTravel=trip;menu.page="travel";
    assert.ok(menu.model().schedule.includes(arrival));
    assert.equal(!!menu.model().curfew,afterHours);
    menu.key("KeyM");assert.equal(menu.page,"travel");
    menu.key("Escape");assert.equal(s.seconds,time);
    s.pendingTravel=trip;menu.page="travel";menu.action("travel",true);
    assert.equal(s.zone,"city");
    assert.equal(s.seconds,hoursLater(time,3));
  }
});

test("um contato ferido indica Elsbeth de dia e a espera durante o recolhimento",()=>{
  const s=new Session({slot:"laboratorio"});
  civicState(s).injuries.konrad={severity:2,day:1,cause:"Ronda noturna"};
  s.lab.setHour(12);
  assert.match(s.worldView().objective.instruction,/Konrad.*Elsbeth/);
  const {x,y}=s.residents.elsbeth;
  assert.deepEqual(s.worldView().guide,[{x,y}]);
  s.lab.setHour(22);
  assert.match(s.worldView().objective.instruction,/7h/);
  const [wx,wy]=regions.village.sites.wait_morning;
  assert.deepEqual(s.worldView().guide,[{x:wx,y:wy}]);
});

test("a espera é oferecida nos bancos, exige confirmação e respeita o horário local",()=>{
  for (const zone of ["village","city","hall","archives"]) {
    const s=new Session({slot:"laboratorio"});
    for (const id of Object.keys(regions[zone].sites).filter(key=>key.startsWith("wait_"))) {
      s.lab.setHour(12);
      s.lab.visit(zone,id);
      const before=s.seconds;
      s.interact(id,"wait");
      assert.equal(s.seconds,before);
      assert.equal(s.siteVisible(id),zone==="village");
      if (zone==="village") {
        assert.match(s.interact(id).text,/18h/);
        s.interact(id,"meeting");
        assert.equal(s.hour,18);
      }
      s.lab.setHour(22);
      s.lab.visit(zone,id);
      const m=new Menus(s);
      const hp=--s.player.hp;
      assert.equal(s.nearestInteraction(),id);
      assert.match(s.worldView().interactionAction,/Sentar no banco/);
      const anchor=s.interactionPoint(id);
      assert.ok(Math.hypot(anchor.x-s.player.x,anchor.y-s.player.y)<=35);
      m.key("KeyE");
      assert.equal(s.hour,22);
      assert.match(m.dialogue.text,/não cura/);
      assert.ok(m.action("choose","wait"));
      assert.equal(s.player.hp,hp);
      assert.ok(Math.abs(s.hour-7)<1e-8);
      assert.ok(m.dialogue.timePassed);
    }
  }
});

test("Otto informa o despertar e só cobra ao confirmar o quarto",()=>{
  const s=new Session({slot:"laboratorio"});
  moveTo(s,"otto");
  const coins=s.campaign.coins;
  s.player.hp=5;
  const offer=s.interact("otto","room");
  assert.match(offer.text,/15:00/);
  assert.ok(offer.choices.some(o=>o.id==="rest"));
  assert.equal(s.campaign.coins,coins);
  assert.equal(s.hour,8);
  assert.ok(s.interact("otto","rest").timePassed);
  assert.equal(s.campaign.coins,coins-8);
  assert.equal(s.hour,15);
  assert.equal(s.player.hp,s.player.maxHp);
});

test("a travessia e o altar explicam a situação e o efeito disponível",()=>{
  const s=new Session({slot:"laboratorio"});
  s.lab.visit("village","crossing");
  assert.match(s.interact("crossing").text,/rio/);
  s.campaign.flags.work="abrigo";
  s.campaign.quests.inspect="done";
  assert.match(s.interact("crossing").text,/fôlego/);
  s.lab.visit("crypt","crypt_altar");
  assert.match(s.interact("crypt_altar").text,/Colosso/);
  s.cleared["crypt-captain"]=true;
  s.player.hp-=6;
  assert.match(s.interact("crypt_altar").choices[0].label,/6 de vida/);
  s.interact("crypt_altar","claim");
  assert.equal(s.player.hp,s.player.maxHp);
  assert.match(s.interact("crypt_altar").text,/apagou/);
});

test("os canteiros esgotados exigem outra manhã mesmo quando a colheita foi às 6h",()=>{
  for (const hour of [6.5,13,23]) {
    const s=new Session({slot:"laboratorio"});
    s.lab.setHour(hour);
    s.campaign.quests.herbs="active";
    s.campaign.trackedQuest="herbs";
    s.harvested={herb_north:true,herb_east:true,herb_south:true};
    s.lab.visit("village","wait_morning");
    assert.match(s.interact("wait_morning").text,/canteiros/);
    s.interact("wait_morning","wait");
    assert.equal(dayAt(s.seconds),2);
    assert.deepEqual(s.harvested,{});
  }
});
