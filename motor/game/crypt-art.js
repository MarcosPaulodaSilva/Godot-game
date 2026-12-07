const stoneColors=[["#4d4649","#645653","#74625b"],["#404b53","#4f6066","#637478"],
  ["#494451","#62566c","#756683"]];
const runeColors=["#dbb77c","#93ccd0","#c9a9ec"];
const thresholds=["#514850","#424a51","#514b5b"];

function rune(ctx,x,y,width,height) {
  ctx.beginPath();ctx.moveTo(x,y-height);ctx.lineTo(x+width,y);ctx.lineTo(x,y+height);
  ctx.lineTo(x-width,y);ctx.closePath();ctx.stroke();
}

// Draws `paint` (in world coordinates) inside the box (x, y, w, h) through the surface
// cache when there is one, so static crypt details cost one drawImage per frame.
function cached(ctx,{surfaces,scale=1}={},key,x,y,w,h,paint) {
  if (!surfaces) return paint(ctx);
  surfaces.draw(ctx,key,x,y,w,h,g=>{g.translate(-x,-y);paint(g);},scale);
}

export function drawCryptFloorMarks(ctx,cache) {
  cached(ctx,cache,"crypt:floor-marks",-72,-260,144,500,paintFloorMarks);
}

function paintFloorMarks(ctx) {
  ctx.save();ctx.lineWidth=2;
  for (const [y,r,color] of [[211,46,"#655650"],[12,51,"#536169"],[-224,66,"#594e66"]]) {
    ctx.strokeStyle=color;ctx.beginPath();ctx.ellipse(0,y,r,r*.47,0,0,Math.PI*2);ctx.stroke();
    rune(ctx,0,y,r*.58,r*.255);
    for (const x of [-r+10,r-10]) rune(ctx,x,y,4,3);
  }
  ctx.restore();
}

// A crypt wall block seen in the game's three-quarter view: a lit cap of irregular
// slabs on top, a darker front face of stone courses below it and a shadow cast on the
// floor to the south. The flat running bond of the old blocks read as floor tiles; the
// raised face makes every blocking piece read as wall. The pattern depends only on the
// block's position and size, so each block is painted once and then reused.
const castShadow=7;
// `texture` is terrain/crypt-wall.png (art-tools/crypt-terrain.py): for each chamber a cap
// strip 80 units tall and a face strip 40 units tall, both as wide as the crypt, two pixels
// per unit. A block takes the slice under its own position, so neighbouring blocks join
// without seams. Without the texture (tests, a missing file) the stones are drawn here.
export function drawCryptMasonry(ctx,{x,y,w,h},cache,texture=null) {
  const left=x-w/2,top=y-h;
  cached(ctx,cache,`masonry:${left}:${top}:${w}:${h}:${texture?1:0}`,left-1,top-1,w+2,h+castShadow+1,
    g=>texture?paintTexturedMasonry(g,texture,left,top,w,h):paintMasonry(g,left,top,w,h));
}

const wallScale=2,capStrip=80,faceStrip=40,crypt=[700,680];
function paintTexturedMasonry(ctx,texture,left,top,w,h) {
  const chamber=top>141?0:top>-90?1:2;
  const tall=h>w*1.4;
  const face=tall?Math.min(12,h*.3):Math.max(8,Math.min(faceStrip,Math.round(h*.6)));
  const cap=h-face;
  const sx=Math.max(0,Math.min((crypt[0]-w),left+crypt[0]/2))*wallScale;
  const row=chamber*(capStrip+faceStrip)*wallScale;
  ctx.save();
  const fall=ctx.createLinearGradient(0,top+h,0,top+h+castShadow);
  fall.addColorStop(0,"rgba(8,6,12,.62)");fall.addColorStop(1,"rgba(8,6,12,0)");
  ctx.fillStyle=fall;ctx.fillRect(left+1,top+h,w-1,castShadow);
  // Cap seen from above, slice by slice down the block if it is taller than the strip.
  for (let y=0;y<cap;y+=capStrip) {
    const part=Math.min(capStrip,cap-y);
    const sy=row+((top+crypt[1]/2+y)%(capStrip-part+1))*wallScale;
    ctx.drawImage(texture,sx,sy,w*wallScale,part*wallScale,left,top+y,w,part);
  }
  ctx.drawImage(texture,sx,row+capStrip*wallScale,w*wallScale,face*wallScale,left,top+cap,w,face);
  const depth=ctx.createLinearGradient(0,top+cap,0,top+h);
  depth.addColorStop(0,"rgba(14,11,20,.05)");depth.addColorStop(1,"rgba(14,11,20,.55)");
  ctx.fillStyle=depth;ctx.fillRect(left,top+cap,w,face);
  ctx.fillStyle="rgba(236,222,240,.28)";ctx.fillRect(left,top,w,1);
  ctx.fillStyle="rgba(10,8,14,.7)";ctx.fillRect(left,top+cap-.5,w,1.5);
  ctx.fillStyle="rgba(10,8,14,.6)";ctx.fillRect(left,top+h-1.5,w,1.5);
  ctx.fillStyle="rgba(10,8,14,.45)";ctx.fillRect(left,top,1,h);ctx.fillRect(left+w-1,top,1,h);
  ctx.restore();
}

function paintMasonry(ctx,left,top,w,h) {
  const palette=stoneColors[top>141?0:top>-90?1:2];
  const hash=n=>Math.abs(Math.round(Math.sin(n*12.9898+left*78.233+top*37.719)*43758.5453))%997;
  const cap=Math.max(6,Math.min(14,Math.round(h*.42))),face=h-cap;
  ctx.save();
  // Shadow on the floor below the face.
  const fall=ctx.createLinearGradient(0,top+h,0,top+h+castShadow);
  fall.addColorStop(0,"rgba(10,8,14,.5)");fall.addColorStop(1,"rgba(10,8,14,0)");
  ctx.fillStyle=fall;ctx.fillRect(left+2,top+h,w-2,castShadow);
  ctx.fillStyle="#1b1a21";ctx.fillRect(left,top,w,h);
  ctx.beginPath();ctx.rect(left+1,top+1,w-2,h-2);ctx.clip();
  // Front face: courses of dressed stone, darkening toward the floor.
  for (let row=0,i=0;row<face;row+=7,i++) for (let col=-12+(i%2)*8;col<w;col+=16) {
    const start=left+col;
    ctx.fillStyle=palette[hash(start+row*3)%2];
    ctx.fillRect(start+.5,top+cap+row+.5,15,6);
    ctx.fillStyle="rgba(230,214,222,.10)";ctx.fillRect(start+1,top+cap+row+.5,13,1);
  }
  const depth=ctx.createLinearGradient(0,top+cap,0,top+h);
  depth.addColorStop(0,"rgba(16,13,22,.15)");depth.addColorStop(1,"rgba(16,13,22,.62)");
  ctx.fillStyle=depth;ctx.fillRect(left,top+cap,w,face);
  // Cap: lighter slabs of uneven length with a lit northern rim.
  ctx.fillStyle="#2a2731";ctx.fillRect(left,top,w,cap);
  for (let row=0,i=0;row<cap;i++) {
    const rh=Math.min(cap-row,5+hash(i*7)%4);
    for (let col=-hash(i*11)%14;col<w;) {
      const sw=11+hash(col*5+i*13)%13;
      ctx.fillStyle=palette[1+hash(col+i*29)%2];
      ctx.fillRect(left+col+.6,top+row+.6,sw-1.2,rh-1.2);
      ctx.fillStyle="rgba(240,228,236,.13)";ctx.fillRect(left+col+1,top+row+.6,sw-2.4,1);
      col+=sw;
    }
    row+=rh;
  }
  ctx.fillStyle="rgba(236,222,232,.30)";ctx.fillRect(left,top,w,1.5);
  ctx.fillStyle="rgba(12,10,16,.65)";ctx.fillRect(left,top+cap-1,w,2);
  ctx.fillStyle="rgba(12,10,16,.55)";ctx.fillRect(left,top+h-2,w,2);
  ctx.restore();
  ctx.strokeStyle="rgba(10,9,13,.75)";ctx.lineWidth=1;ctx.strokeRect(left+.5,top+.5,w-1,h-1);
}

export function drawCryptGate(ctx,span,open,level,cache) {
  const [x,y,w,h]=span;
  cached(ctx,cache,`crypt:gate:${span}:${open?1:0}:${level}`,x-2,y-2,w+4,h+4,g=>paintGate(g,span,open,level));
}

function paintGate(ctx,[x,y,w,h],open,level) {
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
