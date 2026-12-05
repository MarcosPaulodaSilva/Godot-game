// Builds one inventory icon per piece of equipment in assets/new-world/icon/items/.
// Weapons and shields are drawn here as vectors. Armour, rings and necklaces reuse the painted
// slot icons from inventory-icons.png and receive the material of each piece, so the five
// items of a family no longer share one picture. Run: npm --prefix motor run art:items
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createCanvas, loadImage, Path2D } from "@napi-rs/canvas";
import { catalog } from "../game/equipment.js";
import { itemLooks, materials } from "./item-looks.mjs";

const icons=new URL("../assets/new-world/icon/",import.meta.url);
const output=new URL("items/",icons);
await mkdir(output,{recursive:true});

const SS=4, UNIT=64, FINAL=48;           // vectors are drawn in a 64-unit box at 4x
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const rgb=([r,g,b],a=1)=>`rgba(${r|0},${g|0},${b|0},${a})`;
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function tone(name,t) {
  const stops=materials[name].map(hex);
  const x=Math.max(0,Math.min(1,t))*(stops.length-1), i=Math.min(stops.length-2,Math.floor(x));
  return mix(stops[i],stops[i+1],x-i);
}
const outline="rgba(24,17,14,1)";

// A part lit from the upper left: light edge, body tone, dark edge, then a dark outline.
function lit(ctx,path,material,{x0,x1,lo=.18,hi=.86,line=1.1}={}) {
  const g=ctx.createLinearGradient(x0,0,x1,0);
  g.addColorStop(0,rgb(tone(material,hi)));
  g.addColorStop(.45,rgb(tone(material,(hi+lo)/2+.08)));
  g.addColorStop(1,rgb(tone(material,lo)));
  ctx.fillStyle=g;ctx.fill(path);
  ctx.lineWidth=line;ctx.strokeStyle=outline;ctx.lineJoin="round";ctx.stroke(path);
}
function poly(points) {
  const p=new Path2D();
  points.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));
  p.closePath();return p;
}
function roundRect(x,y,w,h,r) {
  const p=new Path2D();
  p.moveTo(x+r,y);p.arcTo(x+w,y,x+w,y+h,r);p.arcTo(x+w,y+h,x,y+h,r);p.arcTo(x,y+h,x,y,r);p.arcTo(x,y,x+w,y,r);
  p.closePath();return p;
}
function circle(x,y,r) {const p=new Path2D();p.arc(x,y,r,0,Math.PI*2);return p;}

// Blade weapons are drawn upright (tip at negative y) and turned 45 degrees.
function blade(ctx,look) {
  const {length,width,guard,grip,curve=0,taper=.62}=look.shape;
  const tip=-length/2-4, base=tip+length, w=width/2;
  const bend=t=>curve*t*t;                     // sabres bend towards the tip
  const steps=8, left=[], right=[];
  for (let i=0;i<=steps;i++) {
    const t=i/steps, y=base+(tip-base)*t*taper;
    left.push([-w+bend(t*taper),y]);right.push([w+bend(t*taper),y]);
  }
  const point=[bend(1)+(curve?w*.6:0),tip];
  const shape=poly([...left,point,...right.reverse()]);
  lit(ctx,shape,look.blade,{x0:-w,x1:w,lo:.22,hi:.98});
  // Fuller, edge glint and, for rune steel, the glowing marks.
  ctx.strokeStyle=rgb(tone(look.blade,.25),.9);ctx.lineWidth=Math.max(.8,width*.16);
  ctx.beginPath();ctx.moveTo(bend(0),base-2);ctx.lineTo(bend(taper*.8),base+(tip-base)*taper*.8);ctx.stroke();
  ctx.strokeStyle=rgb(tone(look.blade,1),.75);ctx.lineWidth=.7;
  ctx.beginPath();ctx.moveTo(-w+.8,base-1);ctx.lineTo(-w+.8+bend(taper),base+(tip-base)*taper);ctx.stroke();
  if (look.runes) {
    ctx.fillStyle=rgb(tone(look.runes,1));
    for (let k=1;k<=4;k++) {
      const t=k/5*taper, y=base+(tip-base)*t;
      ctx.fillRect(bend(t)-.7,y-1.1,1.4,2.2);
    }
  }
  if (look.rust) {
    ctx.fillStyle=rgb(hex("#8a4a26"),.75);
    for (const [x,y,r] of [[-.8,base-8,1.2],[1,base-15,.9],[-.4,base-22,1]]) ctx.fill(circle(x,y,r));
  }
  // Guard, grip with wrapping and pommel.
  const gw=guard/2, gh=look.shape.guardHeight??3.2;
  const guardShape=look.shape.flare?poly([[-gw,base-1],[-gw+2,base+gh/2],[-gw,base+gh+1],[gw,base+gh+1],[gw-2,base+gh/2],[gw,base-1]])
    :roundRect(-gw,base,guard,gh,1.2);
  lit(ctx,guardShape,look.guard,{x0:-gw,x1:gw});
  const gripW=look.shape.gripWidth??3.4;
  const gripShape=roundRect(-gripW/2,base+gh,gripW,grip,.8);
  lit(ctx,gripShape,look.grip,{x0:-gripW/2,x1:gripW/2});
  ctx.strokeStyle=rgb(tone(look.grip,.12),.9);ctx.lineWidth=.6;
  for (let y=base+gh+2;y<base+gh+grip-1;y+=2.2) {ctx.beginPath();ctx.moveTo(-gripW/2,y);ctx.lineTo(gripW/2,y+1);ctx.stroke();}
  const pr=look.shape.pommel??2.8;
  const pommel=circle(0,base+gh+grip+pr*.8,pr);
  lit(ctx,pommel,look.pommel??look.guard,{x0:-pr,x1:pr});
  if (look.gem) {ctx.fillStyle=rgb(tone(look.gem,.85));ctx.fill(circle(-.4,base+gh+grip+pr*.6,pr*.45));}
}

function bow(ctx,look) {
  const {height,depth,recurve=0}=look.shape, top=-height/2, bottom=height/2;
  const limb=new Path2D();
  limb.moveTo(recurve,top);
  limb.bezierCurveTo(-depth,top+height*.18,-depth,bottom-height*.18,recurve,bottom);
  // String first, so the limb covers its ends.
  ctx.strokeStyle=rgb(hex(look.string??"#e9e1c8"));ctx.lineWidth=.8;
  ctx.beginPath();ctx.moveTo(recurve+.4,top+1);ctx.lineTo(recurve+.4,bottom-1);ctx.stroke();
  ctx.lineCap="round";
  ctx.strokeStyle=outline;ctx.lineWidth=look.shape.thickness+2;ctx.stroke(limb);
  ctx.strokeStyle=rgb(tone(look.wood,.42));ctx.lineWidth=look.shape.thickness;ctx.stroke(limb);
  ctx.save();ctx.translate(-.9,0);
  ctx.strokeStyle=rgb(tone(look.wood,.88),.9);ctx.lineWidth=look.shape.thickness*.35;ctx.stroke(limb);
  ctx.restore();
  // Tips and grip wrap.
  for (const y of [top,bottom]) lit(ctx,circle(recurve,y,1.9),look.tips??look.wood,{x0:recurve-2,x1:recurve+2});
  const gx=-depth*.75;
  lit(ctx,roundRect(gx-2.6,-5,5.2,10,1.2),look.grip,{x0:gx-2.6,x1:gx+2.6});
  ctx.strokeStyle=rgb(tone(look.grip,.12));ctx.lineWidth=.6;
  for (let y=-3.5;y<5;y+=2.2) {ctx.beginPath();ctx.moveTo(gx-2.6,y);ctx.lineTo(gx+2.6,y+.8);ctx.stroke();}
  // An arrow nocked for the epic and legendary bows makes them read as stronger at a glance.
  if (look.arrow) {
    ctx.strokeStyle=rgb(tone(look.arrow,.55));ctx.lineWidth=1.2;
    ctx.beginPath();ctx.moveTo(recurve+.4,0);ctx.lineTo(gx-9,0);ctx.stroke();
    lit(ctx,poly([[gx-13,0],[gx-9,-2],[gx-9,2]]),"iron",{x0:gx-13,x1:gx-9});
  }
}

function planks(ctx,clip,material,count,x0,x1) {
  ctx.save();ctx.clip(clip);
  const w=(x1-x0)/count;
  for (let i=0;i<count;i++) {
    ctx.fillStyle=rgb(tone(material,.42+(i%2)*.12+(i===0?.18:0)));
    ctx.fillRect(x0+i*w,-40,w,80);
    ctx.fillStyle=rgb(tone(material,.15),.8);ctx.fillRect(x0+(i+1)*w-.6,-40,.8,80);
  }
  ctx.restore();
}

function shield(ctx,look) {
  const kind=look.shape.kind;
  if (kind==="round" || kind==="buckler") {
    const r=kind==="round"?26:22;
    const face=circle(0,0,r);
    if (look.face==="planks") planks(ctx,face,look.wood,5,-r,r);
    else lit(ctx,face,look.wood,{x0:-r,x1:r});
    if (kind==="buckler") {
      ctx.strokeStyle=rgb(tone(look.rim,.55));ctx.lineWidth=1.6;ctx.stroke(circle(0,0,r*.62));
      ctx.fillStyle=rgb(tone(look.rim,.85));
      for (let a=0;a<8;a++) ctx.fill(circle(Math.cos(a*Math.PI/4)*r*.8,Math.sin(a*Math.PI/4)*r*.8,1.4));
    }
    ctx.lineWidth=4.4;ctx.strokeStyle=outline;ctx.stroke(circle(0,0,r));
    ctx.lineWidth=3;ctx.strokeStyle=rgb(tone(look.rim,.6));ctx.stroke(circle(0,0,r-.3));
    ctx.lineWidth=.9;ctx.strokeStyle=rgb(tone(look.rim,.95),.8);ctx.beginPath();ctx.arc(0,0,r-.6,Math.PI*1.05,Math.PI*1.6);ctx.stroke();
    lit(ctx,circle(0,0,kind==="round"?7:6),look.boss??look.rim,{x0:-7,x1:7});
    ctx.fillStyle=rgb(tone(look.boss??look.rim,1),.85);ctx.fill(circle(-2,-2,1.6));
    return;
  }
  const outlinePath=kind==="tower"?roundRect(-19,-28,38,56,5):
    poly([[-23,-26],[23,-26],[23,-6],[18,10],[8,22],[0,28],[-8,22],[-18,10],[-23,-6]]);
  if (look.face==="planks") planks(ctx,outlinePath,look.wood,4,-19,19);
  else lit(ctx,outlinePath,look.wood,{x0:-23,x1:23,lo:.25,hi:.8});
  if (kind==="tower") {
    ctx.save();ctx.clip(outlinePath);
    for (const y of [-15,13]) lit(ctx,roundRect(-20,y,40,4.2,1),look.rim,{x0:-20,x1:20});
    ctx.restore();
  }
  if (look.emblem==="chevron") {
    ctx.save();ctx.clip(outlinePath);
    lit(ctx,poly([[-24,6],[0,-10],[24,6],[24,14],[0,-2],[-24,14]]),look.emblemColor,{x0:-24,x1:24});
    ctx.restore();
  }
  if (look.emblem==="rune") {
    ctx.strokeStyle=rgb(tone(look.emblemColor,1));ctx.lineWidth=2;ctx.lineCap="round";
    ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(0,12);ctx.moveTo(-7,-6);ctx.lineTo(0,1);ctx.lineTo(7,-6);ctx.stroke();
  }
  ctx.lineWidth=4.4;ctx.strokeStyle=outline;ctx.stroke(outlinePath);
  ctx.lineWidth=2.8;ctx.strokeStyle=rgb(tone(look.rim,.62));ctx.stroke(outlinePath);
  if (look.boss) lit(ctx,circle(0,kind==="tower"?0:-6,5),look.boss,{x0:-5,x1:5});
}

// Material recolour for painted icons: luminance picks the tone on the material ramp.
// Saturated teal pixels (gems) keep their colour unless the look names a gem material.
async function paint(look,id) {
  const image=await loadImage(fileURLToPath(new URL(look.base+".png",icons)));
  const c=createCanvas(image.width,image.height),ctx=c.getContext("2d");
  ctx.drawImage(image,0,0);
  const data=ctx.getImageData(0,0,c.width,c.height),px=data.data;
  for (let i=0;i<px.length;i+=4) {
    if (!px[i+3]) continue;
    const [r,g,b]=[px[i],px[i+1],px[i+2]];
    const max=Math.max(r,g,b),min=Math.min(r,g,b),sat=max?(max-min)/max:0;
    let hue=0;
    if (max!==min) hue=max===r?((g-b)/(max-min)+6)%6:max===g?(b-r)/(max-min)+2:(r-g)/(max-min)+4;
    const gem=sat>.35 && hue>2.6 && hue<3.9;
    const material=gem?look.gem:look.material;
    if (!material) continue;
    const lum=(.3*r+.59*g+.11*b)/255;
    const target=tone(material,Math.pow(lum,look.gamma??.9)*1.08);
    const k=gem?1:look.strength??.86;
    [px[i],px[i+1],px[i+2]]=mix([r,g,b],target,k).map(Math.round);
  }
  ctx.putImageData(data,0,0);
  return c;
}

// A hooded cowl seen from the front: a peaked outer cloth, a shaded opening and a short cape.
function hood(ctx,look) {
  const outer=new Path2D();
  outer.moveTo(0,-27);outer.bezierCurveTo(14,-26,22,-12,21,4);outer.lineTo(26,22);
  outer.bezierCurveTo(10,27,-10,27,-26,22);outer.lineTo(-21,4);outer.bezierCurveTo(-22,-12,-14,-26,0,-27);
  outer.closePath();
  lit(ctx,outer,look.material,{x0:-26,x1:26,lo:.15,hi:.8,line:1.4});
  const opening=new Path2D();
  opening.moveTo(0,-15);opening.bezierCurveTo(10,-14,13,-3,12,8);opening.bezierCurveTo(6,13,-6,13,-12,8);
  opening.bezierCurveTo(-13,-3,-10,-14,0,-15);opening.closePath();
  const shade=ctx.createLinearGradient(0,-15,0,13);
  shade.addColorStop(0,"#07090a");shade.addColorStop(1,rgb(tone(look.material,.12)));
  ctx.fillStyle=shade;ctx.fill(opening);
  ctx.lineWidth=1;ctx.strokeStyle=outline;ctx.stroke(opening);
  ctx.strokeStyle=rgb(tone(look.material,.95),.7);ctx.lineWidth=1.2;
  ctx.beginPath();ctx.moveTo(-7,-21);ctx.quadraticCurveTo(-15,-8,-15,6);ctx.stroke();
  ctx.strokeStyle=rgb(tone(look.material,.2));ctx.beginPath();ctx.moveTo(-18,19);ctx.lineTo(18,19);ctx.stroke();
}

function vector(look) {
  const c=createCanvas(UNIT*SS,UNIT*SS),ctx=c.getContext("2d");
  ctx.scale(SS,SS);ctx.translate(UNIT/2,UNIT/2);
  if (look.draw!=="shield" && look.draw!=="hood") ctx.rotate(look.mirror?-Math.PI/4:Math.PI/4);
  ({blade,bow,shield,hood})[look.draw](ctx,look);
  return c;
}

// Epic and legendary pieces get a soft halo in the rarity colour, drawn behind the item.
// Blades share one scale, so a claymore fills the tile and a dagger does not; the icon is
// then centred on a 48 px square. Everything else is fitted to 48 px on its longest side.
function finish(source,id,rarity,fixed=null) {
  const halo={epic:"rgba(196,160,230,.55)",legendary:"rgba(240,196,132,.6)"}[rarity];
  const big=source.width>FINAL*2;
  const pad=halo?(big?24:6):0;
  const c=createCanvas(source.width+pad*2,source.height+pad*2),ctx=c.getContext("2d");
  if (halo) {ctx.shadowColor=halo;ctx.shadowBlur=big?28:6;}
  ctx.drawImage(source,pad,pad);
  ctx.shadowBlur=0;ctx.drawImage(source,pad,pad);
  // Trim and fit the longest side to 48 pixels, like the painted atlas.
  const px=ctx.getImageData(0,0,c.width,c.height).data;
  let x0=c.width,y0=c.height,x1=0,y1=0;
  for (let y=0;y<c.height;y++) for (let x=0;x<c.width;x++) if (px[(y*c.width+x)*4+3]>8) {
    x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
  }
  if (x1<=x0) throw new Error("Ícone vazio: "+id);
  const sw=x1-x0+1,sh=y1-y0+1,scale=fixed?Math.min(fixed,FINAL/Math.max(sw,sh)):FINAL/Math.max(sw,sh);
  const dw=Math.max(1,Math.round(sw*scale)),dh=Math.max(1,Math.round(sh*scale));
  const out=createCanvas(fixed?FINAL:dw,fixed?FINAL:dh);
  const octx=out.getContext("2d");
  octx.imageSmoothingQuality="high";
  octx.drawImage(c,x0,y0,sw,sh,fixed?Math.round((FINAL-dw)/2):0,fixed?Math.round((FINAL-dh)/2):0,dw,dh);
  return out;
}

const contentSide=canvas=>{
  const px=canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data;
  let x0=canvas.width,y0=canvas.height,x1=0,y1=0;
  for (let y=0;y<canvas.height;y++) for (let x=0;x<canvas.width;x++) if (px[(y*canvas.width+x)*4+3]>8) {
    x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
  }
  return Math.max(x1-x0+1,y1-y0+1);
};
const bladeItems=Object.values(catalog.items).filter(item=>item.slot && itemLooks[item.id]?.draw==="blade");
const bladeScale=FINAL/Math.max(...bladeItems.map(item=>contentSide(vector(itemLooks[item.id]))));

const made=[];
for (const item of Object.values(catalog.items)) {
  const look=itemLooks[item.id];
  if (!item.slot) continue;
  if (!look) throw new Error("Falta a aparência de "+item.id);
  const art=look.base?await paint(look,item.id):vector(look);
  const icon=finish(art,item.id,item.rarity,look.draw==="blade"?bladeScale:null);
  await writeFile(new URL(item.id+".png",output),icon.encodeSync("png"));
  made.push(item.id);
}
// Contact sheet for review, grouped by family.
const columns=10,cellSize=56,sheet=createCanvas(columns*cellSize,Math.ceil(made.length/columns)*cellSize);
const sctx=sheet.getContext("2d");
sctx.fillStyle="#132225";sctx.fillRect(0,0,sheet.width,sheet.height);
for (const [i,id] of made.entries()) {
  const icon=await loadImage(fileURLToPath(new URL(id+".png",output)));
  const x=(i%columns)*cellSize,y=Math.floor(i/columns)*cellSize;
  sctx.drawImage(icon,x+(cellSize-icon.width)/2,y+(cellSize-icon.height)/2);
}
await writeFile(new URL("../../docs/arte/novos-mapas/item-icons-sheet.png",import.meta.url),sheet.encodeSync("png"));
console.log(`${made.length} ícones em assets/new-world/icon/items`);
