// Vida ambiente: fumaça nas chaminés, faíscas das fogueiras, brilho do sol no lago,
// correnteza do córrego, borboletas nos canteiros de dia, vaga-lumes na mata e mariposas
// nas lanternas à noite. Tudo é calculado a partir do relógio (sem estado): a pausa
// congela, a captura é repetível e nada pesa no save. Os pontos de Grünwald estão em
// data/ambient.js; as peças do editor (casas, braseiros, canteiros, lanternas) trazem
// os seus, então qualquer cenário montado pelo Marcos ganha a mesma vida.
import { paintedAmbient, pieceAmbient, villageFlights } from "./data/ambient.js";
import { districtProps } from "./data/district-props.js";
import { cityAt, villageAt } from "./data/districts.js";
import { scenePieces } from "./data/scene-pieces.js";
import { nightLevel, skyTint } from "./atmosphere.js";

const tau=Math.PI*2;
const frac=v=>v-Math.floor(v);
const seedOf=(x,y)=>frac(Math.sin(x*12.9898+y*78.233)*43758.5453);
const pieceWidth=new Map(scenePieces.map(p=>[p.id,p.w]));
const painted={village:villageAt,city:cityAt};

const cache=new WeakMap();
const zoneCache=new Map();
/** Fontes de vida de uma região e do cenário por cima dela, em coordenadas do mundo. */
export function ambientSources(zone,scene) {
  const key=scene??zoneCache;
  const known=cache.get(key);
  if (known?.zone===zone) return known.sources;
  const sources={smoke:[],sparks:[],lake:[],creek:[],flowers:[],fireflies:[],moths:[]};
  const at=painted[zone],marks=paintedAmbient[zone];
  if (at && marks) {
    for (const kind of Object.keys(sources)) {
      for (const [x,y] of marks[kind]??[]) sources[kind].push(at(x,y));
    }
  }
  const addPiece=(o,id,w,scale,side)=>{
    const info=pieceAmbient[id];
    if (!info) return;
    if (info.ratio) {
      const h=w*info.ratio;
      const top=([fx,fy])=>[Math.round(o.x+(fx-.5)*w*side),Math.round(o.y-h*(1-fy))];
      for (const c of info.smoke??[]) sources.smoke.push(top(c));
      for (const c of info.sparks??[]) sources.sparks.push(top(c));
      return;
    }
    const tip=[o.x,Math.round(o.y-(info.rise??0)*scale)];
    if (info.smoke) sources.smoke.push(tip);
    if (info.sparks) sources.sparks.push(tip);
    if (info.moths) sources.moths.push(tip);
    if (info.butterflies) sources.flowers.push([o.x,o.y-4]);
  };
  for (const p of districtProps[zone]??[]) addPiece(p,p.sprite,p.w,1,1);
  for (const o of scene?.objetos??[]) {
    const scale=o.escala??1;
    addPiece(o,o.peca,(pieceWidth.get(o.peca)??0)*scale,scale,o.espelhar?-1:1);
  }
  if (sources.creek.length>1) {
    const legs=[];let total=0;
    for (let i=1;i<sources.creek.length;i++) {
      const [ax,ay]=sources.creek[i-1],[bx,by]=sources.creek[i],len=Math.hypot(bx-ax,by-ay);
      legs.push({ax,ay,bx,by,len,from:total});total+=len;
    }
    sources.current={legs,total};
  }
  cache.set(key,{zone,sources});
  return sources;
}

function blob(ctx,x,y,r) {
  if (ctx.arc) {ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();}
  else ctx.fillRect(x-r,y-r,r*2,r*2);
}
function glow(ctx,x,y,r,rgb,alpha) {
  if (ctx.createRadialGradient) {
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,`rgba(${rgb},${alpha})`);g.addColorStop(1,`rgba(${rgb},0)`);
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  ctx.fillStyle=`rgba(${rgb},${Math.min(1,alpha*1.6)})`;blob(ctx,x,y,Math.max(.8,r*.18));
}

function viewOf(camera,margin=40) {
  if (!camera) return ()=>true;
  const l=camera.x-camera.viewW/2-margin,r=camera.x+camera.viewW/2+margin;
  const t=camera.y-camera.viewH/2-margin,b=camera.y+camera.viewH/2+margin;
  return ([x,y])=>x>=l && x<=r && y>=t && y<=b;
}

/** Desenha a parte que fica sob o véu da noite: fumaça, água e borboletas. */
export function drawAmbientBack(ctx,{zone,scenery,environment},camera,effects=true) {
  if (!effects || !environment) return;
  const src=ambientSources(zone,scenery),seen=viewOf(camera);
  const t=environment.seconds??0,hour=environment.hour??12,weather=environment.weather;
  const night=nightLevel(hour),rain=environment.rain??+(weather==="chuva");
  ctx.save();
  // Fumaça: rolos que sobem, engrossam e somem; a chuva achata e apaga.
  const smokeTint=skyTint([212,209,203],[128,132,146],night);
  for (const p of src.smoke) {
    if (!seen(p)) continue;
    const s=seedOf(p[0],p[1]);
    for (let i=0;i<10;i++) {
      const k=frac(t/5.2+i/10+s);
      const x=p[0]+k*12+Math.sin(t*.8+i*1.7+s*tau)*2.4*k;
      const y=p[1]-k*(32-16*rain);
      ctx.fillStyle=`rgba(${smokeTint},${(.72*Math.min(1,k/.06)*(1-k)**1.7*(1-.45*rain)).toFixed(3)})`;
      blob(ctx,x,y,2.6+k*6);
    }
  }
  // Lago: faíscas de luz que acendem e apagam sobre a água (fracas à noite).
  const shine=(1-night*.7)*(1-.6*rain);
  ctx.strokeStyle="rgba(238,248,255,1)";ctx.lineWidth=1;
  for (const p of src.lake) {
    if (!seen(p)) continue;
    const s=seedOf(p[0],p[1]);
    const v=Math.sin(t*(1.1+s)+s*tau);
    if (v<.55) continue;
    ctx.globalAlpha=(v-.55)/.45*.75*shine;
    const len=2+s*3;
    ctx.beginPath();ctx.moveTo(p[0]-len,p[1]);ctx.lineTo(p[0]+len,p[1]);ctx.stroke();
  }
  // Córrego: espuma descendo pelo leito até a ponte.
  if (src.current) {
    const {legs,total}=src.current;
    ctx.lineWidth=1.2;
    for (let i=0;i<14;i++) {
      const d=frac(t*.16+i/14+seedOf(i,3)*.03)*total;
      const leg=legs.find(l=>d<=l.from+l.len)??legs.at(-1);
      const u=(d-leg.from)/leg.len,x=leg.ax+(leg.bx-leg.ax)*u+(seedOf(i,9)-.5)*7,y=leg.ay+(leg.by-leg.ay)*u;
      if (!seen([x,y])) continue;
      const dx=(leg.bx-leg.ax)/leg.len*3,dy=(leg.by-leg.ay)/leg.len*3;
      ctx.globalAlpha=.55*Math.sin(Math.PI*frac(t*.9+i*.37))*(1-night*.5);
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx,y+dy);ctx.stroke();
    }
  }
  ctx.globalAlpha=1;
  // Borboletas: de dia, sem chuva, em volta dos canteiros.
  const day=(1-night)*(1-rain)*(environment.outdoors===false?0:1);
  if (day>.2) {
    const wings=["#f4efe2","#f2c84b","#e98a3a","#bcd8f0"];
    for (const p of src.flowers) {
      if (!seen(p)) continue;
      const s=seedOf(p[0],p[1]);
      for (let i=0;i<2;i++) {
        const q=s*tau+i*2.4;
        const x=p[0]+Math.sin(t*.55+q)*16+Math.sin(t*1.9+q*3)*3;
        const y=p[1]-9+Math.sin(t*.8+q*2)*8+Math.sin(t*3.1+q)*1.5;
        const flap=.25+.75*Math.abs(Math.sin(t*15+q*5));
        ctx.globalAlpha=day;
        ctx.fillStyle="rgba(20,20,16,.18)";ctx.fillRect(x-1,y+9,2,1);
        ctx.fillStyle=wings[Math.floor(s*4+i)%4];
        ctx.fillRect(x-3.2*flap,y-1.6,3.2*flap,2.2);ctx.fillRect(x,y-1.6,3.2*flap,2.2);
        ctx.fillRect(x-2.2*flap,y+.4,2.2*flap,1.4);ctx.fillRect(x,y+.4,2.2*flap,1.4);
        ctx.fillStyle="#3a2c22";ctx.fillRect(x-.45,y-1.8,.9,3.4);
      }
    }
    ctx.globalAlpha=1;
  }
  ctx.restore();
}

const flights=villageFlights.map(route=>route.map(([x,y])=>villageAt(x,y)));
const leafColors=["#8fae4a","#c9a43e","#b5772f","#6f9a3c"];

function drawLeaves(ctx,t,night,camera,visibility) {
  const step=180,drift=step*.35;
  const left=camera.x-camera.viewW/2,top=camera.y-camera.viewH/2;
  const right=left+camera.viewW,bottom=top+camera.viewH;
  // Include neighbouring cells whose leaves drift into the viewport. Their seeds and
  // lifetime remain tied to the source cell even if the camera crosses its border.
  const seen=viewOf(camera,8);
  for (let ty=Math.floor((top-8)/step)*step;ty<bottom+8;ty+=step) {
    for (let tx=Math.floor((left-drift-12)/step)*step;tx<right+12;tx+=step) {
      for (let i=0;i<2;i++) {
        const s=seedOf(tx+i*7,ty),k=frac(t/(9+s*5)+s);
        const x=tx+frac(s*3.7)*step+k*drift+Math.sin(t*1.3+s*tau)*6;
        const y=ty+k*step;
        if (!seen([x,y])) continue;
        ctx.globalAlpha=visibility*(1-night*.6)*Math.min(1,k*8,(1-k)*8);
        const flip=Math.abs(Math.sin(t*3+s*tau));
        ctx.fillStyle=leafColors[Math.floor(s*4)];
        ctx.fillRect(Math.round(x),Math.round(y),4*flip+1,2.4);
      }
    }
  }
  ctx.globalAlpha=1;
}

function drawBirds(ctx,t,camera) {
  const period=45,flightTime=22;
  const elapsed=frac(t/period)*period;
  if (elapsed>=flightTime) return;
  const flock=Math.floor(t/period),[[fromX,fromY],[toX,toY]]=flights[flock%flights.length];
  const progress=elapsed/flightTime;
  const cx=fromX+(toX-fromX)*progress;
  const cy=fromY+(toY-fromY)*progress+Math.sin(progress*Math.PI)*8;
  const seen=viewOf(camera,48);
  ctx.strokeStyle="rgba(244,240,230,.95)";ctx.lineWidth=1.6;
  for (let i=0;i<5;i++) {
    const x=cx-Math.abs(i-2)*12,y=cy+(i-2)*9,flap=Math.sin(t*12+i)*3;
    if (!seen([x,y])) continue;
    ctx.fillStyle="rgba(20,24,18,.2)";ctx.fillRect(x-4,y+40,8,2);
    ctx.beginPath();ctx.moveTo(x-6,y-flap);ctx.lineTo(x,y+1);ctx.lineTo(x+6,y-flap);ctx.stroke();
  }
}

/** Entidades do céu em coordenadas do mapa, com visibilidade por clima e turno. */
export function drawAmbientSky(ctx,{zone,environment},camera,effects=true) {
  if (!effects || !environment || environment.outdoors===false || !camera || zone!=="village") return;
  const t=environment.seconds??0,hour=environment.hour??12,rain=environment.rain??+(environment.weather==="chuva");
  if (rain>=1) return;
  const night=nightLevel(hour);
  ctx.save();
  drawLeaves(ctx,t,night,camera,1-rain);
  ctx.globalAlpha=(1-rain)*Math.max(0,1-night/.3);
  if (night<.3) drawBirds(ctx,t,camera);
  ctx.restore();
}

/** Desenha o que brilha por cima do véu: faíscas, vaga-lumes e mariposas nas lanternas. */
export function drawAmbientFront(ctx,{zone,scenery,environment},camera,effects=true) {
  if (!effects || !environment) return;
  const src=ambientSources(zone,scenery),seen=viewOf(camera);
  const t=environment.seconds??0,hour=environment.hour??12,weather=environment.weather;
  const night=nightLevel(hour),rain=environment.rain??+(weather==="chuva");
  ctx.save();
  ctx.globalCompositeOperation="lighter";
  for (const p of src.sparks) {
    if (!seen(p)) continue;
    const s=seedOf(p[0],p[1]);
    for (let i=0;i<7;i++) {
      const k=frac(t/1.15+i/7+s);
      const x=p[0]+Math.sin(t*3+i*2.3+s*9)*3*k+(seedOf(i,s)-.5)*5;
      const y=p[1]-k*20;
      ctx.fillStyle=`rgba(255,${170+Math.round(60*(1-k))},80,${((1-k)*.9).toFixed(3)})`;
      ctx.fillRect(Math.round(x),Math.round(y),1.3,1.3);
    }
  }
  const dark=night*(1-.75*rain);
  if (dark>.15 && environment.outdoors!==false) {
    for (const p of src.fireflies) {
      if (!seen(p)) continue;
      const s=seedOf(p[0],p[1]);
      for (let i=0;i<5;i++) {
        const q=s*tau+i*1.3;
        const x=p[0]+Math.sin(t*.31+q)*30+Math.sin(t*.9+q*2)*4;
        const y=p[1]-6+Math.cos(t*.23+q*1.7)*18;
        const pulse=Math.max(0,Math.sin(t*1.7+q*3));
        if (pulse<.05) continue;
        glow(ctx,x,y,7,"214,255,120",.55*pulse*dark);
      }
    }
  }
  if (night>.3) {
    ctx.fillStyle=`rgba(255,236,190,${(.7*night).toFixed(3)})`;
    for (const p of src.moths) {
      if (!seen(p)) continue;
      const s=seedOf(p[0],p[1]);
      for (let i=0;i<3;i++) {
        const q=s*tau+i*2.1;
        ctx.fillRect(Math.round(p[0]+Math.sin(t*4.3+q)*6),Math.round(p[1]+Math.cos(t*5.1+q*2)*4),1,1);
      }
    }
  }
  ctx.restore();
}
