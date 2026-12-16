import { cryptWall } from "./data/crypt-chambers.js";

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

// Incrustações foscas. Só os avisos de combate usam bordas luminosas.
const markColors=["#655650","#536169","#685d56"];
export function drawCryptFloorMarks(ctx,cache,[cx,cy],style=0,chamber=0) {
  const r=46+chamber*5;
  cached(ctx,cache,`crypt:floor-marks:${chamber}`,cx-r-2,cy-r*.5-2,r*2+4,r+4,g=>paintFloorMarks(g,cx,cy,r,markColors[style],chamber));
}

function paintFloorMarks(ctx,cx,cy,r,color,chamber) {
  ctx.save();ctx.lineWidth=2;
  if (chamber===4) {
    ctx.beginPath();ctx.rect(cx-r-2,cy-r,r-21,2*r);ctx.rect(cx+23,cy-r,r-21,2*r);ctx.clip();
  }
  ctx.strokeStyle=color;ctx.beginPath();ctx.ellipse(cx,cy,r,r*.47,0,0,Math.PI*2);ctx.stroke();
  ctx.lineWidth=1;
  ctx.beginPath();ctx.ellipse(cx,cy,r*.82,r*.38,0,0,Math.PI*2);ctx.stroke();
  for(let i=0;i<24;i++) {
    const a=i*Math.PI/12,dx=Math.cos(a),dy=Math.sin(a)*.47;
    if(i%12===0) continue;
    ctx.beginPath();ctx.moveTo(cx+dx*r*.84,cy+dy*r*.84);
    ctx.lineTo(cx+dx*r*.97,cy+dy*r*.97);ctx.stroke();
  }
  ctx.lineWidth=1.5;
  if (chamber===1) {
    // Três raios partem de uma só pedra na sala da Sentinela.
    for (const side of [-1,0,1]) {
      ctx.beginPath();ctx.moveTo(cx,cy-r*.2);ctx.lineTo(cx+side*17,cy+5);ctx.stroke();
      rune(ctx,cx+side*17,cy+9,4,4);
    }
  } else if (chamber===2) {
    for (const side of [-1,1]) {
      rune(ctx,cx+side*9,cy,14,10);
      rune(ctx,cx+side*9,cy,6,4);
    }
  } else if (chamber===3) {
    for (const offset of [-10,0,10]) {
      ctx.beginPath();ctx.moveTo(cx-18,cy+offset-4);ctx.lineTo(cx,cy+offset+3);
      ctx.lineTo(cx+18,cy+offset-4);ctx.stroke();
    }
  } else if (chamber===4) {
    // O tapete da nave corre pelo centro. A cantaria termina nas duas bordas.
    for (const side of [-1,1]) {
      rune(ctx,cx+side*35,cy,9,14);
      rune(ctx,cx+side*35,cy,4,7);
    }
  } else rune(ctx,cx,cy,r*.58,r*.255);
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
    // Lit step edges make an open passage readable even without a quest marker.
    const stepCount=h>=22?4:2;
    for (let n=0;n<stepCount;n++) {
      const sy=y+6+Math.round(n*(h-6)/stepCount);
      ctx.fillStyle="rgba(17,13,15,.6)";ctx.fillRect(inner,sy,innerW,2);
      ctx.fillStyle="rgba(229,198,148,.56)";ctx.fillRect(inner,sy+2,innerW,1);
    }
    ctx.strokeStyle=runeColors[level];ctx.lineWidth=1;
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

// Floor details of each chamber (0.10.99): cracks, damp stains, loose stones and cobwebs
// in the corners, and a worn processional runner in the Guardian's nave. Painted once per
// chamber from a fixed seed, so every visit shows the same floor; nothing blocks the body.
const decorSeeds=[11,23,37,41,59];
function seeded(seed) {
  let s=seed>>>0||1;
  return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
}
export function drawCryptDecor(ctx,cache,rect,chamber=0,style=0) {
  cached(ctx,cache,`crypt:decor:${chamber}`,rect.x,rect.y,rect.w,rect.h,g=>paintDecor(g,rect,chamber,style));
}

function paintDecor(ctx,{x,y,w,h},chamber,style) {
  const random=seeded(decorSeeds[chamber]??7);
  const inner={x:x+cryptWall.side+6,y:y+cryptWall.north+6,w:w-2*cryptWall.side-12,h:h-cryptWall.north-cryptWall.south-12};
  const cx=x+w/2;
  ctx.save();
  if (style===2) {
    // Processional runner from the stairs to the Guardian's dais.
    const top=inner.y+70,bottom=inner.y+inner.h,half=24;
    ctx.fillStyle="rgba(70,18,26,.78)";ctx.fillRect(cx-half,top,half*2,bottom-top);
    ctx.fillStyle="rgba(120,34,40,.55)";ctx.fillRect(cx-half+4,top,half*2-8,bottom-top);
    ctx.fillStyle="rgba(201,160,92,.7)";
    ctx.fillRect(cx-half+3,top,2,bottom-top);ctx.fillRect(cx+half-5,top,2,bottom-top);
    ctx.strokeStyle="rgba(201,160,92,.45)";ctx.lineWidth=1;
    for (let ry=top+18;ry<bottom-10;ry+=34) {
      ctx.beginPath();ctx.moveTo(cx,ry-6);ctx.lineTo(cx+7,ry);ctx.lineTo(cx,ry+6);ctx.lineTo(cx-7,ry);ctx.closePath();ctx.stroke();
    }
    // Frayed, torn end and worn patches where feet passed.
    ctx.fillStyle="rgba(30,24,30,.55)";
    for (let i=0;i<6;i++) ctx.fillRect(cx-half+random()*half*2,top-2,3+random()*5,4+random()*6);
    for (let i=0;i<5;i++) {
      ctx.beginPath();ctx.ellipse(cx+(random()-.5)*20,top+random()*(bottom-top),5+random()*6,3+random()*3,0,0,Math.PI*2);ctx.fill();
    }
  }
  // Damp stains and soot.
  for (let i=0;i<14;i++) {
    const sx=inner.x+random()*inner.w,sy=inner.y+random()*inner.h,r=10+random()*26;
    const g=ctx.createRadialGradient(sx,sy,0,sx,sy,r);
    const tint=style===1?"24,36,44":style===2?"36,22,48":"30,24,20";
    g.addColorStop(0,`rgba(${tint},.32)`);g.addColorStop(1,`rgba(${tint},0)`);
    ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(sx,sy,r,r*.6,0,0,Math.PI*2);ctx.fill();
  }
  // Cracks: jagged dark lines with a pale lip on one side.
  for (let i=0;i<11;i++) {
    let px=inner.x+random()*inner.w,py=inner.y+random()*inner.h;
    const points=[[px,py]];
    let a=random()*Math.PI*2;
    for (let k=0;k<4+Math.floor(random()*4);k++) {
      a+=(random()-.5)*1.4;
      px+=Math.cos(a)*(6+random()*10);py+=Math.sin(a)*(4+random()*7);
      points.push([px,py]);
    }
    for (const [dy,color,width] of [[1,"rgba(170,150,130,.18)",1],[0,"rgba(12,10,14,.7)",1.3]]) {
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
      points.forEach(([qx,qy],k)=>k?ctx.lineTo(qx,qy+dy):ctx.moveTo(qx,qy+dy));
      ctx.stroke();
    }
  }
  // Loose stones and grit.
  for (let i=0;i<40;i++) {
    const sx=inner.x+random()*inner.w,sy=inner.y+random()*inner.h,s=1+random()*2.5;
    ctx.fillStyle="rgba(10,8,12,.45)";ctx.fillRect(sx+.8,sy+.8,s,s*.7);
    ctx.fillStyle=style===1?"rgba(120,130,134,.8)":"rgba(132,118,108,.8)";ctx.fillRect(sx,sy,s,s*.7);
  }
  if (style===1) {
    // Standing water: dark pools with a cold rim of light.
    for (let i=0;i<4;i++) {
      const sx=inner.x+30+random()*(inner.w-60),sy=inner.y+30+random()*(inner.h-60),rx=12+random()*18;
      ctx.fillStyle="rgba(20,32,42,.55)";ctx.beginPath();ctx.ellipse(sx,sy,rx,rx*.45,0,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle="rgba(150,190,205,.35)";ctx.lineWidth=1;
      ctx.beginPath();ctx.ellipse(sx-1,sy-1,rx*.8,rx*.32,0,Math.PI*1.1,Math.PI*1.8);ctx.stroke();
    }
  }
  // Cobwebs in the four inner corners.
  const corners=[[inner.x,inner.y,1,1],[inner.x+inner.w,inner.y,-1,1],[inner.x,inner.y+inner.h,1,-1],[inner.x+inner.w,inner.y+inner.h,-1,-1]];
  ctx.strokeStyle="rgba(215,210,200,.32)";ctx.lineWidth=.6;
  for (const [ox,oy,sx,sy] of corners) {
    const size=26+random()*14;
    ctx.beginPath();
    for (let k=0;k<=4;k++) {
      const a=k/4*Math.PI/2;
      ctx.moveTo(ox,oy);ctx.lineTo(ox+sx*Math.cos(a)*size,oy+sy*Math.sin(a)*size*.8);
    }
    for (let ring=1;ring<=3;ring++) {
      const rr=size*ring/3.4;
      for (let k=0;k<4;k++) {
        const a0=k/4*Math.PI/2,a1=(k+1)/4*Math.PI/2;
        ctx.moveTo(ox+sx*Math.cos(a0)*rr,oy+sy*Math.sin(a0)*rr*.8);
        ctx.quadraticCurveTo(ox+sx*Math.cos((a0+a1)/2)*rr*.8,oy+sy*Math.sin((a0+a1)/2)*rr*.64,
          ox+sx*Math.cos(a1)*rr,oy+sy*Math.sin(a1)*rr*.8);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}

// Iron sconces with a burning torch on the north wall, between the doors. Returns the points
// so the crypt light can open a halo at each flame.
export function cryptSconces(rect,doorSpans=[]) {
  const y=rect.y+cryptWall.north-12,points=[];
  for (let x=rect.x+90;x<=rect.x+rect.w-90;x+=140) {
    if (doorSpans.some(([left,width])=>x>left-36 && x<left+width+36)) continue;
    points.push([x,y]);
  }
  return points;
}

export function drawSconce(ctx,x,y,seconds=0,animate=true) {
  ctx.save();
  // Bracket.
  ctx.fillStyle="#1c181c";ctx.fillRect(x-1.5,y-2,3,9);
  ctx.fillStyle="#3a3236";ctx.fillRect(x-4,y+5,8,2.5);
  ctx.fillStyle="#5c4a3a";ctx.fillRect(x-2,y-9,4,8);
  // Flame: three layers that sway.
  const sway=animate?Math.sin(seconds*9+x)*1.2:0,tall=animate?1+.15*Math.sin(seconds*13+x*.3):1;
  for (const [color,wf,hf] of [["rgba(255,120,40,.9)",4,11],["rgba(255,190,80,.95)",2.8,8],["rgba(255,245,200,.95)",1.4,4.5]]) {
    ctx.fillStyle=color;ctx.beginPath();
    ctx.moveTo(x-wf,y-9);ctx.quadraticCurveTo(x-wf,y-9-hf*tall*.6,x+sway,y-9-hf*tall);
    ctx.quadraticCurveTo(x+wf,y-9-hf*tall*.6,x+wf,y-9);ctx.closePath();ctx.fill();
  }
  ctx.restore();
}

// The obstacle blocks of each expedition plan (data/crypt-chambers.js) used to be drawn as
// slabs the colour of the floor, and read like stones dropped in the middle of the room.
// Since 0.10.99 the same blocks (same collision) are drawn as what they would be in a crypt:
// a tall block is a stone column, a short wide one a closed tomb. Long low blocks stay walls.
export function obstacleShape({w,h}) {
  if (h>w*1.4) return "column";
  if (w<=60) return "tomb";
  return "wall";
}

const columnStone=[["#8a7c70","#b3a493","#5a4f48"],["#76848a","#a3b0b4","#4a555a"],["#7e7590","#a69cbc","#504860"]];
// Render the same obstacle silhouettes in the editor and in play.
export function drawCryptObstacle(ctx,cache,p,texture) {
  const shape=obstacleShape(p);
  if (shape==="column") drawCryptColumn(ctx,cache,p,p.style,texture);
  else if (shape==="tomb") drawCryptTomb(ctx,cache,p,p.style,p.seed,texture);
  else drawCryptMasonry(ctx,p,cache,texture,p.style,p.origin);
}

function stoneGrain(ctx,texture,style,x,y,w,h) {
  if (!texture) return;
  ctx.save();
  ctx.globalAlpha=.43;
  ctx.drawImage(texture,Math.floor(Math.abs(x*3))%1000,style*(capStrip+faceStrip)*wallScale,
    w*2,Math.min(h,capStrip)*2,x,y,w,h);
  ctx.restore();
}

export function drawCryptColumn(ctx,cache,{x,y,w,h},style=0,texture=null) {
  const tall=Math.round(h+46),left=x-w/2;
  cached(ctx,cache,`crypt:column:${x}:${y}:${w}:${h}:${style}`,left-6,y-tall-4,w+12,tall+12,g=>{
    paintColumn(g,x,y,w,tall,columnStone[style]??columnStone[0]);
    const top=y-tall,shaft=w*.62;
    stoneGrain(g,texture,style,x-shaft/2,top+10,shaft,tall-22);
    stoneGrain(g,texture,style,left-2,top,w+4,11);
    stoneGrain(g,texture,style,left,y-12,w,12);
    // Recess the shaft under the capital, keeping the stone grain visible.
    const shade=g.createLinearGradient(0,top+17,0,y-17);
    shade.addColorStop(0,"rgba(14,11,21,.68)");
    shade.addColorStop(.16,"rgba(14,11,21,0)");
    shade.addColorStop(.8,"rgba(14,11,21,0)");
    shade.addColorStop(1,"rgba(14,11,21,.4)");
    g.fillStyle=shade;g.fillRect(x-shaft/2,top+17,shaft,tall-34);
    for (const [sx,sy,width] of [[left-2,top,w+4],[left,y-12,w]]) {
      g.fillStyle="rgba(255,223,173,.55)";
      g.fillRect(sx+1,sy,width-3,1);
      g.fillRect(sx+1,sy+1,2,4);
      g.fillStyle="rgba(20,14,24,.55)";
      g.fillRect(sx,sy+5,width,2);
      g.fillRect(sx+width-4,sy+1,4,10);
      // Chipped lip with a small exposed facet.
      g.fillRect(sx+width*.32,sy,3,2);
      g.fillStyle="rgba(255,223,173,.4)";
      g.fillRect(sx+width*.32,sy+2,2,1);
    }
    for (const band of [top+11,y-17]) {
      g.fillStyle="#29242a";g.fillRect(left+2,band,w-4,6);
      g.fillStyle="#7f6547";g.fillRect(left+3,band+1,w-6,3);
      g.fillStyle="#d3b37d";g.fillRect(left+3,band+1,w-6,1);
      for (const dx of [-5,0,5]) g.fillRect(x+dx-1,band+3,2,1);
    }
    const cy=top+tall*.47;
    g.fillStyle="rgba(255,223,173,.4)";g.fillRect(x-5,cy-9,10,20);
    g.fillStyle="#231e29";g.fillRect(x-5,cy-10,10,20);
    const tint=runeColors[style]??runeColors[0];
    const glint=g.createRadialGradient(x,cy,0,x,cy,9);
    glint.addColorStop(0,tint+"80");
    glint.addColorStop(1,tint+"00");
    g.fillStyle=glint;g.fillRect(x-9,cy-9,18,18);
    g.strokeStyle=tint;g.lineWidth=1;
    rune(g,x,cy,3,6);
  });
}

function paintColumn(ctx,x,y,w,tall,[mid,light,dark]) {
  ctx.save();
  // Shadow on the floor.
  ctx.fillStyle="rgba(8,6,10,.45)";
  ctx.beginPath();ctx.ellipse(x+3,y+1,w*.72,5,0,0,Math.PI*2);ctx.fill();
  const shaft=w*.62,top=y-tall;
  // Plinth.
  ctx.fillStyle=dark;ctx.fillRect(x-w/2,y-9,w,9);
  ctx.fillStyle=mid;ctx.fillRect(x-w/2,y-12,w,4);
  ctx.fillStyle=light;ctx.fillRect(x-w/2,y-12,w,1.5);
  // Shaft with light from the upper left and fluting.
  const g=ctx.createLinearGradient(x-shaft/2,0,x+shaft/2,0);
  g.addColorStop(0,light);g.addColorStop(.35,mid);g.addColorStop(1,dark);
  ctx.fillStyle=g;ctx.fillRect(x-shaft/2,top+10,shaft,tall-22);
  ctx.strokeStyle="rgba(20,16,20,.35)";ctx.lineWidth=.8;
  for (const f of [-.25,0,.25]) {ctx.beginPath();ctx.moveTo(x+f*shaft,top+12);ctx.lineTo(x+f*shaft,y-13);ctx.stroke();}
  // A crack and a band of moss near the foot.
  ctx.strokeStyle="rgba(15,12,16,.6)";ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(x+shaft*.2,top+22);ctx.lineTo(x+shaft*.05,top+30);ctx.lineTo(x+shaft*.18,top+38);ctx.stroke();
  ctx.fillStyle="rgba(70,96,58,.45)";ctx.fillRect(x-shaft/2,y-18,shaft*.55,5);
  // Capital.
  ctx.fillStyle=dark;ctx.fillRect(x-w/2-2,top+4,w+4,7);
  ctx.fillStyle=mid;ctx.fillRect(x-w/2-2,top,w+4,5);
  ctx.fillStyle=light;ctx.fillRect(x-w/2-2,top,w+4,1.5);
  ctx.restore();
}

const tombStone=[["#7a6e66","#978a7f","#4d4541"],["#66727a","#8794a0","#414b52"],["#6c6479","#8a80a0","#463f52"]];
export function drawCryptTomb(ctx,cache,{x,y,w,h},style=0,seed=0,texture=null) {
  const left=x-w/2,rise=12;
  cached(ctx,cache,`crypt:tomb:${x}:${y}:${w}:${h}:${style}:${seed%3}`,left-4,y-h-rise-4,w+10,h+rise+12,g=>
    {
      paintTomb(g,x,y,w,h,rise,tombStone[style]??tombStone[0],seed%3);
      const top=y-h-rise;
      stoneGrain(g,texture,style,left,top,w,h+rise);
      g.strokeStyle="#423737";g.lineWidth=1;g.strokeRect(left+3,top+3,w-6,h-6);
      for (const dx of [4,w-7]) for (const dy of [4,h-7]) {
        g.fillStyle="#b89b66";g.fillRect(left+dx,top+dy,3,3);
      }
    });
}

function paintTomb(ctx,x,y,w,h,rise,[mid,light,dark],variant) {
  const left=x-w/2,top=y-h;
  ctx.save();
  ctx.fillStyle="rgba(8,6,10,.45)";ctx.fillRect(left+3,y-2,w,6);
  // Front face (the side toward the camera) and the lid seen from above.
  ctx.fillStyle=dark;ctx.fillRect(left,y-rise,w,rise);
  ctx.fillStyle="rgba(0,0,0,.25)";ctx.fillRect(left,y-3,w,3);
  const lid=ctx.createLinearGradient(0,top-rise,0,y-rise);
  lid.addColorStop(0,light);lid.addColorStop(1,mid);
  ctx.fillStyle=lid;ctx.fillRect(left,top-rise,w,h);
  ctx.strokeStyle="rgba(20,16,20,.55)";ctx.lineWidth=1;ctx.strokeRect(left+.5,top-rise+.5,w-1,h-1);
  ctx.strokeStyle="rgba(230,220,200,.25)";ctx.beginPath();ctx.moveTo(left+1,top-rise+1);ctx.lineTo(left+w-1,top-rise+1);ctx.stroke();
  // Carving on the lid: a cross, a sword or a rune, depending on the tomb.
  const cx=x,cy=top-rise+h/2;
  ctx.strokeStyle="rgba(30,24,28,.6)";ctx.lineWidth=1.6;ctx.beginPath();
  if (variant===0) {ctx.moveTo(cx,cy-h*.32);ctx.lineTo(cx,cy+h*.32);ctx.moveTo(cx-w*.14,cy-h*.08);ctx.lineTo(cx+w*.14,cy-h*.08);}
  else if (variant===1) {ctx.moveTo(cx-w*.3,cy);ctx.lineTo(cx+w*.22,cy);ctx.moveTo(cx+w*.14,cy-h*.18);ctx.lineTo(cx+w*.14,cy+h*.18);}
  else {ctx.moveTo(cx,cy-h*.3);ctx.lineTo(cx+w*.12,cy);ctx.lineTo(cx,cy+h*.3);ctx.lineTo(cx-w*.12,cy);ctx.closePath();}
  ctx.stroke();
  // Front panels.
  ctx.strokeStyle="rgba(230,220,200,.12)";ctx.lineWidth=1;
  for (let i=0;i<3;i++) ctx.strokeRect(left+3+i*(w-6)/3+1,y-rise+3,(w-6)/3-2,rise-6);
  ctx.restore();
}
