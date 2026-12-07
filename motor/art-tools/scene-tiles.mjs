// Texturas de chão do editor de cenários (motor/editor). Cada textura tem 128 × 128
// pixels, repete sem emenda (tudo o que passa da borda é desenhado de novo do outro lado)
// e cobre 32 × 32 unidades do mundo. O sorteio usa semente fixa: rodar de novo grava
// os mesmos arquivos. As cores seguem as pinturas de Grünwald e Vadronia.
//   npm --prefix motor run art:tiles
import { mkdir, writeFile } from "node:fs/promises";
import { createCanvas } from "@napi-rs/canvas";
import { makeRandom } from "../game/map-art.js";
import { groundTypes, groundTexture } from "../game/data/scene-pieces.js";

const size=groundTexture.pixels;
const output=new URL("../assets/cenario/chao/",import.meta.url);
await mkdir(output,{recursive:true});

// Desenha f nas nove cópias vizinhas, para o que cruza a borda reaparecer do outro lado.
function wrap(f) {
  for (const dx of [-size,0,size]) for (const dy of [-size,0,size]) f(dx,dy);
}
const rgb=(hex)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const shade=(hex,k,alpha=1)=>{
  const [r,g,b]=rgb(hex).map(c=>Math.max(0,Math.min(255,Math.round(k>0?c+(255-c)*k:c*(1+k)))));
  return `rgba(${r},${g},${b},${alpha})`;
};
function speckle(ctx,random,count,color,low,high,min=1,max=2) {
  for (let i=0;i<count;i++) {
    const x=random()*size,y=random()*size,s=min+Math.floor(random()*(max-min+1));
    ctx.fillStyle=shade(color,low+(high-low)*random());
    wrap((dx,dy)=>ctx.fillRect(Math.floor(x+dx),Math.floor(y+dy),s,s));
  }
}
function blotches(ctx,random,count,color,low,high,rmin,rmax,alpha=.35) {
  for (let i=0;i<count;i++) {
    const x=random()*size,y=random()*size,r=rmin+random()*(rmax-rmin);
    ctx.fillStyle=shade(color,low+(high-low)*random(),alpha);
    wrap((dx,dy)=>{ctx.beginPath();ctx.ellipse(x+dx,y+dy,r,r*.7,random()*3,0,Math.PI*2);ctx.fill();});
  }
}
function blades(ctx,random,count,color) {
  for (let i=0;i<count;i++) {
    const x=random()*size,y=random()*size,h=3+random()*4,lean=(random()-.5)*3;
    ctx.strokeStyle=shade(color,random()<.5?-.25-random()*.2:.15+random()*.2);
    ctx.lineWidth=1;
    wrap((dx,dy)=>{ctx.beginPath();ctx.moveTo(x+dx,y+dy);ctx.lineTo(x+dx+lean,y+dy-h);ctx.stroke();});
  }
}
function stones(ctx,random,{rows,base,mortar,round=true,jitter=.25}) {
  ctx.fillStyle=mortar;ctx.fillRect(0,0,size,size);
  const rowH=size/rows;
  for (let row=0;row<rows;row++) {
    let x=row%2?-rowH*.5:0;
    while (x<size) {
      const w=rowH*(.8+random()*.7);
      const gx=x+1.2,gy=row*rowH+1.2,gw=w-2.4,gh=rowH-2.4;
      const tone=(random()-.5)*jitter*2;
      wrap((dx,dy)=>{
        ctx.fillStyle=shade(base,tone);
        ctx.beginPath();
        if (round) ctx.roundRect(gx+dx,gy+dy,gw,gh,Math.min(gw,gh)*.38);
        else ctx.rect(gx+dx,gy+dy,gw,gh);
        ctx.fill();
        ctx.fillStyle=shade(base,tone+.18,.7);ctx.fillRect(gx+dx+2,gy+dy+1,gw-4,1.5);
        ctx.fillStyle=shade(base,tone-.3,.6);ctx.fillRect(gx+dx+2,gy+dy+gh-2,gw-4,1.5);
      });
      x+=w;
    }
  }
}

const painters={
  grass(ctx,random,{color}) {
    ctx.fillStyle=color;ctx.fillRect(0,0,size,size);
    blotches(ctx,random,26,color,-.18,.12,8,20);
    speckle(ctx,random,260,color,-.3,.25);
    blades(ctx,random,190,color);
  },
  meadow(ctx,random,{color}) {
    painters.grass(ctx,random,{color});
    const petals=["#f2e7c2","#e9c3d6","#f3d36b","#b9c8f0"];
    for (let i=0;i<34;i++) {
      const x=random()*size,y=random()*size,c=petals[Math.floor(random()*petals.length)];
      wrap((dx,dy)=>{
        ctx.fillStyle="rgba(40,60,30,.5)";ctx.fillRect(Math.floor(x+dx),Math.floor(y+dy)+2,2,1);
        ctx.fillStyle=c;ctx.fillRect(Math.floor(x+dx)-1,Math.floor(y+dy),2,2);ctx.fillRect(Math.floor(x+dx)+1,Math.floor(y+dy)-1,1,1);
      });
    }
  },
  forest(ctx,random,{color}) {
    ctx.fillStyle=color;ctx.fillRect(0,0,size,size);
    blotches(ctx,random,30,color,-.3,.05,6,16,.45);
    const leaves=["#7a5a2c","#8f6a33","#5d4a26","#6f7a2e"];
    for (let i=0;i<70;i++) {
      const x=random()*size,y=random()*size,c=leaves[Math.floor(random()*leaves.length)];
      wrap((dx,dy)=>{ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x+dx,y+dy,2.2,1.2,random()*3,0,Math.PI*2);ctx.fill();});
    }
    blades(ctx,random,90,color);
  },
  dirt(ctx,random,{color}) {
    ctx.fillStyle=color;ctx.fillRect(0,0,size,size);
    blotches(ctx,random,30,color,-.15,.12,6,18);
    speckle(ctx,random,320,color,-.28,.2);
    for (let i=0;i<30;i++) {
      const x=random()*size,y=random()*size,r=1+random()*2;
      wrap((dx,dy)=>{
        ctx.fillStyle="rgba(50,36,24,.45)";ctx.beginPath();ctx.ellipse(x+dx+.6,y+dy+.8,r,r*.7,0,0,Math.PI*2);ctx.fill();
        ctx.fillStyle=shade("#a89a86",(random()-.5)*.3);ctx.beginPath();ctx.ellipse(x+dx,y+dy,r,r*.7,0,0,Math.PI*2);ctx.fill();
      });
    }
  },
  sand(ctx,random,{color}) {
    ctx.fillStyle=color;ctx.fillRect(0,0,size,size);
    blotches(ctx,random,18,color,-.1,.1,10,24,.3);
    speckle(ctx,random,420,color,-.18,.18,1,1);
    ctx.strokeStyle=shade(color,-.12,.5);ctx.lineWidth=1;
    for (let i=0;i<8;i++) {
      const y=random()*size,x=random()*size;
      wrap((dx,dy)=>{ctx.beginPath();ctx.moveTo(x+dx-14,y+dy);ctx.quadraticCurveTo(x+dx,y+dy-3,x+dx+14,y+dy);ctx.stroke();});
    }
  },
  cobble(ctx,random,{color}) {
    stones(ctx,random,{rows:8,base:color,mortar:shade(color,-.45),jitter:.18});
    speckle(ctx,random,120,color,-.25,.15,1,1);
  },
  flagstone(ctx,random,{color}) {
    stones(ctx,random,{rows:4,base:color,mortar:shade(color,-.5),round:false,jitter:.1});
    speckle(ctx,random,200,color,-.2,.12,1,1);
  },
  planks(ctx,random,{color}) {
    const rows=8,h=size/rows;
    for (let row=0;row<rows;row++) {
      let x=random()*size;
      const tone=(random()-.5)*.22;
      ctx.fillStyle=shade(color,tone);ctx.fillRect(0,row*h,size,h);
      ctx.fillStyle=shade(color,tone+.15,.8);ctx.fillRect(0,row*h+1,size,1);
      ctx.fillStyle=shade(color,-.45);ctx.fillRect(0,row*h+h-1.5,size,1.5);
      for (let k=0;k<2;k++) {
        const at=(x+k*size/2)%size;
        ctx.fillStyle=shade(color,-.45);ctx.fillRect(Math.floor(at),row*h,1.5,h);
        ctx.fillStyle="rgba(40,26,16,.7)";ctx.fillRect(Math.floor(at)+4,row*h+h/2-1,1.5,1.5);
      }
      for (let i=0;i<10;i++) {
        const gx=random()*size,gw=6+random()*14;
        ctx.fillStyle=shade(color,tone-.18,.5);
        wrap((dx)=>ctx.fillRect(gx+dx,row*h+2+random()*(h-5),gw,.8));
      }
    }
  },
  water(ctx,random,{color}) {
    ctx.fillStyle=color;ctx.fillRect(0,0,size,size);
    blotches(ctx,random,22,color,-.18,.1,10,26,.4);
    ctx.lineWidth=1.2;
    for (let i=0;i<26;i++) {
      const x=random()*size,y=random()*size,w=5+random()*10;
      ctx.strokeStyle=shade(color,.35+random()*.3,.7);
      wrap((dx,dy)=>{ctx.beginPath();ctx.moveTo(x+dx-w,y+dy);ctx.quadraticCurveTo(x+dx,y+dy-2,x+dx+w,y+dy);ctx.stroke();});
    }
    speckle(ctx,random,40,color,.5,.7,1,1);
  },
  carpet(ctx,random,{color,trim}) {
    // Tecido com trama e um losango repetido; a cada 32 unidades o desenho recomeça.
    ctx.fillStyle=color;ctx.fillRect(0,0,size,size);
    for (let y=0;y<size;y+=2) {ctx.fillStyle=shade(color,y%4?-.06:.05,.7);ctx.fillRect(0,y,size,1);}
    speckle(ctx,random,220,color,-.2,.14,1,1);
    ctx.strokeStyle=shade(trim,-.1,.85);ctx.lineWidth=3;
    const c=size/2;
    ctx.beginPath();ctx.moveTo(c,c-30);ctx.lineTo(c+30,c);ctx.lineTo(c,c+30);ctx.lineTo(c-30,c);ctx.closePath();ctx.stroke();
    ctx.fillStyle=shade(trim,-.05,.9);
    ctx.beginPath();ctx.moveTo(c,c-8);ctx.lineTo(c+8,c);ctx.lineTo(c,c+8);ctx.lineTo(c-8,c);ctx.closePath();ctx.fill();
    for (const [x,y] of [[0,0],[size,0],[0,size],[size,size]]) {
      ctx.beginPath();ctx.moveTo(x,y-10);ctx.lineTo(x+10,y);ctx.lineTo(x,y+10);ctx.lineTo(x-10,y);ctx.closePath();ctx.fill();
    }
  },
  mossy(ctx,random,{color}) {
    painters.crypt(ctx,random,{color});
    blotches(ctx,random,22,"#5f7040",-.15,.1,4,12,.45);
    speckle(ctx,random,140,"#6f8048",-.2,.2,1,2);
  },
  crypt(ctx,random,{color}) {
    stones(ctx,random,{rows:4,base:color,mortar:"#17151b",round:false,jitter:.14});
    speckle(ctx,random,160,color,-.3,.1,1,1);
    ctx.strokeStyle="rgba(20,18,24,.7)";ctx.lineWidth=1;
    for (let i=0;i<6;i++) {
      let x=random()*size,y=random()*size;
      ctx.beginPath();ctx.moveTo(x,y);
      for (let k=0;k<4;k++) {x+=(random()-.5)*14;y+=(random()-.5)*14;ctx.lineTo(x,y);}
      ctx.stroke();
    }
  }
};

for (const [index,type] of groundTypes.entries()) {
  if (type.kit) continue; // art-tools/stone-tiles.py
  const canvas=createCanvas(size,size),ctx=canvas.getContext("2d");
  painters[type.style](ctx,makeRandom(1301+index*97),type);
  await writeFile(new URL(type.id+".png",output),canvas.encodeSync("png"));
}
console.log(`${groundTypes.filter(t=>!t.kit).length} texturas em motor/assets/cenario/chao/`);
