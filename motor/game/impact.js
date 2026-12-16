// Sensação de impacto: pausa curta no acerto, tremor direcional, flash do corpo atingido,
// faíscas, poeira, números de dano e o vermelho na borda da tela quando o herói apanha.
// Só apresentação: lê os sinais de Session.cue (via controls.drainFeedback) e nunca altera
// a simulação ou o save. O runtime congela a lógica durante `hitstop`.

import { drawRelease } from "./crypt-effects.js";

const palettes={
  flesh:["#ffe7b0","#f2b36b","#c9633e"],
  stone:["#e8dcff","#a68bea","#6a54b8"],
  shadow:["#cfc3e6","#6e5a8c","#2b2238"],
  steel:["#ffffff","#ffe9a8","#c8cfd8"],
  gold:["#fff6c8","#f2d27a","#d7a744"],
  dust:["#d8c7a4","#a89878","#7d6e57"]
};
const alertLife=.85;
const textColors={hit:"#fff1cf",heavy:"#ffd27a",hurt:"#ff8f86",parry:"#f7f2c4",level:"#ffe08a",
  broke:"#ffb35c",evade:"#bfe9ff",counter:"#ffe39a",coins:"#ffd66e",item:"#e6f0cf"};

export const fallHold=1.5,fallLife=3.4;

export class ImpactFeedback {
  constructor(seed=0x51f15e) {
    this.seed=seed>>>0;
    this.particles=[];
    this.rings=[];this.releases=[];
    this.texts=[];
    this.flashes=new Map();
    this.hitstop=0;
    this.shake={time:0,duration:0,strength:0,x:1,y:0};
    this.hurt=0;
    this.time=0;
    // Opções > Clarões desligados: no bright bodies, no red flash, a steady low-life edge.
    this.gentle=false;
  }
  random() {
    this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;
    return this.seed/4294967296;
  }
  // shake: player preference from 0 to 1 (Opções > Tremor de impacto).
  // numbers: Opções > Números de dano (the parry and level-up words stay).
  take(cues,{shake=1,numbers=true,player}={}) {
    for (const c of cues) {
      if (c.type==="cryptImpact") {
        this.releases.push({...c,age:0,life:c.shape==="sweep"?.19:.32});
        continue;
      }
      if (c.type==="strike") {
        const palette=c.kind==="shadow"?"shadow":c.crypt?"stone":"flesh";
        this.flashes.set(c.id,.11);
        this.burst(c.x,c.y-12,c.dx,c.dy,c.heavy?11:7,palette,c.heavy?95:75);
        // Defina o lado no instante do acerto. O número não acompanha a esquiva.
        const crowded=player && Math.abs(c.x-player.x)<22 && c.y>=player.y && c.y-player.y<60;
        const labelX=crowded?c.x+(c.x>=player.x?30:-30):c.x;
        if (numbers) this.number(labelX,c.y-30,String(c.amount),c.counter?"counter":c.heavy?"heavy":"hit",c.heavy||c.counter,.7,c.killed?1.35:1);
        // A broken stance and a counter after a perfect dodge get their own words and a longer pause.
        if (c.broke) {
          this.number(c.x,c.y-44,"Postura quebrada!","broke",true,1);
          this.burst(c.x,c.y-12,c.dx,c.dy,10,"steel",110);
        } else if (c.counter) this.number(c.x,c.y-44,"Contra-ataque!","counter",true,.8);
        this.stop(c.broke?.12:c.killed?.085:c.counter?.08:c.heavy?.07:.045);
        this.kick(c.dx,c.dy,(c.killed?2.2:c.heavy?2:1.2)*shake,c.killed?.16:.12);
        if (c.killed) {
          this.puff(c.x,c.y-10,palette);
          // The finishing blow: a bright cut across the body and a second spray of sparks.
          this.slash(c.x,c.y-12,c.dx,c.dy);
          this.burst(c.x,c.y-12,c.dx,c.dy,12,"steel",130);
        }
        if (c.killed || c.heavy || c.broke) this.ring(c.x,c.y-10,palette,c.killed?22:16);
      } else if (c.type==="hurt") {
        this.flashes.set("player",.14);
        this.hurt=.35;
        if (numbers) this.number(c.x,c.y-34,"-"+c.amount,"hurt",c.heavy);
        this.burst(c.x,c.y-14,c.dx,c.dy,5,"flesh",60);
        this.stop(c.heavy?.075:.05);
        this.kick(c.dx,c.dy,(c.heavy?3.4:2.6)*shake,.13);
      } else if (c.type==="block") {
        this.guardArc(c,false);
        this.burst(c.x+(c.dx??0)*-6,c.y-14+(c.dy??0)*-6,-(c.dx??0),-(c.dy??0),6,"steel",80);
        this.stop(.035);
        this.kick(c.dx,c.dy,1.2*shake,.1);
      } else if (c.type==="parry") {
        this.burst(c.x,c.y-14,-(c.dx??0),-(c.dy??0),14,"steel",120);
        this.number(c.x,c.y-38,"Aparo!","parry",true);
        this.guardArc(c,true);
        this.stop(.11);
        this.kick(c.dx,c.dy,2*shake,.14);
      } else if (c.type==="evade") {
        this.number(c.x,c.y-40,"Esquiva perfeita!","evade",true,.9);
        this.sparkle(c.x,c.y-14,12,"steel");
        this.stop(.06);
      } else if (c.type==="fallen") {
        // The hero fell: the world holds still while the screen goes red, then black, and the
        // village fades back in (runtime.js freezes the world for `fallHold` seconds).
        this.fallen={time:0,life:fallLife,coins:c.coins??0,xp:c.xp??0,crypt:!!c.crypt};
        this.hurt=0;
      } else if (c.type==="dash") {
        this.dust(c.x,c.y,-(c.dx??0),-(c.dy??0),5);
      } else if (c.type==="gain") {
        // What the hero just picked up rises over the head, one line per kind, without drift.
        const stack=this.texts.filter(t=>t.gain && t.age<.5).length;
        this.texts.push({x:c.x,y:c.y-34-stack*11,text:c.text,color:textColors[c.tone]??textColors.item,
          strong:false,age:0,life:1.6,size:.95,drift:0,gain:true});
        if (this.texts.length>14) this.texts.shift();
        if (c.tone==="coins") this.sparkle(c.x,c.y-20,5,"gold");
      } else if (c.type==="treasure") {
        this.sparkle(c.x,c.y-16,10,"gold");
      } else if (c.type==="alert") {
        (this.alerts??=new Map()).set(c.id,0);
      } else if (c.type==="questDone") {
        // A finished mission gets the same gold band as a new level; a level gained in the same
        // conversation takes the band after it (see levelUp).
        this.showBanner({title:"Missão concluída",sub:c.title,time:0,life:2.6});
      } else if (c.type==="levelUp") {
        this.sparkle(c.x,c.y-14,16,"gold");
        this.number(c.x,c.y-44,`Nível ${c.level}`,"level",true,1.4);
        this.showBanner({title:`Nível ${c.level}`,sub:"Novos pontos para distribuir no Inventário",time:0,life:2.4});
      }
    }
  }
  // Two bands at once (a mission that also gives a level) play one after the other.
  showBanner(band) {
    if (this.banner) (this.queued??=[]).push(band);
    else this.banner=band;
    if (this.queued?.length>3) this.queued.shift();
  }
  stop(time) {this.hitstop=Math.max(this.hitstop,time);}
  kick(dx=1,dy=0,strength,duration) {
    if (strength<=0 || strength<this.shake.strength*this.shake.time/(this.shake.duration||1)) return;
    const d=Math.hypot(dx,dy)||1;
    this.shake={time:duration,duration,strength,x:dx/d,y:dy/d};
  }
  burst(x,y,dx=0,dy=0,count,palette,speed) {
    const colors=palettes[palette];
    const base=Math.hypot(dx,dy)?Math.atan2(dy,dx):-Math.PI/2;
    for (let i=0;i<count;i++) {
      const angle=base+(this.random()-.5)*1.9,v=speed*(.45+this.random()*.75);
      this.particles.push({x,y,vx:Math.cos(angle)*v,vy:Math.sin(angle)*v-20,life:.22+this.random()*.16,
        age:0,size:1.6+this.random()*2,color:colors[i%colors.length],drag:5,gravity:160});
    }
  }
  puff(x,y,palette) {
    const colors=palettes[palette];
    for (let i=0;i<10;i++) {
      const angle=i/10*Math.PI*2+this.random()*.4,v=26+this.random()*22;
      this.particles.push({x,y,vx:Math.cos(angle)*v,vy:Math.sin(angle)*v*.6-12,life:.45+this.random()*.2,
        age:0,size:2.4+this.random()*1.8,color:colors[(i+1)%colors.length],drag:3.5,gravity:-18,soft:true});
    }
  }
  // Onda de choque: um anel que se abre e some (golpe forte, aparo, abate).
  guardArc(c,perfect) {
    // Sinal no lado em que o golpe encontrou a guarda, mesmo com números desligados.
    this.ring(c.x,c.y-14,perfect?"gold":"steel",perfect?22:15);
    const ring=this.rings.at(-1);
    ring.angle=Math.atan2(-(c.dy??0),-(c.dx??1));
    ring.perfect=perfect;
  }
  ring(x,y,palette,radius) {
    this.rings.push({x,y,radius,color:palettes[palette][0],age:0,life:.24});
    if (this.rings.length>8) this.rings.shift();
  }
  dust(x,y,dx,dy,count) {
    for (let i=0;i<count;i++) {
      const v=18+this.random()*22,spread=(this.random()-.5)*1.4,angle=Math.atan2(dy,dx)+spread;
      this.particles.push({x:x+(this.random()-.5)*6,y:y-1,vx:Math.cos(angle)*v,vy:Math.sin(angle)*v*.5-6,
        life:.3+this.random()*.15,age:0,size:1.8+this.random()*1.4,color:palettes.dust[i%3],drag:4,gravity:-6,soft:true});
    }
  }
  sparkle(x,y,count,palette) {
    const colors=palettes[palette];
    for (let i=0;i<count;i++) {
      const angle=this.random()*Math.PI*2,v=20+this.random()*40;
      this.particles.push({x,y,vx:Math.cos(angle)*v,vy:Math.sin(angle)*v-30,life:.5+this.random()*.4,
        age:0,size:1+this.random()*1.2,color:colors[i%colors.length],drag:2.5,gravity:-20});
    }
  }
  // Um corte claro que atravessa o corpo no golpe final, na direção do golpe.
  slash(x,y,dx=1,dy=0) {
    const angle=Math.atan2(dy||0,dx||1)+(this.random()-.5)*.5-.35;
    this.cuts=(this.cuts??[]).concat({x,y,angle,age:0,life:.2}).slice(-4);
  }
  number(x,y,text,tone,strong=false,life=.7,size=1) {
    this.texts.push({x:x+(this.random()-.5)*8,y,text,color:textColors[tone],strong,age:0,life,size,
      drift:(this.random()-.5)*16});
    if (this.texts.length>14) this.texts.shift();
  }
  // Real time, also during the hit stop, so the freeze reads as a pause and not a stutter.
  update(dt) {
    this.time+=dt;
    this.hitstop=Math.max(0,this.hitstop-dt);
    this.shake.time=Math.max(0,this.shake.time-dt);
    this.hurt=Math.max(0,this.hurt-dt);
    if (this.fallen && (this.fallen.time+=dt)>=this.fallen.life) this.fallen=null;
    if (this.banner && (this.banner.time+=dt)>=this.banner.life) this.banner=this.queued?.shift()??null;
    if (this.place && (this.place.time+=dt)>=this.place.life) this.place=null;
    if (this.alerts) for (const [id,t] of this.alerts) {
      if (t+dt>=alertLife) this.alerts.delete(id);else this.alerts.set(id,t+dt);
    }
    for (const [id,time] of this.flashes) {
      if (time<=dt) this.flashes.delete(id);
      else this.flashes.set(id,time-dt);
    }
    this.particles=this.particles.filter(p=>{
      p.age+=dt;
      if (p.age>=p.life) return false;
      const drag=Math.exp(-p.drag*dt);
      p.vx*=drag;p.vy=p.vy*drag+p.gravity*dt;
      p.x+=p.vx*dt;p.y+=p.vy*dt;
      return true;
    });
    if (this.particles.length>220) this.particles.splice(0,this.particles.length-220);
    this.texts=this.texts.filter(t=>(t.age+=dt)<t.life);
    this.releases=this.releases.filter(c=>(c.age+=dt)<c.life);
    this.rings=this.rings.filter(r=>(r.age+=dt)<r.life);
    if (this.cuts) this.cuts=this.cuts.filter(c=>(c.age+=dt)<c.life);
  }
  // Whole-pixel camera offset along the blow, alternating sides as it fades.
  offset() {
    const {time,duration,strength,x,y}=this.shake;
    if (!time || !strength) return {x:0,y:0};
    const level=time/duration,side=Math.floor((duration-time)*42)%2===0?1:-1;
    return {x:Math.round(x*strength*level*side),y:Math.round(y*strength*level*side)};
  }
  // 0 to 1: how bright the body of `id` ("player" for the hero) flashes now.
  // 0..1 through the "spotted you" mark of a foe, or 0 when it has none (see take "alert").
  alerted(id) {
    const t=this.alerts?.get(id);
    return t==null?0:Math.min(1,t/alertLife)||1e-3;
  }
  flash(id) {
    const time=this.gentle?0:this.flashes.get(id);
    return time?Math.min(1,time/.08):0;
  }
  clear() {
    this.particles=[];this.rings=[];this.releases=[];this.texts=[];this.cuts=[];this.flashes.clear();
    this.hitstop=0;this.hurt=0;this.shake.time=0;this.fallen=null;this.banner=null;this.queued=[];this.place=null;this.alerts=new Map();
  }
  // World coordinates, after the scene (the camera transform is already applied).
  drawWorld(ctx) {
    for (const c of this.releases) drawRelease(ctx,c,this.gentle);
    if (!this.particles.length && !this.texts.length && !this.rings.length && !this.cuts?.length) return;
    ctx.save();
    for (const c of this.cuts??[]) {
      const k=c.age/c.life,len=34*(.4+.6*Math.sqrt(k)),w=3.2*(1-k)+.4;
      ctx.globalAlpha=(this.gentle?.45:1)*(1-k);
      ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.angle);
      ctx.fillStyle="#fffbe8";
      ctx.beginPath();ctx.moveTo(-len,0);ctx.quadraticCurveTo(0,-w,len,0);ctx.quadraticCurveTo(0,w,-len,0);ctx.fill();
      ctx.restore();
    }
    for (const r of this.rings) {
      const k=r.age/r.life,radius=r.radius*(.35+.65*Math.sqrt(k));
      ctx.globalAlpha=(1-k)*(this.gentle?.4:.8);
      ctx.strokeStyle=r.color;ctx.lineWidth=2.4*(1-k)+.6;
      ctx.beginPath();
      if (r.angle!=null) ctx.arc(r.x,r.y,radius,r.angle-1,r.angle+1);
      else ctx.ellipse(r.x,r.y,radius,radius*.62,0,0,Math.PI*2);
      ctx.stroke();
      if (r.perfect) {
        ctx.lineWidth=1;
        ctx.beginPath();ctx.arc(r.x,r.y,radius+4,r.angle-.7,r.angle+.7);ctx.stroke();
      }
    }
    for (const p of this.particles) {
      const fade=1-p.age/p.life;
      ctx.globalAlpha=p.soft?fade*.55:Math.min(1,fade*1.6);
      ctx.fillStyle=p.color;
      const size=p.soft?p.size*(1+p.age/p.life):p.size;
      if (this.gentle) ctx.globalAlpha*=.55;
      const px=Math.max(1,Math.round(size));
      ctx.fillRect(Math.round(p.x-px/2),Math.round(p.y-px/2),px,px);
    }
    for (const t of this.texts) {
      // Numbers jump up and to one side, hang for a moment and fade; a hard outline keeps
      // them readable on grass, stone and the dark crypt.
      const k=t.age/t.life,rise=16*Math.sin(Math.min(1,k*1.6)*Math.PI/2)+(t.strong?2:0);
      const pop=k<.1?1+(.1-k)*5:1;
      const x=t.x+(t.drift??0)*Math.min(1,k*2),y=t.y-rise;
      ctx.globalAlpha=k<.7?1:Math.max(0,1-(k-.7)/.3);
      ctx.font=`bold ${Math.round((t.strong?12:10)*(t.size??1)*pop)}px sans-serif`;
      ctx.textAlign="center";
      ctx.lineJoin="round";ctx.lineWidth=2.6;ctx.strokeStyle="rgba(18,12,14,.92)";
      ctx.strokeText?.(t.text,x,y);
      ctx.fillStyle=t.color;
      ctx.fillText(t.text,x,y);
    }
    ctx.restore();
  }
  // "Você caiu": red flash, black with the words and what the fall cost, then the village
  // comes back from black.
  // A new level: a gold banner across the upper middle of the screen, with rays behind it.
  drawBanner(ctx,w,h) {
    const b=this.banner;
    if (!b) return;
    const k=b.time/b.life,alpha=k<.12?k/.12:k>.75?Math.max(0,(1-k)/.25):1;
    const y=Math.round(h*.26),scale=k<.12?.8+.2*(k/.12):1;
    ctx.save();ctx.globalAlpha=alpha;
    const band=ctx.createLinearGradient?.(w/2-260,0,w/2+260,0);
    band?.addColorStop(0,"rgba(20,14,6,0)");band?.addColorStop(.25,"rgba(20,14,6,.78)");
    band?.addColorStop(.75,"rgba(20,14,6,.78)");band?.addColorStop(1,"rgba(20,14,6,0)");
    ctx.fillStyle=band??"rgba(20,14,6,.7)";ctx.fillRect(w/2-260,y-38,520,70);
    ctx.fillStyle="#d7a744";ctx.fillRect(w/2-200,y-38,400,1.5);ctx.fillRect(w/2-200,y+30,400,1.5);
    ctx.translate(w/2,y);ctx.scale(scale,scale);ctx.textAlign="center";
    ctx.font="bold 34px Georgia, 'Times New Roman', serif";
    ctx.fillStyle="rgba(0,0,0,.6)";ctx.fillText(b.title,2,6);
    ctx.fillStyle="#ffe08a";ctx.fillText(b.title,0,4);
    ctx.font="14px system-ui, sans-serif";ctx.fillStyle="#e9dcc0";ctx.fillText(b.sub,0,24);
    ctx.restore();
  }
  /** Name of the place just entered, shown for a moment over the scene (`drawPlace`). */
  announcePlace(title,sub="") {this.place=title?{title,sub,time:0,life:3.2}:null;}
  // The place card: the name in large serif letters in the upper third, a thin gold rule that
  // opens from the middle and the region beneath it in small spaced capitals, as old maps do.
  drawPlace(ctx,w,h,view,camera) {
    const p=this.place;
    if (!p || this.fallen || this.banner) return;
    const t=p.time-.25;
    if (t<=0) return;
    const alpha=t<.5?t/.5:t>p.life-1.15?Math.max(0,(p.life-.25-t)/.9):1;
    const open=Math.min(1,t/.7),ease=1-(1-open)**3;
    const size=Math.round(Math.max(24,Math.min(40,h*.07)));
    // Pick a clear band once on entry. A walking resident must not drag the title along.
    if (p.band==null && view && camera) {
      const {x,y}=camera.offset(),z=camera.zoom;
      const bodies=[view.player,...view.residents,...view.enemies].filter(a=>Math.abs((a.x+x)*z-w/2)<size*5);
      const free=f=>bodies.every(a=>{
        const feet=(a.y+y)*z;
        return feet<h*f-size-8 || feet-42*z>h*f+40;
      });
      p.band=[.22,.39,.55].find(free)??0;
    }
    if (p.band===0) return;
    const y=Math.round(h*(p.band??.22));
    ctx.save();ctx.globalAlpha=alpha;ctx.textAlign="center";
    const glow=ctx.createRadialGradient?.(w/2,y,0,w/2,y,size*5);
    if (glow) {
      glow.addColorStop(0,"rgba(8,7,6,.5)");glow.addColorStop(1,"rgba(8,7,6,0)");
      ctx.fillStyle=glow;ctx.fillRect(w/2-size*5,y-size*2.2,size*10,size*4);
    }
    ctx.font=`600 ${size}px Georgia, 'Times New Roman', serif`;
    const tw=Math.min(w-64,ctx.measureText?.(p.title)?.width??p.title.length*size*.5);
    ctx.fillStyle="rgba(0,0,0,.65)";ctx.fillText(p.title,w/2+2,y+2,tw);
    ctx.fillStyle="#f1d595";ctx.fillText(p.title,w/2,y,tw);
    const half=(tw/2+28)*ease;
    ctx.fillStyle="rgba(217,184,108,.85)";ctx.fillRect(w/2-half,y+12,half*2,1.5);
    ctx.fillRect(w/2-2.5,y+10.25,5,5);
    if (p.sub) {
      ctx.font="12px system-ui, sans-serif";
      const caps=p.sub.toUpperCase().split("").join(String.fromCharCode(8202));
      ctx.fillStyle="rgba(0,0,0,.6)";ctx.fillText(caps,w/2+1,y+32);
      ctx.fillStyle="#e2d6bb";ctx.fillText(caps,w/2,y+31);
    }
    ctx.restore();
  }
  drawFall(ctx,w,h) {
    if (!this.fallen) return;
    const {time,life,coins,xp,crypt}=this.fallen;
    const black=time<.45?time/.45:time<fallHold+.2?1:Math.max(0,1-(time-fallHold-.2)/(life-fallHold-.2));
    const red=time<.45?Math.sin(time/.45*Math.PI)*.6:0;
    ctx.save();
    ctx.fillStyle=`rgba(6,4,6,${black.toFixed(3)})`;ctx.fillRect(0,0,w,h);
    if (red>0) {ctx.fillStyle=`rgba(150,16,18,${red.toFixed(3)})`;ctx.fillRect(0,0,w,h);}
    const words=time<.3?0:time<.7?(time-.3)/.4:time>life-.9?Math.max(0,(life-time)/.9):1;
    if (words>0) {
      ctx.globalAlpha=words;ctx.textAlign="center";
      const big=Math.round(Math.min(52,h*.09));
      ctx.font=`bold ${big}px Georgia, 'Times New Roman', serif`;
      ctx.fillStyle="rgba(0,0,0,.7)";ctx.fillText("Você caiu",w/2+2,h/2-6+2);
      ctx.fillStyle="#d8503f";ctx.fillText("Você caiu",w/2,h/2-6);
      ctx.fillStyle="#c9a35f";ctx.fillRect(w/2-70,h/2+8,140,2);
      ctx.font=`${Math.round(big*.36)}px Georgia, 'Times New Roman', serif`;ctx.fillStyle="#e9dcc0";
      ctx.fillText(crypt?"Alguém da vila tirou você da cripta e levou de volta a Grünwald.":"Os moradores levaram você de volta à vila.",w/2,h/2+36);
      const cost=[coins>0?`−${coins} coroas`:null,xp>0?`−${xp} XP`:null].filter(Boolean).join("   ·   ");
      if (cost) {ctx.fillStyle="#b9a98a";ctx.fillText(cost,w/2,h/2+62);}
    }
    ctx.restore();
  }
  // Screen coordinates: a red edge when the hero is hit, a slow pulse when life is low.
  drawScreen(ctx,w,h,player) {
    if (this.fallen) return;
    const low=player && player.maxHp ? player.hp/player.maxHp : 1;
    const pulse=this.gentle?.55:.55+.45*Math.sin(this.time*5.5);
    const danger=low>0 && low<.3 ? (.3-low)/.3*pulse : 0;
    const alpha=Math.max(this.gentle?0:this.hurt/.35*.5,danger*.32);
    if (alpha<=.01) return;
    ctx.save();
    const edge=Math.round(Math.min(w,h)*.07);
    for (let i=0;i<4;i++) {
      ctx.fillStyle=`rgba(150,18,20,${(alpha*(1-i/4)*.55).toFixed(3)})`;
      const e=edge*(1-i/4);
      ctx.fillRect(0,0,w,e);ctx.fillRect(0,h-e,w,e);ctx.fillRect(0,0,e,h);ctx.fillRect(w-e,0,e,h);
    }
    ctx.restore();
  }
}
