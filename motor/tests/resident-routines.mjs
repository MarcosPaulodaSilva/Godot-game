import test from "node:test";
import assert from "node:assert/strict";
import { Session } from "../game/session.js";
import { Menus } from "../game/menus.js";
import { createEnemy } from "../game/combat.js";
import { castleFurniture } from "../game/data/castle-interiors.js";
import { regions } from "../game/regions.js";
import { socialState } from "../game/social.js";
import { nightSpawns } from "../game/night-watch.js";

const dt=1/30;
const moveTo=(s,id)=>Object.assign(s.player,{x:s.residents[id].x,y:s.residents[id].y});
function talk(s,id,choice) {
  moveTo(s,id);
  return s.interact(id,choice);
}
const bond=(s,id)=>s.view().bonds.find(row=>row.id===id);

test("cada morador da vila, mercado e castelo anda e chega às suas tarefas",()=>{
  const visited=new Set();
  for (const zone of ["village","city","hall","archives"]) {
    const g=new Session({slot:"laboratorio"});
    g.lab.setHour(6);
    for (const [id] of [...regions.village.enemies,...nightSpawns]) g.cleared[id]=true;
    g.lab.visit(zone);
    assert.equal(g.view().social.residents.length,Object.keys(g.residents).length);
    const roles=new Map(Object.entries(g.residents).map(([id,a])=>[id,{
      previous:{...a},distance:0,actions:new Set(),atMeeting:false,atHome:false,onWatch:false
    }]));
    for (let frame=0;frame<420/dt-2;frame++) {
      g.step(dt);
      if (frame%6!==0) continue;
      for (const [id,row] of roles) {
        const a=g.residents[id];
        row.distance+=Math.hypot(a.x-row.previous.x,a.y-row.previous.y);
        row.previous={x:a.x,y:a.y};
        if (g.hour>=6 && g.hour<18 && !a.inside && !a.frame) row.actions.add(a.activity);
        if (["na reunião","conversando na praça"].includes(a.activity)) row.atMeeting=true;
        if ((g.hour>=20 || g.hour<6) && a.inside) row.atHome=true;
        if (["vigiando a estrada","conferindo o acesso sul","guardando a praça"].includes(a.activity)) row.onWatch=true;
        assert.equal(g.collision.blocked(a.x,a.y,a.r),false,`${zone} ${id}`);
      }
    }
    for (const [id,row] of roles) {
      visited.add(id);
      assert.ok(row.distance>=80,`${zone} ${id} percorreu só ${row.distance}`);
      assert.ok(row.actions.size>=3,`${zone} ${id}: ${[...row.actions]}`);
      if (zone==="village") assert.ok(row.atMeeting,id+" faltou à praça");
      if (id==="konrad") assert.ok(row.onWatch && !row.atHome);
      else assert.ok(row.atHome,id+" não se recolheu");
    }
  }
  assert.equal(visited.size,18);
});

test("os postos de trabalho ficam diante das mesas realmente desenhadas",()=>{
  for (const [zone,id] of [["hall","henry"],["hall","kian"],["archives","nicasia"]]) {
    const resident=regions[zone].residents[id];
    const [x,y]=resident.work;
    const desk=castleFurniture[zone].find(piece=>piece.sprite==="councilTable" && piece.x===x && piece.y<y);
    assert.ok(desk,`${id} deve trabalhar diante de uma mesa`);
    assert.ok(y-desk.y<=20,`${id} deve trabalhar ao alcance da mesa`);
    for (const [stopX,stopY] of resident.stops) {
      assert.equal(stopY,y,`${id} deve circular pela frente da mesa`);
      assert.ok(Math.abs(stopX-x)<desk.w/2,`${id} deve permanecer junto à mesa`);
    }
  }
});

test("Konrad pede reconhecimento, lembra da ajuda e cobre a retirada combinada",()=>{
  const g=new Session({slot:"laboratorio"});
  g.campaign.quests.road="done";
  assert.equal(bond(g,"konrad").status,"Reconhece sua ajuda");
  assert.match(talk(g,"konrad","follow").text,/três de fama/);
  assert.equal(g.campaign.flags.konradDuty,undefined);
  Object.assign(g.campaign.quests,{herbs:"done",forge:"done",voices:"done"});
  socialState(g.campaign).debts["urgent:konrad"]={person:"konrad",region:"village",amount:1,reason:"Ronda prometida"};
  assert.match(talk(g,"konrad","follow").text,/pendente/);
  assert.equal(bond(g,"konrad").status,"Compromisso pendente");
  talk(g,"konrad","social:ack:urgent:konrad");
  assert.ok(talk(g,"konrad").choices.some(c=>c.id==="follow"));
  const opts=talk(g,"konrad","topics").choices;
  assert.ok(opts.some(c=>c.id==="bond:watch"));
  assert.ok(talk(g,"konrad","bond:watch").choices.some(c=>c.id==="bond:signal"));
  assert.match(talk(g,"konrad","bond:signal").text,/duas vezes/);
  talk(g,"konrad","follow");
  g.lab.visit("crypt");
  const guard=g.residents.konrad;
  const foe=createEnemy(["fixture-retreat","bandit",guard.x-60,guard.y]);
  foe.engaged=true;
  g.enemies=[foe];
  g.player.hp=28;
  g.step(dt);
  assert.equal(guard.activity,"cobrindo seu recuo");
  assert.equal(foe.hp,foe.maxHp);
  g.campaign.flags.konradHp=30;
  talk(g,"konrad","treat_guard");
  g.save();
  assert.ok(g.load());
  assert.equal(bond(g,"konrad").status,"Confiança em combate");
  assert.match(talk(g,"konrad","bond:watch").text,/corte aberto/);
});

test("a visita de campo de Nicasia é exclusiva e sua relação responde à escuta",()=>{
  const g=new Session({slot:"laboratorio"});
  Object.assign(g.campaign.quests,{invitation:"done",delivery:"done",survey:"done",plans:"done",flood:"done",relief:"done"});
  g.lab.visit("archives");
  assert.equal(g.residents.nicasia,undefined);
  g.lab.visit("village");
  const start={...g.residents.nicasia};
  g.lab.advance(25);
  assert.ok(Math.hypot(start.x-g.residents.nicasia.x,start.y-g.residents.nicasia.y)>9);
  assert.match(talk(g,"nicasia").text,/cheia/);
  assert.ok(talk(g,"nicasia","topics").choices.some(c=>c.id==="bond:margin"));
  assert.ok(talk(g,"nicasia","bond:margin").choices.some(c=>c.id==="bond:listen"));
  talk(g,"nicasia","bond:listen");
  talk(g,"nicasia","bond:quiet");
  assert.equal(g.campaign.flags.nicasiaMargin,"ouviu");
  assert.equal(bond(g,"nicasia").status,"Confiança conquistada");
  g.campaign.quests.inspect="done";
  assert.match(talk(g,"nicasia").text,/levar as anotações ao Arquivo/);
  g.step(dt);
  assert.equal(g.residents.nicasia.activity,"voltando ao Arquivo");
  g.lab.advance(18);
  assert.equal(g.residents.nicasia,undefined);
  g.lab.visit("archives");
  assert.ok(g.residents.nicasia);
  assert.match(talk(g,"nicasia","bond:margin").text,/daquela conversa/);
  const menu=new Menus(g);
  menu.key("Escape");
  assert.ok(menu.action("journal"));
  assert.ok(menu.action("community"));
  assert.equal(menu.model().bonds.find(row=>row.id==="nicasia").location,"Arquivo em Vadronia");
  assert.equal(menu.model().social.residents.find(row=>row.id==="nicasia").tone,"Confiança");
  g.save();assert.ok(g.load());
  assert.equal(g.campaign.flags.nicasiaMargin,"ouviu");
});

test("Konrad acompanha a estrada: derruba a sombra mais forte com os mesmos golpes",async()=>{
  const {konradBlow}=await import("../game/night-watch.js");
  const {roadMight}=await import("../game/combat.js");
  const blows=level=>{
    const g=new Session({slot:"laboratorio"});
    g.campaign.xp=level>1?100000:0;
    const shadow=createEnemy(["fixture-shade","shadow",0,0],roadMight(g.level));
    return Math.ceil(shadow.maxHp/konradBlow(g));
  };
  const g=new Session({slot:"laboratorio"});
  assert.equal(konradBlow(g),8,"no nível 1 o golpe de Konrad é o de sempre");
  assert.equal(blows(30),blows(1),"no nível alto a sombra cresce e Konrad também");
});
