import test from "node:test";
import assert from "node:assert/strict";
import {createCanvas} from "@napi-rs/canvas";
import {drawAim,drawOrb} from "../game/crypt-effects.js";
import {projectileAngles} from "../game/combat.js";

function painted(ctx,x,y) {
  return ctx.getImageData(Math.round(x)-1,Math.round(y)-1,3,3).data.some((v,i)=>i%4===3 && v>0);
}

test("A mira acompanha o leque real e respeita o alcance da esfera",()=>{
  for (const id of ["crypt-sentry","crypt-wisp"]) {
    const ctx=createCanvas(128,220).getContext("2d");
    drawAim(ctx,{id,x:64,y:10},{x:64,y:100},1);
    for (const angle of projectileAngles("crypt-sentry")) {
      const onRay=r=>painted(ctx,64-r*Math.sin(angle),10+r*Math.cos(angle));
      assert.equal(onRay(123),projectileAngles(id).includes(angle));
      assert.equal(onRay(192),false);
    }
    assert.deepEqual(ctx.getLineDash(),[]);
    assert.equal(ctx.lineWidth,1);
  }
});

test("O anel fecha durante a carga e dá lugar à cauda oposta ao movimento",()=>{
  function render(charge,vx=0) {
    const ctx=createCanvas(64,64).getContext("2d");
    drawOrb(ctx,Object.freeze({x:32,y:32,vx,vy:0,friendly:vx<0}),0,charge);
    return ctx;
  }
  const early=render(0),late=render(.5);
  assert.ok(painted(early,49,32));
  assert.ok(!painted(late,49,32));
  assert.ok(painted(late,44,32));
  for (const sign of [-1,1]) {
    const flying=render(1,sign*125);
    assert.ok(painted(flying,32-sign*19,32));
    assert.ok(!painted(flying,32+sign*19,32));
    assert.ok(!painted(flying,32,44));
  }
});
