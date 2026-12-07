import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { EffectTrail } from "../game/effects-art.js";
import { ImpactFeedback } from "../game/impact.js";
import { sceneCreatures } from "../game/data/scene-pieces.js";

test("a esquiva deixa fantasmas e a corrida levanta poeira, que somem sozinhos",()=>{
  const trail=new EffectTrail();
  const hero={x:0,y:0,animation:"dodge"};
  trail.frame("village",0,hero,{sprite:"hero-dash-right",height:30});
  for (let i=1;i<=6;i++) {hero.x+=8;trail.frame("village",i/60,hero,{sprite:"hero-dash-right",height:30});}
  assert.ok(trail.ghosts.length>=3,"fantasmas da esquiva");
  assert.ok(trail.dust.length>=1,"poeira da esquiva");
  hero.animation="idle";
  for (let i=1;i<=40;i++) trail.frame("village",.1+i/60,hero,{sprite:"hero-0",height:36});
  assert.equal(trail.ghosts.length,0);
  assert.equal(trail.dust.length,0);
  hero.animation="run";
  for (let i=0;i<40;i++) trail.frame("village",1+i/60,hero,{});
  assert.ok(trail.dust.length>=2,"passos de corrida levantam poeira");
  trail.frame("city",2,hero,{});
  assert.equal(trail.dust.length,0,"trocar de região limpa o rastro");
});

test("abate, golpe forte e aparo abrem um anel de choque que some",()=>{
  const fx=new ImpactFeedback();
  fx.take([{type:"strike",id:"a",x:0,y:0,dx:1,dy:0,amount:20,killed:true},{type:"parry",x:0,y:0,dx:1,dy:0}]);
  assert.equal(fx.rings.length,2);
  fx.update(.5);
  assert.equal(fx.rings.length,0);
});

test("veterano e casca têm figura própria",()=>{
  for (const id of ["veteran","husk"]) {
    const creature=sceneCreatures.find(c=>c.id===id);
    assert.equal(creature.sprite,id);
    assert.ok(existsSync(new URL(`../assets/new-world/actor/${id}.png`,import.meta.url)),id);
  }
});
