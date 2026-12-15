import { districts } from "./districts.js";

// Full district coordinates before camera zoom. Each facade stands on an
// existing solid lot. The road in front stays free for residents and players.
const streets={
  city:[
    ["guild",441,232,120],["cottage",907,233,90],
    // The two trades on the market side of the square.
    ["marketHouse",321,421,114],["healer",431,421,105],
    ["bakery",726,417,119],
    // Southern housing and the warehouse by Rikard's loading yard.
    ["residence",410,539,109],["warehouse",901,540,133],
    ["barrels",958,540,23],["crate",847,540,16],
    ["flowers",477,529,30],["flowers",675,529,30],
    ["flowers",477,420,26]
  ],
  village:[
    // Working yards. Keep the opening of the inn and the well approach clear.
    ["barrels",690,536,16],["haystack",616,529,35],
    ["crate",694,375,14],["flowers",191,413,25],["flowers",87,404,22],
    ["barrels",875,543,17],
    ["crate",421,191,14],["barrels",433,194,15],
    ["cityNotice",487,282,22],["cottage",321,529,121],
    ["barrels",282,529,17],["flowers",356,531,28],["flowers",442,577,29],
    ["haystack",1104,569,32],["crate",1199,336,14]
  ]
};

export const districtProps=Object.fromEntries(Object.entries(streets).map(([zone,rows])=>{
  const [width,height]=districts[zone].size;
  return [zone,rows.map(([sprite,x,y,w])=>({sprite,x:x-width/2,y:y-height/2,w}))];
}));

// Trees along the back lots, using canopy tiles from the village forest.
// The overlapping crowns end behind the eaves, never across the avenue.
const groves={city:[
  [408,136,31],[451,131,37],[466,181,42],[496,206,19],[483,126,30],[491,108,15],
  [786,92,29],[820,97,33],[842,113,18],[863,139,21],[899,151,29],[933,149,23],
  [305,341,35],[341,340,33],[353,331,19],[373,348,33],[410,344,37],[451,347,35],
  [692,344,28],[730,348,32],[759,339,22],
  [382,466,34],[418,464,40],[451,465,31],
  [863,465,32],[900,465,36],[943,463,36]
],village:[[296,458,31],[321,454,24],[340,458,28],[364,456,27]]};
const crown=(x,y,r)=>Array.from({length:36},(_,i)=>{
  const a=i*Math.PI/18,d=r*(1+.06*Math.cos(9*a)+.045*Math.sin(5*a));
  return [x+Math.cos(a)*d,y+Math.sin(a)*d];
});
const foliage=Object.fromEntries(Object.entries(groves).map(([zone,trees])=>[zone,trees.map(([x,y,r],i)=>({
  x:x-r-3,y:y-r-3,w:2*r+6,u:652+(i*23)%67,v:3+i%5,edge:crown(x,y,r)
}))]));

export function drawDistrict(ctx,zone,art,village,ground,camera,prepare=image=>image) {
  if (!districtProps[zone]) return;
  const [width,height]=districts[zone].size;
  ctx.save();
  const visible=(x,y,w)=>!camera || Math.abs(camera.x-x)<camera.viewW/2+w && Math.abs(camera.y-y)<camera.viewH/2+w;
  if (village) {
    ctx.save();ctx.translate(-width/2,-height/2);
    const k=village.width/districts.village.size[0];
    for (const {x,y,w,u,v,edge} of foliage[zone]) {
      if (!visible(x+w/2-width/2,y+w/2-height/2,w)) continue;
      ctx.save();ctx.beginPath();ctx.moveTo(...edge[0]);
      for(const [px,py] of edge) ctx.lineTo(px,py);
      ctx.closePath();ctx.clip();
      ctx.drawImage(village,u*k,v*k,71*k,71*k,x,y,w,w);
      const shade=ctx.createLinearGradient(0,y,0,y+w);
      shade.addColorStop(0,"rgba(93,90,10,.08)");shade.addColorStop(1,"rgba(20,26,13,.52)");
      ctx.fillStyle=shade;ctx.fillRect(x,y,w,w);
      ctx.restore();
    }
    ctx.restore();
  }
  for (const {sprite,x,y,w} of districtProps[zone]) {
    if (!visible(x,y,w*1.25)) continue;
    const image=art.get("prop/"+sprite);
    if (!image) continue;
    const h=Math.round(w*image.height/image.width);
    ctx.fillStyle="rgba(28,22,15,.32)";
    ctx.beginPath();ctx.ellipse(x,y-1,w*.47,Math.min(6,h*.16),0,0,Math.PI*2);ctx.fill();
    ctx.drawImage(prepare(image,w,h),Math.round(x-w/2),Math.round(y-h),w,h);
  }
  // Match the iron lamp across the avenue. Its twin is on the guild's corner.
  if (zone==="city" && ground) {
    ctx.save();ctx.translate(-width/2,-height/2);ctx.scale(districts.city.scale,districts.city.scale);
    ctx.beginPath();
    ctx.moveTo(836,313);
    for (const [x,y] of [[847,322],[844,341],[839,345],[841,361],[846,372],[842,377],[830,377],[825,372],[831,361],[832,345],[827,341],[824,321]])
      ctx.lineTo(x,y);
    ctx.closePath();ctx.clip();
    ctx.drawImage(ground,1073,310,26,70,823,310,26,70);
    ctx.restore();
  }
  ctx.restore();
}
