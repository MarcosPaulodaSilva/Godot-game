import { access, copyFile, mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { heroMotionSprites, makeRandom, residentAtlases } from "../game/map-art.js";
import { castleWalls, palaceFurnishings } from "../game/data/castle-interiors.js";
import { inventoryAtlas } from "../game/item-art.js";

const sources=new URL("../../docs/arte/novos-mapas/fontes/",import.meta.url);
const output=new URL("../assets/new-world/",import.meta.url);
for (const dir of ["prop","actor","terrain","icon"]) await mkdir(new URL(dir,output),{recursive:true});
const portraitSources=new URL("../../local-artifacts/retratos-fonte/",import.meta.url);
await mkdir(portraitSources,{recursive:true});

// Animation atlases keep one scale for every frame of the sheet, so a crouched or
// striding pose is not enlarged to the full cell height (the head would grow mid-run).
const uniformAtlases=new Set(["hero","hero-motion"]);

async function atlas(name,rows,names,subfolder) {
  const image=await loadImage(fileURLToPath(new URL(name+".png",sources)));
  const canvas=createCanvas(image.width,image.height);
  const ctx=canvas.getContext("2d");
  ctx.drawImage(image,0,0);
  const pixels=ctx.getImageData(0,0,image.width,image.height).data;
  const cuts=[];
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
    cuts.push({name:names[i],x0,y0,sw:x1-x0+1,sh:y1-y0+1});
  }
  // Cut at three times the old size: the camera zoom and the real-pixel canvas
  // draw characters at about 120 screen pixels, so 56 px sprites were being enlarged.
  const tallest=Math.max(...cuts.map(c=>c.sh));
  for (const {name:id,x0,y0,sw,sh} of cuts) {
    const resolution=subfolder==="actor"?168:subfolder==="icon"?48:id==="castle"?420:240;
    const k=uniformAtlases.has(name)?resolution/tallest:resolution/Math.max(sw,sh);
    const w=Math.round(sw*k),h=Math.round(sh*k);
    const cut=createCanvas(w,h);
    cut.getContext("2d").drawImage(image,x0,y0,sw,sh,0,0,w,h);
    await writeFile(new URL(subfolder+"/"+id+".png",output),cut.encodeSync("png"));
    // Full-size cut for the conversation portraits (tools/arte/ampliar.py enlarges the faces).
    if (subfolder==="actor") {
      const native=createCanvas(sw,sh);
      native.getContext("2d").drawImage(image,x0,y0,sw,sh,0,0,sw,sh);
      await writeFile(new URL(id+".png",portraitSources),native.encodeSync("png"));
    }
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
// The opened chest is cut from the painted chest: the lid swings back and shows its inner
// planks in shadow above a dark, emptied box, so it keeps the painting's style.
{
  const chest=await loadImage(fileURLToPath(new URL("prop/chest.png",output)));
  const W=chest.width,H=chest.height,lidH=Math.round(H*.42),inner=Math.round(H*.3);
  const canvas=createCanvas(W,inner+H-lidH+Math.round(H*.08)),ctx=canvas.getContext("2d");
  const top=Math.round(H*.08);
  // Inside of the lid, seen from the front once it falls open: the lid flipped and in shade.
  ctx.save();ctx.translate(0,top+inner);ctx.scale(1,-inner/lidH);
  ctx.drawImage(chest,0,0,W,lidH,0,0,W,lidH);ctx.restore();
  ctx.save();ctx.globalCompositeOperation="source-atop";
  const shade=ctx.createLinearGradient(0,top,0,top+inner);
  shade.addColorStop(0,"rgba(30,20,16,.35)");shade.addColorStop(1,"rgba(18,12,12,.72)");
  ctx.fillStyle=shade;ctx.fillRect(0,0,W,top+inner);ctx.restore();
  // The box below, its open mouth dark with a few dull glints left behind.
  const body=top+inner;
  ctx.drawImage(chest,0,lidH,W,H-lidH,0,body,W,H-lidH);
  ctx.fillStyle="#1a1210";ctx.fillRect(W*.07,body-H*.05,W*.86,H*.09);
  ctx.fillStyle="#2c1e17";ctx.fillRect(W*.07,body+H*.02,W*.86,H*.02);
  ctx.fillStyle="rgba(214,170,92,.55)";
  for (const [fx,fy] of [[.3,-.02],[.55,.0],[.7,-.03]]) ctx.fillRect(W*fx,body+H*fy,3,2);
  await writeFile(new URL("prop/chestOpen.png",output),canvas.encodeSync("png"));
}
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

// The scene uses the enlarged painting (tools/arte/ampliar.py) when it exists. Collision
// tools and painting coordinates keep using the original size.
for (const zone of ["village","city"]) {
  const hd=new URL("../"+zone+"-hd.jpg",sources);
  if (await access(hd).then(()=>true,()=>false)) {
    const image=await loadImage(fileURLToPath(hd));
    const canvas=createCanvas(image.width,image.height);
    canvas.getContext("2d").drawImage(image,0,0);
    await writeFile(new URL("terrain/"+zone+".png",output),canvas.encodeSync("png"));
  } else await copyFile(new URL("../"+zone+".png",sources),new URL("terrain/"+zone+".png",output));
}

// Interior floors are laid as flagstones of uneven length, two texture pixels per world
// unit. The old running-bond bricks at half a pixel per unit read as a wall seen from the
// front and were enlarged six times on screen.
const floorScale=2;
function flagstones(ctx,x0,y0,w,h,palette,next,{row=[16,24],slab=[20,38],seam="rgba(20,16,18,.55)"}={}) {
  ctx.save();ctx.beginPath();ctx.rect(x0,y0,w,h);ctx.clip();
  for (let y=y0;y<y0+h;) {
    const rh=row[0]+next()*(row[1]-row[0]);
    for (let x=x0-next()*slab[1];x<x0+w;) {
      const sw=slab[0]+next()*(slab[1]-slab[0]);
      ctx.fillStyle=palette[Math.floor(next()*palette.length)];ctx.fillRect(x,y,sw,rh);
      ctx.fillStyle="rgba(255,240,215,.07)";ctx.fillRect(x+1,y+1,sw-2,1.5);
      ctx.fillStyle="rgba(10,8,10,.16)";ctx.fillRect(x+1,y+rh-2.5,sw-2,1.5);
      for (let k=0;k<3;k++) if (next()<.55) {
        ctx.fillStyle=next()<.5?"rgba(0,0,0,.07)":"rgba(255,255,255,.05)";
        ctx.fillRect(x+2+next()*(sw-6),y+2+next()*(rh-6),1+next()*3,1+next()*2);
      }
      if (next()<.12) {
        ctx.strokeStyle="rgba(15,12,14,.35)";ctx.lineWidth=.6;ctx.beginPath();
        const cx=x+sw*(.3+next()*.4);ctx.moveTo(cx,y+1);ctx.lineTo(cx+(next()-.5)*6,y+rh*.6);ctx.stroke();
      }
      ctx.fillStyle=seam;ctx.fillRect(x+sw-1,y,1.2,rh);
      x+=sw;
    }
    ctx.fillStyle=seam;ctx.fillRect(x0,y+rh-1,w,1.2);
    y+=rh;
  }
  ctx.restore();
}

// Raised walls in the three-quarter view: a lit cap of slabs, a darker front face of
// stone courses on the southern side and a shadow cast on the floor below. A long wall
// shows a tall face; a side wall seen end-on shows its cap with a short face at its foot.
function stoneWall(ctx,x,y,w,h,palette,next) {
  const face=w>h?Math.min(h-6,Math.max(8,h*.6)):6,cap=h-face;
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h+8);ctx.clip();
  const fall=ctx.createLinearGradient(0,y+h,0,y+h+8);
  fall.addColorStop(0,"rgba(8,6,8,.45)");fall.addColorStop(1,"rgba(8,6,8,0)");
  ctx.fillStyle=fall;ctx.fillRect(x,y+h,w,8);
  ctx.fillStyle="#2f2925";ctx.fillRect(x,y,w,h);
  for (let band=0;band<face;band+=9) for (let bx=x-(band/9%2)*11;bx<x+w;bx+=22) {
    ctx.fillStyle=palette[Math.floor(next()*palette.length)];ctx.fillRect(bx+.6,y+cap+band+.6,20.8,7.8);
    ctx.fillStyle="rgba(255,236,200,.10)";ctx.fillRect(bx+1,y+cap+band+.6,20,1);
    ctx.fillStyle="rgba(0,0,0,.22)";ctx.fillRect(bx+.6,y+cap+band+6.8,20.8,1.6);
  }
  const shade=ctx.createLinearGradient(0,y+cap,0,y+h);
  shade.addColorStop(0,"rgba(20,14,10,.08)");shade.addColorStop(1,"rgba(20,14,10,.5)");
  ctx.fillStyle=shade;ctx.fillRect(x,y+cap,w,face);
  for (let row=0;row<cap;) {
    const rh=Math.min(cap-row,7+next()*4);
    for (let bx=x-next()*12;bx<x+w;) {
      const sw=12+next()*14;
      ctx.fillStyle=palette[Math.floor(next()*palette.length)];
      ctx.fillRect(bx+.6,y+row+.6,sw-1.2,rh-1.2);
      ctx.fillStyle="rgba(255,240,215,.16)";ctx.fillRect(bx+1,y+row+.6,sw-2,1);
      bx+=sw;
    }
    row+=rh;
  }
  ctx.fillStyle="rgba(255,236,200,.26)";ctx.fillRect(x,y,w,1.5);
  if (cap>0) {ctx.fillStyle="rgba(20,14,10,.55)";ctx.fillRect(x,y+cap-1,w,1.6);}
  ctx.restore();
}

// Each crypt chamber gets its own wear, all of it flat and below ankle height so it never
// reads as an obstacle: earth and moss come in through the entrance hall, seepage pools in
// the middle gallery, and the guardian's nave has violet light in its cracks. Every
// chamber darkens toward its walls and under the wall that closes it to the north.
function crack(ctx,x,y,length,angle,next,width=.8) {
  ctx.beginPath();ctx.moveTo(x,y);
  for (let i=0;i<length;i+=4) {
    angle+=(next()-.5)*.9;x+=Math.cos(angle)*4;y+=Math.sin(angle)*4;ctx.lineTo(x,y);
    if (next()<.12) crack(ctx,x,y,length*.4,angle+(next()<.5?-1:1)*.9,next,width*.7);
  }
  ctx.lineWidth=width;ctx.stroke();
}
function blob(ctx,x,y,r,color,next,squash=.6) {
  for (let k=0;k<6;k++) {
    ctx.fillStyle=color;ctx.beginPath();
    ctx.ellipse(x+(next()-.5)*r*1.2,y+(next()-.5)*r*.7,r*(.35+next()*.45),r*squash*(.35+next()*.45),0,0,Math.PI*2);
    ctx.fill();
  }
}
function cryptWear(ctx,next) {
  const chambers=[{top:482,h:194,kind:"earth"},{top:248,h:234,kind:"water"},{top:4,h:244,kind:"rune"}];
  for (const {top,h,kind} of chambers) {
    ctx.save();ctx.beginPath();ctx.rect(4,top,692,h);ctx.clip();
    const at=()=>[12+next()*676,top+34+next()*(h-46)];
    ctx.strokeStyle="rgba(14,11,16,.42)";
    for (let i=0;i<9;i++) {const [x,y]=at();crack(ctx,x,y,18+next()*40,next()*Math.PI*2,next);}
    if (kind==="earth") {
      for (let i=0;i<12;i++) {const [x,y]=at();blob(ctx,x,y,7+next()*12,"rgba(98,84,58,.10)",next);}
      for (let i=0;i<10;i++) {const [x,y]=at();blob(ctx,x,y,4+next()*7,"rgba(92,112,64,.16)",next,.5);}
      // Earth blown in from the stair at the south edge.
      const drift=ctx.createLinearGradient(0,top+h,0,top+h-40);
      drift.addColorStop(0,"rgba(104,88,62,.34)");drift.addColorStop(1,"rgba(104,88,62,0)");
      ctx.fillStyle=drift;ctx.fillRect(4,top+h-40,692,40);
    } else if (kind==="water") {
      for (let i=0;i<7;i++) {
        const [x,y]=at(),rx=8+next()*16,ry=rx*(.35+next()*.15);
        ctx.fillStyle="rgba(46,70,84,.30)";ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
        ctx.fillStyle="rgba(120,160,178,.10)";ctx.beginPath();ctx.ellipse(x-rx*.15,y-ry*.2,rx*.6,ry*.5,0,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle="rgba(170,206,214,.26)";ctx.lineWidth=.8;
        ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,Math.PI*1.1,Math.PI*1.75);ctx.stroke();
        ctx.fillStyle="rgba(190,222,230,.18)";ctx.fillRect(x-rx*.35,y-ry*.35,rx*.4,1);
      }
      for (let i=0;i<10;i++) {const [x,y]=at();blob(ctx,x,y,5+next()*9,"rgba(64,90,88,.12)",next);}
    } else {
      ctx.strokeStyle="rgba(170,128,226,.20)";
      for (let i=0;i<6;i++) {const [x,y]=at();crack(ctx,x,y,24+next()*34,next()*Math.PI*2,next,1.4);}
      ctx.strokeStyle="rgba(28,20,40,.55)";
      for (let i=0;i<6;i++) {const [x,y]=at();crack(ctx,x,y,20+next()*30,next()*Math.PI*2,next);}
      for (let i=0;i<10;i++) {const [x,y]=at();blob(ctx,x,y,6+next()*10,"rgba(30,24,38,.12)",next);}
    }
    for (let i=0;i<70;i++) {
      const [x,y]=at();ctx.fillStyle=next()<.5?"rgba(18,15,20,.35)":"rgba(170,160,170,.14)";
      ctx.fillRect(x,y,1+next()*1.5,1);
    }
    // Shade under the northern wall and toward the side walls.
    const north=ctx.createLinearGradient(0,top,0,top+44);
    north.addColorStop(0,"rgba(10,8,14,.55)");north.addColorStop(1,"rgba(10,8,14,0)");
    ctx.fillStyle=north;ctx.fillRect(4,top,692,44);
    for (const [x0,x1] of [[4,60],[696,640]]) {
      const side=ctx.createLinearGradient(x0,0,x1,0);
      side.addColorStop(0,"rgba(10,8,14,.45)");side.addColorStop(1,"rgba(10,8,14,0)");
      ctx.fillStyle=side;ctx.fillRect(Math.min(x0,x1),top,56,h);
    }
    ctx.restore();
  }
}

{
  const canvas=createCanvas(700*floorScale,680*floorScale),ctx=canvas.getContext("2d");
  ctx.scale(floorScale,floorScale);
  ctx.fillStyle="#1f1d25";ctx.fillRect(0,0,700,680);
  const next=makeRandom(930);
  const floor=[["#514850","#4b434a","#564951","#4e434c"],
    ["#414950","#3d454c","#4a4f58","#454a52"],
    ["#4f495a","#4a4456","#544c60","#4e4759"]];
  flagstones(ctx,4,482,692,194,floor[0],next);
  flagstones(ctx,4,248,692,234,floor[1],next);
  flagstones(ctx,4,4,692,244,floor[2],next);
  cryptWear(ctx,next);
  ctx.fillStyle="rgba(15,13,18,.45)";ctx.fillRect(4,246,692,3);ctx.fillRect(4,480,692,3);
  ctx.strokeStyle="#2b2833";ctx.lineWidth=8;ctx.strokeRect(2,2,696,676);
  await writeFile(new URL("terrain/crypt.png",output),canvas.encodeSync("png"));
}

for (const [zone,walls] of Object.entries(castleWalls)) {
  const canvas=createCanvas(600*floorScale,420*floorScale),ctx=canvas.getContext("2d");
  const royal=zone==="hall",next=makeRandom(royal?2026:2027);
  ctx.scale(floorScale,floorScale);ctx.translate(300,210);
  ctx.fillStyle=royal?"#4b443e":"#4a3e34";ctx.fillRect(-300,-210,600,420);
  const pavers=royal?["#8d8070","#857868","#80766a","#928472","#887b6b"]:["#7a6c5c","#806e5b","#857565","#776757","#7e705f"];
  flagstones(ctx,-300,-210,600,420,pavers,next,{row:[18,26],slab:[24,44],seam:"rgba(40,30,26,.6)"});
  const runnerY=royal?-92:46,runnerWidth=royal?98:80;
  const fabric=royal?["#634041","#744b4a","#b99a68"]:["#424c42","#4c5a4c","#a69d69"];
  ctx.fillStyle="rgba(30,22,18,.35)";ctx.fillRect(-runnerWidth/2-2,runnerY+3,runnerWidth+6,187-runnerY);
  ctx.fillStyle=fabric[0];ctx.fillRect(-runnerWidth/2,runnerY,runnerWidth,187-runnerY);
  ctx.fillStyle=fabric[1];ctx.fillRect(-runnerWidth/2+9,runnerY+9,runnerWidth-18,169-runnerY);
  ctx.strokeStyle=fabric[2];ctx.lineWidth=2;
  ctx.strokeRect(-runnerWidth/2+5,runnerY+5,runnerWidth-10,177-runnerY);
  ctx.strokeRect(-runnerWidth/2+9,runnerY+9,runnerWidth-18,169-runnerY);
  for (let y=runnerY+24;y<166;y+=26) {
    ctx.beginPath();ctx.moveTo(0,y-7);ctx.lineTo(7,y);ctx.lineTo(0,y+7);ctx.lineTo(-7,y);
    ctx.closePath();ctx.stroke();
  }
  const stones=royal?["#6f655a","#776b5f","#695f55"]:["#665748","#6d5d4d","#605242"];
  // Light falls off toward the walls, so the middle of the room reads as its open floor.
  const vignette=ctx.createRadialGradient(0,-10,120,0,-10,380);
  vignette.addColorStop(0,"rgba(25,18,12,0)");vignette.addColorStop(1,"rgba(25,18,12,.32)");
  ctx.fillStyle=vignette;ctx.fillRect(-300,-210,600,420);
  for (const [x,y,w,h] of walls) stoneWall(ctx,x,y,w,h,stones,next);
  await writeFile(new URL("terrain/"+zone+".png",output),canvas.encodeSync("png"));
}
