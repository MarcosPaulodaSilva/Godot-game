import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Session } from "../game/session.js";
import { buildCollision, cryptBraziers, cryptEnemies, cryptLayout, cryptScenery, regions, travelOffer } from "../game/regions.js";
import { route } from "../game/routes.js";
import { createEnemy } from "../game/combat.js";

const dt=1/60;
const tick=(g,n,input)=>{for (let i=0;i<n;i++) g.step(dt,input);};

test("as três plantas mudam a rota sem permitir contornar os dois portões",()=>{
  const point=([x,y])=>({x,y});
  const start=point(regions.crypt.spawn),middle={x:0,y:25},north={x:0,y:-270};
  const offsets=[];
  for (const seed of [1038,1039,1040]) {
    const locked=buildCollision("crypt",{},seed);
    const first=buildCollision("crypt",{"crypt-sentry":true},seed);
    const open=buildCollision("crypt",{"crypt-sentry":true,"crypt-captain":true},seed);
    assert.equal(route(locked,start,middle,7).length,0);
    assert.ok(route(first,start,middle,7).length);
    assert.equal(route(first,start,north,7).length,0);
    assert.ok(route(open,start,north,7).length);
    for (const id of ["crypt_inscription","crypt_chest","crypt_branch"]) {
      assert.ok(route(locked,start,point(regions.crypt.sites[id]),7).length,id);
    }
    for (const id of ["crypt_altar","crypt_reliquary"]) {
      assert.ok(route(open,start,point(regions.crypt.sites[id]),7).length,id);
    }
    const [gate1,gate2]=cryptLayout(seed).gates.map(([, [x,,w]])=>x+w/2);
    assert.equal(first.blocked(gate1,127,7),false);
    assert.equal(open.blocked(gate2,-77,7),false);
    offsets.push([gate1,gate2]);
  }
  assert.equal(new Set(offsets.map(pair=>pair.join(","))).size,3);
});

test("a expedição reabre a mesma planta e saves antigos continuam usando o portão central",()=>{
  const g=new Session({slot:"laboratorio"});
  g.beginExpedition();
  g.campaign.expedition.seed=1039;
  g.cleared["crypt-sentry"]=true;
  g.lab.visit("crypt");
  const current=g.snapshot();
  assert.equal(g.collision.blocked(104,127,7),false);
  g.save();
  g.lab.visit("village");
  assert.ok(g.load());
  assert.equal(g.collision.blocked(104,127,7),false);
  assert.equal(g.view().expedition.stages.find(stage=>!stage.cleared).id,"crypt-captain");
  assert.equal(travelOffer({id:"crypt_exit",to:"village"},g.campaign,g.cleared).allowed,false);
  delete current.campaign.expedition.layoutVersion;
  g.restore(current);
  assert.equal(g.collision.blocked(0,127,7),false);
  assert.equal(g.collision.blocked(104,127,7),true);
  assert.equal(g.view().expedition.name,"Galeria antiga");
});

test("os objetos da cripta barram o corpo e deixam as interações no piso livre",()=>{
  const s=new Session({slot:"laboratorio"});
  for (const seed of [1038,1039,1040]) {
    const collision=buildCollision("crypt",{"crypt-sentry":true,"crypt-captain":true},seed);
    for (const {x,y,depth} of [...cryptScenery,...cryptBraziers])
      assert.equal(collision.blocked(x,y-depth/2,7),true);
    for (const [x,y] of Object.values(regions.crypt.sites))
      assert.equal(collision.blocked(x,y,7),false);
  }
  s.beginExpedition();
  s.lab.visit("crypt","crypt_inscription");
  assert.equal(s.worldView().interaction,"Inscrições da cripta");
  assert.match(s.interact("crypt_inscription").text,/Colosso/);
});

function encounter(kind,half=false) {
  const g=new Session({slot:"laboratorio"});
  g.lab.visit("crypt");
  const e=createEnemy([`crypt-${kind}`,kind,0,236]);
  if (half) e.hp=e.maxHp/2;
  g.enemies=[e];
  e.techniqueWait=0;
  g.step(dt);
  return {g,e};
}

test("investida do Colosso mantém a direção do aviso e permite desvio lateral ou aparo",()=>{
  const {g,e}=encounter("captain");
  const [warning]=g.view().expedition.danger;
  assert.equal(warning.shape,"lane");
  assert.equal(warning.dx,0);
  assert.equal(warning.dy,1);
  g.save();
  tick(g,22,{x:1});
  assert.equal(e.technique.dx,0);
  tick(g,28);
  assert.equal(g.player.hp,g.player.maxHp);
  assert.ok(e.y>236);
  assert.equal(g.view().expedition.danger.length,0);

  const parry=encounter("captain");
  tick(parry.g,46);
  const hp=parry.g.player.hp;
  tick(parry.g,5,{secondaryHeld:true,aim:parry.e});
  assert.equal(parry.g.player.hp,hp);
  assert.equal(parry.e.y,236);
  assert.ok(parry.e.recovery>1);

  const face=encounter("captain");
  tick(face.g,50);
  assert.ok(face.g.player.hp<face.g.player.maxHp);
  assert.ok(Math.hypot(face.g.player.x,face.g.player.y-280)<=23.01);
});

test("a onda do Guardião cresce na segunda fase e a esquiva no impacto evita dano",()=>{
  const first=encounter("guardian");
  const second=encounter("guardian",true);
  assert.equal(first.e.technique.phase,1);
  assert.equal(second.e.technique.phase,2);
  assert.ok(second.e.technique.range>first.e.technique.range);
  assert.ok(second.e.technique.duration<first.e.technique.duration);
  first.g.step(dt,{attack:true,aim:first.e});
  tick(first.g,10);
  assert.ok(first.e.hp<first.e.maxHp);
  assert.ok(first.e.technique,"Golpe normal não cancela a onda carregada");
  tick(first.g,50,{secondaryHeld:true,aim:first.e});
  assert.ok(first.g.player.hp<first.g.player.maxHp,"O escudo é insuficiente contra a onda");
  const hp=second.g.player.hp;
  tick(second.g,39);
  second.g.step(dt,{dash:true,x:1});
  tick(second.g,8);
  assert.equal(second.g.player.hp,hp);
  assert.equal(second.g.view().expedition.danger.length,0);
});

test("carregar a partida no meio do aviso preserva o tempo e a área da onda",()=>{
  const {g}=encounter("guardian",true);
  tick(g,12);
  const before=g.view().expedition.danger;
  g.save();
  tick(g,55);
  assert.equal(g.view().expedition.danger.length,0);
  assert.ok(g.load());
  assert.deepEqual(g.view().expedition.danger,before);
  tick(g,35);
  assert.ok(g.player.hp<g.player.maxHp);
  assert.equal(g.view().expedition.danger.length,0);
});

test("carregar um aviso incompleto do Guardião recupera a cópia válida",()=>{
  const {g}=encounter("guardian",true);
  const {saves,slot}=g;
  const key=saves.key(slot);
  const warning=g.view().expedition.danger;
  g.save();
  tick(g,12);
  g.save();
  const damaged=JSON.parse(saves.storage.getItem(key));
  delete damaged.state.enemies[0].technique.damage;
  saves.storage.setItem(key,JSON.stringify(damaged));

  assert.ok(g.load());
  assert.equal(saves.recovered,slot);
  assert.deepEqual(g.view().expedition.danger,warning);
  tick(g,50);
  assert.ok(g.player.hp>0 && g.player.hp<g.player.maxHp);
});

test("as três plantas abrigam a guarnição rúnica e cada forma tem um sprite",()=>{
  for (const seed of [1038,1039,1040]) {
    const g=new Session({slot:"laboratorio"});
    g.beginExpedition();
    g.campaign.expedition.seed=seed;
    g.lab.visit("crypt");
    const group=g.view().expedition.actors;
    assert.equal(group.length,10);
    assert.deepEqual([...new Set(group.map(e=>e.sprite))].sort(),
      ["rune_colossus","rune_guardian","rune_sentry","rune_shard","rune_wisp"]);
    for (const actor of group) {
      assert.equal(g.collision.blocked(actor.x,actor.y,7),false,actor.id);
      const header=readFileSync(new URL(`../assets/actors/${actor.sprite}.png`,import.meta.url));
      assert.equal(header.subarray(1,4).toString(),"PNG");
    }
    assert.equal(cryptEnemies({...g.campaign.expedition,encounterVersion:undefined}).length,4);
  }
});

test("o Guardião marca duas posições em sequência e Konrad sai da primeira runa",()=>{
  const {g,e}=encounter("guardian",true);
  e.technique=null;
  e.techniqueWait=0;
  g.campaign.flags.konradDuty="follow";
  g.residents.konrad={x:5,y:280,r:6,inside:false,frame:0,activity:"acompanhando"};
  g.step(dt);
  const [first]=g.view().expedition.danger;
  assert.equal(first.shape,"rune");
  assert.deepEqual([first.x,first.y],[0,280]);
  assert.equal(g.residents.konrad.activity,"afastando-se da runa");
  const hp=g.player.hp;
  tick(g,22,{x:1});
  tick(g,36);
  const [second]=g.view().expedition.danger;
  assert.equal(second.shape,"rune");
  assert.equal(second.remaining,0);
  assert.ok(second.x>first.x+first.range);
  assert.equal(g.player.hp,hp);
  assert.equal(g.campaign.flags.konradHp,undefined);
  g.save();
  assert.ok(g.load());
  assert.deepEqual(g.view().expedition.danger,[second]);
  tick(g,22,{x:1});
  tick(g,30);
  assert.equal(g.player.hp,hp);
  assert.equal(g.view().expedition.danger.length,0);
});

test("Sentinela dos Glifos abre um leque de orbes distinto de uma Fagulha Rúnica",()=>{
  const s=new Session({slot:"laboratorio"});
  s.lab.visit("crypt");
  const {x,y}=s.player;
  const sentry=createEnemy(["crypt-sentry","sentry",x,y-80]);
  sentry.windup=dt;
  s.enemies=[sentry];
  s.step(dt);
  assert.equal(s.projectiles.length,3);
  assert.ok(s.projectiles.every(p=>p.type==="orb" && p.owner===sentry.id));
  assert.ok(s.projectiles[0].vx>0 && s.projectiles[2].vx<0);
  const wisp=createEnemy(["wisp-test","rune_wisp",x,y-80]);
  wisp.windup=dt;
  s.enemies=[wisp];
  s.projectiles=[];
  s.step(dt);
  assert.equal(s.projectiles.length,1);
});

test("esquivar para trás na luta da Sentinela não abre a volta à vila",()=>{
  const g=new Session({slot:"laboratorio"});
  g.lab.visit("crypt");
  g.player.y=275;
  g.player.stamina=100;
  tick(g,20,{y:1,dash:true});
  assert.equal(g.zone,"crypt");
  assert.equal(g.pendingTravel,null);
  assert.ok(g.player.y<310);
  tick(g,40,{y:1});
  assert.ok(g.pendingTravel,"andar até a saída continua oferecendo a volta");
});
