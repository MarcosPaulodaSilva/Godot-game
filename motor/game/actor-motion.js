// Animação procedural dos personagens. Inimigos e moradores têm um único quadro pintado
// por direção, então o movimento vem de transformações do próprio quadro: passada com
// salto e balanço, respiração parada, flutuação das criaturas arcanas, agachamento e
// tremor na preparação do golpe, avanço no golpe, recuo ao apanhar e queda ou dissolução
// na morte. Só apresentação: lê o quadro de view e nunca altera a simulação nem o save.
//
// Referência: o "squash and stretch" e a antecipação dos 12 princípios da animação
// (Thomas e Johnston, The Illusion of Life) e o andar com salto usado em jogos de sprite
// único, em que o corpo sobe a cada passo em vez de mexer as pernas.

// Como cada tipo de corpo se move: passada (largura em unidades do mundo por passo), altura
// do salto, inclinação do balanço, respiração e flutuação.
const gaits={
  resident:{stride:15,hop:1.1,sway:.044,breath:.016,squash:.035},
  biped:{stride:15,hop:1.6,sway:.07,breath:.018,squash:.06},
  heavy:{stride:19,hop:1,sway:.04,breath:.012,squash:.05},
  beast:{stride:17,hop:2.2,sway:.1,breath:.022,squash:.1,gallop:true},
  float:{stride:0,hop:0,sway:.05,breath:.03,squash:0,hover:3.2},
  shade:{stride:0,hop:0,sway:.08,breath:.035,squash:0,hover:1.6}
};
const bodies={resident:"resident",wolf:"beast",hound:"beast",captain:"heavy",guardian:"heavy",
  rune_wisp:"float",rune_shard:"float",husk:"shade",shadow:"shade"};
export const gaitOf=kind=>gaits[bodies[kind]??"biped"];
// Criaturas de runa e sombras se desfazem; os outros corpos caem.
const dissolving=new Set(["rune_wisp","rune_shard","husk","shadow","sentry","captain","guardian"]);
export const dissolves=kind=>dissolving.has(kind);

export const deathTime=.62;
const lungeTime=.2;
const recoilTime=.22;

const clamp01=v=>Math.max(0,Math.min(1,v));
const easeOut=t=>1-(1-t)*(1-t);

// A pose inteira tem pivô nos pés. Corpo, mãos e equipamento acompanham a
// mesma transformação. A passada usa o relógio dos quadros pintados.
export function heroPose(p,time,recoil=0,draw=0) {
  const side=p.facing==="right"?1:p.facing==="left"?-1:0;
  const pose={dx:0,dy:0,sx:1,sy:1,tilt:0};
  const attack=p.attack;
  if (attack?.aim) {
    const release=attack.time<=0;
    const k=release?clamp01(1+attack.time/(attack.recovery||.18))**2:clamp01(attack.time/.12);
    const bow=attack.mode==="bow",heavy=attack.mode==="greatsword" || attack.combo===2;
    const distance=bow?(release?-2.8:1):release?(heavy?4.2:2.8):heavy?-2.4:-1.4;
    pose.dx=attack.aim.x*distance*k;
    pose.dy=attack.aim.y*distance*k*.6;
    pose.tilt=attack.aim.x*distance*k*.021;
    pose.sy-=(heavy?.055:.026)*k;
    pose.sx+=(heavy?.035:.018)*k;
  } else if (p.animation==="walk" || p.animation==="run") {
    const running=p.animation==="run";
    const phase=(p.elapsed??0)*(running?13:9)*Math.PI;
    const plant=.5+.5*Math.sin(phase);
    pose.sy-=(running?.04:.021)*plant;
    pose.sx+=(running?.02:.011)*plant;
    pose.tilt=side*(running?.045:.012)+Math.sin(phase*.5)*(running?.018:.01);
  } else if (p.animation==="dodge") {
    const roll=Math.sin(Math.PI*clamp01((p.dodge??0)/.19));
    pose.tilt=side*.11*roll;
    pose.sx+=.07*roll;
    pose.sy-=.09*roll;
  } else {
    const block=p.animation==="block";
    const breath=Math.sin(time*2.1)*(1-draw);
    pose.sx-=breath*.006;
    pose.sy+=breath*.014;
    pose.tilt=side*(block?.065:-.055*draw);
    if (block) {pose.sx+=.035;pose.sy-=.056;}
  }
  pose.sx+=.08*recoil;
  pose.sy-=.08*recoil;
  pose.tilt-=side*.085*recoil;
  return pose;
}
const cryptMoves={sentry:"cast",rune_wisp:"cast",rune_shard:"dive",hound:"dive",
  captain:"heavy",guardian:"heavy",husk:"heavy"};
const recovery={cast:.28,dive:.24,heavy:.36,lane:.4,circle:.46,rune:.33};

// O impacto começa no quadro em que a simulação solta o ataque. O corpo volta
// ao repouso mais devagar, sem deslocar o centro de colisão ou o alvo do golpe.
function cryptPose(pose,state) {
  const release=state.lunge*state.lunge;
  const ready=easeOut(clamp01(state.charge*1.3))*(1-release);
  const side=state.side;
  let advance=0,stretch=0;
  switch (state.attack) {
    case "cast": // Suspende o corpo e recua com a saída do orbe.
      pose.lift+=4*ready+2*release;
      pose.tilt+=side*(.09*ready-.16*release);
      advance=2*ready-5*release;
      stretch=.08*ready-.09*release;
      break;
    case "dive":
      pose.lift+=3*release;
      advance=6*release-3*ready;
      stretch=-.16*ready+.05*release;
      pose.tilt+=side*.17*release;
      break;
    case "heavy":
      pose.tilt+=side*(.19*release-.17*ready);
      advance=5*release-2*ready;
      stretch=.06*ready-.12*release;
      break;
    case "lane": // O Colosso crava os pés antes da arrancada.
      pose.tilt+=side*(.14*ready+.24*release);
      advance=4*release-5*ready;
      stretch=-.16*ready-.06*release;
      break;
    case "circle": // Onda centrada no Guardião, sem avanço na direção do jogador.
      pose.lift+=7*ready;
      stretch=.08*ready-.22*release;
      break;
    case "rune":
      pose.lift+=3*ready;
      pose.tilt+=side*(.16*release-.1*ready);
      advance=3*release;
      stretch=.11*ready-.1*release;
      break;
  }
  pose.dx+=state.aimX*advance;
  pose.dy+=state.aimY*advance*.75;
  pose.sx-=stretch*.65;
  pose.sy+=stretch;
  pose.shadow=Math.min(pose.shadow,1-pose.lift/16);
  pose.warn=clamp01(state.charge*1.1);
}
// Fase própria por personagem, para a vila não respirar em uníssono.
function seedOf(id) {
  let h=2166136261;
  for (const c of String(id)) h=Math.imul(h^c.charCodeAt(0),16777619);
  return (h>>>0)/4294967296*Math.PI*2;
}

/**
 * Pose de um corpo neste instante. Devolve deslocamento (dx, dy, lift), escala (sx, sy),
 * inclinação em radianos (tilt), quanto a sombra encolhe (shadow, 0..1) e o brilho de
 * aviso (warn, 0..1) para a preparação de um golpe.
 */
export function actorPose(state,time,gait=gaits.biped) {
  const seed=state.seed??0;
  const pose={dx:0,dy:0,lift:0,sx:1,sy:1,tilt:0,shadow:1,warn:0,alpha:1};
  const breath=Math.sin(time*2.3+seed);
  pose.sy+=breath*gait.breath;
  pose.sx-=breath*gait.breath*.5;
  if (gait.hover) {
    pose.lift=gait.hover*(1.4+Math.sin(time*2.6+seed));
    pose.tilt=Math.sin(time*1.7+seed)*gait.sway*.6;
    pose.shadow=1-pose.lift/14;
  }
  const move=clamp01(state.move??0);
  if (move>0 && gait.stride) {
    // Um salto por passo: sobe no meio da passada e assenta com um leve achatamento.
    const step=state.stride??0;
    const arc=gait===gaits.resident?Math.sin(step*Math.PI)**2:Math.abs(Math.sin(step*Math.PI));
    pose.lift+=arc*gait.hop*move;
    const land=Math.max(0,1-arc*2.2);
    pose.sy-=land*gait.squash*move*.6;
    pose.sx+=land*gait.squash*move*.4;
    pose.tilt+=Math.sin(step*Math.PI)*gait.sway*move*(gait.gallop?.5:1);
    if (gait.gallop) {
      // Galope: o corpo se estica no ar e se encolhe ao tocar o chão.
      pose.sx+=arc*.06*move;pose.sy-=arc*.03*move;
      pose.tilt+=Math.cos(step*Math.PI*2)*.06*move*(state.side??1);
    }
    pose.shadow-=arc*.12*move;
  } else if (move>0) {
    pose.tilt+=(state.side??1)*.06*move;
  }
  // Cumprimento breve quando o jogador se aproxima para conversar.
  if (state.nod>0) {
    pose.tilt+=state.side*.055*state.nod;
    pose.sy-=.052*state.nod;
  }
  // Antecipação: agacha, recua o tronco e treme cada vez mais até soltar o golpe.
  const charge=clamp01(state.charge??0);
  if (state.attack) cryptPose(pose,state);
  else if (charge>0) {
    const k=easeOut(charge);
    pose.sy-=.09*k;pose.sx+=.06*k;
    pose.tilt-=(state.side??1)*.1*k;
    pose.dx-=(state.aimX??0)*2*k;pose.dy-=(state.aimY??0)*1.2*k;
    if (charge>.55) {
      const shake=(charge-.55)/.45;
      pose.dx+=Math.sin(time*71+seed)*.9*shake;
    }
    pose.warn=charge>.35?(charge-.35)/.65:0;
  }
  // Golpe solto: avança e se estica na direção do alvo.
  const lunge=clamp01(state.lunge??0);
  if (!state.attack && lunge>0) {
    const k=Math.sin(lunge*Math.PI);
    pose.dx+=(state.aimX??0)*5*k;pose.dy+=(state.aimY??0)*3*k;
    pose.sx+=.05*k;pose.sy+=.04*k;
    pose.tilt+=(state.side??1)*.08*k;
  }
  // Recuo ao apanhar: achata e inclina para trás, contra o golpe.
  const recoil=clamp01(state.recoil??0);
  if (recoil>0) {
    const k=recoil*recoil;
    pose.sx+=.1*k;pose.sy-=.1*k;
    pose.dx-=(state.aimX??0)*2.5*k;pose.dy-=(state.aimY??0)*1.5*k;
    pose.tilt-=(state.side??1)*.16*k;
  }
  // Morte: ou tomba de lado e afunda, ou se desfaz em altura e transparência.
  const death=state.death;
  if (death!=null) {
    const t=clamp01(death);
    if (state.dissolve) {
      pose.sx*=1+.35*t;pose.sy*=1-.55*t;pose.lift+=6*t;
      pose.alpha=1-easeOut(t);
      pose.shadow*=1-t;
    } else {
      const fall=easeOut(clamp01(t/.55));
      pose.tilt=(state.side??1)*fall*1.35;
      pose.sy*=1-.12*fall;
      pose.dy+=3*fall;
      pose.alpha=t<.55?1:Math.max(0,(1-t)/.45);
      pose.shadow*=1-t*.6;
    }
  }
  if (state.fading) pose.alpha*=.55+.25*Math.sin(time*9+seed);
  return pose;
}

/**
 * Memória do desenho entre quadros: velocidade e passada de cada corpo, início da
 * preparação de golpe, avanço depois dele, recuo ao apanhar e os corpos que caíram.
 * Uma instância por renderizador; esvazia ao trocar de região.
 */
export class MotionTracker {
  constructor() {
    this.bodies=new Map();
    this.fallen=[];
    this.zone=null;
    this.time=null;
    this.seen=new Set();
    this.dt=0;
  }
  // Avança o relógio do desenho. `time` é o tempo do jogo (para quando a partida pausa).
  frame(zone,time,chamber=null) {
    const dt=this.time==null?0:Math.max(0,Math.min(.1,time-this.time));
    if (zone!==this.zone || chamber!==this.chamber || time<this.time) {this.bodies.clear();this.fallen=[];}
    this.chamber=chamber;
    this.zone=zone;this.time=time;
    this.fallen=this.fallen.filter(f=>(f.age+=dt)<deathTime);
    this.dt=dt;
    this.seen=new Set();
    return dt;
  }
  /**
   * Estado de animação de um corpo a partir do que a view mostra dele. `hit` (0..1) é o
   * brilho do acerto (impact.js), `toward` o ponto que ele encara num golpe e `look` o que
   * o desenho precisa para repetir o corpo caído (sprite, altura, espelho).
   */
  track(id,{x,y,windup=0,facing,hit=0,kind,toward,look,technique,broken=0,selected=false}) {
    const dt=this.dt??0;
    let body=this.bodies.get(id);
    if (!body) {
      body={x,y,speed:0,stride:0,charge:0,windup:0,windupStart:0,lunge:0,recoil:0,seed:seedOf(id),kind};
      this.bodies.set(id,body);
    }
    this.seen.add(id);
    const moved=Math.hypot(x-body.x,y-body.y);
    // Teleporte (porta, troca de rota): não conta como passo.
    const speed=dt>0 && moved<40?moved/dt:0;
    body.speed+=(speed-body.speed)*Math.min(1,dt*14);
    const gait=gaitOf(kind);
    if (gait.stride && dt>0 && moved<40) {
      const stride=gait===gaits.resident?gait.stride+Math.sin(body.seed)*1.4:gait.stride;
      body.stride=(body.stride+moved/stride)%2;
    }
    if (moved>=40) body.speed=body.stride=0;
    let nod=0;
    if (kind==="resident") {
      if (selected && !body.selected && !(body.cooldown>0) && body.speed<3) {
        body.greeting=.48;
        body.cooldown=4;
      }
      body.selected=selected;
      body.cooldown=Math.max(0,(body.cooldown??0)-dt);
      body.greeting=body.speed>3?0:Math.max(0,(body.greeting??0)-dt);
      nod=Math.sin(Math.PI*body.greeting/.48)**2;
    }
    if (Math.abs(x-body.x)>.05) body.side=x>body.x?1:-1;
    else if (facing==="left" || facing==="right") body.side=facing==="right"?1:-1;
    body.x=x;body.y=y;body.kind=kind;
    const special=this.zone==="crypt" && technique;
    if (special) windup=special.time;
    if (broken>0) windup=body.lunge=0;
    if (windup>0) {
      const attack=this.zone==="crypt" ? special?.shape??cryptMoves[kind] : undefined;
      if (body.windup<=0 || windup>body.windup+.01 || attack!==body.attack) {
        // A segunda runa começa no mesmo quadro em que explode a primeira.
        const chained=attack==="rune" && body.attack==="rune" && body.windup>0;
        body.lunge=chained?recovery.rune:0;
        body.windupStart=special?.duration??windup;
        body.attack=attack;
      }
      body.charge=1-windup/(body.windupStart||windup);
    } else {
      // A preparação terminou sem ser interrompida por um golpe: o ataque sai.
      const armored=body.attack==="heavy" || body.attack==="lane" || body.attack==="circle" || body.attack==="rune";
      if (body.windup>0 && body.windup<.12 && broken<=0 && (hit<=0 || armored))
        body.lunge=recovery[body.attack]??lungeTime;
      body.charge=0;
    }
    body.windup=windup;
    body.lunge=Math.max(0,body.lunge-dt);
    if (!body.lunge && windup<=0) body.attack=undefined;
    if (hit>.6 && body.recoil<recoilTime*.5) body.recoil=recoilTime;
    body.recoil=Math.max(0,body.recoil-dt);
    // A esquiva do jogador não gira a investida nem muda o ponto marcado.
    if (special?.shape==="lane") toward={x:x+special.dx,y:y+special.dy};
    if (special?.shape==="rune") toward=special;
    if (toward && !(body.attack && body.lunge>0)) {
      const d=Math.hypot(toward.x-x,toward.y-y)||1;
      body.aimX=(toward.x-x)/d;body.aimY=(toward.y-y)/d;
    }
    if (Math.abs(body.aimX)>.2) body.side=body.aimX>0?1:-1;
    if (look) Object.assign(body,look);
    return {seed:body.seed,move:clamp01(body.speed/30),stride:body.stride,side:body.side??1,nod,
      attack:body.attack,charge:body.charge,lunge:body.lunge/(recovery[body.attack]??lungeTime),recoil:body.recoil/recoilTime,
      aimX:body.aimX??0,aimY:body.aimY??0};
  }
  /**
   * Fecha o quadro: quem estava em cena e sumiu sem trocar de região caiu (`gone` diz quem
   * deve virar corpo caído; por padrão, todos os inimigos que deixaram a view).
   */
  settle(gone=()=>true) {
    for (const [id,body] of this.bodies) {
      if (this.seen.has(id)) continue;
      if (body.kind && gone(id,body)) this.fallen.push({id,x:body.x,y:body.y,kind:body.kind,side:body.side??1,
        seed:body.seed,age:0,dissolve:dissolves(body.kind),sprite:body.sprite,height:body.height,mirror:body.mirror});
      this.bodies.delete(id);
    }
  }
}
