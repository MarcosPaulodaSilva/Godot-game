import { clearSegment } from "./routes.js";
import { activeSkill, bowDrawTime, combatStats, mitigate } from "./progression.js";
import { approach, facingToward, marchShadow, shadowSpeedFactor, woundKonrad } from "./night-watch.js";
export { roadMight } from "./night-watch.js";

const defs = {
  husk:{hp:58,damage:14,speed:43,reach:31,windup:.65,poise:20},
  hound:{hp:33,damage:12,speed:108,reach:27,windup:.29,lunge:22},
  wolf:{hp:26, damage:11, speed:87, reach:28, windup:.29, lunge:20},
  bandit:{hp:42, damage:12, speed:65, reach:32, windup:.53},
  veteran:{hp:65, damage:23, speed:66, reach:38, windup:.56, poise:30, combo:2},
  archer:{hp:34, damage:8, speed:56, reach:146, windup:.62, projectile:"arrow"},
  sentry:{hp:76, poise:32, damage:12, speed:48, reach:120, windup:.90, projectile:"orb"},
  captain:{hp:135, damage:21, speed:57, reach:40, windup:.65, poise:48},
  guardian:{hp:280, damage:26, speed:54, reach:49, windup:.78, poise:80},
  rune_shard:{hp:34,damage:8,speed:83,reach:27,windup:.50},
  rune_wisp:{hp:30,damage:7,speed:38,reach:111,windup:.82,projectile:"orb"},
  shadow:{hp:28, damage:9, speed:71, reach:28, windup:.37}
};
export const isEnemyKind=kind=>Object.hasOwn(defs,kind);
// What the screen needs to warn of a blow: how far it lands (the same reach + 5 the hit test
// uses) and whether it flies as a shot instead.
const fan=[-.24,0,.24],single=[0];
export const projectileAngles=id=>id==="crypt-sentry"?fan:single;
export const blowReach=kind=>defs[kind]?{reach:defs[kind].reach+5,ranged:!!defs[kind].projectile}:null;
// Poise (postura): light foes flinch at every blow, but a husk, a veteran, the Colossus and the
// Guardian keep their swing until enough force breaks their stance. A broken stance leaves
// them reeling for a moment and taking more damage, so reading the wind-up (dodge, parry,
// strike in the gap) beats pressing attack. Heavy blows, the Pulse and parries break faster.
export const poiseOf=e=>Math.round((defs[e.kind]?.poise??0)*(e.might??1));
export const brokenTime=1.15, brokenDamage=1.3;
// Basic attacks chain into a three-blow combo when pressed again soon after the last one;
// the third is a finisher that hits harder, reaches a little further and staggers.
export const comboWindow=.5;
const comboFamilies=new Set(["sword","greatsword","daggers"]);
const finisher={damage:1.5,reach:6,windup:.06,recovery:.12,stagger:.25};
// A dodge that the blow would have landed on (the hero is mid-dodge) is a perfect dodge: some
// breath back and a counter window in which the next strike hits harder.
export const counterTime=1.1, counterBonus=1.4, evadeStamina=14;
// Ancient foes: the crypt's glyph creatures and the night shades. Armour counts half against
// them and arcane protection covers the rest (see mitigate in progression.js).
const arcaneKinds=new Set(["sentry","captain","guardian","rune_shard","rune_wisp","shadow"]);
export const isArcane=(e,zone)=>arcaneKinds.has(e.kind) || zone==="crypt";
// Hurtbox: the part of the drawn body that takes hits. The movement radius (r) stays
// small so big foes still fit the crypt gates, but a blade that reaches the Guardian's
// stone body hits it, and a body does not stand inside another (see separate()).
const bodies={guardian:18,captain:14,sentry:12,veteran:9};
export const hurtRadius=e=>bodies[e.kind]??e.r??7;
// Ranged foes step back when the hero closes in, for at most this long before shooting.
const kiters={archer:48,rune_wisp:40};
// Each new expedition wakes the crypt a little more (12% per return, up to +48%).
export const cryptWake=number=>1+Math.min(4,Math.max(0,(number??1)-1))*.12;
// The chapter 4 ambush is paid for by someone who knows the hero's name: its three attackers
// grow with the hero's level (8% a level, up to +80%), so the escort is a fight at level 11.
export const ambushMight=level=>1+Math.min(.8,Math.max(0,(level??1)-1)*.08);

const cryptAppearances={
  sentry:{name:"Sentinela dos Glifos",sprite:"rune_sentry",size:38,material:"anéis de pedra flutuantes e um núcleo luminoso"},
  captain:{name:"Colosso de Basalto",sprite:"rune_colossus",size:46,material:"braços de basalto unidos por inscrições partidas"},
  guardian:{name:"Guardião Sem Nome",sprite:"rune_guardian",size:60,material:"uma máscara fendida sobre pedras suspensas"},
  rune_shard:{name:"Estilhaço Desperto",sprite:"rune_shard",size:27,material:"lascas de pedra sustentadas por um glifo"},
  rune_wisp:{name:"Fagulha Rúnica",sprite:"rune_wisp",size:26,material:"luz presa entre fragmentos de um selo"}
};
export function cryptActor(e) {
  return cryptAppearances[e.kind]??cryptAppearances[e.kind==="hound"?"rune_shard":"rune_wisp"];
}

export function createFighter(x, y, hp=110) {
  return { x,y,r:7,hp,maxHp:hp, stamina:100, facing:"down", animation:"idle", frame:0, elapsed:0, swing:null, dodge:0, guard:0, invulnerable:0, weapon:"sword" };
}
export function createEnemy([id,kind,x,y],might=1) {
  const e={ ...createFighter(x,y,Math.round(defs[kind].hp*might)), id,kind, spawnX:x,spawnY:y, recovery:0, windup:0 };
  if (might!==1) e.might=might;
  return e;
}
const power=(e,amount)=>Math.round(amount*(e.might??1));
// Without a mouse (keys or a gamepad) the hero only faces four ways, so a foe on a diagonal
// used to be missed. The swing turns to the nearest foe in front instead: within 90 units and
// 70° of the facing for the blade, 225 units and 45° for the bow. With no one there, facing.
function softAim(p,foes,facing,col) {
  const bow=p.weapon==="bow",range=bow?225:90,cone=bow?.7:.34;
  let best=null;
  for (const e of foes) {
    if (!e.hp || e.fading) continue;
    const line=direction(p,e);
    if (!line.d || line.d>range || line.x*facing.x+line.y*facing.y<cone) continue;
    if (best && line.d>=best.d) continue;
    if (col && !clearSight(col,p,line)) continue;
    best=line;
  }
  return best??facing;
}
// Does a swing aimed along `aim` with half-angle acos(cone) touch a body of radius `hurt`?
function inArc(line,aim,cone,hurt) {
  if (cone<=-1 || line.d<=hurt+2) return true;
  const dot=Math.max(-1,Math.min(1,line.x*aim.x+line.y*aim.y));
  return Math.acos(dot)-Math.asin(Math.min(1,hurt/line.d))<=Math.acos(cone);
}
function direction(from,to) {
  const x=to.x-from.x,y=to.y-from.y;
  const d=Math.hypot(x,y);
  return {x:x/(d||1),y:y/(d||1),d};
}
const face=(p,direction)=>{
  p.facing=Math.abs(direction.x)>Math.abs(direction.y)
    ? direction.x>0?"right":"left" : direction.y>0?"down":"up";
};
const spend = (p,n) => {
  if (p.stamina < n) return false;
  p.stamina -= n;
  return true;
};
function strike(p,mode,aim,profile,action,hand="main") {
  if (!spend(p,profile.cost)) return false;
  let {damage,reach,cone,windup,recovery,stagger}=profile;
  const bonus=p.skillFollow>0?6+2*(p.skillFollowRank??1):0;
  p.skillFollow=0;
  let combo=0;
  if (action==="basic" && comboFamilies.has(mode)) {
    combo=p.comboTimer>0 && p.comboMode===mode?((p.comboStep??0)+1)%3:0;
    p.comboStep=combo;p.comboMode=mode;p.comboTimer=0;
    if (combo===2) {
      action="finisher";
      damage=Math.round(damage*finisher.damage);reach+=finisher.reach;
      windup+=finisher.windup;recovery+=finisher.recovery;stagger=(stagger??0)+finisher.stagger;
    }
  }
  const counter=p.counter>0;
  if (counter) {damage=Math.round(damage*counterBonus);p.counter=0;}
  face(p,aim);
  p.swing={mode,action,hand,aim,damage:damage+bonus,reach,cone,time:windup,recovery,stagger,struck:false,combo,counter};
  return true;
}

// A blow lands on a foe: light foes flinch, heavy ones lose poise. Returns true when the
// blow breaks the stance.
function staggerFoe(e,force,stagger=0) {
  const poise=poiseOf(e);
  if (!poise) {
    e.windup=0;e.combo=0;e.followUp=false;
    e.recovery=Math.max(e.recovery,.23+stagger);
    return false;
  }
  if (e.broken>0) return false;
  e.poiseHit=(e.poiseHit??0)+force;
  e.poiseRest=1.4;
  if (e.poiseHit<poise) return false;
  e.poiseHit=0;e.windup=0;e.combo=0;e.followUp=false;e.technique=null;
  e.broken=brokenTime;
  e.recovery=Math.max(e.recovery,brokenTime);
  return true;
}
// The hero slips past a blow mid-dodge.
function evade(session,p,from) {
  if (p.evaded) return;
  p.evaded=true;
  p.counter=counterTime;
  p.stamina=Math.min(session.maxStamina(),p.stamina+evadeStamina);
  cue(session,"evade",{x:p.x,y:p.y,dx:from?.x??0,dy:from?.y??0});
}
const dodging=p=>p.dodge>0 && p.invulnerable>0;

// Sound and impact effects read these cues (Session.cue); fixtures without it stay silent.
const cue=(session,type,data)=>session.cue?.(type,data);
// Light foes are thrown back a little by a blow, more by a heavy one. The Colossus and the
// Guardian stand their ground.
const immovable=new Set(["captain","guardian"]);
const heavyActions=new Set(["heavy","greatHeavy","charged","finisher"]);

function hitPlayer(session,p,col,kit,line,amount,blocked,knockback,arcane=false) {
  const lost=mitigate(kit,amount,{arcane,blocked,warded:p.skillWard>0});
  p.hp=Math.max(0,p.hp-lost);
  p.invulnerable=.32;
  cue(session,blocked?"block":"hurt",{x:p.x,y:p.y,amount:lost,dx:line.x,dy:line.y,heavy:knockback>0});
  if (!blocked && knockback)
    for (let step=0;step<6;step++) col.move(p,line.x*knockback/6,line.y*knockback/6);
}

function cryptTechnique(e,session,dt,line,kit,facing) {
  const rush=e.id==="crypt-captain";
  if (session.zone!=="crypt" || !rush && e.id!=="crypt-guardian") return false;
  const {player:p,collision:col}=session;
  const secondPhase=!rush && e.hp<=e.maxHp/2;
  if (e.technique) {
    const attack=e.technique;
    attack.time-=dt;
    if (attack.time>0) return true;
    e.technique=null;
    e.recovery=attack.recovery;
    const along=(line.x*attack.dx+line.y*attack.dy)*line.d;
    const lateral=Math.abs(line.x*attack.dy-line.y*attack.dx)*line.d;
    const origin=attack.shape==="rune"?{x:attack.x,y:attack.y}:e;
    cue(session,"cryptImpact",{x:origin.x,y:origin.y,shape:attack.shape,dx:attack.dx,dy:attack.dy,
      range:attack.range,halfWidth:attack.halfWidth});
    const impact=origin===e?line:direction(origin,p);
    const inZone=rush ? along>=-p.r && along<=attack.range && lateral<=attack.halfWidth : impact.d<=attack.range;
    const inReach=inZone && clearSight(col,origin,impact);
    const facingAttack=p.guard>0 && -line.x*facing.x-line.y*facing.y>=-.2;
    const parried=rush && inReach && p.invulnerable<=0 && facingAttack && p.guard<=kit.parry;
    if (parried) {
      p.stamina=Math.min(session.maxStamina(),p.stamina+kit.parryStamina);
      cue(session,"parry",{x:p.x,y:p.y,dx:line.x,dy:line.y});
      e.recovery=1.2;
      staggerFoe(e,poiseOf(e)*.5);
      return true;
    }
    if (inReach && dodging(p)) evade(session,p,impact);
    if (inReach && p.invulnerable<=0) {
      const blocked=rush && facingAttack && spend(p,kit.blockCost);
      hitPlayer(session,p,col,kit,impact,power(e,attack.damage),blocked,rush?23:attack.shape==="rune"?0:20,true);
    }
    if (rush) for (let step=0;step<12;step++) col.move(e,attack.dx*4,attack.dy*4);
    const guard=session.residents.konrad;
    if (attack.shape==="rune" && guard && !guard.inside) {
      const guardLine=direction(origin,guard);
      if (guardLine.d<=attack.range && clearSight(col,origin,guardLine)) woundKonrad(session,guard,14);
    }
    if (attack.shape==="rune" && attack.remaining>0) {
      cue(session,"telegraph",{x:e.x,y:e.y,kind:e.kind,technique:"rune"});
      e.technique={...attack,x:p.x,y:p.y,duration:.84,time:.84,remaining:attack.remaining-1};
    }
    return true;
  }

  if (line.d>(rush?120:112) || !clearSight(col,e,line)) return false;
  e.techniqueWait=Math.max(0,(e.techniqueWait??(rush?.32:.68))-dt);
  if (e.techniqueWait>0 || e.windup>0 || e.recovery>0) return false;
  const rune=secondPhase && e.nextRune===true;
  const duration=rush?.82:rune?.95:secondPhase?.72:.98;
  if (secondPhase) e.nextRune=!rune;
  e.technique={
    name:rush?"Investida do Colosso":rune?"Runas do Guardião":"Onda do Guardião",
    shape:rush?"lane":rune?"rune":"circle",time:duration,duration,
    ...(rune?{x:p.x,y:p.y,remaining:1}:{}),
    dx:line.d?line.x:0,dy:line.d?line.y:1,
    range:rush?105:rune?36:secondPhase?77:63,halfWidth:rush?24:0,
    damage:rush?25:rune?22:secondPhase?29:21,recovery:rush?.95:secondPhase?.76:1.1,phase:secondPhase?2:1
  };
  e.techniqueWait=rush?3.7:secondPhase?2.6:4.2;
  e.windup=0;
  cue(session,"telegraph",{x:e.x,y:e.y,kind:e.kind,technique:e.technique.shape});
  e.engaged=true;
  return true;
}

const enemyRouteWorld=new WeakMap();
function moveEnemy(e,col,target,speed,dt) {
  const vector=direction(e,target);
  if (vector.d<=2.5) {e.frame=0;return;}
  if (clearSegment(col,e,target,e.r)) {
    e.marchKey=null;
    const step=Math.min(speed*dt,vector.d);
    col.move(e,vector.x*step,vector.y*step);
    face(e,vector);
    e.frame=1+Math.floor((e.travelClock=(e.travelClock??0)+dt)*8)%4;
  } else {
    // Cache searches across frames. Retry when a gate changes or a moving target changes cell.
    if (enemyRouteWorld.get(e)!==col) {
      e.marchKey=null;
      enemyRouteWorld.set(e,col);
    }
    approach(e,target,col,dt,speed);
  }
}

function enemyGoal(e,zone,target,visible,noisy,range,dt) {
  const home={x:e.spawnX,y:e.spawnY};
  const leash=zone==="crypt"?190:225;
  const inArea=direction(home,target).d<=leash;
  if (inArea && (visible && range<=175 || noisy && range<=85)) {
    e.lastSeen={x:target.x,y:target.y};
    e.searchTime=visible?2.2:1.4;
  } else {
    e.searchTime=Math.max(0,(e.searchTime??0)-dt);
    if (!e.searchTime || direction(home,e).d>leash+20 || e.lastSeen && direction(home,e.lastSeen).d>leash) {
      e.lastSeen=null;
      if (!e.retaliates && !e.windup) e.engaged=false;
    }
  }
  if (e.lastSeen) return {point:e.lastSeen,returning:false};
  return {point:home,returning:true};
}

export function stepCombat(session, dt, input) {
  const p=session.player, col=session.collision, foes=session.enemies;
  const attr=session.attributes;
  let kit=combatStats(session);
  p.skillCooldown=Math.max(0,(p.skillCooldown??0)-dt);
  p.skillWard=Math.max(0,(p.skillWard??0)-dt);
  p.skillFollow=Math.max(0,(p.skillFollow??0)-dt);
  p.comboTimer=Math.max(0,(p.comboTimer??0)-dt);
  p.counter=Math.max(0,(p.counter??0)-dt);
  p.invulnerable=Math.max(0,p.invulnerable-dt);
  p.dodge=Math.max(0,p.dodge-dt);
  p.windedCue=Math.max(0,(p.windedCue??0)-dt);
  if (input.swap && !p.swing) {
    p.bowCharge=null;
    p.weapon=p.weapon==="sword" && session.equipped.bow ? "bow" : "sword";
    session.updateStats();
    kit=combatStats(session);
  }
  const moving=direction({x:0,y:0},{x:input.x??0,y:input.y??0});
  if (moving.d>0 && !p.dodge && !p.swing) face(p,moving);
  const aimPoint=input.aim && Number.isFinite(input.aim.x) && Number.isFinite(input.aim.y) ? direction(p,input.aim) : null;
  p.guard=kit.hasShield && !p.dodge && !p.swing && (input.secondary || input.secondaryHeld || input.block) ? p.guard+dt : 0;
  if ((p.guard || p.bowCharge!=null) && aimPoint?.d) face(p,aimPoint);
  const facing = {right:{x:1,y:0},left:{x:-1,y:0},up:{x:0,y:-1},down:{x:0,y:1}}[p.facing];
  const aim=aimPoint?.d ? aimPoint : softAim(p,foes,facing,col);
  // A dodge may cut short the recovery of a blow that already landed (dodge cancel),
  // but never its wind-up: committing to a swing still has a cost.
  const recovering=p.swing && p.swing.struck && p.swing.time< -.06;
  if (input.dash && !p.dodge && (!p.swing || recovering) && spend(p,kit.dodgeCost)) {
    p.swing=null;
    p.dodge=.19; p.invulnerable=.22; p.guard=0; p.bowCharge=null; p.evaded=false;
    // A direção atual tem prioridade. Ao soltar o controle, mantenha o toque original.
    const dash=moving.d || !input.dashDirection ? moving : direction({x:0,y:0},input.dashDirection);
    p.dashVector=dash.d ? {x:dash.x,y:dash.y} : facing;
    cue(session,"dash",{x:p.x,y:p.y,dx:p.dashVector.x,dy:p.dashVector.y});
  } else if (input.dash && !p.dodge && (!p.swing || recovering) && !(p.windedCue>0)) {
    // A dodge with too little breath used to fail in silence: the bar flashes and a dull note plays.
    p.windedCue=.5;
    cue(session,"winded",{x:p.x,y:p.y});
  }
  const active=input.pulse && !p.swing && !p.dodge && p.skillCooldown===0 ? activeSkill(session) : null;
  if (active && (p.bowCharge==null || active.id==="step" && p.stamina>=active.cost)) {
    if (spend(p,active.cost)) {
      p.skillCooldown=active.cooldown;
      p.guard=0;
      if (active.id==="ward") {
        p.skillWard=1.8+active.rank*.45;
      } else if (active.id==="step") {
        p.dodge=.19; p.invulnerable=.24; p.bowCharge=null; p.evaded=false;
        p.dashVector=moving.d ? {x:moving.x,y:moving.y} : (aim.d===0?facing:aim);
        p.skillFollow=2.5+active.rank*.35;
        cue(session,"dash",{x:p.x,y:p.y,dx:p.dashVector.x,dy:p.dashVector.y});
        p.skillFollowRank=active.rank;
      } else {
        const fracture=active.id==="rupture";
        if (fracture) face(p,aim);
        const damage=fracture?Math.round(kit.damage*.9)+12+active.rank*5:25+(active.rank-1)*7+(attr.int-5)*2;
        p.swing={mode:active.id,aim,damage,reach:fracture?78:67+(active.rank-1)*6,cone:fracture?.64:-1,
          time:fracture?.22:.12,recovery:.28,stagger:fracture?.6:.38,struck:false};
      }
    }
  } else if (!p.dodge && !p.guard) {
    const action=kit.secondaryAction;
    const alternate=kit.secondaryAttack;
    if (action==="draw" && !p.swing &&
        (p.bowCharge!=null || input.secondary && p.stamina>=alternate.cost)) {
      face(p,aim);
      if (input.secondaryHeld) p.bowCharge=Math.min(bowDrawTime,(p.bowCharge??0)+dt);
      else {
        const charge=(p.bowCharge??0)/bowDrawTime;
        p.bowCharge=null;
        strike(p,"bow",aim,{...alternate,
          damage:Math.round(alternate.damage+(alternate.maxDamage-alternate.damage)*charge),
          reach:kit.attack.reach+(alternate.reach-kit.attack.reach)*charge},"charged");
      }
    } else {
      const useSecondary=(input.secondary || input.offhand && action==="offhand") && alternate && action!=="draw";
      const hand=useSecondary && action==="offhand"?"secondary":"main";
      const canAlternate=p.swing?.mode==="daggers" && p.swing.struck && p.swing.hand!==hand && p.swing.time<=-.055;
      if ((input.attack || useSecondary) && (!p.swing || canAlternate)) {
        const profile=useSecondary?alternate:{...kit.attack,damage:kit.damage,cost:kit.attackCost,stagger:kit.stagger};
        strike(p,kit.attack.family,aim,profile,useSecondary?action:"basic",hand);
      }
    }
  }
  const drawing=p.bowCharge!=null;
  const run = input.run && moving.d && !p.swing && !drawing && !p.dodge && !p.guard && spend(p,dt*(kit.heavy?14:10));
  const velocity = p.dodge ? p.dashVector : moving;
  const speed = p.dodge ? 385 : p.swing ? 44 : p.guard || drawing ? 65 : run ? kit.heavy?174:220 : kit.heavy?128:152;
  const beforeX=p.x,beforeY=p.y;
  col.move(p,velocity.x*speed*dt,velocity.y*speed*dt);
  const distanceMoved=Math.hypot(p.x-beforeX,p.y-beforeY);
  const stepped=distanceMoved>.01;
  if (p.dodge && stepped) face(p,velocity);
  const previous=p.animation;
  p.animation=p.dodge && stepped?"dodge":p.swing?p.swing.mode:drawing?"bow_draw":p.guard?"block":stepped?run?"run":"walk":"idle";
  if (p.animation==="walk" || p.animation==="run") {
    // Conserve o pé de apoio ao alternar Shift no meio da passada.
    const rate=run?13:9;
    if (previous!==p.animation) {
      const oldRate=previous==="run"?13:previous==="walk"?9:0;
      p.elapsed=(p.elapsed*oldRate%4)/rate;
    }
    p.elapsed+=distanceMoved/speed;
    p.frame=1+Math.floor(p.elapsed*rate)%4;
  } else p.frame=0;
  if (!p.swing && !drawing && !p.guard && !p.dodge && !run) p.stamina=Math.min(session.maxStamina(),p.stamina+kit.recovery*dt);
  if (p.swing) {
    const swing=p.swing;
    swing.time-=dt;
    if (!swing.struck && swing.time<=0) {
      swing.struck=true;
      const reach=swing.reach??(swing.mode==="bow"?225:swing.mode==="pulse"?67:55);
      const cone=swing.cone??(swing.mode==="pulse"?-1:swing.mode==="bow"?.94:.32);
      const damage=swing.damage??(swing.mode==="pulse"?25:kit.damage);
      const targets=foes.filter(e=>e.hp>0 && !e.fading).sort((a,b)=>direction(p,a).d-direction(p,b).d);
      for (const e of targets) {
        const line=direction(p,e),hurt=hurtRadius(e);
        if (line.d-hurt+7>reach || !inArc(line,swing.aim,cone,hurt)) continue;
        if (!clearSight(col,p,line)) continue;
        const reeling=e.broken>0;
        const dealt=reeling?Math.round(damage*brokenDamage):damage;
        e.hp=Math.max(0,e.hp-dealt);
        e.engaged=true;
        e.lastSeen={x:p.x,y:p.y};
        e.searchTime=2.2;
        const heavy=heavyActions.has(swing.action) || swing.mode==="greatsword" || swing.mode==="rupture";
        const magic=swing.mode==="pulse" || swing.mode==="rupture";
        const broke=e.hp>0 && staggerFoe(e,damage*(heavy?1.5:1)*(magic?2.5:1)+(swing.stagger??0)*30,swing.stagger??0);
        if (e.hp && !immovable.has(e.kind)) {
          const shove=(heavy?7:3)+(swing.stagger??0)*12;
          for (let step=0;step<4;step++) col.move(e,line.x*shove/4,line.y*shove/4);
        }
        cue(session,"strike",{x:e.x,y:e.y,id:e.id,kind:e.kind,amount:dealt,dx:line.x,dy:line.y,heavy:heavy||broke,
          killed:!e.hp,mode:swing.mode,crypt:session.zone==="crypt",broke,counter:!!swing.counter,
          reeling:reeling&&!broke,combo:swing.combo??0});
        if (!e.hp) session.defeated(e);
        if (swing.mode==="bow") break;
      }
    }
    if (swing.time<-(swing.recovery??.18)) {
      if (swing.action==="basic") p.comboTimer=comboWindow;
      p.swing=null;
    }
  }

  for (const e of foes) {
    if (!e.hp || e.fading) continue;
    const def=defs[e.kind], playerLine=direction(e,p);
    e.retaliates=Math.max(0,(e.retaliates??0)-dt);
    const guard=session.residents.konrad;
    const guardLine=guard && !guard.inside && e.retaliates>0 && e.kind!=="shadow" ? direction(e,guard):null;
    const targetGuard=guardLine && (session.zone==="crypt" && e.windup>0 ? e.windupGuard :
      guardLine.d<=playerLine.d+18 && clearSight(col,e,guardLine));
    let line=targetGuard?guardLine:playerLine;
    const visible=line.d<=175 && clearSight(col,e,line);
    if (e.kind==="shadow" && (line.d>138 || !visible)) {
      e.windup=0;
      marchShadow(e,session,dt);
      continue;
    }
    const heavy=e.kind==="captain" || e.kind==="guardian";
    const enraged=e.kind==="guardian" && e.hp<=e.maxHp/2;
    e.recovery=Math.max(0,e.recovery-dt);
    if (e.poiseHit) {
      e.poiseRest=Math.max(0,(e.poiseRest??0)-dt);
      if (!e.poiseRest) e.poiseHit=Math.max(0,e.poiseHit-poiseOf(e)*.5*dt);
    }
    if (e.broken>0) {
      e.broken=Math.max(0,e.broken-dt);
      e.frame=0;
      continue;
    }
    if (cryptTechnique(e,session,dt,playerLine,kit,facing)) continue;
    const target=targetGuard?guard:p;
    const unaware=!e.lastSeen;
    const goal=e.kind==="shadow"?{point:target,returning:false}:
      enemyGoal(e,session.zone,target,visible,!!(run || p.dodge || p.swing),line.d,dt);
    // The moment a foe spots the hero it says so (a mark over the head), once every few seconds.
    if (unaware && e.lastSeen && !targetGuard && !(session.seconds-(e.alertAt??-9)<5)) {
      e.alertAt=session.seconds;
      cue(session,"alert",{id:e.id,x:e.x,y:e.y,kind:e.kind});
    }
    // A foe that lost the hero and walks back to its post recovers on the way (a fifth of its life
    // a second), so shooting from beyond its sight and slipping out of its leash no longer wears it down.
    if (goal.returning && !e.engaged && e.hp<e.maxHp) e.hp=Math.min(e.maxHp,e.hp+e.maxHp*recoverRate*dt);
    // Wolves hunt as a pack: the one that spots the player calls the others nearby.
    if (e.kind==="wolf" && e.lastSeen) for (const mate of foes)
      if (mate!==e && mate.kind==="wolf" && mate.hp>0 && !mate.lastSeen && direction(e,mate).d<=110) {
        mate.lastSeen={...e.lastSeen};mate.searchTime=e.searchTime;
        if (!(session.seconds-(mate.alertAt??-9)<5)) {mate.alertAt=session.seconds;cue(session,"alert",{id:mate.id,x:mate.x,y:mate.y,kind:mate.kind});}
      }
    if (e.windup>0) {
      e.windup-=dt;
      if (e.windup<=0) {
        e.recovery=enraged?.64:.9;
        // Wolves and hounds leap the last stretch: stepping back is not enough, dodge aside.
        if (def.lunge && !targetGuard && line.d>def.reach && visible) {
          const leap=Math.min(def.lunge,line.d-def.reach+4);
          for (let step=0;step<4;step++) col.move(e,line.x*leap/4,line.y*leap/4);
          line=direction(e,p);
        }
        // A veteran follows a first cut with a quicker second one.
        if (def.combo && !targetGuard) {
          e.combo=(e.combo??0)+1;
          if (e.combo<def.combo) {e.recovery=0;e.followUp=true;}
          else e.combo=0;
        }
        if (def.projectile && line.d<=def.reach+10 && clearSight(col,e,line)) {
          const spread=projectileAngles(e.id);
          cue(session,"shot",{x:e.x,y:e.y,projectile:def.projectile});
          const speed=def.projectile==="orb"?125:200;
          for (const angle of spread) {
            const x=line.x*Math.cos(angle)-line.y*Math.sin(angle);
            const y=line.x*Math.sin(angle)+line.y*Math.cos(angle);
            session.projectiles.push({x:e.x,y:e.y,vx:x*speed,vy:y*speed,life:1.5,damage:power(e,def.damage),
              type:def.projectile,owner:e.id,friendly:false,targetGuard:!!targetGuard});
          }
          continue;
        }
        if (!def.projectile && session.zone==="crypt")
          cue(session,"cryptImpact",{x:e.x,y:e.y,shape:"sweep",dx:line.x,dy:line.y,range:def.reach+5});
        if (!def.projectile && targetGuard && line.d<=def.reach+5) {
          woundKonrad(session,guard,Math.max(1,Math.floor(power(e,def.damage)*.65)));
          continue;
        }
        if (!def.projectile && line.d<=def.reach+5 && dodging(p) && clearSight(col,e,line)) evade(session,p,line);
        else if (!def.projectile && line.d<=def.reach+5 && p.invulnerable<=0 && clearSight(col,e,line)) {
          const protectedSide=p.guard>0 && -line.x*facing.x-line.y*facing.y>=-.2;
          const parry=protectedSide && p.guard<=kit.parry;
          if (parry) {
            e.recovery=.95;e.combo=0;e.followUp=false;p.stamina=Math.min(session.maxStamina(),p.stamina+kit.parryStamina);
            cue(session,"parry",{x:p.x,y:p.y,dx:line.x,dy:line.y});
            staggerFoe(e,poiseOf(e)*.6);
            continue;
          }
          const blocked=protectedSide && spend(p,kit.blockCost);
          hitPlayer(session,p,col,kit,line,power(e,def.damage),blocked,heavy?22.2:0,isArcane(e,session.zone));
        }
      }
    } else if (!e.recovery && !goal.returning && (line.d<=def.reach || e.followUp || def.lunge && !targetGuard && line.d<=def.reach+def.lunge*.8) && visible) {
      e.engaged=true;
      if (!targetGuard && kiters[e.kind] && line.d<kiters[e.kind] && (e.kiting??0)<1.2 && stepBack(e,col,line,def.speed*.9,dt)) {
        e.kiting=(e.kiting??0)+dt;
        continue;
      }
      e.kiting=0;
      // Melee foes take turns: with two blows already being wound up at the hero, a third waits a
      // beat for an opening, so a crowd reads as a rhythm of dodges and not one unreadable wall.
      if (!def.projectile && !targetGuard && !e.followUp && !heavy && meleeWindups(foes,e)>=meleeAtOnce) {
        e.recovery=.3;
        continue;
      }
      e.windup=(enraged?def.windup*.76:def.windup)*(e.followUp?.6:1);
      e.windupGuard=!!targetGuard;
      e.followUp=false;
      // Heavy blows announce themselves; quick foes would turn the warning into noise.
      if (heavy || e.kind==="veteran" || e.id==="crypt-sentry") cue(session,"telegraph",{x:e.x,y:e.y,kind:e.kind});
    }
    else if (!e.recovery) {
      const speed=def.speed*(e.kind==="shadow"?shadowSpeedFactor(e,session.campaign):1)*(goal.returning?.55:1);
      moveEnemy(e,col,goal.point,speed,dt);
    }
  }
  separate(session);
  updateProjectiles(session,dt,facing,kit);
}

const meleeAtOnce=2, recoverRate=.2;
const meleeWindups=(foes,self)=>foes.filter(f=>f!==self && f.hp>0 && f.windup>0 && !defs[f.kind].projectile && !f.windupGuard).length;

// An archer backs away from a hero at arm's length. Returns false when a wall or
// the edge of its post holds it, so a cornered archer shoots instead.
function stepBack(e,col,line,speed,dt) {
  const beforeX=e.x,beforeY=e.y,step=speed*dt;
  col.move(e,-line.x*step,-line.y*step);
  const moved=Math.hypot(e.x-beforeX,e.y-beforeY);
  if (moved<step*.4 || Math.hypot(e.x-e.spawnX,e.y-e.spawnY)>150) {e.x=beforeX;e.y=beforeY;return false;}
  e.facing=facingToward(e.facing,line.x,line.y);
  e.frame=1+Math.floor((e.travelClock=(e.travelClock??0)+dt)*8)%4;
  return true;
}

// Bodies keep apart: foes stop piling into one sprite and the hero no longer walks
// through them. Light foes give way to the hero; the Colossus and the Guardian push
// the hero instead. A dodge passes through, as the invulnerable frames suggest.
function separate(session) {
  const p=session.player,col=session.collision;
  const foes=session.enemies.filter(e=>e.hp>0 && !e.fading);
  for (let i=0;i<foes.length;i++) {
    const a=foes[i];
    for (let j=i+1;j<foes.length;j++) {
      const b=foes[j],line=direction(a,b),gap=hurtRadius(a)+hurtRadius(b)-4-line.d;
      if (gap<=0) continue;
      const push=Math.min(gap/2,2),x=line.d?line.x:1,y=line.d?line.y:0;
      col.move(a,-x*push,-y*push);col.move(b,x*push,y*push);
    }
    if (p.dodge>0 || p.hp<=0) continue;
    const line=direction(p,a),gap=hurtRadius(a)+p.r-3-line.d;
    if (gap<=0) continue;
    const push=Math.min(gap,3),x=line.d?line.x:0,y=line.d?line.y:1;
    if (a.kind==="captain" || a.kind==="guardian") col.move(p,-x*push,-y*push);
    else col.move(a,x*push,y*push);
  }
}
function clearSight(c,p,line) {
  const target={x:p.x+line.x*line.d,y:p.y+line.y*line.d};
  return clearSegment(c,p,target,1);
}


function updateProjectiles(session,dt,facing,kit) {
  const p=session.player,col=session.collision;
  session.projectiles=session.projectiles.filter(shot=>{
    const before={x:shot.x,y:shot.y};
    shot.life-=dt;
    shot.x+=shot.vx*dt;shot.y+=shot.vy*dt;
    if (shot.life<=0 || !clearSegment(col,before,shot,2)) return false;
    if (shot.friendly) {
      for (const foe of session.enemies) {
        if (foe.hp<=0 || foe.fading || direction(shot,foe).d>6+hurtRadius(foe)) continue;
        foe.hp=Math.max(0,foe.hp-24);
        if (foe.hp) staggerFoe(foe,24);
        const speed=Math.hypot(shot.vx,shot.vy)||1;
        cue(session,"strike",{x:foe.x,y:foe.y,id:foe.id,kind:foe.kind,amount:24,dx:shot.vx/speed,dy:shot.vy/speed,
          heavy:false,killed:!foe.hp,mode:"reflect",crypt:session.zone==="crypt"});
        if (!foe.hp) session.defeated(foe);
        return false;
      }
      return true;
    }
    const guard=session.residents.konrad;
    if (shot.targetGuard && guard && !guard.inside && direction(shot,guard).d<=13) {
      woundKonrad(session,guard,Math.max(1,Math.floor(shot.damage*.65)));
      return false;
    }
    if (direction(shot,p).d>13) return true;
    if (dodging(p)) {evade(session,p,{x:shot.vx,y:shot.vy});return true;}
    if (p.invulnerable>0) return false;
    const guarded=p.guard>0 && shot.vx*facing.x+shot.vy*facing.y<0;
    if (guarded && p.guard<=kit.parry) {
      p.stamina=Math.min(session.maxStamina(),p.stamina+kit.parryStamina);
      cue(session,"parry",{x:p.x,y:p.y,dx:-facing.x,dy:-facing.y});
      shot.vx*=-1;shot.vy*=-1;shot.life=1.5;shot.friendly=true;
      return true;
    }
    const blocked=guarded && spend(p,kit.blockCost);
    const lost=mitigate(kit,shot.damage,{arcane:shot.type==="orb",blocked,warded:p.skillWard>0});
    p.hp=Math.max(0,p.hp-lost);
    p.invulnerable=.32;
    const speed=Math.hypot(shot.vx,shot.vy)||1;
    cue(session,blocked?"block":"hurt",{x:p.x,y:p.y,amount:lost,dx:shot.vx/speed,dy:shot.vy/speed,heavy:false});
    return false;
  });
}
