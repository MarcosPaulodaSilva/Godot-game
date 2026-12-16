import { drawFacades } from "./facades.js";
import { districts } from "./districts.js";

// Keep the painted houses visible. Only add small objects on existing solid ground.
const streets={
  city:[
    ["barrels",958,540,23],["barrels",404,233,28],
    ["flowers",477,420,26],["flowers",675,420,23]
  ],
  village:[
    // Working yards. Keep the opening of the inn and the well approach clear.
    ["barrels",690,536,16],["haystack",616,529,35],
    ["crate",694,375,14],["flowers",191,413,25],["flowers",87,404,22],
    ["barrels",875,543,17],
    ["crate",421,191,14],["barrels",433,194,15],
    ["cityNotice",487,282,22],
    ["flowers",442,577,29],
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
  [797,85,26],[826,88,30],[839,113,17],[371,328,13],[414,334,20],
  [412,356,28],[448,354,27],
  [380,478,31],[418,474,36],[450,481,25],[404,504,35]
]};

// The south-west roof ends halfway down the wall. Reuse a whole house from
// the west market, facing the other way. Both lots share the same ground scale.
const houseOutline=[[272,359],[304,309],[326,320],[345,331],[343,317],[356,317],
  [356,341],[377,377],[371,378],[371,411],[355,414],[333,420],[307,419],[281,405],[280,366]];
function drawSouthHouse(ctx,city) {
  ctx.save();
  ctx.translate(739,119);ctx.scale(-1,1);
  ctx.beginPath();ctx.moveTo(...houseOutline[0]);
  for (const p of houseOutline.slice(1)) ctx.lineTo(...p);
  ctx.closePath();ctx.clip();
  const [width,height]=districts.city.size;
  ctx.drawImage(city,0,0,width,height);
  // This side faces the rampart. Continue the window bay instead of a blocked entrance.
  const sx=city.width/width,sy=city.height/height;
  ctx.drawImage(city,343*sx,386*sy,23*sx,28*sy,317,386,24,29);
  ctx.restore();
}
// Bring the recessed thatched shop up to the market building line.
function drawMarketShop(ctx,city) {
  ctx.save();
  ctx.translate(430,420);ctx.scale(1.21,1.21);ctx.translate(-430,-397);
  ctx.beginPath();ctx.moveTo(391,364);
  for (const [x,y] of [[403,337],[402,323],[417,322],[417,333],[452,322],[468,364],
    [464,367],[464,396],[409,397],[395,384]]) ctx.lineTo(x,y);
  ctx.closePath();ctx.clip();
  ctx.drawImage(city,0,0,...districts.city.size);
  ctx.restore();
}
const crown=(x,y,r)=>Array.from({length:36},(_,i)=>{
  const a=i*Math.PI/18,d=r*(1+.06*Math.cos(9*a)+.045*Math.sin(5*a));
  return [x+Math.cos(a)*d,y+Math.sin(a)*d];
});
const foliage=Object.fromEntries(Object.entries(groves).map(([zone,trees])=>[zone,trees.map(([x,y,r],i)=>({
  x:x-r-3,y:y-r-3,w:2*r+6,u:652+(i*23)%67,v:3+i%5,edge:crown(x,y,r)
}))]));

// Estandartes fixados nas faces verticais das duas torres do portão sul.
// A lua de metal e a estrela são desenhadas sobre as dobras do tecido.
function gateStandard(ctx,x,y) {
  const rect=(color,a,b,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x+a,y+b,w,h);};
  const ink="#291e20",brass="#ad7236",gold="#d7a659",glint="#f2d388";
  rect("rgba(26,14,18,.42)",-9,3,23,38);
  rect("rgba(26,14,18,.35)",-13,2,31,4);
  for (const a of [-14,12]) {
    rect(ink,a-1,-4,5,8);rect("#75624e",a,-3,3,5);rect(gold,a+1,-3,1,1);
  }
  rect(ink,-17,-2,35,4);rect(brass,-16,-1,33,2);rect(gold,-16,-1,33,1);
  for (const a of [-17,17]) {
    rect(ink,a-1,-3,3,5);rect(gold,a-1,-2,3,3);rect(glint,a,-2,1,1);
  }
  const folds=["#102334","#163346","#294a50","#35585d","#294a50","#1d4151","#193649","#122c40","#163346","#204656","#255460"];
  for(let a=-11;a<=11;a++){
    const len=39-Math.floor(Math.abs(a)*.65);
    rect(ink,a,1,1,len+1);
    if(Math.abs(a)===11) continue;
    rect(folds[10-Math.abs(a)],a,2,1,len-2);
    rect(brass,a,len-1,1,1);rect(gold,a,len-2,1,1);
    if(Math.abs(a)===9) rect("#ca9349",a,3,1,len-4);
  }
  for(const a of [-8,-2,4]){
    rect("#102334",a,-2,5,6);rect("#38575b",a,-2,4,3);rect("#768779",a,-2,4,1);
  }
  rect(brass,-8,6,17,1);rect(gold,-7,6,8,1);
  for(let a=-7;a<=7;a++) {
    const b=Math.round(Math.sqrt(49-a*a));
    rect(brass,a,21+b,1,2);
    rect(gold,a,20+b,1,2);
    const tip=Math.abs(a)<=1?7-Math.abs(a)*4:Math.max(0,5-2*Math.abs(a));
    if(Math.abs(a)<=5)rect(a<=0?glint:gold,a,16-tip,1,2*tip+1);
  }
  rect(gold,-1,31,3,3);rect(glint,0,30,1,5);
}

export function drawDistrict(ctx,zone,art,village,ground,camera,prepare=image=>image) {
  if (!districtProps[zone]) return;
  const [width,height]=districts[zone].size;
  ctx.save();
  const visible=(x,y,w)=>!camera || Math.abs(camera.x-x)<camera.viewW/2+w && Math.abs(camera.y-y)<camera.viewH/2+w;
  if (village && foliage[zone]) {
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
    if (zone==="city" && ground) {
      const city=prepare(ground,width,height);
      drawMarketShop(ctx,city);
      drawSouthHouse(ctx,city);
    }
    ctx.restore();
  }
  ctx.save();
  ctx.translate(-width/2,-height/2);
  drawFacades(ctx,zone,(x,y,w)=>visible(x-width/2,y-height/2,w));
  ctx.restore();
  for (const {sprite,x,y,w} of districtProps[zone]) {
    if (!visible(x,y,w*1.25)) continue;
    const image=art.get("prop/"+sprite);
    if (!image) continue;
    const h=Math.round(w*image.height/image.width);
    ctx.fillStyle="rgba(28,22,15,.32)";
    ctx.beginPath();ctx.ellipse(x,y-1,w*.47,Math.min(6,h*.16),0,0,Math.PI*2);ctx.fill();
    ctx.drawImage(prepare(image,w,h),Math.round(x-w/2),Math.round(y-h),w,h);
  }
  // Toldos da feira. A corda acompanha a quina frontal de cada barraca.
  if (zone==="village") {
    const cloth=[["#883a32","#d8744f"],["#29505b","#58928a"],["#a86524","#efba59"]];
    for (const [x,y,w,rise,n] of [[-37,-61,34,12,0],[4,-46,28,14,1],[37,-30,17,15,2]]) {
      for (let i=0;i<=w;i++) {
        const top=y+Math.round(i*rise/w+1.7*Math.sin(Math.PI*i/w));
        ctx.fillStyle="#492d22";ctx.fillRect(x+i,top,1,2);
        ctx.fillStyle="#d2a769";ctx.fillRect(x+i,top,1,1);
        const j=i%8;
        if (j<1 || j>6 || i-j+6>w) continue;
        const [shade,shine]=cloth[(n+Math.floor(i/8))%3];
        const length=6-Math.floor(Math.abs(3.5-j)*1.6);
        ctx.fillStyle=shade;ctx.fillRect(x+i,top+1,1,length);
        ctx.fillStyle=shine;ctx.fillRect(x+i,top+1,1,j<=3?length-1:1);
      }
    }
  }
  if (zone==="city") {
    gateStandard(ctx,-77,254);
    gateStandard(ctx,75,254);
  }
  // Match the iron lamp across the avenue.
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
