// Mede o custo de um quadro completo (simulação + desenho do mundo, HUD e painéis)
// num Canvas real (@napi-rs/canvas), em 960 x 540 com densidade 1, andando em quatro direções.
// Uso: npm --prefix motor run bench:frame [-- 600] [-- --sem-cache]
import { performance } from "node:perf_hooks";
import { createNodeGame } from "../art-tools/node-host.mjs";

const frames=Number(process.argv.slice(2).find(arg=>/^\d+$/.test(arg))??600);
const {game}=await createNodeGame({cache:!process.argv.includes("--sem-cache")});
const s=game.controls.session;
const round=n=>Math.round(n*100)/100;
const results=[];
for (const zone of ["village","city","hall","crypt"]) {
  if (zone==="crypt") s.beginExpedition();
  s.lab.visit(zone);
  game.advance(0);
  const keys=["KeyD","KeyS","KeyA","KeyW"];
  const times=[],moving=[];
  let last=game.engine.camera.offset();
  for (let i=0;i<frames;i++) {
    if (i%60===0) {for (const k of keys) game.controls.key(k,false);game.controls.key(keys[(i/60)%4],true);}
    const t=performance.now();
    game.advance(1/60);
    const elapsed=performance.now()-t;
    times.push(elapsed);
    const now=game.engine.camera.offset();
    if (i>=20 && (now.x!==last.x || now.y!==last.y)) moving.push(elapsed);
    last=now;
  }
  for (const k of keys) game.controls.key(k,false);
  const kept=times.slice(20).sort((a,b)=>a-b);
  const mean=kept.reduce((a,b)=>a+b,0)/kept.length;
  moving.sort((a,b)=>a-b);
  results.push({zone,movingFrames:moving.length,movingMedianMs:moving.length?round(moving[Math.floor(moving.length/2)]):null,
    meanMs:round(mean),p95Ms:round(kept[Math.floor(kept.length*.95)]),
    p99Ms:round(kept[Math.floor(kept.length*.99)]),maxMs:round(kept.at(-1))});
}
console.log(JSON.stringify({node:process.version,frames,results},null,2));
game.dispose();
