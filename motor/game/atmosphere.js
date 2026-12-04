const clamp01=value=>Math.max(0,Math.min(1,value));
const smooth=value=>{
  const t=clamp01(value);
  return t*t*(3-2*t);
};
const wrap=(value,period)=>((value%period)+period)%period;

export function drawOutdoorAtmosphere(ctx,{outdoors,hour,weather,seconds},camera,width,height,effects=true) {
  if (!outdoors) return;
  const night=hour>12?smooth((hour-19.4)/1.8):1-smooth((hour-4.75)/2.1);
  const dawn=smooth((hour-5.1)/1.3)*(1-smooth((hour-6.4)/1.8));
  const dusk=smooth((hour-16.6)/1.9)*(1-smooth((hour-18.5)/2.1));
  const warmth=Math.max(dawn,dusk)*(!effects || weather==="limpo" ? .16 : .055);
  const shade=.32*night+(effects && weather==="chuva" ? .13 : 0);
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
