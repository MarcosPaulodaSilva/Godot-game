const stoneColors=[["#4d4649","#645653","#74625b"],["#404b53","#4f6066","#637478"],
  ["#494451","#62566c","#756683"]];
const runeColors=["#dbb77c","#93ccd0","#c9a9ec"];
const thresholds=["#514850","#424a51","#514b5b"];

function rune(ctx,x,y,width,height) {
  ctx.beginPath();ctx.moveTo(x,y-height);ctx.lineTo(x+width,y);ctx.lineTo(x,y+height);
  ctx.lineTo(x-width,y);ctx.closePath();ctx.stroke();
}

export function drawCryptFloorMarks(ctx) {
  ctx.save();ctx.lineWidth=2;
  for (const [y,r,color] of [[211,46,"#655650"],[12,51,"#536169"],[-224,66,"#594e66"]]) {
    ctx.strokeStyle=color;ctx.beginPath();ctx.ellipse(0,y,r,r*.47,0,0,Math.PI*2);ctx.stroke();
    rune(ctx,0,y,r*.58,r*.255);
    for (const x of [-r+10,r-10]) rune(ctx,x,y,4,3);
  }
  ctx.restore();
}

// A crypt wall block: courses of stone with a lit upper edge. The pattern depends only on
// the block's position and size, so each block is painted once and then reused.
export function drawCryptMasonry(ctx,{x,y,w,h},surfaces,scale=1) {
  const left=x-w/2,top=y-h;
  const paint=g=>paintMasonry(g,left,top,w,h);
  if (surfaces) surfaces.draw(ctx,`masonry:${left}:${top}:${w}:${h}`,left,top,w,h,g=>{g.translate(-left,-top);paint(g);},scale);
  else paint(ctx);
}

function paintMasonry(ctx,left,top,w,h) {
  const palette=stoneColors[top>141?0:top>-90?1:2];
  ctx.fillStyle="#24262e";ctx.fillRect(left,top,w,h);
  ctx.save();ctx.beginPath();ctx.rect(left+1,top+1,w-2,h-2);ctx.clip();
  for (let row=0;row<h;row+=8) for (let col=-10;col<w;col+=20) {
    const start=left+col+(row%16?9:0);
    ctx.fillStyle=palette[Math.abs(Math.round(start*37+top+row))%palette.length];
    ctx.fillRect(start,top+row+1,18,7);
    ctx.fillStyle="rgba(222,207,216,.18)";ctx.fillRect(start+1,top+row+1,14,1);
  }
  ctx.fillStyle="rgba(20,17,29,.42)";ctx.fillRect(left,top+h-4,w,4);
  ctx.restore();
}

export function drawCryptGate(ctx,[x,y,w,h],open,level) {
  ctx.save();
  if (open) {
    ctx.fillStyle=thresholds[level];ctx.fillRect(x,y,w,h);
    ctx.fillStyle="rgba(30,26,35,.32)";
    ctx.fillRect(x,y,4,h);ctx.fillRect(x+w-4,y,4,h);
    ctx.fillRect(x+4,y+h*.52,w-8,1);
    ctx.strokeStyle="rgba(201,189,168,.43)";ctx.lineWidth=1;
    for (const inset of [9,w-9]) rune(ctx,x+inset,y+h*.53,3,5);
    ctx.restore();return;
  }
  ctx.fillStyle="#282532";ctx.fillRect(x,y,w,h);
  ctx.fillStyle="#62536e";ctx.fillRect(x,y+1,w,3);ctx.fillRect(x,y+h-4,w,3);
  ctx.strokeStyle=runeColors[level];
  ctx.lineWidth=1;
  for (let px=x+8;px<x+w-5;px+=15) {
    ctx.fillStyle="#82708d";ctx.fillRect(px,y+3,4,h-6);
    ctx.fillStyle="#4e445f";ctx.fillRect(px+3,y+4,2,h-8);
    rune(ctx,px+2,y+h*.5,5,5);
  }
  ctx.globalAlpha=.55;ctx.strokeRect(x+2,y+4,w-4,h-8);
  ctx.restore();
}
