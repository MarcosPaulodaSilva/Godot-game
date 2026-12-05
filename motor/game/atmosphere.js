const clamp01=value=>Math.max(0,Math.min(1,value));
const smooth=value=>{
  const t=clamp01(value);
  return t*t*(3-2*t);
};
const wrap=(value,period)=>((value%period)+period)%period;

// Night was a flat 32% veil, so 22h read like an overcast noon. It is now darker, and the
// lamps, fires and windows painted into the scene open warm halos in it.
const nightShade=.56;
const lightStyle={lamp:[28,"255,200,110",.34],fire:[46,"255,150,70",.42],window:[16,"255,190,110",.3]};

export function drawOutdoorAtmosphere(ctx,{outdoors,hour,weather,seconds},camera,width,height,effects=true,lights=[]) {
  if (!outdoors) return;
  const night=hour>12?smooth((hour-19.4)/1.8):1-smooth((hour-4.75)/2.1);
  const dawn=smooth((hour-5.1)/1.3)*(1-smooth((hour-6.4)/1.8));
  const dusk=smooth((hour-16.6)/1.9)*(1-smooth((hour-18.5)/2.1));
  const warmth=Math.max(dawn,dusk)*(!effects || weather==="limpo" ? .16 : .055);
  const shade=nightShade*night+(effects && weather==="chuva" ? .13 : 0);
  const left=Math.max(-width/2,Math.floor((camera?.x??0)-(camera?.viewW??width)/2)-4);
  const top=Math.max(-height/2,Math.floor((camera?.y??0)-(camera?.viewH??height)/2));
  const right=Math.min(width/2,Math.ceil((camera?.x??0)+(camera?.viewW??width)/2)+4);
  const bottom=Math.min(height/2,Math.ceil((camera?.y??0)+(camera?.viewH??height)/2));
  const w=right-left,h=bottom-top;
  if (w<=0 || h<=0) return;

  if (shade>.001) {
    ctx.fillStyle=`rgba(16,27,63,${shade})`;
    ctx.fillRect(left,top,w,h);
  }
  const lit=Math.max(night,dusk*.45);
  if (lit>.02 && lights.length) {
    ctx.save();ctx.globalCompositeOperation="screen";
    const flicker=effects?.9+.1*Math.sin((seconds??0)*7.3):1;
    for (const {x,y,kind} of lights) {
      const [radius,color,strength]=lightStyle[kind]??lightStyle.lamp;
      if (x<left-radius || x>right+radius || y<top-radius || y>bottom+radius) continue;
      const a=strength*lit*(kind==="fire"?flicker:1);
      const glow=ctx.createRadialGradient(x,y,0,x,y,radius);
      glow.addColorStop(0,`rgba(${color},${a})`);
      glow.addColorStop(.45,`rgba(${color},${a*.45})`);
      glow.addColorStop(1,`rgba(${color},0)`);
      ctx.fillStyle=glow;ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
    }
    ctx.restore();
  }
  if (warmth>.001) {
    ctx.fillStyle=dawn>dusk?`rgba(248,185,145,${warmth})`:`rgba(248,151,82,${warmth})`;
    ctx.fillRect(left,top,w,h);
  }
  if (effects && weather==="névoa") drawMist(ctx,left,top,w,h,seconds,night);
  if (effects && weather==="chuva") drawRain(ctx,left,top,w,h,seconds);
}

function drawMist(ctx,left,top,w,h,seconds,night) {
  const tint=night>.5?"170,193,213":"210,224,213";
  ctx.fillStyle=`rgba(${tint},.09)`;
  ctx.fillRect(left,top,w,h);
  const bands=114;
  for (let y=top-wrap(top-seconds*3.5,bands);y<top+h;y+=bands) {
    const band=ctx.createLinearGradient(0,y,0,y+79);
    band.addColorStop(0,`rgba(${tint},0)`);
    band.addColorStop(.54,`rgba(${tint},.17)`);
    band.addColorStop(1,`rgba(${tint},0)`);
    const y0=Math.max(top,y),y1=Math.min(top+h,y+79);
    if (y1<=y0) continue;
    ctx.fillStyle=band;ctx.fillRect(left,y0,w,y1-y0);
  }
}

function drawRain(ctx,left,top,w,h,seconds) {
  const step=140;
  ctx.save();ctx.beginPath();ctx.rect(left,top,w,h);ctx.clip();
  ctx.beginPath();
  for (let tileY=Math.floor((top-14)/step)*step;tileY<top+h;tileY+=step) {
    for (let tileX=Math.floor((left-4)/step)*step;tileX<left+w+4;tileX+=step) {
      for (let i=0;i<11;i++) {
        const x=Math.round(tileX+wrap(i*61.7+tileY*.19-seconds*(21+i),step));
        const y=Math.round(tileY+wrap(i*53.8+tileX*.31+seconds*(137+i*12),step));
        ctx.moveTo(x,y);ctx.lineTo(x-4,y+9+i%5);
      }
    }
  }
  ctx.lineWidth=1;ctx.strokeStyle="rgba(190,225,245,.57)";ctx.stroke();ctx.restore();
}
