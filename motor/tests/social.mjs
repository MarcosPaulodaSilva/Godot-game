import test from "node:test";
import assert from "node:assert/strict";
import { Session } from "../game/session.js";
import { secondsAt } from "../game/clock.js";
import { regions, buildCollision, nextPassage } from "../game/regions.js";
import { route } from "../game/routes.js";
import { Menus } from "../game/menus.js";

function approach(s,id) {
  const a=s.residents[id];
  const [x,y]=a?[a.x,a.y]:regions[s.zone].sites[id];
  s.player.x=x;s.player.y=y;
}
function talk(s,id,choice) {approach(s,id);const answer=s.interact(id,choice);assert.ok(answer,id);return answer;}

test("retirada avisada muda preço, tratamento e reputação apenas na região",()=>{
  const s=new Session({slot:"laboratorio"});
  const original=s.price("iron_sword","brunna");
  assert.match(talk(s,"village_crate").choices[0].label,/−2/);
  assert.equal(s.journal().fame.village,0);
  talk(s,"village_crate","take");
  const count=s.campaign.bag.red_tonic;
  talk(s,"village_crate","take");
  assert.equal(count,s.campaign.bag.red_tonic);
  assert.equal(s.journal().fame.village,-2);
  assert.equal(s.journal().fame.city,0);
  assert.ok(s.price("iron_sword","brunna")>original);
  assert.equal(talk(s,"otto").context.tone,"Desconfiança");
  const m=new Menus(s);
  m.key("Escape");assert.ok(m.action("journal"));assert.ok(m.action("community"));
  assert.equal(m.model().social.history[0].amount,-2);
  s.save();
  const ask=talk(s,"otto","social:repair:property:village_crate");
  assert.equal(ask.choices[0].id,"social:return:property:village_crate");
  talk(s,"otto","social:return:property:village_crate");
  assert.equal(s.journal().fame.village,0);
  assert.equal(s.price("iron_sword","brunna"),original);
  assert.ok(s.load());
  assert.equal(s.journal().fame.village,-2);
  s.lab.visit("city");
  talk(s,"market_crate","take");
  assert.equal(s.journal().fame.village,-2);
  assert.equal(s.journal().fame.city,-2);
  talk(s,"mathilde","social:pay:property:market_crate");
  assert.equal(s.journal().fame.city,0);
  assert.equal(s.campaign.coins,18);
});
test("atraso só pesa após assumir o compromisso e pode ser reparado",()=>{
  const s=new Session({slot:"laboratorio"});
  talk(s,"eliza","topics");
  talk(s,"eliza","social:job:village_delivery");
  assert.equal(s.view().social.jobs.length,0);
  talk(s,"eliza","social:promise:village_delivery");
  assert.ok(!talk(s,"eliza","topics").choices.some(o=>o.id==="social:followup:village_delivery"));
  assert.ok(s.view().targets.some(t=>t.id==="supply_crate"&&t.objective));
  s.seconds=419.99;
  s.step(1/60);
  assert.equal(s.journal().fame.village,-1);
  assert.equal(s.view().social.jobs[0].status,"late");
  s.lab.setHour(8);
  s.lab.visit("village");
  talk(s,"supply_crate","collect");
  talk(s,"otto","social:deliver:village_delivery");
  assert.equal(s.journal().fame.village,0);
  assert.equal(s.view().social.jobs[0].status,"done");
  const coins=s.campaign.coins;
  talk(s,"otto","social:deliver:village_delivery");
  assert.equal(s.campaign.coins,coins);
  s.save();
  assert.ok(s.load());
  assert.ok(talk(s,"eliza","topics").choices.some(o=>o.id==="social:followup:village_delivery"));
  assert.match(talk(s,"eliza","social:followup:village_delivery").text,/aquecer o caldo de novo/);
  assert.equal(s.campaign.coins,coins);
  talk(s,"henning","social:promise:village_tools");
  talk(s,"forge_tools","collect");
  talk(s,"brunna","social:deliver:village_tools");
  assert.equal(s.journal().fame.village,1);
  assert.match(talk(s,"henning","social:followup:village_tools").text,/fechou a ferradura/);
});
test("avisar a pessoa certa devolve a encomenda, acerta o atraso e permite aceitar novamente",()=>{
  const s=new Session({slot:"laboratorio"});
  const job="village_delivery";
  const coins=s.campaign.coins;
  for (const late of [false,true]) {
    talk(s,"eliza",`social:promise:${job}`);
    talk(s,"supply_crate","collect");
    assert.ok(s.view().targets.some(t=>t.id==="otto" && t.objective));
    if (late) {
      s.seconds=419.99;
      s.step();
      s.lab.setHour(8);s.lab.visit("village");
      assert.equal(s.journal().fame.village,-1);
      assert.ok(talk(s,"eliza",`social:repair:job:${job}`).choices.some(option=>option.id===`social:release:${job}`));
    }
    assert.ok(talk(s,"eliza","topics").choices.some(option=>option.id===`social:release:${job}`));
    assert.match(talk(s,"eliza",`social:release:${job}`).text,/Deixe o material comigo/);
    talk(s,"otto",`social:confirm_release:${job}`);
    assert.equal(s.view().social.jobs[0].carrying,true);
    s.save();
    assert.ok(s.load());
    talk(s,"eliza",`social:confirm_release:${job}`);
    talk(s,"eliza",`social:confirm_release:${job}`);
    assert.equal(s.view().social.jobs.length,0);
    assert.equal(s.journal().fame.village,0);
    assert.equal(s.campaign.coins,coins);
    assert.ok(!s.view().targets.some(t=>t.id==="otto" && t.objective));
  }
  assert.match(s.view().social.history[0].reason,/Atraso acertado em conversa com Eliza/);
  talk(s,"eliza",`social:promise:${job}`);
  talk(s,"otto",`social:deliver:${job}`);
  assert.equal(s.campaign.coins,coins);
  talk(s,"supply_crate","collect");
  talk(s,"otto",`social:deliver:${job}`);
  assert.equal(s.campaign.coins,coins+8);
});

test("agenda de moradores, encaminhamento e falas reagem às condições",()=>{
  const s=new Session({slot:"laboratorio"});
  s.lab.setHour(14.4);s.lab.visit("village");
  assert.equal(s.weather,"chuva");
  assert.equal(s.residents.brunna.activity,"trabalhando sob a cobertura");
  assert.match(talk(s,"brunna").context.text,/lenha/);
  s.seconds=420+secondsAt(14.4);s.lab.visit("village");
  assert.equal(s.residents.brunna.activity,"levando contas à estalagem");
  assert.match(talk(s,"henning","social:ask:brunna").text,/levando contas/);
  // Verify real movement, without resetting the resident coordinates.
  const before={...s.residents.eliza};
  s.lab.setHour(12.5);
  s.lab.advance(4);
  assert.ok(Math.hypot(s.residents.eliza.x-before.x,s.residents.eliza.y-before.y)>35);
  s.lab.setHour(20);
  s.lab.advance(18);
  assert.ok(s.residents.brunna.inside && s.residents.eliza.inside);
  s.lab.setHour(9);
  s.lab.visit("hall");
  assert.match(talk(s,"henry","social:news").text,/Julian/);
  assert.match(talk(s,"julian","social:news").text,/Henry/);
});
test("um encaminhamento marca a moradora no mapa durante a rotina sem trocar a missão rastreada",()=>{
  const s=new Session({slot:"laboratorio"}), menu=new Menus(s);
  approach(s,"henning");
  assert.ok(menu.talk("henning"));
  assert.ok(menu.action("choose","topics"));
  assert.ok(menu.action("choose","social:ask:brunna"));
  assert.match(menu.model().choices.find(choice=>choice.id==="social:locate:brunna").label,/Marcar Brunna/);
  assert.ok(menu.action("choose","social:locate:brunna"));
  assert.ok(menu.key("Escape")); assert.ok(menu.key("Escape")); assert.ok(menu.action("map"));
  const {resident:initial,tracked:quest}=menu.model();
  assert.equal(initial.name,"Brunna");
  assert.deepEqual(initial.point,{x:s.residents.brunna.x,y:s.residents.brunna.y});
  assert.ok(quest);

  s.lab.setHour(14.4); s.lab.visit("village");
  assert.match(menu.model().resident.note,/abrigo da chuva/);
  assert.deepEqual(menu.model().resident.point,{x:s.residents.brunna.x,y:s.residents.brunna.y});
  s.lab.setHour(19); s.lab.visit("village");
  assert.match(menu.model().resident.note,/reunião/);
  assert.notDeepEqual(menu.model().resident.point,initial.point);
  assert.equal(menu.model().tracked.title,quest.title);
  s.lab.setHour(21); s.lab.visit("village");
  assert.match(menu.model().resident.note,/amanhecer/);
  const [x,y]=regions.village.sites.wait_morning;
  assert.deepEqual(menu.model().resident.point,{x,y});
  s.save();
  assert.ok(menu.action("clear_resident"));
  assert.equal(menu.model().resident,null);
  assert.ok(s.load());
  assert.equal(menu.model().resident.name,"Brunna");
  s.campaign.civic.injuries.brunna={severity:2,day:1};
  s.lab.visit("village");
  assert.equal(menu.model().resident.point,null);
  assert.match(menu.model().resident.note,/recuperação/);
});

test("a marca de Nicasia indica a passagem para o Arquivo e acompanha a ida a Grünwald",()=>{
  const s=new Session({slot:"laboratorio"}),menu=new Menus(s);
  s.lab.visit("hall");
  talk(s,"beatrice","social:ask:nicasia");
  talk(s,"beatrice","social:locate:nicasia");
  menu.key("Escape"); assert.ok(menu.action("map"));
  assert.deepEqual(menu.model().resident.point,nextPassage("hall","archives"));
  assert.match(menu.model().resident.note,/abre após a audiência/);
  s.campaign.quests.audience="done";
  assert.match(menu.model().resident.note,/Próxima passagem · Arquivo/);
  s.campaign.quests.survey="done";
  assert.deepEqual(menu.model().resident.point,nextPassage("hall","village"));
  s.lab.visit("village");
  assert.deepEqual(menu.model().resident.point,{x:s.residents.nicasia.x,y:s.residents.nicasia.y});
});

test("todos os compromissos de rotina têm um caminho no mapa",()=>{
  for(const [zone,map] of Object.entries(regions)) {
    const c=buildCollision(zone);
    const [sx,sy]=map.spawn;
    for(const [id,def] of Object.entries(map.residents))
      for(const [x,y] of [def.home,def.work,def.shelter,def.meet,def.rainMeet,...(def.stops??[]),...(def.errands??[]).map(slot=>slot.point)].filter(Boolean))
        assert.ok(route(c,{x:sx,y:sy},{x,y},6).length,`${zone} ${id} ${x},${y}`);
  }
});


test("uma urgência vencida só prejudica a vila no primeiro amanhecer",()=>{
  const s=new Session({slot:"laboratorio"});
  s.campaign.quests.road="done";
  s.campaign.civic.metrics.medicine=36;
  talk(s,"otto","urgent:accept");
  s.seconds=419.99;
  s.step();
  assert.equal(s.campaign.civic.metrics.medicine,34);
  s.lab.setHour(8);s.lab.visit("village");
  talk(s,"elsbeth","social:ack:urgent:elsbeth");
  s.save();
  assert.ok(s.load());
  s.seconds=839.99;
  s.step();
  assert.equal(s.campaign.civic.metrics.medicine,35);
  assert.equal(s.journal().fame.village,1);
  assert.equal(s.view().social.history.filter(event=>event.amount<0).length,1);
});

test("abrir Vida da vila após a virada preserva o atraso antes de mostrar o novo pedido",()=>{
  const s=new Session({slot:"laboratorio"});
  s.campaign.quests.road="done";
  s.campaign.civic.metrics.medicine=36;
  talk(s,"otto","urgent:accept");
  s.skipTo(420+secondsAt(8));
  assert.equal(s.view().community.urgent.day,2);
  assert.equal(s.journal().fame.village,0);
  assert.equal(s.campaign.civic.metrics.medicine,33);
  s.lab.advance(.3);
  assert.equal(s.campaign.civic.metrics.medicine,34);
  assert.equal(s.view().social.history.filter(event=>event.amount<0).length,1);
});

test("um save antigo já acertado não reabre uma urgência ainda marcada como ativa",()=>{
  const s=new Session({slot:"laboratorio"});
  s.campaign.quests.road="done";
  s.seconds=420+secondsAt(8);
  s.lab.visit("village");
  Object.assign(s.campaign.civic,{lastDay:2,urgent:{day:1,id:"medicine",status:"active",progress:0}});
  s.campaign.civic.metrics.medicine=34;
  s.campaign.social={lastDay:2,debts:{},favors:{},incidents:[],property:{},jobs:{}};
  s.save();
  assert.ok(s.load());
  s.seconds=839.99;
  s.step();
  assert.equal(s.campaign.civic.metrics.medicine,35);
  assert.equal(s.journal().fame.village,1);
});

test("a contribuição ao fundo conclui o pedido no pagamento e só cobra uma vez",()=>{
  const s=new Session({slot:"laboratorio"});
  s.campaign.quests.road="done";
  const civic=s.campaign.civic;
  civic.metrics.morale=34;
  s.campaign.coins=24;
  assert.ok(talk(s,"otto","urgent:accept").choices.some(option=>option.id==="urgent:donate"));
  const xp=s.campaign.xp;
  assert.match(talk(s,"otto","urgent:donate").text,/25 coroas disponíveis/);
  assert.equal(s.campaign.coins,24);
  assert.equal(civic.urgent.status,"active");
  s.campaign.coins=25;
  assert.match(talk(s,"otto","urgent:donate").text,/Pedido concluído/);
  talk(s,"otto","urgent:donate");
  assert.equal(civic.urgent.status,"done");
  assert.equal(s.campaign.coins,0);
  assert.equal(s.campaign.xp,xp+34);
  assert.equal(civic.metrics.morale,49);
  assert.equal(civic.reputation,1);
  s.seconds=419.99;
  s.step();
  assert.equal(civic.metrics.morale,50);
  assert.ok(!s.view().social.history.some(event=>event.amount<0));
});

test("carregar um save com a contribuição antiga já paga reconhece a ajuda",()=>{
  const s=new Session({slot:"laboratorio"});
  s.campaign.quests.road="done";
  s.campaign.civic.metrics.morale=34;
  talk(s,"otto","urgent:accept");
  s.campaign.coins-=25;
  s.campaign.civic.urgent.progress=25;
  const coins=s.campaign.coins,xp=s.campaign.xp;
  s.save();
  assert.ok(s.load());
  assert.equal(s.campaign.civic.urgent.status,"done");
  assert.equal(s.campaign.coins,coins);
  assert.equal(s.campaign.xp,xp+34);
  assert.equal(s.campaign.civic.metrics.morale,49);
  s.save();
  assert.ok(s.load());
  assert.equal(s.campaign.xp,xp+34);
});

test("Otto ainda pode acertar uma pendência genérica de save antigo",()=>{
  const s=new Session({slot:"laboratorio"});
  talk(s,"otto","topics");
  s.campaign.social.debts["urgent:otto"]={
    person:"otto",region:"village",amount:1,reason:"Pedido urgente assumido e deixado sem resposta"
  };
  s.save();
  assert.ok(s.load());
  assert.ok(talk(s,"otto","topics").choices.some(o=>o.id==="social:repair:urgent:otto"));
  talk(s,"otto","social:ack:urgent:otto");
  assert.equal(s.journal().fame.village,0);
});

test("dois pedidos diferentes de Otto têm pendências e reparações próprias",()=>{
  const s=new Session({slot:"laboratorio"});
  s.campaign.quests.road="done";
  const state=s.campaign.civic;
  state.metrics.supplies=35;
  talk(s,"otto","urgent:accept");
  assert.equal(state.urgent.id,"supplies");
  s.seconds=419.99;
  s.step();

  state.metrics.morale=29;
  s.lab.setHour(8);s.lab.visit("village");
  talk(s,"otto","urgent:accept");
  assert.equal(state.urgent.id,"morale");
  s.seconds=839.99;
  s.step();
  s.lab.setHour(8);s.lab.visit("village");
  s.save();
  assert.ok(s.load());
  const topics=talk(s,"otto","topics").choices;
  assert.match(topics.find(o=>o.id==="social:repair:urgent:otto:supplies")?.label??"",/Despensa Baixa/);
  assert.match(topics.find(o=>o.id==="social:repair:urgent:otto:morale")?.label??"",/Fundo Comunitário/);
  assert.equal(s.journal().fame.village,-1);
  const apology=talk(s,"otto","social:repair:urgent:otto:supplies").choices[0];
  talk(s,"otto",apology.id);
  assert.equal(s.journal().fame.village,0);
  assert.ok(talk(s,"otto","topics").choices.some(o=>o.id==="social:repair:urgent:otto:morale"));
  talk(s,"otto","social:ack:urgent:otto:morale");
  assert.equal(s.journal().fame.village,1);
});

test("urgência aceita e não atendida tem uma conversa de reparação",()=>{
  const s=new Session({slot:"laboratorio"});
  s.campaign.quests.road="done";
  s.campaign.civic.metrics.medicine=36;
  talk(s,"otto","urgent:accept");
  assert.equal(s.campaign.civic.urgent.status,"active");
  s.seconds=419.99;
  s.step(1/60);
  assert.equal(s.journal().fame.village,0,"O favor da estrada é compensado pela pendência");
  const losses=s.view().social.history.filter(e=>e.amount<0);
  assert.equal(losses.length,1);
  s.lab.setHour(8);s.lab.visit("village");
  assert.match(talk(s,"elsbeth","social:repair:urgent:elsbeth").text,/resposta/);
  talk(s,"elsbeth","social:ack:urgent:elsbeth");
  assert.equal(s.journal().fame.village,1);
});
