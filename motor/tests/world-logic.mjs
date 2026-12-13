import test from "node:test";
import assert from "node:assert/strict";
import { Session } from "../game/session.js";
import { Menus } from "../game/menus.js";
import { createEnemy } from "../game/combat.js";
import { catalog } from "../game/equipment.js";
import { nextPassage, regions } from "../game/regions.js";
import { nightSpawns } from "../game/night-watch.js";
import { outdoorPassages } from "../game/data/districts.js";

const clearNight=s=>{for (const [id] of nightSpawns) s.cleared[id]=true;};
const step=(s,frames,commands)=>{for (let i=0;i<frames;i++) s.step(1/60,commands);};
const cross=(s,axis,direction)=>{
  for (let i=0;i<40 && !s.pendingTravel;i++) s.step(1/60,{[axis]:direction});
  assert.ok(s.pendingTravel?.allowed);
  assert.ok(s.respondToTravel(true));
};
// Neighbouring places (crypt chambers, the way out of the crypt) open without a panel.
const walkThrough=(s,axis,direction)=>{
  const start=s.collision;
  for (let i=0;i<60 && s.collision===start;i++) s.step(1/60,{[axis]:direction});
  assert.notEqual(s.collision,start,"a passagem abriu sem pedir confirmação");
  assert.equal(s.pendingTravel,null);
};
// Leaving the crypt needs the Guardian down; these tests only care about the loot.
const leaveCrypt=s=>{s.cleared["crypt-guardian"]=true;walkThrough(s,"y",1);assert.equal(s.zone,"village");};

test("as câmaras guardam o encontro, a escada só abre depois do Guardião e a queda reinicia a câmara",()=>{
  const s=new Session({slot:"laboratorio"});
  s.beginExpedition();
  s.lab.visit("crypt","crypt_chest");
  const sentry=s.enemies.find(e=>e.id==="crypt-sentry");
  Object.assign(sentry,{hp:13,x:sentry.x-13,y:sentry.y+9,windup:.45});
  const mark=[sentry.x,sentry.y];
  s.campaign.expedition.opened.crypt_branch=true;
  // Down the stairs to the entrance: the Sentinel stays where it was.
  const stairs=s.collision.bounds;
  Object.assign(s.player,{x:0,y:stairs.y+stairs.h-50});
  walkThrough(s,"y",1);
  assert.equal(s.zone,"crypt");
  assert.ok(!s.enemies.some(e=>e.id==="crypt-sentry"),"a Sentinela fica na câmara dela");
  s.save();
  assert.ok(s.load());
  // The stairs back to the village stay shut while the Guardian stands.
  Object.assign(s.player,{x:0,y:250});
  for (let i=0;i<40;i++) s.step(1/60,{y:1});
  assert.equal(s.zone,"crypt");
  assert.equal(s.pendingTravel,null);
  assert.match(s.notices.at(-1).text,/Guardião/);
  Object.assign(s.player,{x:0,y:-40});
  walkThrough(s,"y",-1);
  assert.equal(s.campaign.expedition.number,1);
  assert.equal(s.campaign.expedition.opened.crypt_branch,true);
  const resumed=s.enemies.find(e=>e.id==="crypt-sentry");
  // It may have closed a few wounds while the hero walked off (recoverRate), never all of them.
  assert.ok(resumed.hp<20,"a Sentinela volta ferida");
  assert.deepEqual([resumed.x,resumed.y,resumed.windup],[...mark,0]);

  s.player.hp=0;
  s.step();
  assert.equal(s.zone,"village");
  const [x,y]=outdoorPassages.portal.arrival;
  Object.assign(s.player,{x,y});
  cross(s,"y",-1);
  s.lab.visit("crypt","crypt_chest");
  assert.equal(s.enemies.find(e=>e.id==="crypt-sentry").hp,sentry.maxHp);
  assert.equal(s.campaign.expedition.opened.crypt_branch,true);
});

test("perder uma luta cobra apenas o espólio levado naquela incursão",()=>{
  const s=new Session({slot:"laboratorio"});
  s.beginExpedition();
  s.lab.visit("crypt");
  for (const item of Object.values(catalog.items)) if (item.loot) s.campaign.bag[item.id]=1;
  const expedition=s.campaign.expedition;
  s.cleared["crypt-sentry"]=true;
  s.cleared["crypt-branch"]=true;
  s.cleared["crypt-guardian"]=true;
  for (const id of ["crypt_chest","crypt_branch","crypt_reliquary"])
    assert.match(s.cryptObject(id,"claim").text,/Tônico Rubro/);
  assert.equal(expedition.riskLoot.red_tonic,3);
  s.player.hp-=50;
  assert.ok(s.use("red_tonic"));
  assert.equal(expedition.riskLoot.red_tonic,2);
  assert.equal(s.campaign.bag.red_tonic,4);
  s.rescue();
  assert.equal(s.campaign.bag.red_tonic,3);
  assert.deepEqual(expedition.riskLoot,{});
  s.beginExpedition();s.lab.visit("crypt");s.rescue();
  assert.equal(s.campaign.bag.red_tonic,3);
  s.beginExpedition();s.lab.visit("crypt");
  expedition.riskLoot.red_tonic=2;
  s.campaign.bag.red_tonic+=2;
  leaveCrypt(s);
  assert.deepEqual(expedition.riskLoot,{});
  cross(s,"y",-1);
  s.rescue();
  assert.equal(s.campaign.bag.red_tonic,5);
});

test("o resgate calcula a perda por item mesmo com o espólio dividido entre mochila e chão",()=>{
  const s=new Session({slot:"laboratorio"});
  s.beginExpedition();
  s.lab.visit("crypt");
  s.campaign.bag.red_tonic=3;
  s.player.facing="up";
  const safe=s.drop("red_tonic");
  s.campaign.bag.red_tonic+=3;
  s.campaign.expedition.riskLoot.red_tonic=3;
  assert.equal(s.drop("red_tonic").key,safe.key);
  s.player.facing="down";
  assert.notEqual(s.drop("red_tonic").key,safe.key);
  s.save();
  assert.ok(s.load());

  s.player.hp=0;
  s.step();
  assert.equal(s.zone,"village");
  assert.equal(s.campaign.bag.red_tonic,3);
  assert.deepEqual(s.piles("crypt").map(pile=>[pile.count,pile.risk]),[[1,undefined],[1,undefined]]);

  const [x,y]=outdoorPassages.portal.arrival;
  Object.assign(s.player,{x,y});
  cross(s,"y",-1);
  for (const pile of [...s.piles()]) {
    Object.assign(s.player,{x:pile.x,y:pile.y});
    assert.ok(s.pickUp(pile.key));
  }
  s.player.hp=0;
  s.step();
  assert.equal(s.campaign.bag.red_tonic,5);
});

test("recuar para a vila protege também o que ficou no chão da cripta",()=>{
  const s=new Session({slot:"laboratorio"});
  s.beginExpedition();
  s.lab.visit("crypt");
  s.campaign.bag.red_tonic=2;
  s.campaign.expedition.riskLoot.red_tonic=2;
  const pile=s.drop("red_tonic",2);
  assert.equal(pile.risk,2);
  // Leaving after the Guardian ends the expedition; the floor of the crypt keeps the pile
  // until the next one, as safe loot.
  leaveCrypt(s);
  assert.equal(s.piles("crypt")[0].risk,undefined);
  s.campaign.expedition.finished=false;
  cross(s,"y",-1);
  Object.assign(s.player,{x:pile.x,y:pile.y});
  assert.ok(s.pickUp(pile.key));
  s.player.hp=0;
  s.step();
  assert.equal(s.campaign.bag.red_tonic,2);
});

test("uma sombra ferida mantém a posição na mesma noite e o amanhecer repõe a estrada",()=>{
  const s=new Session({slot:"laboratorio"});
  s.lab.setHour(22);s.lab.visit("village");
  const shadow=s.enemies.find(e=>e.id==="shade-east");
  shadow.hp=6;
  const bandit=s.enemies.find(e=>e.id==="bandit-1");
  bandit.hp=7;
  s.lab.visit("city");
  s.save();assert.ok(s.load());
  s.lab.visit("village");
  assert.equal(s.enemies.find(e=>e.id==="shade-east").hp,6);
  assert.equal(s.enemies.find(e=>e.id==="bandit-1").hp,7);
  s.lab.visit("city");
  s.skipTo(420+30);
  s.lab.visit("village");
  assert.equal(s.enemies.find(e=>e.id==="bandit-1").hp,42);
  assert.ok(s.enemies.every(e=>e.kind!=="shadow"));
});

test("paredes bloqueiam contato com NPC, compra e transferências para o baú",()=>{
  const s=new Session();
  const seller=s.residents.otto;
  Object.assign(seller,{x:0,y:80,inside:false});
  Object.assign(s.player,{x:0,y:100});
  s.collision.addRect(-10,86,20,5);
  const mark=s.view().targets.find(m=>m.id==="otto");
  assert.equal(mark.near,false);
  assert.equal(s.interact("otto","shop"),null);
  assert.equal(s.buy("red_tonic","otto"),false);
  const [x,y]=regions.village.sites.village_stash;
  Object.assign(s.player,{x:x+0,y:y+24});
  s.collision.addRect(x-10,y+7,20,6);
  assert.equal(s.interact("village_stash"),null);
  assert.equal(s.transfer("red_tonic",1,true),false);
  s.place("village",regions.village.sites.village_stash);
  assert.ok(s.interact("village_stash").stash);
  assert.ok(s.transfer("red_tonic",1,true));
});

test("patrulha investiga ruído, contorna parede e volta quando perde a pista",()=>{
  const s=new Session({slot:"laboratorio"});
  clearNight(s);
  s.lab.visit("crypt");
  const e=createEnemy(["fixture","bandit",0,225]);
  s.enemies=[e];
  s.collision.addRect(-18,246,36,10);
  step(s,12);
  assert.deepEqual([e.x,e.y],[0,225]);
  s.step(1/60,{attack:true,aim:e});
  assert.ok(e.lastSeen);
  let around=false;
  for (let i=0;i<92;i++) {
    s.step();
    around ||= Math.abs(e.x)>25 && e.y>235;
    assert.ok(!s.collision.blocked(e.x,e.y,e.r));
  }
  assert.ok(around);
  Object.assign(s.player,{x:290,y:-210});
  step(s,320);
  assert.equal(e.lastSeen,null);
  assert.ok(Math.hypot(e.x-e.spawnX,e.y-e.spawnY)<3);
});

test("rastreio aponta missão, alvos e próximas passagens pelo mapa",()=>{
  const s=new Session({slot:"laboratorio"});
  const menu=new Menus(s);
  menu.page="map";
  assert.ok(s.trackQuest("herbs"));
  let tracked=menu.model().tracked;
  assert.equal(tracked.points.length,1);
  assert.equal(tracked.points[0].x,s.residents.elsbeth.x);
  s.campaign.quests.herbs="active";
  tracked=menu.model().tracked;
  assert.equal(tracked.points.length,3);
  s.harvested.herb_north=true;
  assert.equal(menu.model().tracked.points.length,2);
  s.campaign.bag.silverleaf=3;
  assert.equal(menu.model().tracked.points.length,1);
  s.campaign.quests.herbs="done";
  assert.equal(menu.model().tracked.title,"A estrada de Grünwald");
  assert.ok(s.trackQuest("guardian"));
  assert.deepEqual(menu.model().tracked.points,[nextPassage("village","crypt")]);
  s.beginExpedition();s.lab.visit("crypt");
  assert.ok(menu.model().tracked.points.length);
  s.campaign.quests.invitation="done";
  s.campaign.quests.register="done";
  s.campaign.quests.flour="done";
  s.campaign.quests.caravan="done";
  assert.ok(s.trackQuest("audience"));
  // The crypt map is drawn around the hero's chamber (the entrance, centred at 0,110).
  const map=menu.model();
  const north=map.passages.find(p=>p.id==="crypt_door_1");
  assert.ok(north.allowed);
  assert.deepEqual(map.tracked.points,[{x:north.x,y:north.y}]);
  assert.match(map.tracked.note,/Sentinela/);
  assert.equal(s.campaign.trackedQuest,"audience");
  // Only an open stair can take the hero back to the audience.
  for (const id of ["crypt-sentry","crypt-captain","crypt-guardian"]) s.cleared[id]=true;
  const way=nextPassage("crypt","hall",s.cryptHere());
  assert.deepEqual(menu.model().tracked.points,[{...way,y:way.y-110}]);
  assert.match(menu.model().tracked.points[0].name,/Grünwald/);
});


test("dash e projéteis param mesmo diante de paredes finas com intervalo maior",()=>{
  const s=new Session({slot:"laboratorio"});
  s.lab.visit("crypt");
  s.enemies=[];
  Object.assign(s.player,{x:0,y:280});
  s.collision.addRect(8,260,1,40);
  s.step(.05,{x:1,dash:true});
  assert.ok(s.player.x<8,s.player.x);

  s.collision.addRect(-12,254,24,1);
  s.projectiles=[{x:0,y:251,vx:0,vy:200,life:1,damage:10,type:"arrow",friendly:false}];
  s.step(.05);
  assert.equal(s.projectiles.length,0);
});

test("a cura cresce com o ferimento e cair na vila não sai mais barato que Elsbeth",()=>{
  const s=new Session({slot:"laboratorio"});
  s.lab.visit("village");
  s.campaign.coins=200;
  s.player.hp=s.player.maxHp-20;
  assert.equal(s.treatmentPrice(),12);
  s.player.hp=s.player.maxHp-100;
  assert.equal(s.treatmentPrice(),25);
  assert.match(s.serviceOptions("elsbeth")[0].label,/25 coroas/);
  assert.match(s.service("elsbeth","treatment").text,/tratou/);
  assert.equal(s.campaign.coins,175);
  assert.equal(s.player.hp,s.player.maxHp);
  s.rescue();
  assert.equal(s.campaign.coins,158);
  s.campaign.coins=30;
  s.rescue();
  assert.equal(s.campaign.coins,20);
  s.campaign.coins=6;
  s.rescue();
  assert.equal(s.campaign.coins,0);
});
