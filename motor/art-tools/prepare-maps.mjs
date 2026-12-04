import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { heroMotionSprites, makeRandom, residentAtlases } from "../game/map-art.js";
import { castleWalls, palaceFurnishings } from "../game/data/castle-interiors.js";
import { inventoryAtlas } from "../game/item-art.js";

const sources=new URL("../../docs/arte/novos-mapas/fontes/",import.meta.url);
const output=new URL("../assets/new-world/",import.meta.url);
for (const dir of ["prop","actor","terrain","icon"]) await mkdir(new URL(dir,output),{recursive:true});

async function atlas(name,rows,names,subfolder) {
  const image=await loadImage(fileURLToPath(new URL(name+".png",sources)));
  const canvas=createCanvas(image.width,image.height);
  const ctx=canvas.getContext("2d");
  ctx.drawImage(image,0,0);
  const pixels=ctx.getImageData(0,0,image.width,image.height).data;
  for (let i=0;i<names.length;i++) {
    if (!names[i]) continue;
    const row=Math.floor(i/4),col=i%4;
    const columns=name==="props"?[
      [0,350,733,1099,image.width],
      [0,354,719,1130,image.width],
      [0,399,754,1024,image.width]
    ][row]:name==="city-detail"?[
      [0,509,1014,1324,image.width],[0,500,981,1449,image.width]
    ][row]:Array.from({length:5},(_,j)=>Math.floor(j*image.width/4));
    const heights=name==="props"?[0,337,673,image.height]:name==="city-detail"?[0,480,image.height]:
      name==="story-residents"?[0,352,688,image.height]:
      Array.from({length:rows+1},(_,j)=>Math.floor(j*image.height/rows));
    const left=columns[col],right=columns[col+1],top=heights[row],bottom=heights[row+1];
    let x0=right,y0=bottom,x1=left,y1=top;
    for (let y=top+2;y<bottom-2;y++) for (let x=left+2;x<right-2;x++) {
      if (pixels[(y*image.width+x)*4+3]<180) continue;
      x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
    }
    if (x1<=x0 || y1<=y0) throw Error("Célula vazia: "+names[i]);
    const sw=x1-x0+1,sh=y1-y0+1;
    // Cut at three times the old size: the camera zoom and the real-pixel canvas
    // draw characters at about 120 screen pixels, so 56 px sprites were being enlarged.
    const resolution=subfolder==="actor"?168:subfolder==="icon"?48:names[i]==="castle"?420:240;
    const w=Math.round(sw*resolution/Math.max(sw,sh)),h=Math.round(sh*resolution/Math.max(sw,sh));
    const cut=createCanvas(w,h);
    cut.getContext("2d").drawImage(image,x0,y0,sw,sh,0,0,w,h);
    await writeFile(new URL(subfolder+"/"+names[i]+".png",output),cut.encodeSync("png"));
  }
}

await atlas("props",3,["cottage","inn","forge","healer","farm","ruin","oak","pine","guild","marketHouse","stall","castle"],"prop");
await atlas("detail",3,["well","anvil","crate","chest","stone","pier","barrels","bench","tent","brazier","lantern","fence"],"prop");
await atlas("actors",4,[null,"konrad","nicasia","beatrice","brunna","elsbeth","gerda","otto",
  "courier","carrier","clerk","guard","worker","noble","outlaw","sentinel"],"actor");
for (const [name,ids] of Object.entries(residentAtlases)) {
  await atlas(name,ids.length,ids.flatMap(id=>["down","right","up","left"].map(facing=>`${id}-${facing}`)),"actor");
}
await atlas("hero",3,Array.from({length:12},(_,i)=>"hero-"+i),"actor");
await atlas("hero-motion",3,heroMotionSprites,"actor");
await atlas("wild",2,["wolf","hound","wisp","shard","guardian","colossus","shade","archer"],"actor");
await atlas("city-detail",2,["marketHall","warehouse","gateTower","gateArch","bakery","residence","flowers","wagon"],"prop");
await atlas("palace-furnishings",2,palaceFurnishings,"prop");
await atlas("inventory-icons",4,inventoryAtlas,"icon");

function drawDetails(name,draw,width=48,height=40) {
  const canvas=createCanvas(width,height);
  const ctx=canvas.getContext("2d");
  draw(ctx);
  return writeFile(new URL("prop/"+name+".png",output),canvas.encodeSync("png"));
}

await drawDetails("plants",ctx=>{
  for (let i=0;i<8;i++) {
    const x=5+i*5,h=10+(i*7%19);
    ctx.fillStyle="#384f35";ctx.fillRect(x,39-h,2,h);
    ctx.fillStyle="#83905b";ctx.fillRect(x-3,40-h,6,3);
    ctx.fillStyle=i%2?"#b3a273":"#879663";ctx.fillRect(x,36-h,3,3);
  }
});
await drawDetails("bridge",ctx=>{
  ctx.fillStyle="#4b3429";ctx.fillRect(0,15,48,25);
  for (let x=2;x<48;x+=6) {
    ctx.fillStyle=x%4?"#947458":"#ac8963";ctx.fillRect(x,17,5,21);
  }
  ctx.fillStyle="#51392e";ctx.fillRect(0,12,48,4);ctx.fillRect(0,35,48,4);
  for (let x=1;x<48;x+=11) {ctx.fillRect(x,9,3,8);ctx.fillRect(x,33,3,7);}
});
await drawDetails("awning",ctx=>{
  ctx.fillStyle="#46352b";ctx.fillRect(4,16,3,28);ctx.fillRect(69,16,3,28);
  ctx.fillStyle="#544538";ctx.fillRect(0,0,76,25);
  for (let x=0;x<76;x+=11) {
    ctx.fillStyle=x%2?"#b99a69":"#94734d";ctx.fillRect(x,2,10,19);
    ctx.fillStyle=x%2?"#88734d":"#746047";ctx.fillRect(x,21,10,5);
  }
},76,45);
await drawDetails("ledger",ctx=>{
  ctx.fillStyle="#4c3528";ctx.fillRect(3,17,42,14);ctx.fillRect(6,30,5,8);ctx.fillRect(37,30,5,8);
  ctx.fillStyle="#88674c";ctx.fillRect(4,19,40,8);
  ctx.fillStyle="#432d28";ctx.fillRect(12,7,24,15);
  ctx.fillStyle="#d1b48a";ctx.fillRect(13,8,10,12);ctx.fillRect(25,8,10,12);
  ctx.fillStyle="#ac8c69";
  for (let y=10;y<=17;y+=2) {ctx.fillRect(14,y,7,1);ctx.fillRect(27,y,6,1);}
});
await drawDetails("stoneAltar",ctx=>{
  ctx.fillStyle="#383343";ctx.fillRect(7,18,34,18);ctx.fillRect(2,11,44,11);
  ctx.fillStyle="#736b7a";ctx.fillRect(5,9,38,5);ctx.fillRect(5,15,38,5);
  ctx.fillStyle="#60586e";ctx.fillRect(11,22,26,10);
  ctx.fillStyle="#b996c4";ctx.fillRect(21,10,6,7);ctx.fillRect(23,16,2,5);
});
await drawDetails("chestOpen",ctx=>{
  ctx.fillStyle="#5b4636";ctx.fillRect(3,20,42,15);ctx.fillRect(7,8,34,14);
  ctx.fillStyle="#2e2630";ctx.fillRect(8,20,32,6);
  ctx.fillStyle="#947656";ctx.fillRect(5,25,38,7);
  ctx.fillStyle="#ad9564";ctx.fillRect(7,6,35,3);ctx.fillRect(8,29,3,6);ctx.fillRect(37,29,3,6);
});
await drawDetails("dais",ctx=>{
  ctx.fillStyle="#594448";ctx.fillRect(16,3,16,22);ctx.fillRect(12,20,24,12);
  ctx.fillStyle="#977057";ctx.fillRect(17,3,14,4);
  ctx.fillStyle="#714953";ctx.fillRect(18,7,12,14);
  ctx.fillStyle="#ad906a";ctx.fillRect(12,27,24,3);ctx.fillRect(8,33,32,4);
});
await drawDetails("rampart",ctx=>{
  ctx.fillStyle="#635d51";ctx.fillRect(0,12,152,23);
  for (let y=14;y<35;y+=5) for (let x=-6+y%2*5;x<152;x+=11) {
    ctx.fillStyle=(x*y%3)?"#afa18a":"#958b7b";
    ctx.fillRect(Math.max(x,0),y,Math.min(152-x,10),4);
  }
  ctx.fillStyle="#5b6061";ctx.fillRect(0,8,152,6);
  ctx.fillStyle="#929797";
  for (let x=0;x<152;x+=13) ctx.fillRect(x,5,7,6);
},152,35);

for (const zone of ["village","city"])
  await copyFile(new URL("../"+zone+".png",sources),new URL("terrain/"+zone+".png",output));

{
  const canvas=createCanvas(350,340),ctx=canvas.getContext("2d");
  ctx.fillStyle="#282631";ctx.fillRect(0,0,canvas.width,canvas.height);
  const next=makeRandom(930);
  const floor=[[
    "#514850","#50454c","#564951","#52454f"
  ],["#424a51","#434b54","#4b5059","#4b4c54"],
  ["#514b5b","#524b61","#554d60","#584e63"]];
  for (let row=0;row<48;row++) {
    const y=3+row*7,colors=floor[y>241?0:y>124?1:2];
    for (let x=3-(row%2)*7;x<347;x+=14) {
      ctx.fillStyle=colors[Math.floor(next()*colors.length)];ctx.fillRect(x,y,13,6);
      ctx.fillStyle="rgba(187,167,171,.11)";ctx.fillRect(x+1,y+1,9,1);
      ctx.fillStyle="rgba(24,23,30,.24)";ctx.fillRect(x+6,y+5,6,1);
      if (next()<.13) {
        ctx.fillStyle="rgba(21,21,26,.26)";ctx.fillRect(x+8,y+3,3,1);ctx.fillRect(x+10,y+4,1,1);
      }
    }
  }
  ctx.strokeStyle="#34313d";ctx.lineWidth=4;ctx.strokeRect(1,1,348,338);
  await writeFile(new URL("terrain/crypt.png",output),canvas.encodeSync("png"));
}

for (const [zone,walls] of Object.entries(castleWalls)) {
  const canvas=createCanvas(300,210),ctx=canvas.getContext("2d");
  const royal=zone==="hall",next=makeRandom(royal?2026:2027);
  ctx.translate(150,105);ctx.scale(.5,.5);
  ctx.fillStyle=royal?"#57504a":"#55483c";ctx.fillRect(-300,-210,600,420);
  const pavers=royal?["#8d8070","#867969","#83796c","#948674"]:["#7a6c5c","#83715e","#877767","#796959"];
  for (let row=0;row<28;row++) {
    const y=row*15-210;
    for (let x=-324+(row%2)*15;x<300;x+=30) {
      ctx.fillStyle=pavers[Math.floor(next()*pavers.length)];ctx.fillRect(x,y,29,14);
      ctx.fillStyle="rgba(227,210,173,.14)";ctx.fillRect(x+1,y+1,27,2);
      ctx.fillStyle="rgba(47,33,27,.18)";ctx.fillRect(x+8,y+12,11,1);
    }
  }
  const runnerY=royal?-92:46,runnerWidth=royal?98:80;
  const fabric=royal?["#634041","#744b4a","#b99a68"]:["#424c42","#4c5a4c","#a69d69"];
  ctx.fillStyle="#443a31";ctx.fillRect(-runnerWidth/2-4,runnerY+2,runnerWidth+8,187-runnerY);
  ctx.fillStyle=fabric[0];ctx.fillRect(-runnerWidth/2,runnerY,runnerWidth,187-runnerY);
  ctx.fillStyle=fabric[1];ctx.fillRect(-runnerWidth/2+9,runnerY+9,runnerWidth-18,169-runnerY);
  ctx.strokeStyle=fabric[2];ctx.lineWidth=2;
  ctx.strokeRect(-runnerWidth/2+5,runnerY+5,runnerWidth-10,177-runnerY);
  ctx.strokeRect(-runnerWidth/2+9,runnerY+9,runnerWidth-18,169-runnerY);
  for (let y=runnerY+24;y<166;y+=26) {
    ctx.beginPath();ctx.moveTo(0,y-7);ctx.lineTo(7,y);ctx.lineTo(0,y+7);ctx.lineTo(-7,y);
    ctx.closePath();ctx.stroke();
  }
  for (const [x,y,w,h] of walls) {
    ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
    ctx.fillStyle="#4e443b";ctx.fillRect(x,y,w,h);
    for (let band=0;band<h;band+=11) for (let bx=x-(band%2)*14;bx<x+w;bx+=28) {
      ctx.fillStyle=pavers[Math.floor(next()*pavers.length)];ctx.fillRect(bx,y+band,26,9);
    }
    ctx.fillStyle="rgba(31,25,25,.28)";ctx.fillRect(x,y+h-4,w,4);
    ctx.restore();
  }
  await writeFile(new URL("terrain/"+zone+".png",output),canvas.encodeSync("png"));
}
