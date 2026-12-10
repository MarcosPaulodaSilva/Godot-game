import { mkdir,writeFile } from "node:fs/promises";
import { createCanvas } from "@napi-rs/canvas";

const output=new URL("../assets/new-world/prop/",import.meta.url);
const wood={ink:"#35271e",shadow:"#543627",edge:"#755039",face:"#9b6944",top:"#b88655",light:"#d8aa6f"};
const parchment={dark:"#89734e",face:"#c6ac73",light:"#ead49c"};
const brass={dark:"#60432e",face:"#9a6b3d",light:"#d3a45d",shine:"#f1c579"};
const fill=(ctx,color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};

async function piece(name,w,h,draw) {
  const surface=createCanvas(w,h);
  const ctx=surface.getContext("2d");
  draw(ctx);
  // Short bands of grain connect the new wood with the painted fittings.
  const pixels=ctx.getImageData(0,0,w,h), data=pixels.data;
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
    const i=(y*w+x)*4,r=data[i],g=data[i+1],b=data[i+2];
    if (data[i+3]!==255 || r-g<15 || g-b<12 || r>200) continue;
    const grain=((Math.floor(x/3)*23+y*19+(x%7===0?3:0))%11)-5;
    data[i]+=grain;data[i+1]+=grain;data[i+2]+=Math.round(grain*.6);
  }
  ctx.putImageData(pixels,0,0);
  await writeFile(new URL(name+".png",output),surface.encodeSync("png"));
}

function book(ctx,x,y,w,h,color) {
  fill(ctx,wood.ink,x,y,w,h);
  fill(ctx,color,x+1,y+1,w-2,h-2);
  fill(ctx,parchment.light,x+2,y+h-3,w-3,1);
}

function scroll(ctx,x,y) {
  fill(ctx,wood.ink,x,y,10,6);
  fill(ctx,parchment.dark,x+1,y+1,8,4);
  fill(ctx,parchment.light,x+2,y+1,6,2);
  fill(ctx,parchment.face,x+1,y+3,2,2);
}

function tabletop(ctx,finish) {
  for (const x of [4,48]) {
    fill(ctx,wood.ink,x,15,7,14);
    fill(ctx,wood.edge,x+1,16,5,11);
    fill(ctx,wood.face,x+1,16,2,10);
    fill(ctx,wood.ink,x-1,27,9,2);
  }
  fill(ctx,wood.ink,8,22,43,4);
  fill(ctx,wood.shadow,9,22,41,2);
  for (const [y,margin] of [[5,5],[6,4],[7,3],[8,2],[9,1]]) fill(ctx,wood.ink,margin,y,58-margin*2,1);
  fill(ctx,wood.ink,0,10,58,9);
  fill(ctx,wood.top,6,6,46,2);
  fill(ctx,wood.top,4,8,50,2);
  fill(ctx,wood.top,2,10,54,4);
  fill(ctx,wood.light,6,6,46,1);
  for (const [x,y,w] of [[5,9,15],[23,9,17],[12,12,27],[45,11,8]]) fill(ctx,wood.face,x,y,w,1);
  fill(ctx,wood.edge,1,14,56,4);
  fill(ctx,wood.top,2,14,54,1);
  fill(ctx,wood.shadow,3,17,52,1);
  fill(ctx,wood.light,5,18,2,4);
  fill(ctx,wood.light,49,18,2,4);
  finish(ctx);
}

await mkdir(output,{recursive:true});

await piece("palaceDesk",58,29,ctx=>tabletop(ctx,g=>{
  fill(g,"#3b3024",19,6,19,15);
  fill(g,"#476058",20,6,17,13);
  fill(g,"#688071",21,7,15,10);
  fill(g,brass.light,20,18,17,1);
  scroll(g,6,6);
  fill(g,parchment.dark,42,8,11,5);
  fill(g,parchment.light,43,8,9,4);
  fill(g,"#7c4039",48,10,2,1);
}));

await piece("archiveDesk",58,29,ctx=>tabletop(ctx,g=>{
  book(g,7,7,12,6,"#655071");
  book(g,22,6,16,7,"#57634b");
  fill(g,parchment.light,24,7,12,3);
  fill(g,parchment.dark,29,7,1,3);
  fill(g,wood.ink,48,7,4,4);
  fill(g,"#536479",49,7,2,2);
  fill(g,parchment.light,51,5,3,1);
  fill(g,brass.dark,39,10,7,2);
  fill(g,brass.light,40,8,5,2);
  fill(g,brass.face,41,6,3,2);
  fill(g,"#ffd587",42,4,1,2);
}));

await piece("palaceChair",19,27,ctx=>{
  fill(ctx,wood.ink,4,1,11,15);
  fill(ctx,wood.edge,5,2,9,13);
  fill(ctx,wood.light,6,3,7,1);
  fill(ctx,"#693d38",7,5,5,7);
  fill(ctx,wood.ink,3,13,13,6);
  fill(ctx,wood.top,4,14,11,3);
  fill(ctx,wood.edge,4,17,11,1);
  for (const x of [4,13]) {
    fill(ctx,wood.ink,x,18,2,8);
    fill(ctx,wood.face,x,18,1,6);
  }
});

const bookColors=["#824a3d","#667050","#9c7548","#4e615f","#b2915e","#6c5267"];
function books(ctx,x,y,count,offset) {
  for (let i=0;i<count;i++) {
    const height=5+(i+offset)%4;
    const color=bookColors[(i*5+offset)%bookColors.length];
    fill(ctx,color,x+i*3,y-height,2,height);
    fill(ctx,parchment.face,x+i*3,y-height+1,2,1);
  }
}

await piece("archiveWallCase",50,51,ctx=>{
  fill(ctx,wood.ink,1,3,48,47);
  fill(ctx,wood.face,2,4,46,45);
  fill(ctx,wood.ink,3,10,44,30);
  fill(ctx,wood.top,3,4,44,2);
  fill(ctx,wood.light,4,5,42,1);
  for (const [i,y] of [19,29,39].entries()) {
    books(ctx,6,y,6,i);
    books(ctx,27,y,6,i+2);
    fill(ctx,wood.edge,4,y,42,2);
    fill(ctx,wood.top,5,y,40,1);
  }
  for (const x of [3,24,45]) {
    fill(ctx,wood.edge,x,7,2,35);
    fill(ctx,wood.top,x,7,1,31);
  }
  fill(ctx,wood.shadow,4,42,42,5);
  fill(ctx,wood.face,6,43,38,3);
  fill(ctx,brass.light,22,44,5,1);
  fill(ctx,wood.ink,0,47,50,3);
  fill(ctx,wood.edge,2,47,46,1);
});

await piece("archiveLowCase",49,28,ctx=>{
  fill(ctx,wood.ink,1,3,47,23);
  fill(ctx,wood.edge,2,4,45,21);
  fill(ctx,wood.top,3,4,43,3);
  fill(ctx,wood.ink,5,9,39,12);
  books(ctx,7,19,11,4);
  fill(ctx,wood.top,5,20,39,1);
  fill(ctx,wood.face,4,22,41,2);
  fill(ctx,wood.ink,3,25,5,2);
  fill(ctx,wood.ink,41,25,5,2);
});

await piece("palaceSconce",20,24,ctx=>{
  fill(ctx,brass.dark,8,10,4,13);
  fill(ctx,brass.face,9,10,2,11);
  fill(ctx,brass.light,4,14,12,2);
  fill(ctx,brass.dark,3,12,3,4);
  fill(ctx,brass.dark,14,12,3,4);
  for (const x of [4,15]) {
    fill(ctx,parchment.face,x,7,2,6);
    fill(ctx,brass.light,x,3,2,3);
    fill(ctx,"#ffe6a1",x,3,1,2);
  }
});

await piece("cityNotice",28,35,ctx=>{
  fill(ctx,"#302e2d",2,29,24,6);
  fill(ctx,"#827864",3,29,22,4);
  fill(ctx,"#ae9a78",4,29,20,1);
  for (const x of [4,21]) {
    fill(ctx,wood.ink,x,8,3,22);
    fill(ctx,wood.face,x+1,8,1,20);
  }
  fill(ctx,wood.ink,2,4,24,22);
  fill(ctx,wood.shadow,3,5,22,20);
  fill(ctx,wood.top,4,5,20,2);
  fill(ctx,"#465d78",5,7,18,4);
  fill(ctx,brass.light,12,8,4,1);
  for (const [x,y,w,h] of [[5,13,7,8],[14,12,8,10],[9,21,5,3]]) {
    fill(ctx,parchment.dark,x,y,w,h);
    fill(ctx,parchment.face,x+1,y+1,w-2,h-2);
    fill(ctx,parchment.light,x+1,y+1,w-2,1);
    fill(ctx,wood.edge,x+2,y+3,w-4,1);
  }
});
