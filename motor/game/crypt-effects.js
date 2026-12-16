import { projectileAngles } from "./combat.js";

const tau=Math.PI*2;
const ice="#79edff",fire="#ff995a",gold="#ffdb70",white="#fff9db";
function arc(ctx,r,start=0,end=tau) {
  ctx.beginPath();ctx.arc(0,0,r,start,end);ctx.stroke();
}
function arrow(ctx,x,size) {
  ctx.beginPath();ctx.moveTo(x-size,-size);ctx.lineTo(x,0);ctx.lineTo(x-size,size);ctx.stroke();
}

// Ground marks use the same origin and dimensions as the hit test. The moving
// border meets the fixed edge on impact. A rune stays behind when the hero moves.
export function drawTechnique(ctx,e) {
  const a=e.technique,k=1-a.time/a.duration;
  const rune=a.shape==="rune",r=a.range,w=a.halfWidth;
  ctx.save();
  ctx.translate(rune?a.x:e.x,rune?a.y:e.y);
  ctx.strokeStyle=rune?gold:fire;
  ctx.fillStyle=rune?"rgba(255,173,39,.18)":"rgba(255,73,27,.18)";
  ctx.lineWidth=1.5;
  if (a.shape==="lane") {
    ctx.rotate(Math.atan2(a.dy,a.dx));
    ctx.fillRect(0,-w,r,2*w);ctx.strokeRect(0,-w,r,2*w);
    ctx.fillStyle="rgba(255,138,45,.26)";ctx.fillRect(0,-w,r*k,2*w);
    ctx.strokeStyle=white;
    for (let x=12+(k*48)%24;x<r;x+=24) arrow(ctx,x,7);
    ctx.fillStyle=white;ctx.fillRect(r*k-1,-w,2,w*2);
  } else {
    arc(ctx,r);ctx.fill();
    ctx.strokeStyle=white;ctx.lineWidth=2;
    arc(ctx,r,-tau/4,tau*(k-.25));
    ctx.lineWidth=1;
    arc(ctx,r*(rune?1-.65*(1-k):k));
    ctx.rotate(k*.65);
    for (let i=0;i<8;i++) {
      ctx.rotate(tau/8);
      if (rune && i<2) {
        ctx.strokeStyle=gold;
        ctx.strokeRect(-r*.59,-r*.59,r*1.18,r*1.18);
      }
      arrow(ctx,r-2,4);
    }
  }
  ctx.restore();
}

export function drawAim(ctx,e,target,charge) {
  const angle=Math.atan2(target.y-e.y,target.x-e.x);
  ctx.save();ctx.translate(e.x,e.y);ctx.rotate(angle);
  for (const offset of projectileAngles(e.id)) {
    ctx.save();ctx.rotate(offset);
    ctx.globalAlpha*=.6+charge*.4;
    ctx.setLineDash([6,4]);ctx.lineDashOffset=-charge*30;
    ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(187.5,0);
    // Keep the same gaps on the dark underlay, even over pale floor runes.
    ctx.strokeStyle="#10233b";ctx.lineWidth=3.5;ctx.stroke();
    ctx.strokeStyle=ice;ctx.lineWidth=1.5;ctx.stroke();
    ctx.setLineDash([]);ctx.strokeStyle=white;
    for (let x=38+charge*24;x<160;x+=45) arrow(ctx,x,3+charge*2);
    ctx.restore();
  }
  ctx.restore();
}

export function drawOrb(ctx,shot,time,charge=1) {
  const color=shot.friendly?"#76ffa6":ice;
  ctx.save();ctx.translate(shot.x,shot.y);
  if (shot.vx || shot.vy) {
    ctx.rotate(Math.atan2(shot.vy,shot.vx));
    ctx.fillStyle="#10233b";
    ctx.beginPath();ctx.moveTo(-26,0);ctx.lineTo(0,-4);ctx.lineTo(0,4);ctx.fill();
    ctx.fillStyle=color;
    ctx.beginPath();ctx.moveTo(-22,0);ctx.lineTo(0,-3);ctx.lineTo(0,3);ctx.fill();
    ctx.fillStyle=white;ctx.fillRect(-13,-1,13,2);
  } else {
    // The charging ring closes on the spinning rim at release.
    const radius=17-10*charge;
    ctx.strokeStyle="#10233b";ctx.lineWidth=3;arc(ctx,radius);
    ctx.strokeStyle=ice;ctx.lineWidth=1.5;arc(ctx,radius);
  }
  ctx.scale(.4+charge*.6,.4+charge*.6);
  ctx.fillStyle="#143952";ctx.fillRect(-5,-3,10,6);ctx.fillRect(-3,-5,6,10);
  ctx.fillStyle=color;ctx.fillRect(-4,-2,8,4);ctx.fillRect(-2,-4,4,8);ctx.fillRect(-3,-3,6,6);
  ctx.fillStyle=white;ctx.fillRect(-2,-3,4,6);ctx.fillRect(-3,-2,6,4);
  ctx.rotate(time*5);
  ctx.strokeStyle=color;ctx.lineWidth=1.3;
  for (let i=0;i<4;i++) {ctx.rotate(tau/4);arc(ctx,7,0,.84);}
  ctx.restore();
}

export function drawRelease(ctx,c,gentle) {
  const k=c.age/c.life,r=c.range;
  ctx.save();ctx.translate(c.x,c.y);ctx.rotate(Math.atan2(c.dy,c.dx));
  ctx.globalAlpha=(gentle?.52:.9)*(1-k);
  ctx.strokeStyle=c.shape==="rune"?gold:fire;
  ctx.lineWidth=4-3*k;
  if (c.shape==="lane") {
    for (const y of [-1,0,1]) {
      ctx.save();ctx.translate(0,y*c.halfWidth*.84);
      ctx.beginPath();ctx.moveTo(r*k,0);ctx.lineTo(r,0);ctx.stroke();
      arrow(ctx,r,4);ctx.restore();
    }
  } else if (c.shape==="sweep") {
    const end=-.3+2.5*k;
    arc(ctx,r-3,end-1.8,end);
    ctx.strokeStyle=white;ctx.lineWidth=1;arc(ctx,r,end-1.4,end);
  } else {
    arc(ctx,r);
    ctx.strokeStyle=gentle?gold:white;ctx.lineWidth=1.5;
    for (let i=0;i<12;i++) {
      ctx.rotate(tau/12);
      ctx.beginPath();ctx.moveTo(r*k,0);ctx.lineTo(r*.68,3);ctx.lineTo(r,i%2?5:-5);ctx.stroke();
    }
  }
  ctx.restore();
}

export function cryptWarning(view) {
  const boss=view.enemies.find(e=>!e.fading && (e.technique || e.id==="crypt-sentry" && e.windup>0));
  if (!boss) return;
  const a=boss.technique;
  if (!a) return {title:"Salva tripla",instruction:"Esquive para o lado ou apare as esferas."};
  if (a.shape==="lane") return {title:a.name,instruction:"Saia da faixa ou apare a investida."};
  if (a.shape==="rune") return {title:a.name+(a.remaining?" · 1/2":" · 2/2"),instruction:"Saia do selo dourado antes que ele se feche."};
  return {title:a.name,instruction:"Afaste-se do Guardião até sair do círculo."};
}
