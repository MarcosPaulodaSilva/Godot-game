// Peças novas da paleta do editor para a cripta e os interiores, desenhadas em pixel art
// numa grade pequena e ampliadas 3× sem suavização, no tamanho de recorte das outras
// peças (até 240 px). A semente é fixa: rodar de novo grava os mesmos arquivos.
//   npm --prefix motor run art:props
import { writeFile } from "node:fs/promises";
import { createCanvas } from "@napi-rs/canvas";
import { makeRandom } from "../game/map-art.js";

const out=new URL("../assets/new-world/prop/",import.meta.url);
const zoom=3;
const stone={dark:"#3b3842",mid:"#5d5966",light:"#7f7a88",hi:"#a7a2ae",moss:"#5f7040"};

function sheet(w,h,paint,seed) {
  const small=createCanvas(w,h),ctx=small.getContext("2d");
  const random=makeRandom(seed);
  const px=(x,y,c,pw=1,ph=1)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),pw,ph);};
  paint({ctx,px,random,w,h});
  const big=createCanvas(w*zoom,h*zoom),g=big.getContext("2d");
  g.imageSmoothingEnabled=false;
  g.drawImage(small,0,0,w*zoom,h*zoom);
  return big;
}
// Contorno escuro de 1 px em volta de tudo o que foi pintado (como nas outras peças).
function outline(ctx,w,h,color="#1c1a20") {
  const data=ctx.getImageData(0,0,w,h),a=(x,y)=>x<0||y<0||x>=w||y>=h?0:data.data[(y*w+x)*4+3];
  ctx.fillStyle=color;
  for (let y=0;y<h;y++) for (let x=0;x<w;x++)
    if (!a(x,y) && (a(x+1,y)>128||a(x-1,y)>128||a(x,y+1)>128||a(x,y-1)>128)) ctx.fillRect(x,y,1,1);
}
function speckle(px,random,x0,y0,w,h,colors,n) {
  for (let i=0;i<n;i++) px(x0+random()*w,y0+random()*h,colors[Math.floor(random()*colors.length)]);
}

const pieces={
  sarcophagus:[64,46,({ctx,px,random})=>{
    // Base, tampa em perspectiva e a figura entalhada.
    px(4,20,stone.dark,56,22);px(5,21,stone.mid,54,19);
    for (let x=6;x<58;x+=8) px(x,24,stone.dark,1,14);
    px(2,6,stone.mid,60,16);px(3,7,stone.light,58,13);px(3,7,stone.hi,58,2);
    px(2,20,stone.dark,60,2);
    px(22,9,stone.mid,20,9);px(28,8,stone.mid,8,2);px(30,10,stone.hi,4,3);px(26,13,stone.hi,12,1);
    speckle(px,random,4,7,56,32,[stone.dark,stone.hi,stone.moss],70);
    px(48,34,stone.moss,8,3);px(6,36,stone.moss,6,2);
    outline(ctx,64,46);
  }],
  brokenPillar:[30,72,({ctx,px,random})=>{
    px(3,62,stone.dark,24,8);px(4,62,stone.mid,22,6);px(4,62,stone.light,22,1);
    px(7,14,stone.mid,16,48);px(9,14,stone.light,4,48);px(19,14,stone.dark,3,48);
    // Topo quebrado em degraus irregulares.
    for (let x=7;x<23;x++) {const top=8+Math.floor(random()*7);px(x,top,stone.light,1,14-top+1);px(x,top,stone.hi,1,1);}
    for (let y=20;y<60;y+=9) px(7,y,stone.dark,16,1);
    px(14,40,stone.dark,1,9);px(15,48,stone.dark,3,1);
    speckle(px,random,7,14,16,46,[stone.dark,stone.hi],40);
    px(4,66,stone.moss,6,2);px(22,60,stone.moss,3,3);
    // Pedaços caídos.
    px(24,66,stone.light,5,3);px(0,68,stone.mid,4,2);
    outline(ctx,30,72);
  }],
  bones:[48,26,({ctx,px,random})=>{
    const bone="#d9d0b8",shade="#a99f86";
    for (let i=0;i<11;i++) {
      const x=4+random()*34,y=8+random()*12,len=8+random()*8,flip=random()<.5;
      for (let k=0;k<len;k++) px(x+k,y+(flip?k*.3:-k*.3),k%3?bone:shade,1,2);
      px(x-1,y-1,bone,2,3);px(x+len-1,y+(flip?len*.3:-len*.3)-1,bone,2,3);
    }
    // Crânio.
    px(18,4,bone,10,8);px(17,6,bone,12,5);px(20,7,"#2a2420",2,2);px(24,7,"#2a2420",2,2);px(22,10,shade,2,2);px(19,12,shade,8,2);
    outline(ctx,48,26);
  }],
  rubble:[52,28,({ctx,px,random})=>{
    for (let i=0;i<16;i++) {
      const w=4+random()*9,h=3+random()*6,x=2+random()*(48-w),y=26-h-random()*12;
      px(x,y,stone.mid,w,h);px(x,y,stone.light,w,1);px(x,y+h-1,stone.dark,w,1);
    }
    speckle(px,random,2,8,48,18,[stone.dark,stone.hi],30);
    outline(ctx,52,28);
  }],
  urn:[30,44,({ctx,px})=>{
    const body="#7b5d43",lit="#a07a55",dark="#4e3828";
    px(10,2,dark,10,3);px(11,3,lit,8,1);
    px(12,5,body,6,4);
    for (let y=9;y<38;y++) {
      const r=Math.round(12*Math.sin(Math.PI*(y-6)/34));
      px(15-r,y,body,r*2,1);px(15-r,y,lit,Math.max(1,r/2),1);px(15+r-2,y,dark,2,1);
    }
    px(8,20,"#c4a05c",14,2);px(9,28,"#c4a05c",12,1);
    px(9,38,dark,12,4);px(10,38,body,10,2);
    outline(ctx,30,44);
  }],
  candles:[34,30,({ctx,px})=>{
    const wax="#efe3c2",shade="#c9b68f";
    for (const [x,h] of [[4,12],[10,18],[16,9],[22,15],[27,10]]) {
      const top=26-h;
      px(x,top,wax,4,h);px(x+3,top,shade,1,h);px(x-1,26,shade,6,2);
      px(x+1,top-4,"#ffd76a",2,3);px(x+1,top-2,"#ff9b3a",2,2);px(x+1,top-5,"#fff3c2",1,1);
    }
    outline(ctx,34,30);
  }],
  bookPile:[40,28,({ctx,px,random})=>{
    const covers=["#7a2f2f","#2f4a6a","#3f5a34","#6a5530","#4a3560"];
    let y=24;
    for (let i=0;i<5;i++) {
      const w=18+random()*12,x=4+random()*(32-w),c=covers[i];
      px(x,y-4,c,w,4);px(x+1,y-4,"#e8dcc0",w-3,1);px(x,y-1,"#241c18",w,1);
      y-=4;
    }
    px(26,18,"#e8dcc0",10,7);px(26,18,"#cbbd9b",10,1);px(28,20,"#8a7b62",6,1);px(28,22,"#8a7b62",5,1);
    outline(ctx,40,28);
  }]
};

for (const [id,[w,h,paint]] of Object.entries(pieces)) {
  const image=sheet(w,h,paint,id.length*977);
  await writeFile(new URL(id+".png",out),image.encodeSync("png"));
}
console.log(`${Object.keys(pieces).length} peças em motor/assets/new-world/prop/`);
