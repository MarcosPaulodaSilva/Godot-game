// Efeitos desenhados no mundo (0.10.76): o corte em meia-lua, os rastros da esquiva e dos
// projéteis e a poeira da corrida. Só apresentação: lê a view e guarda um rastro curto
// entre quadros, nunca mexe na simulação nem no save.

const ghostLife=.22,dustLife=.42,dustEvery=.16;

// Memória de poucos quadros: posições da esquiva e nuvens de poeira dos passos.
export class EffectTrail {
  constructor() {
    this.ghosts=[];
    this.dust=[];
    this.time=null;
    this.zone=null;
    this.lastDust=0;
    this.foot=0;
  }
  // `sprite` e `height`: o quadro do herói agora, repetido nos fantasmas da esquiva.
  frame(zone,time,player,{sprite,height}={}) {
    // Uma passagem pode trocar de câmara sem trocar de região.
    const dx=(player?.x??0)-(this.x??player?.x??0),dy=(player?.y??0)-(this.y??player?.y??0);
    const distance=Math.hypot(dx,dy);
    this.x=player?.x;this.y=player?.y;
    if (zone!==this.zone || this.time==null || time<this.time || distance>64 || time-this.time>dustLife) {
      this.ghosts=[];this.dust=[];this.lastDust=time;this.last=null;
    }
    const dt=this.time==null?0:Math.min(.1,Math.max(0,time-this.time));
    this.zone=zone;this.time=time;
    for (const g of this.ghosts) g.age+=dt;
    for (const d of this.dust) d.age+=dt;
    this.ghosts=this.ghosts.filter(g=>g.age<ghostLife);
    this.dust=this.dust.filter(d=>d.age<dustLife);
    if (!player || !dt) return;
    if (player.animation==="dodge" && sprite) {
      const last=this.ghosts.at(-1);
      if (!last || Math.hypot(last.x-player.x,last.y-player.y)>5) this.ghosts.push({x:player.x,y:player.y,sprite,height,age:0});
      if (this.ghosts.length>6) this.ghosts.shift();
    }
    const kick=player.animation==="dodge" && this.last!=="dodge";
    this.last=player.animation;
    if ((player.animation==="run" || player.animation==="dodge") && (kick || time-this.lastDust>=dustEvery)) {
      this.lastDust=time;
      this.foot=1-this.foot;
      const ux=distance?dx/distance:0,uy=distance?dy/distance:1,side=this.foot?3:-3;
      this.dust.push({x:player.x-uy*side,y:player.y+ux*side,dx:ux,dy:uy,age:0,big:player.animation==="dodge"});
      if (this.dust.length>10) this.dust.shift();
    }
  }
}

// Poeira no chão, desenhada antes dos corpos.
export function drawDust(ctx,trail,scale=1) {
  if (!trail.dust.length || !["village","city","crypt"].includes(trail.zone)) return;
  const tint=trail.zone==="village"?"#d9bd8a":trail.zone==="crypt"?"#ad9c91":"#bbb4a7";
  ctx.save();
  for (const d of trail.dust) {
    const k=d.age/dustLife,spread=(d.big?10:6)*scale*(2*k-k*k);
    ctx.fillStyle=tint;
    for (let i=-1;i<=1;i++) {
      const back=spread*(i?.6:1),side=i*(1+spread*.7);
      const x=d.x-d.dx*back-d.dy*side,y=d.y-d.dy*back+d.dx*side;
      const size=Math.max(1,Math.round((i?2:3)*scale*(1-k*.6)));
      ctx.globalAlpha=(1-k)*(d.big?.72:.5);
      ctx.fillRect(Math.round(x),Math.round(y-1-(i?4:2)*k),size,size);
    }
  }
  ctx.restore();
}

// Fantasmas azulados da esquiva, atrás do herói: a silhueta do quadro pintada de azul claro.
export function drawDodgeGhosts(ctx,trail,images,paint={}) {
  if (!trail.ghosts.length) return;
  ctx.save();
  for (const g of trail.ghosts) {
    const image=images.get("actor/"+g.sprite);
    if (!image) continue;
    const w=g.height*image.width/image.height,x=Math.round(g.x-w/2),y=Math.round(g.y-g.height);
    ctx.globalAlpha=(1-g.age/ghostLife)*.5;
    if (paint.surfaces?.create) {
      paint.surfaces.draw(ctx,`ghost:${g.sprite}:${Math.round(w)}x${Math.round(g.height)}`,x,y,w,g.height,s=>{
        s.drawImage(image,0,0,w,g.height);
        s.globalCompositeOperation="source-atop";
        s.fillStyle="#9fd0ff";s.fillRect(0,0,w,g.height);
      },paint.scale);
    } else ctx.drawImage(image,x,y,Math.round(w),Math.round(g.height));
  }
  ctx.restore();
}

// Uma meia-lua cheia: grossa no meio do golpe, fina nas pontas.
function crescent(ctx,x,y,radius,from,to,thick) {
  const steps=18;
  ctx.beginPath();
  for (let i=0;i<=steps;i++) {
    const a=from+(to-from)*i/steps;
    ctx.lineTo(x+Math.cos(a)*radius,y+Math.sin(a)*radius);
  }
  for (let i=steps;i>=0;i--) {
    const k=i/steps,a=from+(to-from)*k,w=thick*Math.sin(Math.PI*k);
    ctx.lineTo(x+Math.cos(a)*(radius-w),y+Math.sin(a)*(radius-w));
  }
  ctx.closePath();
}

// O golpe do herói: meia-lua quente para o aço, roxa com runas para a magia.
export function drawSlash(ctx,p,time=0) {
  const hit=p.attack;
  if (!hit || hit.mode==="bow") return;
  const magic=hit.mode==="pulse" || hit.mode==="rupture";
  const life=magic?.22:.13;
  if (hit.time<=-life || !magic && hit.time>0) return;
  const k=Math.max(0,-hit.time/life),fade=1-k;
  const angle=Math.atan2(hit.aim.y,hit.aim.x);
  const span=Math.acos(hit.cone);
  const heavy=hit.action==="heavy" || hit.action==="greatHeavy" || hit.action==="finisher" || hit.mode==="greatsword";
  const dagger=hit.mode==="daggers";
  const side=hit.combo===1 || hit.hand==="secondary"?-1:1,wide=hit.action==="finisher"?1.15:1;
  const cy=magic?p.y:p.y-6;
  ctx.save();
  if (magic) {
    // A expansão ocorre durante o preparo. A borda chega ao alcance no quadro do dano.
    const charging=hit.time>0;
    const charge=1-Math.min(1,hit.time/(hit.mode==="pulse"?.12:.22));
    const r=hit.reach*(charging?.2+.8*charge:1);
    ctx.globalAlpha=charging?.25:fade*.55;
    crescent(ctx,p.x,cy,r,angle-span,angle+span,7);
    ctx.fillStyle=hit.mode==="pulse"?"#8a73d8":"#438dbd";ctx.fill();
    ctx.globalAlpha=charging?.55:fade;
    ctx.lineWidth=1;ctx.strokeStyle="#e5cbff";
    ctx.beginPath();ctx.arc(p.x,cy,r,angle-span,angle+span);ctx.stroke();
    ctx.fillStyle="#f3e6ff";
    const count=hit.mode==="pulse"?12:5;
    for (let i=0;i<count;i++) {
      const a=angle-span+(i+.5)/count*span*2;
      const x=Math.round(p.x+Math.cos(a)*(r-4)),y=Math.round(cy+Math.sin(a)*(r-4));
      ctx.fillRect(x-1,y-1,2,2);
      if (!charging) {
        ctx.fillRect(x-2,y,5,1);ctx.fillRect(x,y-2,1,5);
      }
    }
    ctx.restore();
    return;
  }
  // A lâmina corre de um lado ao outro: a meia-lua cresce na direção do corte.
  const edge=hit.reach*(heavy?.8:.7);
  const sweep=Math.min(1,.35+k*2.2);
  const a0=angle-span*.8*wide*side,a1=a0+span*1.6*wide*side*sweep;
  const [from,to]=side>0?[a0,a1]:[a1,a0];
  ctx.globalAlpha=fade*.35;
  ctx.lineWidth=1;ctx.strokeStyle="rgba(255,223,159,.9)";
  ctx.beginPath();ctx.arc(p.x,cy,hit.reach,angle-span,angle+span);ctx.stroke();
  ctx.globalAlpha=fade*.8;
  crescent(ctx,p.x,cy,edge,from,to,heavy?13:dagger?5:9);
  let glow=dagger?"#90c3cd":heavy?"rgba(236,150,78,.85)":"rgba(232,170,104,.75)";
  if (!dagger && ctx.createRadialGradient) {
    const g=ctx.createRadialGradient(p.x,cy,edge*.6,p.x,cy,edge);
    g.addColorStop(0,"rgba(214,120,58,0)");g.addColorStop(.7,glow);g.addColorStop(1,"#fff4d0");
    glow=g;
  }
  ctx.fillStyle=glow;ctx.fill();
  ctx.globalAlpha=fade;
  crescent(ctx,p.x,cy,edge,from,to,heavy?2.6:1.8);
  ctx.fillStyle="#fffbe8";ctx.fill();
  ctx.restore();
}

// Rastros dos projéteis: um risco claro atrás da flecha, brilho e faíscas na esfera arcana.
export function drawShotTrail(ctx,shot,time=0,scale=1) {
  if (!ctx.createLinearGradient || !ctx.createRadialGradient) return;
  const speed=Math.hypot(shot.vx,shot.vy)||1,dx=shot.vx/speed,dy=shot.vy/speed;
  ctx.save();
  if (shot.type!=="orb") {
    const y=shot.y-5*scale;
    const tail=ctx.createLinearGradient(shot.x,y,shot.x-dx*24*scale,y-dy*24*scale);
    tail.addColorStop(0,"rgba(255,244,214,.55)");tail.addColorStop(1,"rgba(255,244,214,0)");
    ctx.strokeStyle=tail;ctx.lineWidth=1.4;
    ctx.beginPath();ctx.moveTo(shot.x-dx*4*scale,y-dy*4*scale);
    ctx.lineTo(shot.x-dx*24*scale,y-dy*24*scale);ctx.stroke();
  } else {
    const halo=ctx.createRadialGradient(shot.x,shot.y,1,shot.x,shot.y,10);
    halo.addColorStop(0,"rgba(222,195,255,.7)");halo.addColorStop(1,"rgba(119,84,167,0)");
    ctx.fillStyle=halo;ctx.beginPath();ctx.arc(shot.x,shot.y,10,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#cdb0f5";
    for (let i=1;i<=4;i++) {
      const wobble=Math.sin(time*18+i*1.7)*2;
      ctx.globalAlpha=.6-i*.12;
      ctx.fillRect(Math.round(shot.x-dx*i*4-dy*wobble)-1,Math.round(shot.y-dy*i*4+dx*wobble)-1,2,2);
    }
  }
  ctx.restore();
}
