import test from "node:test";
import assert from "node:assert/strict";
import { createGameControls } from "../game/controls.js";
import { createEnemy } from "../game/combat.js";
import { combatStats } from "../game/progression.js";
import { Menus } from "../game/menus.js";
import { MenuCanvas } from "../game/menu-canvas.js";
import { Session } from "../game/session.js";
import { MemoryStorage } from "../engine/save.js";

const dt=1/60;
function arena(distance=28) {
  const controls=createGameControls({slot:"laboratorio"});
  const s=controls.session;
  s.lab.visit("crypt");
  const {x,y}=s.player;
  const target=createEnemy(["dummy","guardian",x,y-distance]);
  target.recovery=20;
  s.enemies=[target];
  const press=(button,down)=>controls.pointer({button,down,world:target});
  const click=button=>{press(button,true);press(button,false);};
  const advance=frames=>{for (let i=0;i<frames;i++) controls.tick(dt);};
  const key=code=>{controls.key(code,true);controls.key(code,false);};
  const equip=(id,slot)=>{
    s.campaign.bag[id]??=1;
    assert.ok(s.equip(id,slot),id);
  };
  return {controls,s,target,press,click,advance,key,equip};
}

test("espada e escudo usam guarda à direita, espada sozinha tem golpe forte",()=>{
  const {s,target,press,click,advance}=arena();
  const {damage}=combatStats(s);
  click(0);advance(21);
  assert.equal(target.hp,target.maxHp-damage);
  press(2,true);advance(1);
  assert.ok(s.player.guard>0);
  assert.equal(s.player.swing,null);
  assert.equal(s.worldView().player.off,"shield");
  assert.equal(s.worldView().player.animation,"block");
  target.windup=dt;
  advance(1);
  assert.equal(s.player.hp,s.player.maxHp);
  press(2,false);advance(1);
  assert.ok(s.unequip("secondary"));
  const strong=combatStats(s).secondaryAttack;
  click(2);advance(1);
  assert.equal(s.player.swing.action,"heavy");
  assert.equal(s.worldView().player.off,null);
  assert.equal(s.worldView().player.attack.action,"heavy");
  assert.equal(s.worldView().player.attack.reach,strong.reach);
  assert.equal(s.player.guard,0);
  advance(10);
  assert.equal(target.hp,target.maxHp-damage);
  advance(10);
  assert.equal(target.hp,target.maxHp-damage-strong.damage);
  assert.ok(strong.damage>damage);
});

test("adagas diferentes usam a lâmina da mão escolhida e permitem alternar os golpes",()=>{
  const {s,target,click,advance,equip}=arena();
  equip("trail_knives");
  assert.equal(s.equipped.secondary,undefined);
  assert.equal(s.campaign.bag.round_shield,1);
  assert.equal(s.equip("trail_knives","secondary"),false);
  click(2);advance(15);
  assert.equal(s.player.swing,null);
  assert.equal(target.hp,target.maxHp);

  const m=new Menus(s);
  const c=new MenuCanvas(m);
  const ctx={
    measureText:s=>({width:s.length*8}),
    save(){},restore(){},fillRect(){},strokeRect(){},fillText(){},beginPath(){},rect(){},clip(){}
  };
  s.campaign.bag.smith_knives=1;
  assert.ok(m.key("KeyI"));
  assert.ok(m.action("select","smith_knives"));
  assert.ok(c.draw(ctx,960,540));
  const changeHand=c.hit.find(row=>row.action==="handSlot");
  assert.ok(c.click(changeHand.x+2,changeHand.y+2));
  assert.equal(m.model().selected.equipSlot,"secondary");
  assert.ok(m.model().selected.fits);
  assert.ok(c.draw(ctx,960,540));
  const button=c.hit.find(row=>row.action==="equip");
  assert.ok(c.click(button.x+2,button.y+2));
  assert.deepEqual(s.equipped,{main:"trail_knives",secondary:"smith_knives"});

  const stats=combatStats(s);
  assert.ok(stats.secondaryAttack.damage>stats.damage);
  click(0);advance(9);
  assert.equal(target.hp,target.maxHp-stats.damage);
  assert.equal(s.player.swing.hand,"main");
  click(2);advance(6);
  assert.equal(target.hp,target.maxHp-stats.damage-stats.secondaryAttack.damage);
  assert.equal(s.player.swing.hand,"secondary");
  assert.equal(s.worldView().player.off,"daggers");
  assert.equal(s.worldView().player.attack.hand,"secondary");
  advance(30);
  assert.equal(target.hp,target.maxHp-stats.damage-stats.secondaryAttack.damage);
  s.save();
  assert.ok(s.load());
  assert.equal(s.equipped.secondary,"smith_knives");
  assert.ok(s.unequip("main"));
  assert.deepEqual(s.equipped,{main:"smith_knives"});
});

test("um toque adiantado na segunda adaga completa o combo pelo teclado e pelo controle",()=>{
  for (const device of ["teclado","controle"]) {
    const {controls,s,target,advance,key,equip}=arena();
    equip("trail_knives","main");
    equip("smith_knives","secondary");
    s.player.facing="up";
    const tap=button=>{
      const pad=pressed=>({axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:pressed && i===button}))});
      controls.gamepad(pad(true));
      controls.gamepad(pad(false));
    };
    const kit=combatStats(s);
    if (device==="teclado") key("KeyJ");
    else tap(5);
    advance(5);
    assert.equal(target.hp,target.maxHp-kit.damage,device);
    if (device==="teclado") key("KeyK");
    else tap(6);
    advance(1);
    assert.equal(s.player.swing.hand,"main",device);
    advance(14);
    assert.equal(target.hp,target.maxHp-kit.damage-kit.secondaryAttack.damage,device);
    advance(30);
    assert.equal(target.hp,target.maxHp-kit.damage-kit.secondaryAttack.damage,device);
  }
});

test("espadão ocupa as duas mãos e precisa de mais tempo para o maior impacto",()=>{
  const {s,target,click,advance,equip}=arena(53);
  equip("woodland_claymore");
  assert.equal(s.equipped.secondary,undefined);
  assert.equal(s.equip("round_shield"),false);
  s.campaign.bag.trail_knives=1;
  assert.equal(s.equip("trail_knives","secondary"),false);
  const kit=combatStats(s);
  click(0);advance(40);
  assert.equal(target.hp,target.maxHp-kit.damage);
  click(2);advance(22);
  assert.equal(s.player.swing.action,"greatHeavy");
  assert.equal(target.hp,target.maxHp-kit.damage);
  assert.equal(s.player.guard,0);
  advance(15);
  assert.equal(target.hp,target.maxHp-kit.damage-kit.secondaryAttack.damage);
  assert.ok(kit.secondaryAttack.damage>kit.damage);
});

test("o analógico já inclinado não toma a mira de um clique do mouse",()=>{
  const {controls,s,target,click,advance}=arena();
  const buttons=Array.from({length:16},()=>({pressed:false}));
  const stick=x=>controls.gamepad({axes:[x,0],buttons});
  stick(0);
  stick(.8);
  click(0);
  // Como no loop do navegador, o controle é lido entre o clique e o passo do jogo.
  stick(.81);
  advance(1);
  assert.deepEqual([s.player.swing.aim.x,s.player.swing.aim.y],[0,-1]);
  stick(0);
  advance(40);
  assert.ok(target.hp<target.maxHp);

  // Um ataque iniciado pelo controle volta a seguir a direção do herói.
  s.player.facing="right";
  buttons[5].pressed=true;
  stick(0);
  advance(1);
  assert.deepEqual([s.player.swing.aim.x,s.player.swing.aim.y],[1,0]);
});

test("arco carrega até soltar, respeita paredes e cancela carga ao sair da mira",()=>{
  const {s,target,press,click,advance,key,equip,controls}=arena(95);
  equip("shortbow");
  key("KeyQ");advance(1);
  assert.equal(s.worldView().player.main,"bow");
  assert.equal(s.worldView().player.off,null);
  const kit=combatStats(s);
  click(0);advance(30);
  assert.equal(target.hp,target.maxHp-kit.damage);
  press(2,true);advance(66);
  assert.equal(target.hp,target.maxHp-kit.damage);
  assert.equal(s.view().character.bowDraw,1);
  assert.ok(s.worldView().player.bowCharge>0);
  assert.equal(s.player.swing,null);
  assert.equal(s.player.guard,0);
  press(2,false);advance(4);
  assert.equal(target.hp,target.maxHp-kit.damage-kit.secondaryAttack.maxDamage);
  advance(20);
  press(2,true);advance(12);
  assert.ok(s.view().character.bowDraw>0);
  press(2,false);advance(4);
  const partial=target.maxHp-kit.damage-kit.secondaryAttack.maxDamage-target.hp;
  assert.ok(partial>kit.damage && partial<kit.secondaryAttack.maxDamage);
  advance(20);
  const hp=target.hp;

  press(2,true);advance(10);
  key("Escape");
  press(2,false);
  key("Escape");advance(10);
  assert.equal(s.player.bowCharge,null);
  assert.equal(target.hp,hp);
  press(2,true);advance(10);
  key("KeyQ");advance(1);
  press(2,false);advance(6);
  assert.equal(s.player.weapon,"sword");
  assert.equal(target.hp,hp);

  key("KeyQ");advance(1);
  press(2,true);advance(10);
  controls.clear();advance(10);
  assert.equal(s.player.bowCharge,null);
  assert.equal(target.hp,hp);
  s.collision.addRect(-25,s.player.y-54,50,8);
  press(2,true);advance(60);press(2,false);advance(10);
  assert.equal(target.hp,hp);
});

test("Passo ligeiro cancela a carga do arco e o próximo disparo recebe o bônus",()=>{
  const {controls,s,target,press,click,advance,key,equip}=arena(110);
  s.campaign.xp=100;
  s.attributes.dex=7;
  assert.ok(s.trainSkill("step"));
  assert.ok(s.bindSkill("step"));
  equip("shortbow");
  key("KeyQ");advance(1);
  press(2,true);advance(10);
  assert.ok(s.player.bowCharge>0);

  controls.key("KeyW",true);
  key("KeyR");advance(1);
  controls.key("KeyW",false);
  assert.ok(s.player.dodge>0);
  assert.equal(s.player.bowCharge,null);

  advance(14);
  assert.equal(s.player.dodge,0);
  press(2,false);advance(6);
  assert.equal(s.player.swing,null);
  assert.equal(target.hp,target.maxHp);

  const quickShot=combatStats(s).damage;
  click(0);advance(20);
  assert.equal(target.hp,target.maxHp-quickShot-8);
});

test("um save antigo converte cada par em duas adagas apenas uma vez",()=>{
  const storage=new MemoryStorage(),s=new Session({storage});
  const previous=s.snapshot();
  delete previous.campaign.singleDaggers;
  previous.campaign.bag.trail_knives=1;
  previous.campaign.stashes={city:{smith_knives:2}};
  previous.equipped.main="trail_knives";
  s.saves.save(s.slot,previous);
  assert.ok(s.load());
  assert.deepEqual(s.equipped,{main:"trail_knives",secondary:"trail_knives"});
  assert.equal(s.campaign.bag.trail_knives,2);
  assert.equal(s.campaign.bag.round_shield,1);
  assert.equal(s.campaign.stashes.city.smith_knives,4);
  s.save();
  assert.ok(s.load());
  assert.equal(s.campaign.bag.trail_knives,2);
  assert.equal(s.campaign.stashes.city.smith_knives,4);
});
