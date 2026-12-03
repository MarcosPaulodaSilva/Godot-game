import { clearSegment, route } from "./routes.js";

export function residentGoal(resident, hour, seconds) {
  if (hour >= 20 || hour < 6) return resident.home;
  if (hour >= 18 && resident.meet) return resident.meet;
  const shift = (resident.stops ?? []).length+1;
  const index = Math.floor(seconds/13)%shift;
  return index===0 ? resident.work : resident.stops[index-1];
}
export function stepResident(actor, def, collision, seconds, hour, dt) {
  const [x,y]=residentGoal(def,hour,seconds);
  const beforeX=actor.x,beforeY=actor.y;
  const distance=Math.hypot(x-actor.x,y-actor.y);
  const goal={x,y};
  const key=x+","+y;
  if (actor.routeKey!==key) {
    actor.routeKey=key;
    actor.route=clearSegment(collision,actor,goal,actor.r) ? [goal] : route(collision,actor,goal,actor.r);
  }
  const path=actor.route;
  while(path.length && Math.hypot(path[0].x-actor.x,path[0].y-actor.y)<=1) path.shift();
  const next=path[0];
  if (next) {
    const dx=next.x-actor.x,dy=next.y-actor.y,d=Math.hypot(dx,dy);
    const speed=Math.min(56*dt,d);
    collision.move(actor,dx/d*speed,dy/d*speed);
    actor.facing=Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up");
  }
  const outside=hour>=6 && hour<20;
  const arrived=distance<=3;
  actor.inside=!outside && arrived;
  actor.activity=Math.hypot(actor.x-beforeX,actor.y-beforeY)>.01 ? "andando" :
    actor.inside?"recolhido":hour>=18&&def.meet?"na reunião":outside?(def.job??"em serviço"):"a caminho de casa";
  actor.frame=actor.activity==="andando" ? 1+Math.floor(seconds*8)%4 : 0;
}
