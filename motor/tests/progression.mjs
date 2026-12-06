import test from "node:test";
import assert from "node:assert/strict";
import { Session } from "../game/session.js";
import { createEnemy } from "../game/combat.js";
import { catalog, expeditionLoot, rarityOrder } from "../game/equipment.js";
import { combatStats } from "../game/progression.js";
import { createGameControls } from "../game/controls.js";
import { Menus } from "../game/menus.js";
import { MemoryStorage } from "../engine/save.js";

const dt=1/60;
function frames(s,count,input) {
  for (let i=0;i<count;i++) s.step(dt,input);
}
function arena(s=new Session({slot:"laboratorio"})) {
  s.lab.visit("crypt");
  const {x,y}=s.player;
  s.enemies=[];
  const target=(id,offset)=>{
    const enemy=createEnemy([id,"guardian",x,y-offset]);
    enemy.recovery=30;
    s.enemies.push(enemy);
    return enemy;
  };
  return {s,target};
}

test("quatro famílias, peças em todos os espaços e raridades alcançáveis na cripta",()=>{
  const items=Object.values(catalog.items);
  for (const family of ["sword","greatsword","daggers","bow"])
    assert.ok(items.filter(item=>item.family===family).length>=5,family);
  for (const slot of ["head","torso","hands","legs","boots","amulet","ring","secondary"])
    assert.ok(items.filter(item=>item.slot===slot).length>=5,slot);
  const shops=Object.values(catalog.shops).flat();
  for (const item of items.filter(i=>i.slot)) {
    assert.ok(item.weight>0 && Object.keys(item.stats).length>0,item.id);
    assert.ok(item.loot?.length || shops.includes(item.id) ||
      ["rusty_sword","old_amulet","guardian_clasp","warden_blade"].includes(item.id),item.id);
  }
  const seen=new Set();
  for (let seed=1037;seed<1137;seed++) {
    for (const chest of ["crypt_chest","crypt_branch","crypt_reliquary"]) {
      const id=expeditionLoot({},seed,chest,5);
      assert.equal(id,expeditionLoot({},seed,chest,5));
      assert.notEqual(id,expeditionLoot({[id]:1},seed,chest,5));
      assert.notEqual(catalog.items[expeditionLoot({},seed,chest,4)].rarity,"legendary");
      seen.add(catalog.items[id].rarity);
    }
  }
  assert.deepEqual([...seen].sort(),[...rarityOrder].sort());
});

test("espada, espadão, adagas e arco têm alcance, impacto e defesa distintos",()=>{
  const {s,target}=arena();
  const close=target("close",29),far=target("far",68);
  const sword=combatStats(s);
  s.step(dt,{attack:true,aim:far});
  frames(s,30);
  assert.equal(close.hp,close.maxHp-sword.damage);
  assert.equal(far.hp,far.maxHp);
  assert.ok(sword.hasShield);
  s.campaign.bag.woodland_claymore=1;
  assert.ok(s.equip("woodland_claymore"));
  const heavy=combatStats(s);
  assert.ok(heavy.damage>sword.damage && heavy.attackCost>sword.attackCost && !heavy.hasShield);
  s.step(dt,{attack:true,aim:far});
  frames(s,10);
  assert.equal(far.hp,far.maxHp);
  frames(s,30);
  assert.equal(far.hp,far.maxHp-heavy.damage);
  s.campaign.bag.trail_knives=1;
  assert.ok(s.equip("trail_knives"));
  const daggers=combatStats(s),before=close.hp;
  s.step(dt,{attack:true,aim:close});
  frames(s,5);
  assert.equal(close.hp,before-daggers.damage);
  frames(s,24);
  assert.equal(close.hp,before-daggers.damage);
  s.campaign.bag.shortbow=1;
  assert.ok(s.equip("shortbow"));
  s.step(dt,{swap:true});
  const bow=combatStats(s);
  assert.equal(bow.attack.family,"bow");
  assert.ok(!bow.hasShield && bow.attack.reach>heavy.attack.reach);
  s.enemies.shift();
  const beforeShot=far.hp;
  s.step(dt,{attack:true,aim:far});
  frames(s,30);
  assert.equal(far.hp,beforeShot-bow.damage);
  s.step(dt,{swap:true});
  assert.equal(combatStats(s).attack.family,"daggers");
  s.campaign.bag.river_oath=1;
  assert.ok(s.equip("river_oath"));
  assert.equal(s.player.maxHp,124);
  s.player.hp=124;
  s.step(dt,{swap:true});
  assert.equal(s.player.maxHp,110);
  assert.equal(s.player.hp,110);
});

test("treino exige atributos e nível, persiste e não contorna o intervalo do R",()=>{
  const storage=new MemoryStorage(), game=createGameControls({storage,slot:"laboratorio"});
  const {s,target}=arena(game.session);
  const front=target("front",55),back=target("back",-27);
  const pressR=aim=>{
    game.aimAt(aim);
    game.key("KeyR",true);
    game.tick(dt);
    game.key("KeyR",false);
  };
  const menu=new Menus(s);
  assert.equal(s.skillPoints,0);
  assert.equal(s.trainSkill("rupture"),false);
  s.campaign.xp=590;
  menu.key("KeyI");
  assert.ok(menu.action("character"));
  assert.ok(menu.action("skills"));
  assert.equal(menu.action("train","rupture"),false);
  assert.ok(menu.action("character"));
  for (const attr of ["str","str","dex","dex","vig","vig","vit","int"])
    assert.ok(menu.action("invest",attr));
  assert.equal(s.points,2);
  assert.ok(menu.action("skills"));
  for (const id of ["rupture","ward","step","recovery","discipline"]) assert.ok(menu.action("train",id),id);
  assert.equal(s.skillPoints,0);
  assert.equal(menu.action("bind","discipline"),false);
  assert.ok(menu.action("bind","rupture"));
  assert.ok(combatStats(s).parryStamina>0);
  game.key("KeyD",true);
  pressR(front);
  game.key("KeyD",false);
  assert.equal(game.worldView().player.facing,"up");
  frames(s,32);
  assert.ok(front.hp<front.maxHp);
  assert.equal(back.hp,back.maxHp);
  assert.ok(s.bindSkill("ward"));
  pressR(front);
  assert.equal(s.player.skillWard,0);
  s.save();
  const restored=new Session({storage,slot:"laboratorio"});
  assert.ok(restored.load());
  assert.equal(restored.skillView().active,"ward");
  assert.equal(restored.skillView().list.find(skill=>skill.id==="rupture").rank,1);
  assert.ok(restored.player.skillCooldown>0);
  frames(s,300);
  pressR(front);
  assert.ok(s.player.skillWard>0);
  frames(s,480);
  assert.ok(s.bindSkill("step"));
  const x=s.player.x;
  pressR({x:x+30,y:s.player.y});
  assert.ok(s.player.x>x && s.player.skillFollow>0 && s.player.invulnerable>0);
  s.campaign.xp=502;
  s.player.hp=0;
  s.step(dt);
  assert.equal(s.level,6);
  assert.equal(s.campaign.xp,500);
  assert.equal(s.skillPoints,0);
  assert.ok(menu.action("resetBuild"));
  assert.equal(s.points,10);
  assert.equal(s.skillPoints,5);
  assert.equal(s.skillView().active,"pulse");
  assert.ok(menu.action("train","pulse"));
  assert.ok(menu.action("train","pulse"));
  assert.equal(menu.action("train","pulse"),false);
  assert.equal(s.skillView().list.find(skill=>skill.id==="pulse").rank,3);
  assert.equal(s.skillPoints,3);
});

test("sobrecarga, tônico, dois anéis e baús locais funcionam pelos painéis",()=>{
  const storage=new MemoryStorage(),s=new Session({storage,slot:"laboratorio"});
  const menu=new Menus(s);
  s.campaign.bag.leather_torso=12;
  s.campaign.bag.silverleaf=1;
  s.campaign.bag.copper_ring=1;
  s.campaign.bag.old_amulet=1;
  s.campaign.bag.stamina_tonic=2;
  assert.ok(s.carriedWeight>s.capacity);
  menu.key("KeyI");
  assert.ok(menu.action("filter","armor"));
  assert.ok(menu.action("sort","weight"));
  assert.equal(menu.model().bag[0].id,"leather_torso");
  assert.ok(menu.model().bag.some(row=>row.id==="old_amulet"));
  assert.ok(menu.action("select","copper_ring"));
  assert.ok(menu.action("equip"));
  assert.ok(menu.action("ringSlot","ring2"));
  assert.equal(menu.action("equip"),false);
  s.campaign.bag.copper_ring++;
  assert.ok(menu.action("equip"));
  assert.equal(s.equipped.ring2,"copper_ring");
  assert.equal(s.transfer("leather_torso",5,true),false);
  s.lab.visit("village","village_stash");
  menu.page=null;
  assert.ok(menu.key("KeyE"));
  assert.equal(menu.model().page,"stash");
  assert.equal(menu.model().bag.some(row=>row.id==="silverleaf"),false);
  assert.equal(menu.action("deposit",{id:"silverleaf",count:1}),false);
  assert.equal(menu.action("deposit",{id:"copper_ring",count:1}),false);
  assert.ok(menu.action("deposit",{id:"leather_torso",count:8}));
  assert.ok(s.carriedWeight<s.capacity);
  s.save();
  const saved=new Session({storage,slot:"laboratorio"});
  assert.ok(saved.load());
  assert.equal(saved.availableStash().leather_torso,8);
  saved.lab.visit("city","city_stash");
  assert.equal(saved.availableStash().leather_torso,undefined);
  assert.ok(menu.action("withdraw",{id:"leather_torso",count:8}));
  const walk=(session)=>{
    arena(session);
    const x=session.player.x;
    frames(session,12,{x:1});
    return session.player.x-x;
  };
  assert.ok(walk(saved)>walk(s));
  s.player.stamina=s.maxStamina();
  assert.equal(s.use("stamina_tonic"),false);
  s.player.stamina=20;
  menu.key("KeyI");
  assert.ok(menu.action("filter","consumable"));
  assert.ok(menu.action("select","stamina_tonic"));
  assert.ok(menu.action("use"));
  assert.equal(s.player.stamina,62);
  assert.equal(s.campaign.bag.stamina_tonic,1);
});

test("um save antigo sem habilidades ou baús abre com o Pulso e preserva o equipamento",()=>{
  const storage=new MemoryStorage(),before=new Session({storage});
  const snapshot=before.snapshot();
  snapshot.campaign.xp=245;
  snapshot.campaign.attributes={vit:6,str:6,dex:5,int:5,vig:5};
  before.saves.save("jornada-1",snapshot);
  const after=new Session({storage});
  assert.ok(after.load());
  assert.equal(after.skillView().active,"pulse");
  assert.equal(after.skillPoints,2);
  assert.equal(after.points,2);
  assert.equal(after.attributes.str,6);
  assert.deepEqual(after.equipped,snapshot.equipped);
});
