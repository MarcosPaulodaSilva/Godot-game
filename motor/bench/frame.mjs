// Mede o custo de um quadro completo (simulação + desenho do mundo, HUD e painéis)
// num Canvas real (@napi-rs/canvas), em 960 x 540 com densidade 1, andando em quatro direções.
// Uso: npm --prefix motor run bench:frame [-- 600] [-- --sem-cache]
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { createMapRuntime } from "../game/runtime.js";

const frames=Number(process.argv.slice(2).find(arg=>/^\d+$/.test(arg))??600);
const surface=createCanvas(960,540);
const canvas=new EventTarget();
canvas.getContext=()=>surface.getContext("2d");
canvas.getBoundingClientRect=()=>({left:0,top:0,width:960,height:540});
const game=await createMapRuntime(canvas,{width:960,height:540,pixelRatio:1,title:false,
  slot:"laboratorio",loadImage:url=>loadImage(fileURLToPath(url)),
  createSurface:process.argv.includes("--sem-cache")?null:(w,h)=>createCanvas(w,h)});
const s=game.controls.session;
const round=n=>Math.round(n*100)/100;
const results=[];
for (const zone of ["village","city","hall","crypt"]) {
  if (zone==="crypt") s.beginExpedition();
  s.lab.visit(zone);
  game.advance(0);
  const keys=["KeyD","KeyS","KeyA","KeyW"];
  const times=[];
  for (let i=0;i<frames;i++) {
    if (i%60===0) {for (const k of keys) game.controls.key(k,false);game.controls.key(keys[(i/60)%4],true);}
    const t=performance.now();
    game.advance(1/60);
    times.push(performance.now()-t);
  }
  for (const k of keys) game.controls.key(k,false);
  const kept=times.slice(20).sort((a,b)=>a-b);
  const mean=kept.reduce((a,b)=>a+b,0)/kept.length;
  results.push({zone,meanMs:round(mean),p95Ms:round(kept[Math.floor(kept.length*.95)])});
}
console.log(JSON.stringify({node:process.version,frames,results},null,2));
game.dispose();
