import { civicState, recordShadowInjury } from "./community.js";
import { crossingSite } from "./regions.js";
import { villageAt } from "./data/districts.js";
import { clearSegment, route } from "./routes.js";

export const nightSpawns = [
  ["shade-east","shadow",...villageAt(1112,571)], ["shade-south","shadow",...villageAt(110,572)]
];
const [squareX,squareY]=villageAt(731,527);
const square = {x:squareX,y:squareY};
export const patrol = [
  [...villageAt(880,555),"vigiando a estrada"],[...villageAt(737,591),"conferindo o acesso sul"],
  [...villageAt(737,544),"guardando a praça"]
];
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);

export function approach(actor, destination, collision, dt, speed) {
  const key=`${Math.round(destination.x/12)},${Math.round(destination.y/12)}@${collision.revision}`;
  if (actor.marchKey!==key || !actor.march || (!actor.march.length && distance(actor,destination)>=1.2 && clearSegment(collision,actor,destination,actor.r))) {
    actor.marchKey=key;
    actor.march=clearSegment(collision,actor,destination,actor.r) ? [{...destination}] : route(collision,actor,destination,actor.r);
  }
  while (actor.march.length && distance(actor,actor.march[0])<1.2) actor.march.shift();
  const point=actor.march[0];
  if (!point) {actor.frame=0;return;}
  const dx=point.x-actor.x,dy=point.y-actor.y;
  const d=Math.hypot(dx,dy);
  const x=actor.x,y=actor.y;
  collision.move(actor,dx/d*Math.min(d,dt*speed),dy/d*Math.min(d,dt*speed));
  if (actor.x===x && actor.y===y) {actor.frame=0;actor.marchKey=null;return;}
  actor.facing=facingToward(actor.facing,dx,dy);
  actor.frame=1+Math.floor((actor.travelClock=(actor.travelClock??0)+dt)*9)%4;
}

// Facing for a step of (dx,dy). Switching between the side and the front/back views needs the
// other axis to lead by a margin, so a foe walking on a diagonal doesn't flip sprites every frame.
export function facingToward(current,dx,dy) {
  const side=current==="left" || current==="right";
  const lead=side ? Math.abs(dy)>Math.abs(dx)*1.3 : Math.abs(dx)>Math.abs(dy)*(current?1.3:1);
  const horizontal=side ? !lead : lead;
  return horizontal ? (dx>0?"right":"left") : (dy>0?"down":"up");
}

export function shadowSpeedFactor(shadow, campaign) {
  const lit=campaign.flags.work==="lanterna" && campaign.quests.inspect==="done";
  return lit && distance(shadow,crossingSite)<72 ? .5 : 1;
}

// The road's bandits, wolves, archer and the night shadows keep up with a hero past level 3:
// 5% of life and damage a level, up to +50%, so a level 11 hero still has to dodge on the road.
// Chapter 1 (levels 1 to 3) is untouched; the kill pays in the same proportion.
export const roadMight=level=>1+Math.min(.5,Math.max(0,(level??1)-3)*.05);
export const konradMaxHp=60;
// Konrad trains with the road: his blow grows with the hero's level like the road's foes and the
// night shadows (roadMight), so he still needs the same blows to drop one and holds the square.
export const konradBlow=session=>Math.round(8*roadMight(session.level));

export function woundKonrad(session,guard,damage) {
  const flags=session.campaign.flags;
  if (guard.inside || flags.konradHp===0) return;
  flags.konradHp=Math.max(0,(flags.konradHp??konradMaxHp)-damage);
  if (flags.konradHp===0) {
    guard.inside=true;
    guard.activity="ferido";
    flags.konradInjuryZone=session.zone;
    flags.konradDuty="post";
    delete flags.konradPost;
  }
}

export function marchShadow(shadow, session, dt) {
  const guard=session.residents.konrad;
  const speed=54*shadowSpeedFactor(shadow,session.campaign);
  if (guard && !guard.inside && distance(shadow,guard)<110) {
    if (distance(shadow,guard)>23 || !clearSegment(session.collision,shadow,guard,1)) {
      approach(shadow,guard,session.collision,dt,speed);
    } else {
      shadow.raidDelay=Math.max(0,(shadow.raidDelay??.5)-dt);
      if (!shadow.raidDelay) {
        shadow.raidDelay=1.1;
        woundKonrad(session,guard,8);
      }
    }
    return;
  }
  const injuries=civicState(session).injuries;
  const patrolTarget=Object.entries(session.residents).find(([id,actor])=>
    id!=="konrad" && !actor.inside && !injuries[id] && distance(shadow,actor)<42);
  if (patrolTarget) {
    const [id,actor]=patrolTarget;
    if (distance(shadow,actor)>18 || !clearSegment(session.collision,shadow,actor,1))
      approach(shadow,actor,session.collision,dt,speed);
    else {
      recordShadowInjury(session,id);
      actor.activity="voltando ferido para casa";
    }
    return;
  }
  if (distance(shadow,square)>12) {
    approach(shadow,square,session.collision,dt,speed);
    return;
  }
  const flags=session.campaign.flags;
  const reached=flags.raidReachedSquare??={};
  if (!reached[shadow.id]) {
    reached[shadow.id]=true;
    flags.nightBreaches=(flags.nightBreaches??0)+1;
  }
}

export function konradCoveringRetreat(s) {
  return !!s.campaign.flags.konradSignal && s.player.hp<=s.player.maxHp*.35;
}

export function defendWithKonrad(session, guard, dt, duty, night) {
  const active=duty==="follow" || duty==="wait" || (night && session.zone==="village");
  if (!active || guard.inside) return false;
  const nearest=session.enemies
    .filter(e=>e.hp>0 && !e.fading && (night && e.kind==="shadow" ||
      e.kind!=="shadow" && (e.engaged || e.retaliates>0 || distance(e,session.player)<=34)
        && (duty==="follow" || duty==="wait" && distance(e,guard)<=36)))
    .sort((a,b)=>distance(a,guard)-distance(b,guard))[0];
  const retreat=duty==="follow" && konradCoveringRetreat(session);
  if (!nearest || distance(nearest,guard)>(retreat?29:100)) return false;
  guard.attackDelay=Math.max(0,(guard.attackDelay??0)-dt);
  if (distance(nearest,guard)>29 || !clearSegment(session.collision,guard,nearest,1)) {
    if (duty!=="wait") approach(guard,nearest,session.collision,dt,98);
    guard.activity=duty==="wait" ? "de vigia" : "interceptando";
    return true;
  }
  guard.activity="defendendo";
  guard.frame=0;
  if (guard.attackDelay===0) {
    guard.attackDelay=.76;
    nearest.retaliates=1.5;
    nearest.hp=Math.max(0,nearest.hp-konradBlow(session));
    if (duty==="follow" && distance(session.player,guard)<=78) session.campaign.flags.konradCovered=true;
    if (!nearest.hp) session.defeated(nearest,"konrad");
  }
  return true;
}
