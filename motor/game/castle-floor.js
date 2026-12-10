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

function sill(ctx) {
  const left=-50,top=187,width=100;
  ctx.fillStyle="#3b3429";ctx.fillRect(left,top,width,23);
  for (const [row,offset] of [[0,-7],[1,0],[2,-11]]) for (let x=left+offset;x<left+width;x+=23) {
    const start=Math.max(left,x),end=Math.min(left+width,x+22),y=top+row*8;
    ctx.fillStyle=row===0?"#88775b":"#807157";ctx.fillRect(start,y,end-start,7);
    ctx.fillStyle="#a99773";ctx.fillRect(start,y,end-start,1);
  }
}

export function drawCastleFloor(ctx,ground,zone,width,height,surfaces,scale) {
  const paint=g=>{
    g.save();
    g.drawImage(ground,-width/2,-height/2,width,height);
    restoreFloor(g,ground,zone,width,height);
    if (zone==="hall") runner(g,ground,-51,-99,102,280,wine,[650,534,58,64]);
    else {
      runner(g,ground,-44,47,88,134,green,[674,568,50,74]);
      runner(g,ground,-205,74,109,61,green,[674,568,50,74],false);
    }
    sill(g);
    g.restore();
  };
  if (surfaces) {
    surfaces.draw(ctx,"castle-floor:"+zone,-width/2,-height/2,width,height,g=>{
      g.translate(width/2,height/2);paint(g);
    },scale);
  } else paint(ctx);
}
