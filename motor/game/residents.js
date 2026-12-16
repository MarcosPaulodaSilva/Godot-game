import { curfewHour, residentsAway } from "./clock.js";
import { clearSegment, route } from "./routes.js";

export function residentPlan(resident,hour,seconds,weather,injured=false) {
  if (injured || residentsAway(hour)) return {
    point:resident.home,activity:injured?"ferido":"recolhido",inside:true
  };
  const raining=weather==="chuva";
  if (hour>=18 && resident.meet) {
    const cover=raining && resident.rainMeet;
    return {point:cover||resident.meet,activity:"na reunião",covered:!!cover};
  }
  if (raining && resident.shelter)
    return {point:resident.shelter,activity:"trabalhando sob a cobertura",covered:true};
  const errand=resident.errands?.find(slot=>hour>=slot.from && hour<slot.to);
  if (errand) return errand;
  const stops=resident.stops??[];
  const shift=Math.floor((seconds+(resident.offset??0))/14)%(stops.length+1);
  if (shift===0) return {point:resident.work,activity:resident.job??"em serviço"};
  const [x,y,activity]=stops[shift-1];
  return {point:[x,y],activity:activity??resident.job??"em serviço"};
}

export function stepResident(actor,def,collision,seconds,hour,dt,weather,injured=false,fleeing=false) {
  const plan=residentPlan(def,hour,seconds,weather,injured);
  const [x,y]=plan.point;
  const beforeX=actor.x,beforeY=actor.y;
  // Uma rota vazia só vale onde terminou. Konrad pode sair do posto para
  // acompanhar o jogador e voltar à mesma tarefa antes da troca de turno.
  const dxGoal=x-beforeX,dyGoal=y-beforeY;
  if (dxGoal*dxGoal+dyGoal*dyGoal<=.25*.25) {
    actor.routeKey=null;
    if (actor.route?.length) actor.route.length=0;
  } else {
    const key=x+","+y+"@"+collision.revision+":"+actor.r;
    if (actor.routeKey!==key || !Array.isArray(actor.route)) {
      const goal={x,y};
      actor.routeKey=key;
      actor.route=clearSegment(collision,actor,goal,actor.r) ? [goal] : route(collision,actor,goal,actor.r);
    }
  }
  const path=actor.route;
  while(path?.length && Math.hypot(path[0].x-actor.x,path[0].y-actor.y)<=.25) path.shift();
  const next=path?.[0];
  if (next) {
    const dx=next.x-actor.x,dy=next.y-actor.y,d=Math.hypot(dx,dy);
    const hurry=fleeing || plan.inside && !injured && hour>=curfewHour;
    const speed=Math.min((hurry?86:56)*dt,d);
    collision.move(actor,dx/d*speed,dy/d*speed);
    if (actor.x===beforeX && actor.y===beforeY) actor.routeKey=null;
    actor.facing=Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up");
  }
  const moving=Math.hypot(actor.x-beforeX,actor.y-beforeY)>.01;
  const remaining=Math.hypot(x-actor.x,y-actor.y);
  const arrived=remaining<=1.2;
  actor.inside=!!plan.inside && arrived;
  actor.covered=!!plan.covered && arrived;
  if (arrived) actor.activity=plan.activity;
  else if (plan.inside) actor.activity=injured?"voltando ferido para casa":fleeing?"correndo para se abrigar":"voltando para casa";
  else actor.activity=moving?"andando":"a caminho do compromisso";
  actor.frame=moving?1+Math.floor(seconds*8)%4:0;
}


export function faceTowards(actor,target) {
  const x=target.x-actor.x,y=target.y-actor.y;
  if (Math.hypot(x,y)<1) return;
  actor.facing=Math.abs(x)>Math.abs(y)?(x>0?"right":"left"):(y>0?"down":"up");
}
