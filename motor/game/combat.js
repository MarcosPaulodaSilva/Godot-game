import { marchShadow, shadowSpeedFactor } from "./night-watch.js";

const defs = {
  wolf:{hp:26, damage:9, speed:87, reach:28, windup:.34},
  bandit:{hp:42, damage:12, speed:65, reach:32, windup:.53},
  sentry:{hp:46, damage:14, speed:48, reach:34, windup:.60},
  captain:{hp:95, damage:21, speed:57, reach:40, windup:.65},
  guardian:{hp:280, damage:26, speed:54, reach:49, windup:.78},
  shadow:{hp:28, damage:9, speed:71, reach:28, windup:.37}
};
export function createFighter(x, y, hp=110) {
  return { x,y,r:7,hp,maxHp:hp, stamina:100, facing:"down", animation:"idle", frame:0, elapsed:0, swing:null, dodge:0, guard:0, invulnerable:0, weapon:"sword" };
}
export function createEnemy([id,kind,x,y]) {
  return { ...createFighter(x,y,defs[kind].hp), id,kind, spawnX:x,spawnY:y, recovery:0, windup:0 };
}
function direction(from,to) {
  const x=to.x-from.x,y=to.y-from.y;
  const d=Math.hypot(x,y);
  return {x:x/(d||1),y:y/(d||1),d};
}
const spend = (p,n) => {
  if (p.stamina < n) return false;
  p.stamina -= n;
  return true;
};
export function stepCombat(session, dt, input) {
  const p=session.player, col=session.collision, foes=session.enemies;
  const skill=session.stats();
  p.invulnerable=Math.max(0,p.invulnerable-dt);
  p.dodge=Math.max(0,p.dodge-dt);
  p.guard=input.block ? p.guard+dt : 0;
  const moving=direction({x:0,y:0},{x:input.x??0,y:input.y??0});
  if (moving.d > 0 && !p.dodge && !p.swing)
    p.facing=Math.abs(moving.x)>Math.abs(moving.y) ? moving.x>0?"right":"left" : moving.y>0?"down":"up";
  if (input.block && input.aim && Number.isFinite(input.aim.x) && Number.isFinite(input.aim.y)) {
    const aim=direction(p,input.aim);
    if (aim.d>0) p.facing=Math.abs(aim.x)>Math.abs(aim.y) ? (aim.x>0?"right":"left") : (aim.y>0?"down":"up");
  }
  const facing = {right:{x:1,y:0},left:{x:-1,y:0},up:{x:0,y:-1},down:{x:0,y:1}}[p.facing];
  if (input.swap && !p.swing) p.weapon=p.weapon==="sword" && session.equipped.bow ? "bow" : "sword";
  if (input.dash && !p.dodge && !p.swing && spend(p,22)) {
    p.dodge=.19; p.invulnerable=.22; p.dashVector=moving.d ? {x:moving.x,y:moving.y} : facing;
  }
  if (!p.swing && !p.dodge && !p.guard && (input.attack || input.pulse)) {
    const mode=input.pulse ? "pulse" : p.weapon;
    if (spend(p,mode==="pulse"?26:mode==="bow"?14:10)) {
      const aim=input.aim && Number.isFinite(input.aim.x) && Number.isFinite(input.aim.y) ? direction(p,input.aim) : facing;
      p.swing={ mode, aim, time:mode==="bow"?.23:.12, struck:false };
    }
  }
  const run = input.run && moving.d && !p.swing && !p.dodge && !p.guard && spend(p,dt*10);
  const velocity = p.dodge ? p.dashVector : moving;
  const speed = p.dodge ? 385 : p.swing ? 44 : p.guard ? 65 : run ? 220 : 152;
  col.move(p,velocity.x*speed*dt,velocity.y*speed*dt);
  p.animation=p.dodge?"dodge":p.swing?p.swing.mode:p.guard?"block":moving.d?run?"run":"walk":"idle";
  p.elapsed+=dt;
  p.frame=p.animation==="walk"||p.animation==="run"?1+Math.floor(p.elapsed*(run?13:9))%4:0;
  if (!p.swing && !p.guard && !p.dodge && !run) p.stamina=Math.min(100+(skill.stamina??0),p.stamina+27*dt);
  if (p.swing) {
    const swing=p.swing;
    swing.time-=dt;
    if (!swing.struck && swing.time<=0) {
      swing.struck=true;
      const reach={sword:55,bow:225,pulse:67}[swing.mode];
      const targets=foes.filter(e=>e.hp>0).sort((a,b)=>direction(p,a).d-direction(p,b).d);
      for (const e of targets) {
        const line=direction(p,e);
        if (line.d>reach || (swing.mode!=="pulse" && line.d>5 && line.x*swing.aim.x+line.y*swing.aim.y < (swing.mode==="bow"?.94:.32))) continue;
        if (!clearSight(col,p,line)) continue;
        e.hp=Math.max(0,e.hp-(swing.mode==="pulse"?25:swing.mode==="bow"?19:17+(skill.damage??0)));
        e.windup=0; e.recovery=Math.max(e.recovery,.23);
        if (!e.hp) session.defeated(e);
        if (swing.mode==="bow") break;
      }
    }
    if (swing.time<-.18) p.swing=null;
  }
  for (const e of foes) {
    if (!e.hp) continue;
    const def=defs[e.kind], line=direction(e,p);
    if (e.kind==="shadow" && (line.d>138 || !clearSight(col,e,line))) {
      e.windup=0;
      marchShadow(e,session,dt);
      continue;
    }
    const heavy=e.kind==="captain" || e.kind==="guardian";
    const enraged=e.kind==="guardian" && e.hp<=e.maxHp/2;
    e.recovery=Math.max(0,e.recovery-dt);
    if (e.windup>0) {
      e.windup-=dt;
      if (e.windup<=0) {
        e.recovery=enraged?.64:.9;
        if (line.d<=def.reach+5 && p.invulnerable<=0 && clearSight(col,e,line)) {
          const protectedSide=p.guard>0 && -line.x*facing.x-line.y*facing.y>=-.2;
          const parry=protectedSide && p.guard<=.17;
          if (parry) { e.recovery=.95; continue; }
          const blocked=protectedSide && spend(p, Math.max(6,18-(skill.block??0)));
          const damage=Math.max(1,def.damage-(skill.armor??0));
          p.hp=Math.max(0,p.hp-(blocked?Math.ceil(damage*.25):damage));
          p.invulnerable=.32;
          if (heavy && !blocked) {
            for (let step=0;step<6;step++) col.move(p,line.x*3.7,line.y*3.7);
          }
        }
      }
    } else if (!e.recovery && line.d<=def.reach && clearSight(col,e,line)) e.windup=enraged?def.windup*.76:def.windup;
    else if (!e.recovery && line.d<175) {
      const speed=def.speed*(e.kind==="shadow" ? shadowSpeedFactor(e,session.campaign) : 1);
      col.move(e,line.x*speed*dt,line.y*speed*dt);
    }
    else {
      const home=direction(e,{x:e.spawnX,y:e.spawnY});
      if (line.d>=175 && home.d>3) col.move(e,home.x*def.speed*.55*dt,home.y*def.speed*.55*dt);
    }
  }
}
function clearSight(c,p,line) {
  for (let i=8;i<line.d-5;i+=8)
    if (c.blocked(p.x+line.x*i,p.y+line.y*i,1)) return false;
  return true;
}
