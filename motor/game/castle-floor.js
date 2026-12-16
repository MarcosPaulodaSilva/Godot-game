import { mapPalette } from "./pixel-art.js";
import { archiveDoor, castleEastWall, castleEntrance, castleRugs } from "./data/castle-interiors.js";

// The room painting has crooked runners baked into it. Continue the stone/plank
// courses from the adjacent aisle at the same source Y, then draw the textiles in world coordinates.
const repairs={
  hall:{x:464,y:201,w:308,h:593},
  archives:{x:492,y:456,w:308,h:338}
};

function restoreFloor(ctx,ground,zone,width,height) {
  const {x,y,w,h}=repairs[zone];
  const sx=width/ground.width,sy=height/ground.height,half=w/2;
  // Reflect each adjacent aisle into its nearest half. Floor joints and lighting
  // meet at the outside edges, while the new runner covers their meeting point.
  ctx.save();
  for (const edge of [x,x+w]) {
    const right=edge!==x;
    const dst=right?edge-half:edge,src=right?edge:edge-half;
    ctx.save();
    ctx.translate((dst+half)*sx-width/2,0);
    ctx.scale(-1,1);
    for (let row=0;row<10;row++) {
      ctx.globalAlpha=(row+.5)/10;
      ctx.drawImage(ground,src,y+row,half,1,0,(y+row)*sy-height/2,half*sx,sy);
    }
    ctx.globalAlpha=1;
    ctx.drawImage(ground,src,y+10,half,h-10,0,(y+10)*sy-height/2,half*sx,(h-10)*sy);
    ctx.restore();
  }
  ctx.restore();
}

const wine={field:"#743d34",edge:"#462923",brass:"#b88644",trim:"#d5a65d"};
const green={field:"#345447",edge:"#263e35",brass:"#927548",trim:"#b59860"};
function runner(ctx,ground,x,y,w,h,colors,sample,diamonds=true) {
  ctx.fillStyle="rgba(32,17,11,.28)";
  ctx.fillRect(x-2,y+1,w+4,h+2);
  ctx.fillStyle=colors.edge;
  ctx.fillRect(x-1,y-1,w+2,h+2);
  ctx.fillStyle=colors.field;
  ctx.fillRect(x,y,w,h);
  // Reuse a plain section of the painted textile for the weave, and keep the
  // geometry of the borders and ornaments independent from the painting.
  ctx.save();
  ctx.beginPath();ctx.rect(x+1,y+1,w-2,h-2);ctx.clip();
  ctx.globalAlpha=.20;
  const [tx,ty,tw,th]=sample;
  for (let yy=y;yy<y+h;yy+=th/2) for (let xx=x;xx<x+w;xx+=tw/2)
    ctx.drawImage(ground,tx,ty,tw,th,xx,yy,tw/2,th/2);
  ctx.restore();
  ctx.lineWidth=1;
  ctx.strokeStyle=colors.brass;ctx.strokeRect(x+2.5,y+2.5,w-5,h-5);
  ctx.strokeStyle=colors.trim;ctx.strokeRect(x+6.5,y+6.5,w-13,h-13);
  // Woven guard stripes and corner knots, composed in rug coordinates.
  ctx.fillStyle="rgba(24,10,5,.075)";
  for(let row=y+1;row<y+h;row+=2) ctx.fillRect(x,row,w,1);
  ctx.fillStyle=colors.brass;
  // Count outwards from each midpoint so both ends finish the same distance from the knots.
  const cx=x+w/2;
  for (const edge of [x+4,x+w-5])
    for(let d=0;d<=h/2-14;d+=5) {
      ctx.fillRect(edge,y+h/2+d-1,1,2);
      if (d) ctx.fillRect(edge,y+h/2-d-1,1,2);
    }
  for (const edge of [y+4,y+h-5])
    for(let d=5;d<=w/2-14;d+=5) {
      ctx.fillRect(cx+d-1,edge,2,1);
      ctx.fillRect(cx-d-1,edge,2,1);
    }
  for (const edge of [y+4,y+h-4]) {
    ctx.fillStyle=colors.edge;ctx.fillRect(cx-4,edge-2,8,4);
    ctx.fillStyle=colors.trim;ctx.fillRect(cx-3,edge-1,6,2);
    ctx.fillRect(cx-1,edge-2,2,4);
    ctx.fillStyle=colors.field;ctx.fillRect(cx-1,edge-1,2,2);
  }
  for(const left of [x+4,x+w-12]) for(const top of [y+4,y+h-12]){
    ctx.fillStyle=colors.field;ctx.fillRect(left,top,8,8);
    ctx.strokeStyle=colors.trim;ctx.strokeRect(left+.5,top+.5,7,7);
    ctx.fillStyle=colors.brass;ctx.fillRect(left+2,top+3,4,2);ctx.fillRect(left+3,top+2,2,4);
    ctx.fillStyle=colors.trim;ctx.fillRect(left+3,top+3,2,2);
  }
  if (!diamonds) return;
  const count=Math.max(1,Math.floor((h-20)/54)),step=(h-20)/count;
  for (let i=0;i<count;i++) {
    if (i) {
      const join=y+10+i*step;
      ctx.fillStyle=colors.brass;
      ctx.fillRect(cx-4,join-1,8,2);ctx.fillRect(cx-2,join-2,4,4);
      ctx.fillStyle=colors.trim;ctx.fillRect(cx-1,join-1,2,2);
    }
    const cy=y+10+(i+.5)*step;
    ctx.save();ctx.translate(cx,cy);ctx.scale((w-22)/80,step/54);
    ctx.fillStyle="rgba(30,17,12,.22)";ctx.strokeStyle=colors.brass;ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(-37,0);ctx.lineTo(-13,-10);ctx.lineTo(0,-23);
    ctx.lineTo(13,-10);ctx.lineTo(37,0);ctx.lineTo(13,10);ctx.lineTo(0,23);ctx.lineTo(-13,10);
    ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle=colors.trim;
    for(let j=0;j<8;j++){
      ctx.rotate(Math.PI/4);ctx.beginPath();ctx.moveTo(0,-4);ctx.lineTo(2,-8);
      ctx.lineTo(0,-14);ctx.lineTo(-2,-8);ctx.closePath();ctx.fill();
    }
    ctx.fillRect(-2,-2,4,4);
    for(const side of [-1,1]) ctx.fillRect(side*22-1.5,-1.5,3,3);
    ctx.restore();
  }
}

function sill(ctx,ground) {
  const {x,y:top,halfWidth}=castleEntrance;
  const left=x-halfWidth,width=halfWidth*2;
  ctx.fillStyle="#3b3429";ctx.fillRect(left,top,width,23);
  // Alternate a central slab and a central joint on the entrance axis.
  for (let row=0;row<3;row++) for (let tile=x-60-(row%2)*12;tile<left+width;tile+=24) {
    const start=Math.max(left,tile+1),end=Math.min(left+width,tile+23),y=top+row*8;
    ctx.fillStyle=row===0?"#88775b":"#807157";ctx.fillRect(start,y,end-start,7);
    ctx.fillStyle="#a99773";ctx.fillRect(start,y,end-start,1);
  }
  // Carry the actual masonry grain through the opening and soften the seam with the wall.
  ctx.save();
  ctx.globalAlpha=.32;
  ctx.drawImage(ground,245,794,200,45,left,top,width,23);
  ctx.restore();
  ctx.fillStyle="#b5a181";ctx.fillRect(left,top,width,1);
  ctx.fillStyle="rgba(41,35,28,.42)";
  ctx.fillRect(left,top+1,2,22);ctx.fillRect(left+width-2,top+1,2,22);
}

/** The doorway and its jambs use the same wall strip and span as collision. */
export function drawArchiveThreshold(ctx,ground,open) {
  const {x,width}=castleEastWall;
  const [top,bottom]=archiveDoor.span;
  const height=bottom-top;
  const lip=x-3, opening=width+3, outerMargin=6;
  ctx.save();
  // The painting reaches six units past the collision wall. Cover its old lip
  // with the same stone used on the adjacent wall, including the two jambs.
  ctx.drawImage(ground,1160,580,40,52,lip,top,opening+outerMargin,height);
  ctx.fillStyle=open?"#706249":"#58402d";
  ctx.fillRect(lip+1,top+3,opening-1,height-6);
  if (open) {
    ctx.globalAlpha=.34;
    ctx.drawImage(ground,889,622,38,89,lip+1,top+3,opening-1,height-6);
    ctx.globalAlpha=1;
  }
  for (let y=top+9;y<bottom-3;y+=8) {
    ctx.fillStyle=open?"#514735":"#413027";ctx.fillRect(lip+1,y,opening-1,1);
  }
  ctx.fillStyle="#9b8663";
  ctx.fillRect(lip,top,2,height);
  ctx.fillRect(lip,top,opening+2,3);
  ctx.fillRect(lip,bottom-3,opening+2,3);
  ctx.fillStyle="rgba(38,32,26,.48)";
  ctx.fillRect(x+width-2,top+3,4,height-6);
  if (!open) {
    ctx.fillStyle="#8e6c48";ctx.fillRect(x+5,top+4,2,height-8);
    ctx.fillStyle="#d4b57b";ctx.fillRect(x+3,top+height/2-1,3,3);
  }
  ctx.restore();
}

export function drawCastleFloor(ctx,ground,zone,width,height,surfaces,scale) {
  const paint=g=>{
    g.save();
    g.drawImage(ground,-width/2,-height/2,width,height);
    restoreFloor(g,ground,zone,width,height);
    if (surfaces?.create) mapPalette(g,g.canvas.width,g.canvas.height);
    const [colors,sample]=zone==="hall"?[wine,[650,534,58,64]]:[green,[674,568,50,74]];
    castleRugs[zone].forEach((bounds,i)=>runner(g,ground,...bounds,colors,sample,i===0));
    sill(g,ground);
    g.restore();
  };
  if (surfaces) {
    surfaces.draw(ctx,"castle-floor:"+zone,-width/2,-height/2,width,height,g=>{
      g.translate(width/2,height/2);paint(g);
    },scale);
  } else paint(ctx);
}
