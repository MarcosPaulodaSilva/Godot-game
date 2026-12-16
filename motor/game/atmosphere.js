import { skyAt, weatherInterval } from "./clock.js";
import { SurfaceCache } from "../engine/surface-cache.js";

const clamp01=value=>Math.max(0,Math.min(1,value));
const smooth=value=>{
  const t=clamp01(value);
  return t*t*(3-2*t);
};
const wrap=(value,period)=>((value%period)+period)%period;

const nightShade=.51;
const lightStyle={lamp:[28,"255,181,78",.56],fire:[46,"255,143,55",.49],window:[16,"255,179,86",.4]};

const glowStops=[[0,1],[1,0]];
const lampStops=[[0,1,"255,221,139"],[.2,.76],[.5,.32],[1,0]];
// Without a surface cache the glows are painted directly, with the same result.
const directPaint=new SurfaceCache(null);

/**
 * A soft radial glow of `color` ("r,g,b") centred on (x, y). Each stop is
 * [offset, strength] or [offset, strength, "r,g,b"] for a stop of another colour. The gradient is painted once
 * per colour, radius and stops at full strength and reused; `alpha` scales it, which is
 * exactly what scaling every colour stop would give.
 */
export function drawGlow(ctx,x,y,radius,color,alpha,{stops=glowStops,surfaces=directPaint,scale=1}={}) {
  if (alpha<=0 || radius<=0) return;
  const previous=ctx.globalAlpha;
  ctx.globalAlpha=previous*Math.min(1,alpha);
  surfaces.draw(ctx,`glow:${color}:${radius}:${stops}`,x-radius,y-radius,radius*2,radius*2,g=>{
    const gradient=g.createRadialGradient(radius,radius,0,radius,radius,radius);
    for (const [offset,strength,tint=color] of stops) gradient.addColorStop(offset,`rgba(${tint},${strength})`);
    g.fillStyle=gradient;
    g.fillRect(0,0,radius*2,radius*2);
  },Math.min(2,scale));
  ctx.globalAlpha=previous;
}

/** 0 de dia, 1 na noite fechada; sobe ao anoitecer e cai ao amanhecer. */
export const nightLevel=hour=>hour>12?smooth((hour-19.4)/1.8):1-smooth((hour-4.75)/2.1);

// A névoa e a fumaça atravessam o crepúsculo sem trocar de paleta de uma vez.
export function skyTint(day,night,level) {
  return day.map((channel,i)=>Math.round(channel+(night[i]-channel)*level)).join(",");
}

// A frente de chuva e o nevoeiro entram no mesmo ritmo da luz, da fumaça e da fauna.
// O relógio da jornada mantém a mistura idêntica ao pausar ou recarregar a partida.
export function weatherBlend({seconds=0,weather}) {
  const elapsed=seconds%weatherInterval;
  const before=seconds>=weatherInterval && elapsed<5 && weather===skyAt(seconds)
    ? skyAt(seconds-elapsed-1) : weather;
  const k=smooth(elapsed/5);
  const amount=kind=>(before===kind?1-k:0)+(weather===kind?k:0);
  return {rain:amount("chuva"),mist:amount("névoa")};
}

export function drawOutdoorAtmosphere(ctx,{outdoors,hour,weather,seconds,rain=+(weather==="chuva"),mist=+(weather==="névoa")},camera,width,height,effects=true,lights=[],paint={}) {
  if (!outdoors) return;
  const night=nightLevel(hour);
  const dawn=smooth((hour-5.1)/1.3)*(1-smooth((hour-6.4)/1.8));
  const dusk=smooth((hour-16.6)/1.9)*(1-smooth((hour-18.5)/2.1));
  const warmth=Math.max(dawn,dusk)*(.16-(effects?.105*(rain+mist):0));
  const shade=nightShade*night+(effects ? .13*rain : 0);
  const left=Math.max(-width/2,Math.floor((camera?.x??0)-(camera?.viewW??width)/2)-4);
  const top=Math.max(-height/2,Math.floor((camera?.y??0)-(camera?.viewH??height)/2));
  const right=Math.min(width/2,Math.ceil((camera?.x??0)+(camera?.viewW??width)/2)+4);
  const bottom=Math.min(height/2,Math.ceil((camera?.y??0)+(camera?.viewH??height)/2));
  const w=right-left,h=bottom-top;
  if (w<=0 || h<=0) return;

  if (shade>.001) {
    ctx.fillStyle=`rgba(13,31,78,${shade})`;
    ctx.fillRect(left,top,w,h);
  }
  // As lanternas permanecem acesas enquanto o dourado cede ao azul.
  const lit=Math.max(night,.45*smooth((hour-16.6)/1.9));
  if (lit>.02 && lights.length) {
    ctx.save();ctx.globalCompositeOperation="screen";
    const lamp={...paint,stops:lampStops};
    for (const {x,y,kind} of lights) {
      const [radius,color,strength]=lightStyle[kind]??lightStyle.lamp;
      if (x<left-radius || x>right+radius || y<top-radius || y>bottom+radius) continue;
      // Cada chama tem seu próprio ritmo, fixo no mundo mesmo durante a caminhada.
      let flicker=1;
      if (effects && kind==="fire") {
        const phase=x*.137+y*.213,t=seconds??0;
        flicker=.9+.07*Math.sin(t*7.3+phase)+.03*Math.sin(t*4.1-phase*2);
      }
      drawGlow(ctx,x,y,radius,color,strength*lit*flicker,lamp);
    }
    ctx.restore();
  }
  if (warmth>.001) {
    const blend=ctx.globalCompositeOperation;
    if (dusk>dawn) ctx.globalCompositeOperation="screen";
    ctx.fillStyle=dawn>dusk?`rgba(248,185,145,${warmth})`:`rgba(248,151,82,${warmth})`;
    ctx.fillRect(left,top,w,h);
    if (dusk>dawn) ctx.globalCompositeOperation=blend;
  }
  if (effects && (mist || rain)) {
    ctx.save();
    const opacity=ctx.globalAlpha??1;
    if (mist) {
      ctx.globalAlpha=opacity*mist;
      drawMist(ctx,left,top,w,h,seconds,night);
    }
    if (rain) {
      ctx.globalAlpha=opacity*rain;
      drawRain(ctx,left,top,w,h,seconds);
    }
    ctx.restore();
  }
}

function drawMist(ctx,left,top,w,h,seconds,night) {
  const tint=skyTint([210,224,213],[170,193,213],night);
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
  ctx.lineWidth=.8;ctx.strokeStyle="rgba(190,225,245,.46)";ctx.stroke();
  ctx.restore();
}

// Os respingos ficam na camada do chão, atrás de personagens e telhados.
export function drawRainSplashes(ctx,camera,{rain,seconds}) {
  if (!camera || !rain) return;
  const step=140,w=camera.viewW+8,h=camera.viewH+8;
  const left=camera.x-w/2,top=camera.y-h/2;
  ctx.save();
  ctx.fillStyle="#d3ecff";
  for (let tileY=Math.floor(top/step)*step;tileY<top+h;tileY+=step) {
    for (let tileX=Math.floor(left/step)*step;tileX<left+w;tileX+=step) {
      for (let i=0;i<16;i++) {
        const k=wrap(seconds*(1.6+i*.13)+i*.37+tileX*.011+tileY*.007,1);
        const cycle=Math.floor(seconds*(1.6+i*.13)+i*.37+tileX*.011+tileY*.007);
        const x=tileX+wrap(i*47.3+cycle*31.7+tileY*.13,step),y=tileY+wrap(i*29.1+cycle*57.9+tileX*.17,step);
        if (k>.4) continue;
        const r=Math.round(1+k*6),px=Math.round(x),py=Math.round(y);
        ctx.globalAlpha=rain*(1-k/.4)*.65;
        ctx.fillRect(px-r,py,2,1);
        ctx.fillRect(px+r,py,1,1);
        if (k<.16) ctx.fillRect(px,py-1,1,1);
      }
    }
  }
  ctx.restore();
}
