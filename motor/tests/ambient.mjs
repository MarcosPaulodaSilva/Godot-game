import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ambientSources, drawAmbientBack, drawAmbientFront, drawAmbientSky } from "../game/ambient-life.js";
import { paintedAmbient, pieceAmbient } from "../game/data/ambient.js";
import { cityAt, villageAt } from "../game/data/districts.js";
import { pieceById } from "../game/scenes.js";

// Contexto de desenho mínimo, sem arc nem gradientes (como os outros mocks dos testes).
function recorder() {
  const calls={rect:0,stroke:0,styles:new Set(),rects:[],paths:[]};
  let path=[];
  const ctx=new Proxy({},{
    get:(o,k)=>k in o?o[k]:k==="arc" || k==="createRadialGradient"?undefined
      :k==="fillRect"?(...args)=>{calls.rect++;calls.rects.push(args);}
      :k==="beginPath"?()=>{path=[];}
      :k==="moveTo" || k==="lineTo"?(x,y)=>{path.push([x,y]);}
      :k==="stroke"?()=>{calls.stroke++;calls.paths.push(path);}:()=>{},
    set:(o,k,v)=>{o[k]=v;if (k==="fillStyle") calls.styles.add(String(v));return true;}
  });
  return {ctx,calls};
}
const view=(hour,weather="limpo",scenery=null,zone="village")=>({zone,scenery,
  environment:{seconds:4321.5,hour,weather,outdoors:true}});

test("Grünwald tem fumaça, fogueiras, lago, córrego, canteiros e mata marcados",()=>{
  const s=ambientSources("village",null);
  for (const kind of ["smoke","sparks","lake","creek","flowers","fireflies"]) assert.ok(s[kind].length>0,kind);
  assert.deepEqual(s.smoke,paintedAmbient.village.smoke.map(([x,y])=>villageAt(x,y)));
  assert.ok(s.smoke.some(([x,y])=>x===302-627 && y===434-353),"casa ao sul da forja");
  assert.deepEqual(ambientSources("crypt",null).smoke,[],"a cripta fica de fora");
});

test("a fumaça de Vadronia sai das chaminés e a iluminação acompanha a avenida",()=>{
  const city=ambientSources("city",null);
  assert.deepEqual(city.smoke,paintedAmbient.city.smoke.map(([x,y])=>cityAt(x,y)));
  for (const [cx,cy] of [[406,329],[390,436]])
    assert.ok(city.smoke.some(([x,y])=>x===cx-576 && y===cy-324),"chaminé do mercado ou da muralha");
  assert.ok(city.sparks.length>=3);
  for (const [x,y] of city.moths)
    assert.ok(city.moths.some(([other,row])=>row===y && Math.abs(x+other)<=2));
});

test("peças do editor soltam fumaça na chaminé, faíscas no braseiro e atraem borboletas",()=>{
  const scene=({objetos:[{peca:"cottage",x:100,y:200},{peca:"cottage",x:300,y:200,espelhar:true},
      {peca:"brazier",x:0,y:0},{peca:"flowers",x:50,y:50},{peca:"lantern",x:-50,y:0}]});
  const s=ambientSources("oficina",scene);
  const w=pieceById.get("cottage").w,[fx]=pieceAmbient.cottage.smoke[0];
  assert.deepEqual(s.smoke[0],[Math.round(100+(fx-.5)*w),Math.round(200-w*pieceAmbient.cottage.ratio*(1-pieceAmbient.cottage.smoke[0][1]))]);
  assert.equal(s.smoke[1][0],Math.round(300-(fx-.5)*w),"espelhada, a chaminé troca de lado");
  assert.ok(s.smoke[0][1]<200-w*.7,"a fumaça sai do alto do telhado");
  assert.deepEqual(s.sparks,[[0,-20]]);
  assert.equal(s.flowers.length,1);
  assert.equal(s.moths.length,1);
  assert.equal(ambientSources("oficina",scene),s,"fontes ficam guardadas por cenário");
});

test("as chaminés marcadas usam o sprite de verdade: a peça existe e a proporção bate com o PNG",()=>{
  for (const [id,info] of Object.entries(pieceAmbient)) {
    assert.ok(pieceById.get(id),id);
    if (!info.ratio) continue;
    const png=readFileSync(new URL(`../assets/new-world/prop/${id}.png`,import.meta.url));
    const ratio=png.readUInt32BE(20)/png.readUInt32BE(16);
    assert.ok(Math.abs(ratio-info.ratio)<.01,`${id}: ${ratio} x ${info.ratio}`);
  }
});

test("borboletas só de dia e sem chuva; vaga-lumes e mariposas só à noite; desligar efeitos não desenha nada",()=>{
  const day=recorder();drawAmbientBack(day.ctx,view(11),null);
  assert.ok(day.calls.styles.has("#f2c84b") || day.calls.styles.has("#f4efe2"),"borboletas de dia");
  const rain=recorder();drawAmbientBack(rain.ctx,view(11,"chuva"),null);
  assert.ok(![...rain.calls.styles].some(c=>c.startsWith("#f")),"sem borboletas na chuva");
  const noon=recorder();drawAmbientFront(noon.ctx,view(12),null);
  assert.ok(![...noon.calls.styles].some(c=>c.startsWith("rgba(214,255,120")),"sem vaga-lumes de dia");
  const night=recorder();drawAmbientFront(night.ctx,view(23),null);
  assert.ok([...night.calls.styles].some(c=>c.startsWith("rgba(214,255,120")),"vaga-lumes à noite");
  const off=recorder();drawAmbientBack(off.ctx,view(11),null,false);drawAmbientFront(off.ctx,view(23),null,false);
  assert.equal(off.calls.rect+off.calls.stroke,0);
});

test("fora da câmera nada é desenhado",()=>{
  const far={x:5000,y:5000,viewW:640,viewH:360};
  const r=recorder();drawAmbientBack(r.ctx,view(11),far);drawAmbientFront(r.ctx,view(23),far);
  assert.equal(r.calls.rect+r.calls.stroke,0);
});

test("folhas e pássaros só em Grünwald; pássaros de dia e sem chuva",()=>{
  const cam={x:0,y:0,viewW:640,viewH:360};
  const at=(hour,weather,zone="village")=>{const r=recorder();drawAmbientSky(r.ctx,{zone,environment:{seconds:45*20+7,hour,weather}},cam);return r;};
  assert.ok(at(10,"limpo").calls.rect>0,"folhas de dia");
  assert.ok(at(10,"limpo").calls.stroke>0,"bando de pássaros cruzando");
  assert.equal(at(23,"limpo").calls.stroke,0,"sem pássaros à noite");
  assert.equal(at(10,"chuva").calls.rect+at(10,"chuva").calls.stroke,0,"chuva leva folhas e pássaros");
  assert.equal(at(10,"limpo","hall").calls.rect,0,"nada dentro do salão");
});


test("aves mantêm a posição no mapa quando a câmera anda ou muda de zoom",()=>{
  const scene=view(13);
  scene.environment.seconds=911;
  const cameraA={x:-48,y:-36,viewW:640,viewH:360};
  const cameraB={x:48,y:36,viewW:600,viewH:320};
  const frame=camera=>{
    const r=recorder();
    drawAmbientSky(r.ctx,scene,camera);
    return r.calls;
  };
  const a=frame(cameraA),b=frame(cameraB);
  assert.equal(a.paths.length,5);
  assert.deepEqual(a.paths,b.paths,"a câmera muda o recorte, as aves continuam nas mesmas coordenadas");
  const leaf=(call)=>call.rects.filter(([x,y,,h])=>h===2.4 && x>-240 && x<270 && y>-120 && y<130);
  assert.ok(leaf(a).length>0,"a interseção das duas câmeras contém folhas");
  assert.deepEqual(leaf(a),leaf(b));
  scene.environment.seconds+=2;
  const later=frame(cameraB);
  assert.equal(later.paths.length,5);
  assert.ok(later.paths[0][1][0]>a.paths[0][1][0]+90,"o bando voa com o passar do tempo");
  assert.equal(frame({x:5000,y:5000,viewW:640,viewH:360}).stroke,0);
});
