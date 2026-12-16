import test from "node:test";
import assert from "node:assert/strict";
import { drawOutdoorAtmosphere } from "../game/atmosphere.js";
import { drawAmbientBack } from "../game/ambient-life.js";

test("fumaça e névoa mudam gradualmente nos dois crepúsculos",()=>{
  function colors(hour) {
    const environment={hour,seconds:12,outdoors:true,mist:1};
    const colors=[];
    const ctx={save(){},restore(){},fillRect(){},createLinearGradient:()=>({addColorStop(){}}),
      set fillStyle(value){if (typeof value==="string") colors.push(value);}};
    drawAmbientBack(ctx,{zone:"oficina",scenery:{objetos:[{peca:"cottage",x:0,y:0}]},environment});
    const smoke=colors[0];
    drawOutdoorAtmosphere(ctx,environment,null,320,180);
    return [smoke,colors.at(-1)].flatMap(c=>c.match(/\d+/g).slice(0,3).map(Number));
  }
  assert.deepEqual(colors(12),[212,209,203,210,224,213]);
  assert.deepEqual(colors(23),[128,132,146,170,193,213]);
  for (const hour of [5.8,20.3]) {
    const before=colors(hour-.001),after=colors(hour+.001);
    assert.ok(before.every((v,i)=>Math.abs(v-after[i])<=1));
  }
});

test("fogos independentes, luz estável ao mover a câmera ou reduzir efeitos",()=>{
  function lights(x,seconds,effects=true) {
    const values=[];
    const ctx={globalAlpha:1,save(){},restore(){},fillRect(){}};
    const surfaces={draw(target){values.push(target.globalAlpha);}};
    drawOutdoorAtmosphere(ctx,{outdoors:true,hour:23,seconds},{x,y:0,viewW:320,viewH:180},
      800,600,effects,[{kind:"fire",x:-60,y:0},{kind:"fire",x:60,y:0},{kind:"lamp",x:0,y:0}],{surfaces});
    return values;
  }
  const a=lights(0,12),b=lights(0,13);
  assert.equal(a.length,3);
  assert.notEqual(a[0],a[1]);
  assert.notEqual(a[0],b[0]);
  assert.equal(a[2],b[2]);
  assert.deepEqual(a,lights(32,12));
  assert.deepEqual(lights(0,12,false),lights(0,13,false));
});
