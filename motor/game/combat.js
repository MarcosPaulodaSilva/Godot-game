import { marchShadow, shadowSpeedFactor, woundKonrad } from "./night-watch.js";

const defs = {
  husk:{hp:58,damage:14,speed:43,reach:31,windup:.65},
  hound:{hp:33,damage:12,speed:108,reach:27,windup:.29},
  wolf:{hp:26, damage:9, speed:87, reach:28, windup:.34},
  bandit:{hp:42, damage:12, speed:65, reach:32, windup:.53},
  veteran:{hp:65, damage:18, speed:56, reach:36, windup:.66},
  archer:{hp:34, damage:8, speed:56, reach:146, windup:.62, projectile:"arrow"},
  sentry:{hp:46, damage:12, speed:48, reach:120, windup:.60, projectile:"orb"},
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
  const skill=session.stats(),attr=session.attributes;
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
  if (input.dash && !p.dodge && !p.swing && spend(p,Math.max(8,22-(skill.dodge??0)-(attr.dex-5)*.4))) {
    p.dodge=.19; p.invulnerable=.22; p.dashVector=moving.d ? {x:moving.x,y:moving.y} : facing;
  }
  if (!p.swing && !p.dodge && !p.guard && (input.attack || input.pulse)) {
    const mode=input.pulse ? "pulse" : p.weapon;
    if (spend(p,Math.max(7,(mode==="pulse"?26:mode==="bow"?14:10)-(attr.dex-5)*.12))) {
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
  if (!p.swing && !p.guard && !p.dodge && !run) p.stamina=Math.min(session.maxStamina(),p.stamina+(27+(skill.staminaRegen??0))*dt);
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
        e.hp=Math.max(0,e.hp-(swing.mode==="pulse"?25:swing.mode==="bow"?19:17+(skill.damage??0)+Math.round((attr.str-5)*.55)));
        e.engaged=true;
        e.windup=0; e.recovery=Math.max(e.recovery,.23);
        if (!e.hp) session.defeated(e);
        if (swing.mode==="bow") break;
      }
    }
    if (swing.time<-.18) p.swing=null;
  }
  for (const e of foes) {
    if (!e.hp) continue;
    const def=defs[e.kind], playerLine=direction(e,p);
    e.retaliates=Math.max(0,(e.retaliates??0)-dt);
    const guard=session.residents.konrad;
    const guardLine=guard && !guard.inside && e.retaliates>0 && e.kind!=="shadow" ? direction(e,guard):null;
    const targetGuard=guardLine && guardLine.d<=playerLine.d+18 && clearSight(col,e,guardLine);
    const line=targetGuard?guardLine:playerLine;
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
        if (def.projectile && line.d<=def.reach+10 && clearSight(col,e,line)) {
          session.projectiles.push({x:e.x,y:e.y,vx:line.x*(def.projectile==="orb"?125:200),vy:line.y*(def.projectile==="orb"?125:200),life:1.5,damage:def.damage,type:def.projectile,owner:e.id,friendly:false,targetGuard:!!targetGuard});
          continue;
        }
        if (!def.projectile && targetGuard && line.d<=def.reach+5) {
          woundKonrad(session,guard,Math.max(1,Math.floor(def.damage*.65)));
          continue;
        }
        if (!def.projectile && line.d<=def.reach+5 && p.invulnerable<=0 && clearSight(col,e,line)) {
          const protectedSide=p.guard>0 && -line.x*facing.x-line.y*facing.y>=-.2;
          const parry=protectedSide && p.guard<=.17+(skill.parry??0);
          if (parry) { e.recovery=.95; continue; }
          const blocked=protectedSide && spend(p, Math.max(6,18-(skill.block??0)-(attr.vig-5)*.3));
          const damage=Math.max(1,def.damage-(skill.armor??0));
          p.hp=Math.max(0,p.hp-(blocked?Math.ceil(damage*.25):damage));
          p.invulnerable=.32;
          if (heavy && !blocked) {
            for (let step=0;step<6;step++) col.move(p,line.x*3.7,line.y*3.7);
          }
        }
      }
    } else if (!e.recovery && line.d<=def.reach && clearSight(col,e,line)) {
      e.engaged=true;
      e.windup=enraged?def.windup*.76:def.windup;
    }
    else if (!e.recovery && line.d<175) {
      const speed=def.speed*(e.kind==="shadow" ? shadowSpeedFactor(e,session.campaign) : 1);
      col.move(e,line.x*speed*dt,line.y*speed*dt);
    }
    else {
      const home=direction(e,{x:e.spawnX,y:e.spawnY});
      if (line.d>=175 && home.d>3) col.move(e,home.x*def.speed*.55*dt,home.y*def.speed*.55*dt);
    }
  }
  updateProjectiles(session,dt,facing,skill);

}
function clearSight(c,p,line) {
  for (let i=8;i<line.d-5;i+=8)
    if (c.blocked(p.x+line.x*i,p.y+line.y*i,1)) return false;
  return true;
}


function updateProjectiles(session,dt,facing,skill) {
  const p=session.player,col=session.collision;
  session.projectiles=session.projectiles.filter(shot=>{
    const before={x:shot.x,y:shot.y};
    shot.life-=dt;
    shot.x+=shot.vx*dt;shot.y+=shot.vy*dt;
    if (shot.life<=0 || !clearSight(col,before,direction(before,shot))) return false;
    if (col.blocked(shot.x,shot.y,2)) return false;
    if (shot.friendly) {
      for (const foe of session.enemies) {
        if (foe.hp<=0 || direction(shot,foe).d>13) continue;
        foe.hp=Math.max(0,foe.hp-24);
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
    if (p.invulnerable>0) return false;
    const guarded=p.guard>0 && shot.vx*facing.x+shot.vy*facing.y<0;
    if (guarded && p.guard<=.17+(skill.parry??0)) {
      shot.vx*=-1;shot.vy*=-1;shot.life=1.5;shot.friendly=true;
      return true;
    }
    const blocked=guarded && spend(p,Math.max(6,18-(skill.block??0)));
    const ward=shot.type==="orb" ? skill.ward??0 : 0;
    const damage=shot.damage*(1-ward)*(blocked?.25:1);
    p.hp=Math.max(0,p.hp-Math.max(1,Math.ceil(damage-(skill.armor??0))));
    p.invulnerable=.32;
    return false;
  });
}
