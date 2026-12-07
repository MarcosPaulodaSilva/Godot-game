import test from "node:test";
import assert from "node:assert/strict";
import { MotionTracker, actorPose, deathTime, gaitOf } from "../game/actor-motion.js";
import { facingToward } from "../game/night-watch.js";
import { existsSync } from "node:fs";
import { createNodeGame } from "../art-tools/node-host.mjs";

const biped=gaitOf("bandit");

test("parado, o corpo respira; andando, sobe a cada passo",()=>{
  const heights=[0,.5,1,1.5].map(t=>actorPose({seed:0},t,biped).sy);
  assert.ok(Math.max(...heights)-Math.min(...heights)>.02,"a respiração muda a altura");
  const still=actorPose({seed:0,move:0},0,biped),step=actorPose({seed:0,move:1,stride:.5},0,biped);
  assert.equal(still.lift,0);
  assert.ok(step.lift>1,"no meio da passada o corpo está no ar");
  assert.ok(step.shadow<1,"a sombra encolhe com o salto");
});

test("criaturas de runa flutuam sem passada",()=>{
  const wisp=actorPose({seed:1,move:1,stride:.5},0,gaitOf("rune_wisp"));
  assert.ok(wisp.lift>1);
  assert.equal(gaitOf("rune_wisp").stride,0);
});

test("a preparação do golpe agacha, recua e acende o aviso",()=>{
  const start=actorPose({seed:0,charge:.1,aimX:1,aimY:0,side:1},0,biped);
  const late=actorPose({seed:0,charge:.95,aimX:1,aimY:0,side:1},0,biped);
  assert.ok(late.sy<start.sy,"agacha mais perto de soltar");
  assert.equal(start.warn,0,"o aviso não acende no começo");
  assert.ok(late.warn>.8,"o aviso fica forte no fim");
  assert.ok(late.dx<0,"o tronco recua antes do golpe");
  const lunge=actorPose({seed:0,lunge:.5,aimX:1,aimY:0,side:1},0,biped);
  assert.ok(lunge.dx>3,"o golpe avança na direção do alvo");
});

test("na morte o corpo tomba ou se desfaz e some",()=>{
  const fall=actorPose({seed:0,side:1,death:.5},0,biped);
  assert.ok(fall.tilt>1,"tomba de lado");
  assert.equal(actorPose({seed:0,side:1,death:1},0,biped).alpha,0);
  const dissolve=actorPose({seed:0,death:.5,dissolve:true},0,gaitOf("rune_shard"));
  assert.ok(dissolve.alpha<1 && dissolve.sy<1 && dissolve.lift>0);
  assert.ok(actorPose({seed:0,death:1,dissolve:true},0,biped).alpha<=0);
});

test("o rastreador guarda passada, golpe solto e os corpos que caíram",()=>{
  const motion=new MotionTracker();
  const hero={x:40,y:0};
  motion.frame("village",0);
  motion.track("e:a",{x:0,y:0,kind:"bandit",windup:.5,toward:hero});
  motion.settle();
  let state;
  for (let i=1;i<=30;i++) {
    motion.frame("village",i/60);
    state=motion.track("e:a",{x:0,y:0,kind:"bandit",windup:Math.max(0,.5-i/60),toward:hero});
    motion.settle();
    if (i===20) assert.ok(state.charge>.6,"a preparação avança");
  }
  assert.ok(state.lunge>0,"a preparação sem interrupção solta o golpe");
  assert.ok(state.aimX>.9,"o golpe aponta para o herói");

  // Interrupted by a hit: no lunge, but a recoil.
  motion.frame("village",1);
  motion.track("e:b",{x:10,y:0,kind:"wolf",windup:.2,toward:hero});
  motion.frame("village",1+1/60);
  const hit=motion.track("e:b",{x:10,y:0,kind:"wolf",windup:0,hit:1,toward:hero});
  assert.equal(hit.lunge,0);
  assert.ok(hit.recoil>0);

  // Walking advances the stride.
  motion.frame("village",2);
  motion.track("r:otto",{x:0,y:50,kind:"resident"});
  for (let i=1;i<=10;i++) {motion.frame("village",2+i/60);state=motion.track("r:otto",{x:i,y:50,kind:"resident"});}
  assert.ok(state.move>.5 && state.stride>0);

  // The wolf leaves the view: it falls; the resident who leaves only goes away.
  motion.frame("village",3);
  motion.track("e:a",{x:0,y:0,kind:"bandit"});
  motion.settle(id=>id.startsWith("e:"));
  assert.deepEqual(motion.fallen.map(f=>f.id).sort(),["e:b"]);
  assert.equal(motion.fallen[0].dissolve,false,"o lobo tomba");
  for (let t=3;t<3+deathTime+.1;t+=1/30) motion.frame("village",t);
  assert.equal(motion.fallen.length,0,"o corpo some depois da animação");
  motion.frame("crypt",4);
  assert.equal(motion.bodies.size,0,"trocar de região esvazia a memória");
});

test("entrar num lugar novo abre de um fade curto",async()=>{
  const host=await createNodeGame({width:320,height:180});
  try {
    const {game,session}=host;
    session.lab.visit("village");
    game.advance(1/60);
    session.lab.visit("city");
    game.advance(1/60);
    assert.ok(game.arrival>.2,"a troca de região começa escura");
    for (let i=0;i<30;i++) game.advance(1/60);
    assert.equal(game.arrival,0);
  } finally {host.game.dispose();}
});

test("lobo e cão de lado: sprite de perfil e virada sem tremer na diagonal",()=>{
  for (const name of ["wolf-side","hound-side"])
    assert.ok(existsSync(new URL(`../assets/new-world/actor/${name}.png`,import.meta.url)),name);
  assert.equal(facingToward(undefined,5,1),"right");
  assert.equal(facingToward(undefined,1,-5),"up");
  // Na diagonal, quem anda de lado continua de lado até o outro eixo passar de 1,3x.
  assert.equal(facingToward("right",1,1.2),"right");
  assert.equal(facingToward("right",1,1.4),"down");
  assert.equal(facingToward("down",1.2,1),"down");
  assert.equal(facingToward("down",-1.4,1),"left");
});
