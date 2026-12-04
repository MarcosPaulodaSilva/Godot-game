import test from "node:test";
import assert from "node:assert/strict";
import { Session } from "../game/session.js";
import { districts } from "../game/data/districts.js";
import { clearSegment, route } from "../game/routes.js";
import { makeRandom } from "../game/map-art.js";

test("os mapas novos cobrem 36 mil passos de movimento sem atravessar seus obstáculos",()=>{
  const session=new Session({slot:"laboratorio"}),random=makeRandom(42031);
  const dirs=[[1,0],[-1,0],[0,-1],[0,1],[1,-1],[-1,1],[1,1],[-1,-1]];
  let steps=0;
  for (const [zone,{size:[w,h]}] of Object.entries(districts)) {
    for (let run=0;run<200;run++) {
      session.lab.setHour(8);
      session.lab.visit(zone);
      session.enemies=[];
      const {collision,player}=session;
      const x=(random()-.5)*(w-34),y=(random()-.5)*(h-34);
      if (!collision.blocked(x,y,player.r)) Object.assign(player,{x,y});
      const [dx,dy]=dirs[run%8];
      for (let i=0;i<90;i++) {
        session.step(1/60,{x:dx,y:dy});
        if (session.pendingTravel) session.respondToTravel(false);
        assert.equal(session.collision.blocked(player.x,player.y,player.r),false);
        steps++;
      }
    }
  }
  assert.equal(steps,36000);
});

test("margem do lago, ponte, saída da vila e avenida do castelo mantêm acesso livre",()=>{
  const s=new Session({slot:"laboratorio"});
  assert.equal(s.collision.blocked(-503,-236,7),true);
  assert.ok(clearSegment(s.collision,{x:-468,y:-134},{x:-406,y:-134},6));
  const sites=[[-510,-25],[-515,-115],[-590,13],[524,-199],[320,248]];
  for (const [x,y] of sites) assert.ok(route(s.collision,s.player,{x,y},7).length,"Grünwald "+x+","+y);
  s.lab.visit("city");
  assert.ok(clearSegment(s.collision,{x:0,y:311},{x:0,y:-202},7));
  for (const [x,y] of [[-231,139],[201,160],[-295,-103],[341,151]])
    assert.ok(route(s.collision,s.player,{x,y},7).length,"Vadronia "+x+","+y);
});
