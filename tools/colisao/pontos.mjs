// Pontos de interação, rotina e inimigos em pixels da pintura, para a malha de revisão.
// Uso: node tools/colisao/pontos.mjs (antes de gerar_mascara.py).
import { regions } from "../../motor/game/regions.js";
import { districts, outdoorPassages, villageArrival, crossingSite } from "../../motor/game/data/districts.js";
import { nightSpawns, patrol } from "../../motor/game/night-watch.js";
import { writeFileSync } from "node:fs";
const toSrc=(zone,[x,y])=>{const s=zone==="village"?.75:.61;return [Math.round(x/s+836),Math.round(y/s+470.5)];};
const out={village:[],city:[]};
for (const zone of ["village","city"]) {
  const r=regions[zone];
  out[zone].push(["spawn",toSrc(zone,r.spawn)]);
  for (const [id,p] of Object.entries(r.sites)) out[zone].push(["site:"+id,toSrc(zone,p)]);
  for (const [id,d] of Object.entries(r.residents)) {
    for (const k of ["home","work","meet","shelter","rainMeet"]) if (d[k]) out[zone].push([id+":"+k,toSrc(zone,d[k])]);
    d.stops.forEach((s,i)=>out[zone].push([id+":stop"+i,toSrc(zone,s)]));
    (d.errands??[]).forEach((e,i)=>out[zone].push([id+":errand"+i,toSrc(zone,e.point)]));
  }
  for (const [id,,x,y] of r.enemies) out[zone].push(["enemy:"+id,toSrc(zone,[x,y])]);
}
for (const [id,,x,y] of nightSpawns) out.village.push(["night:"+id,toSrc("village",[x,y])]);
patrol.forEach(([x,y],i)=>out.village.push(["patrol"+i,toSrc("village",[x,y])]));
out.village.push(["arrival",toSrc("village",villageArrival)],["westArrival",toSrc("village",outdoorPassages.west.arrival)],["portalArrival",toSrc("village",outdoorPassages.portal.arrival)]);
out.city.push(["cityArrival",toSrc("city",outdoorPassages.city.arrival)],["hallArrival",toSrc("city",outdoorPassages.hall.arrival)]);
writeFileSync(new URL("./pontos.json",import.meta.url),JSON.stringify(out));
console.log(out.village.length,out.city.length);
