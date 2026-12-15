import test from "node:test";
import assert from "node:assert/strict";
import { MotionTracker, actorPose, gaitOf } from "../game/actor-motion.js";

function enemy(kind) {
  const motion=new MotionTracker();
  return (time,fields={})=>{
    motion.frame("crypt",time);
    const state=motion.track("e:test",{x:0,y:0,kind,toward:{x:50,y:0},...fields});
    return {...state,pose:actorPose(state,time,gaitOf(kind))};
  };
}

test("na cripta, conjuração recua, mergulho avança e golpe pesado desce",()=>{
  for (const kind of ["sentry","rune_wisp","rune_shard","hound","captain","guardian","husk"]) {
    const frame=enemy(kind);
    frame(0,{windup:.5});
    const ready=frame(.48,{windup:.02}).pose;
    const impact=frame(.51,{windup:-.01}).pose;
    assert.ok(ready.warn>.9,kind);
    if (kind==="sentry" || kind==="rune_wisp") {
      assert.ok(ready.lift>=4 && impact.dx<-3,kind);
    } else if (kind==="rune_shard" || kind==="hound") {
      assert.ok(ready.sy<.9 && impact.dx>4,kind);
    } else {
      assert.ok(ready.tilt<-.1 && impact.tilt>.1 && impact.sy<ready.sy,kind);
    }
    for (let i=1;i<=5;i++) frame(.51+i*.09,{windup:-.01});
    assert.equal(frame(1).attack,undefined);
  }
});

test("a investida mantém a direção anunciada mesmo depois da esquiva",()=>{
  const frame=enemy("captain");
  const ready=frame(0,{technique:{shape:"lane",time:.04,duration:.82,dx:-1,dy:0}});
  assert.ok(ready.pose.dx>4 && ready.pose.sy<.9);
  const impact=frame(.04,{x:-48});
  assert.ok(impact.pose.dx<-3 && impact.side===-1);
  assert.deepEqual(frame(.04,{x:-48}),impact,"pausa congela o impacto");
  assert.ok(frame(.12,{x:-48}).pose.dx>impact.pose.dx);
});

test("a onda sobe e desce no centro, mas uma quebra de postura cancela o impacto",()=>{
  for (const broken of [0,.8]) {
    const frame=enemy("guardian");
    const ready=frame(0,{technique:{shape:"circle",time:.03,duration:.72}});
    assert.ok(ready.pose.lift>6);
    const impact=frame(.03,{broken});
    assert.equal(impact.pose.dx,0);
    assert.equal(impact.pose.lift,0);
    if (broken) assert.equal(impact.lunge,0);
    else assert.ok(impact.pose.sy<.85);
  }
});

test("as duas runas têm impactos próprios e respeitam cada ponto marcado",()=>{
  const frame=enemy("guardian");
  const rune=(time,x,duration=.84)=>({technique:{shape:"rune",time,duration,x,y:0}});
  frame(0,rune(.02,-50,.95));
  assert.ok(frame(.02,rune(.84,50)).pose.dx<-2);
  for (let i=1;i<=8;i++) frame(.02+i*.1,rune(.84-i*.1,50));
  assert.ok(frame(.86).pose.dx>2);
});
