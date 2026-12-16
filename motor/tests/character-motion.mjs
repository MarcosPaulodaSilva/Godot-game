import test from "node:test";
import assert from "node:assert/strict";
import { MotionTracker, actorPose, heroPose, gaitOf } from "../game/actor-motion.js";

test("a corrida e o passo acompanham a distância, com os pés no ponto do jogador",()=>{
  for (const [animation,fps] of [["walk",9],["run",13]]) {
    const p={facing:"right",animation,elapsed:.5/fps};
    const plant=heroPose(p,0);
    assert.deepEqual(heroPose(p,7),plant);
    assert.equal(plant.dy,0);
    assert.equal(plant.dx,0);
    assert.ok(plant.sy<heroPose({...p,elapsed:1.5/fps},0).sy);
  }
});

test("a esquiva comprime o corpo no meio do impulso e a guarda firma os pés",()=>{
  const p={animation:"dodge",facing:"left"};
  const mid=heroPose({...p,dodge:.095},0);
  assert.ok(mid.tilt<0 && mid.sy<heroPose({...p,dodge:.19},0).sy);
  assert.equal(heroPose({...p,dodge:0},0).sy,1);
  assert.ok(heroPose({...p,animation:"block"},0).sy<1);
});

test("golpe pesado avança mais, arco recua e a recuperação elimina o deslocamento",()=>{
  const swing=(mode,time)=>heroPose({attack:{mode,time,recovery:.35,aim:{x:1,y:0}}},0);
  assert.ok(swing("greatsword",.15).dx<0);
  assert.ok(swing("greatsword",0).dx>swing("sword",0).dx);
  assert.ok(swing("bow",0).dx<0);
  assert.equal(swing("greatsword",-.35).dx,0);
});

test("o morador saúda uma vez, interrompe o gesto ao andar e não salta ao mudar de rota",()=>{
  const motion=new MotionTracker();
  function tick(t,x=0,selected=true) {
    motion.frame("village",t);
    return motion.track("r:otto",{kind:"resident",facing:"left",x,y:0,selected});
  }
  tick(0,0,false);
  tick(.08);
  tick(.16);
  const hello=tick(.24);
  assert.ok(hello.nod>.99);
  assert.ok(actorPose(hello,.24,gaitOf("resident")).tilt<0);
  assert.equal(tick(.32,2).nod,0);
  tick(.4,2,false);
  assert.equal(tick(.48,2).nod,0);
  const warp=tick(.5,95);
  assert.equal(warp.move,0);
  assert.equal(warp.stride,0);
});
