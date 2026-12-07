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

// The carved circle in the middle of each chamber: the larger the chamber's rank, the
// larger the circle (the Guardian's nave has the widest).
const markColors=["#655650","#536169","#594e66"];
export function drawCryptFloorMarks(ctx,cache,[cx,cy],style=0,chamber=0) {
  const r=46+chamber*5;
  cached(ctx,cache,`crypt:floor-marks:${chamber}`,cx-r-2,cy-r*.5-2,r*2+4,r+4,g=>paintFloorMarks(g,cx,cy,r,markColors[style]));
}

function paintFloorMarks(ctx,cx,cy,r,color) {
  ctx.save();ctx.lineWidth=2;
  ctx.strokeStyle=color;ctx.beginPath();ctx.ellipse(cx,cy,r,r*.47,0,0,Math.PI*2);ctx.stroke();
  rune(ctx,cx,cy,r*.58,r*.255);
  for (const x of [-r+10,r-10]) rune(ctx,cx+x,cy,4,3);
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
// `style` picks the chamber's stone (0 earth, 1 damp, 2 rune) and `origin` is the x of the
// chamber's centre, so the texture slice follows the block inside its own chamber.
export function drawCryptMasonry(ctx,{x,y,w,h},cache,texture=null,style=0,origin=0) {
  const left=x-w/2,top=y-h;
  cached(ctx,cache,`masonry:${left}:${top}:${w}:${h}:${style}:${texture?1:0}`,left-1,top-1,w+2,h+castShadow+1,
    g=>texture?paintTexturedMasonry(g,texture,left,top,w,h,style,origin):paintMasonry(g,left,top,w,h,style));
}

const wallScale=2,capStrip=80,faceStrip=40,crypt=[700,680];
function paintTexturedMasonry(ctx,texture,left,top,w,h,chamber,origin) {
  const tall=h>w*1.4;
  const face=tall?Math.min(12,h*.3):Math.max(8,Math.min(faceStrip,Math.round(h*.6)));
  const cap=h-face;
  const sx=Math.max(0,Math.min((crypt[0]-w),left-origin+crypt[0]/2))*wallScale;
  const row=chamber*(capStrip+faceStrip)*wallScale;
  ctx.save();
  const fall=ctx.createLinearGradient(0,top+h,0,top+h+castShadow);
  fall.addColorStop(0,"rgba(8,6,12,.62)");fall.addColorStop(1,"rgba(8,6,12,0)");
  ctx.fillStyle=fall;ctx.fillRect(left+1,top+h,w-1,castShadow);
  // Cap seen from above, slice by slice down the block if it is taller than the strip.
  for (let y=0;y<cap;y+=capStrip) {
    const part=Math.min(capStrip,cap-y);
    const sy=row+((((top+crypt[1]/2+y)%(capStrip-part+1))+(capStrip-part+1))%(capStrip-part+1))*wallScale;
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

function paintMasonry(ctx,left,top,w,h,style=0) {
  const palette=stoneColors[style]??stoneColors[0];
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

// A gate in the crypt wall, in the same three-quarter view as the masonry: two stone
// jambs, and between them either the iron portcullis (closed, with the chamber's rune
// glowing on it) or the open passage, where the floor runs through and only the
// portcullis teeth show at the top. Flat fills and paths only (no gradients), so it
// draws on every canvas.
const iron={dark:"#1d1b22",mid:"#3c3944",light:"#6b6676",rust:"#5a4436"};
const jambStone=[["#6a5f58","#57504b","#7a6e64"],["#58646a","#4a545a","#6a767a"],["#615a6e","#524b5e","#736a80"]];
function paintGate(ctx,[x,y,w,h],open,level) {
  ctx.save();
  const jamb=Math.min(8,Math.max(4,w*.08)),cap=Math.min(12,Math.max(5,Math.round(h*.4)));
  const inner=x+jamb,innerW=w-jamb*2;
  const [stone,shadow,lit]=jambStone[level]??jambStone[0];
  // Passage floor: worn threshold slabs, darker toward the wall's shadow.
  ctx.fillStyle=thresholds[level];ctx.fillRect(inner,y,innerW,h);
  ctx.fillStyle="rgba(12,10,16,.45)";ctx.fillRect(inner,y,innerW,Math.min(h,cap+2));
  ctx.fillStyle="rgba(12,10,16,.25)";ctx.fillRect(inner,y+cap+2,innerW,2);
  for (let sx=inner+innerW/3;sx<inner+innerW-2;sx+=innerW/3) {ctx.fillStyle="rgba(12,10,16,.4)";ctx.fillRect(sx,y+cap,1,h-cap);}
  ctx.fillStyle="rgba(230,220,235,.10)";ctx.fillRect(inner,y+h-2,innerW,1);
  if (open) {
    // Raised portcullis: only the row of teeth hangs below the lintel.
    ctx.fillStyle=iron.dark;ctx.fillRect(inner,y,innerW,3);
    for (let px=inner+2;px<inner+innerW-1;px+=6) {
      ctx.beginPath();ctx.moveTo(px,y+3);ctx.lineTo(px+3,y+3);ctx.lineTo(px+1.5,y+6);ctx.closePath();
      ctx.fillStyle=iron.mid;ctx.fill();
    }
    ctx.strokeStyle="rgba(201,189,168,.35)";ctx.lineWidth=1;
    for (const inset of [10,innerW-10]) rune(ctx,inner+inset,y+h*.62,3,4);
  } else {
    // Dark recess behind the bars.
    ctx.fillStyle="rgba(8,6,12,.72)";ctx.fillRect(inner,y,innerW,h-2);
    const bars=Math.max(3,Math.round(innerW/7));
    const step=innerW/bars;
    for (const by of [y+3,y+h*.55]) {
      ctx.fillStyle=iron.dark;ctx.fillRect(inner,by,innerW,3);
      ctx.fillStyle=iron.light;ctx.fillRect(inner,by,innerW,1);
    }
    for (let i=0;i<=bars;i++) {
      const px=inner+i*step-1.5;
      ctx.fillStyle=iron.dark;ctx.fillRect(px,y,3,h-2);
      ctx.fillStyle=iron.mid;ctx.fillRect(px+.5,y,2,h-3);
      ctx.fillStyle=iron.light;ctx.fillRect(px+.5,y,1,h-3);
      if (i%3===1) {ctx.fillStyle=iron.rust;ctx.fillRect(px+1,y+h*.7,1.5,3);}
      ctx.beginPath();ctx.moveTo(px,y+h-2);ctx.lineTo(px+3,y+h-2);ctx.lineTo(px+1.5,y+h+1);ctx.closePath();
      ctx.fillStyle=iron.mid;ctx.fill();
    }
    // The chamber's seal: a rune plate in the middle of the portcullis.
    const cx=inner+innerW/2,cy=y+h*.5;
    ctx.fillStyle=iron.dark;ctx.fillRect(cx-7,cy-6,14,12);
    ctx.fillStyle=iron.mid;ctx.fillRect(cx-6,cy-5,12,10);
    ctx.strokeStyle=runeColors[level];ctx.lineWidth=1.4;rune(ctx,cx,cy,4.5,4.5);
    ctx.globalAlpha=.35;ctx.lineWidth=3;rune(ctx,cx,cy,5.5,5.5);ctx.globalAlpha=1;
  }
  // Jambs: a cap of stone with a lit rim and a darker face below it, like the walls.
  for (const jx of [x,x+w-jamb]) {
    ctx.fillStyle=shadow;ctx.fillRect(jx,y,jamb,h);
    ctx.fillStyle=lit;ctx.fillRect(jx,y,jamb,cap);
    ctx.fillStyle=stone;ctx.fillRect(jx+.5,y+1,jamb-1,cap-1.5);
    for (let row=y+cap+1;row<y+h-1;row+=5) {ctx.fillStyle="rgba(10,8,14,.45)";ctx.fillRect(jx,row,jamb,1);}
    ctx.fillStyle="rgba(240,230,240,.3)";ctx.fillRect(jx,y,jamb,1);
    ctx.fillStyle="rgba(10,8,14,.6)";ctx.fillRect(jx,y+cap-.5,jamb,1.2);
    ctx.fillStyle="rgba(10,8,14,.55)";ctx.fillRect(jx===x?jx+jamb-1:jx,y,1,h);
  }
  ctx.restore();
}
