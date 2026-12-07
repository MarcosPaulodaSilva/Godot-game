// Sarcófago, coluna quebrada, entulho, ossos, urna e velas são feitos com volume por
// art-tools/crypt-props.py desde a 0.10.82; aqui ficam as outras peças pintadas à mão.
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
