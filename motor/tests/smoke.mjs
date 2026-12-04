import test from "node:test";
import assert from "node:assert/strict";
import { Session } from "../game/session.js";
import { crossingSite, districts, villageArrival } from "../game/data/districts.js";
import { buildCollision, detectExit, mapPassages } from "../game/regions.js";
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
  const sites=[[-510,-25],[crossingSite.x,crossingSite.y],[-590,13],[524,-199],[320,248],villageArrival];
  for (const [x,y] of sites) assert.ok(route(s.collision,s.player,{x,y},7).length,"Grünwald "+x+","+y);
  s.lab.visit("city");
  assert.ok(clearSegment(s.collision,{x:0,y:311},{x:0,y:-202},7));
  for (const [x,y] of [[-231,139],[201,160],[-295,-103],[341,151]])
    assert.ok(route(s.collision,s.player,{x,y},7).length,"Vadronia "+x+","+y);
});

test("a saída fica no vão desenhado dos arcos e o diário reconhece o bloqueio da viagem",()=>{
  const s=new Session(),col=buildCollision("city");
  assert.equal(col.blocked(0,315,7),false);
  assert.equal(col.blocked(40,315,7),true);
  assert.equal(detectExit("city",{x:35,y:310},{x:35,y:312}),null);
  assert.equal(detectExit("city",{x:0,y:310},{x:0,y:312}).id,"city_exit");
  const village=buildCollision("village");
  assert.equal(village.blocked(525,-216,7),false);
  assert.equal(village.blocked(493,-216,7),true);
  assert.equal(detectExit("village",{x:493,y:-202},{x:493,y:-205}),null);
  assert.equal(detectExit("village",{x:524,y:-202},{x:524,y:-205}).id,"crypt_portal");
  assert.equal(mapPassages("city",s.campaign,s.cleared).find(p=>p.id==="castle_gate").allowed,false);
  Object.assign(s.campaign.quests,{flour:"done",caravan:"done"});
  assert.equal(mapPassages("city",s.campaign,s.cleared).find(p=>p.id==="castle_gate").allowed,true);
});

test("a obra, as ervas e os portões passam à tela com o estado real da campanha",()=>{
  const s=new Session({slot:"laboratorio"});
  s.campaign.flags.work="lanterna";
  s.campaign.quests.inspect="done";
  s.harvested.herb_north=true;
  assert.equal(s.worldView().progress.bridgeWork,"lanterna");
  assert.equal(s.worldView().progress.bridgeSurveyed,true);
  assert.ok(s.worldView().progress.harvested.includes("herb_north"));
  assert.ok(!s.view().targets.some(p=>p.id==="herb_north"));
  s.lab.visit("village","crossing");
  assert.match(s.worldView().interaction,/Travessia/);
  s.beginExpedition();
  s.lab.visit("crypt");
  assert.deepEqual(s.worldView().progress.gates.map(gate=>gate.open),[false,false]);
  const sentry=s.enemies.find(e=>e.id==="crypt-sentry");
  sentry.hp=0;
  s.defeated(sentry);
  assert.deepEqual(s.worldView().progress.gates.map(gate=>gate.open),[true,false]);
});
