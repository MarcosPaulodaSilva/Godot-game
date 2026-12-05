import { performance } from "node:perf_hooks";
import { buildCollision, regions } from "../game/regions.js";
import { route } from "../game/routes.js";
import { Session } from "../game/session.js";
import { createGameControls } from "../game/controls.js";

const median=values=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)];
const round=n=>Math.round(n*100)/100;
let seed=47691;
function random() {
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  return seed/4294967296;
}

function measure(label,prepare,run) {
  const values=[];
  let result;
  for (let i=0;i<4;i++) {
    const state=prepare(),start=performance.now();
    result=run(state);
    if (i) values.push(performance.now()-start);
  }
  return {label,ms:round(median(values)),result};
}

const points=Array.from({length:80000},()=>[random()*1100-550,random()*620-310,2+Math.floor(random()*9)]);
// Pairs of real sites of the village painting (walkable by construction), so the search
// keeps measuring full routes when the map art changes.
const sites=Object.values(regions.village.sites).map(([x,y])=>({x,y}));
const destinations=sites.flatMap((a,i)=>[[a,sites[(i+3)%sites.length]],[a,sites[(i+5)%sites.length]]]).slice(0,12);

const cases=[
  measure("80 mil consultas de colisão",()=>buildCollision("village"),col=>
    points.reduce((count,[x,y,r])=>count+Number(col.blocked(x,y,r)),0)),
  measure("96 buscas de rota em Grünwald",()=>buildCollision("village"),col=>{
    let steps=0;
    for (let i=0;i<8;i++) for (const [a,b] of destinations) steps+=route(col,a,b,6).length;
    if (!steps) throw new Error("Nenhuma rota encontrada: os pontos de teste não estão no mapa.");
    return steps;
  }),
  measure("2 minutos de simulação em Grünwald",()=>new Session(),s=>{
    for (let i=0;i<7200;i++) s.step(1/60);
    return {day:s.view().day,zone:s.zone,hp:s.player.hp};
  }),
  measure("2 mil leituras sem painel aberto",()=>createGameControls(),game=>{
    let blank=0;
    for (let i=0;i<2000;i++) if (game.view().page===null) blank++;
    return blank;
  }),
  measure("2 mil buscas de interação ao lado de Konrad",()=>{
    const s=new Session();
    Object.assign(s.player,{x:s.residents.konrad.x,y:s.residents.konrad.y});
    return s;
  },s=>{
    const find=s.nearestInteraction
      ?()=>s.nearestInteraction()
      :()=>s.view().targets.filter(target=>target.near).sort((a,b)=>
        Math.hypot(a.x-s.player.x,a.y-s.player.y)-Math.hypot(b.x-s.player.x,b.y-s.player.y))[0]?.id;
    let found=0;
    for (let i=0;i<2000;i++) if (find()==="konrad") found++;
    return found;
  })
];

console.log(JSON.stringify({node:process.version,cases},null,2));
