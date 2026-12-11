import { archiveDoor, castleEastWall, castleEntrance, castleStations } from "./data/castle-interiors.js";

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
  if (!diamonds) return;
  const cx=x+w/2;
  const count=Math.floor((h-28)/27);
  const first=y+(h-(count-1)*27)/2;
  ctx.lineWidth=1.5;
  for (let i=0;i<count;i++) {
    const cy=first+i*27;
    ctx.beginPath();ctx.moveTo(cx,cy-6);ctx.lineTo(cx+9,cy);
    ctx.lineTo(cx,cy+6);ctx.lineTo(cx-9,cy);ctx.closePath();ctx.stroke();
  }
}

function sill(ctx,ground) {
  const {x,y:top,halfWidth}=castleEntrance;
  const left=x-halfWidth,width=halfWidth*2;
  ctx.fillStyle="#3b3429";ctx.fillRect(left,top,width,23);
  for (const [row,offset] of [[0,-7],[1,0],[2,-11]]) for (let tile=left+offset;tile<left+width;tile+=23) {
    const start=Math.max(left,tile),end=Math.min(left+width,tile+22),y=top+row*8;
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
    const {x:axis,y:threshold}=castleEntrance;
    const end=threshold-6;
    if (zone==="hall") runner(g,ground,axis-51,-99,102,end+99,wine,[650,534,58,64]);
    else {
      const sample=[674,568,50,74],start=47;
      runner(g,ground,axis-44,start,88,end-start,green,sample);
      const {deskXs,seatY,deskY}=castleStations.archives.study;
      for (const x of deskXs) runner(g,ground,x-52,seatY-11,104,deskY-seatY+34,green,sample,false);
    }
    sill(g,ground);
    g.restore();
  };
  if (surfaces) {
    surfaces.draw(ctx,"castle-floor:"+zone,-width/2,-height/2,width,height,g=>{
      g.translate(width/2,height/2);paint(g);
    },scale);
  } else paint(ctx);
}
