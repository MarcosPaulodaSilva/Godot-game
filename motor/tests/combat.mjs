import test from "node:test";
import assert from "node:assert/strict";
import { Session } from "../game/session.js";
import { createEnemy } from "../game/combat.js";
import { villageAt } from "../game/data/districts.js";

test("a passada acompanha o movimento e a esquiva termina visualmente diante da parede",()=>{
  const g=new Session({slot:"laboratorio"});
  g.lab.visit("crypt");g.enemies=[];
  const {player:p,collision}=g;
  collision.addRect(p.x+p.r,p.y-20,12,40);
  g.step(1/60,{x:1,run:true});
  assert.equal(p.animation,"idle");
  assert.equal(p.frame,0);
  assert.equal(p.elapsed,0);
  g.step(1/60,{x:1,dash:true});
  assert.ok(p.dodge>0);
  assert.equal(p.animation,"idle");
  for (let i=0;i<12;i++) g.step(1/60);
  g.step(1/60,{x:-1,dash:true});
  assert.equal(p.facing,"left");
  assert.equal(p.animation,"dodge");
  for (let i=0;i<12;i++) g.step(1/60);
  g.step(1/60,{x:-1,run:true});
  assert.equal(p.animation,"run");
  assert.ok(p.elapsed>0);
});

test("arco equipado alterna com a espada, atinge à distância e respeita paredes",()=>{
  const g=new Session({slot:"laboratorio"});
  g.lab.visit("crypt");
  g.campaign.bag.shortbow=1;
  assert.ok(g.equip("shortbow"));
  g.step(1/60,{swap:true});
  assert.equal(g.player.weapon,"bow");
  g.enemies=[createEnemy(["target","guardian",0,225]),createEnemy(["other","guardian",52,246])];
  g.step(1/60,{attack:true,aim:g.enemies[0]});
  for(let i=0;i<18;i++) g.step(1/60);
  assert.equal(g.enemies[0].hp,g.enemies[0].maxHp-19);
  assert.equal(g.enemies[1].hp,g.enemies[1].maxHp);
  g.enemies[0].y=220;
  g.collision.addRect(-30,251,60,10);
  for(let i=0;i<20;i++) g.step(1/60);
  g.step(1/60,{attack:true,aim:g.enemies[0]});
  for(let i=0;i<18;i++) g.step(1/60);
  assert.equal(g.enemies[0].hp,g.enemies[0].maxHp-19);
});
test("recuperação e laboratório restrito ao slot de testes",()=>{
  const personal=new Session();
  assert.throws(()=>personal.lab.visit("hall"));
  assert.throws(()=>personal.lab.mark());
  const g=new Session({slot:"laboratorio"});
  g.lab.visit("crypt");
  g.player.hp=0;
  g.step();
  assert.equal(g.zone,"village");
  assert.equal(g.player.hp,g.player.maxHp);
  assert.equal(g.campaign.coins,26);
  g.lab.visit("village","old_stone");
  g.lab.setHour(18);
  g.lab.mark();
  g.lab.advance(1);
  g.lab.repeat();
  assert.equal(g.hour,18);
});


test("a lanterna da travessia desacelera uma sombra em perseguição",()=>{
  const go = work => {
    const g=new Session({slot:"laboratorio"});
    g.lab.visit("village","crossing");
    g.campaign.flags.work=work;
    g.campaign.quests.inspect="done";
    const [x,y]=villageAt(695,230);
    const shadow=createEnemy(["fixture-shadow","shadow",x,y]);
    g.enemies=[shadow];
    g.step();
    return Math.hypot(x-shadow.x,y-shadow.y);
  };
  const unlit=go("abrigo"), lit=go("lanterna");
  assert.ok(unlit>0);
  assert.ok(Math.abs(unlit/2-lit)<1e-8);
});
