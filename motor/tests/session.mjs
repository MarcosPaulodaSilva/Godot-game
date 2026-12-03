import { strict as assert } from "node:assert";
import test from "node:test";
import { Session } from "../game/session.js";
import { route } from "../game/routes.js";
import { buildCollision, regions } from "../game/regions.js";
import { secondsAt } from "../game/clock.js";

function nearby(g,id) {
  const p=g.residents[id] ?? {x:regions[g.zone].sites[id][0],y:regions[g.zone].sites[id][1]};
  for(const [x,y] of [[0,18],[18,0],[-18,0],[0,-18]]) {
    if(!g.collision.blocked(p.x+x,p.y+y,7)) {
      g.player.x=p.x+x;g.player.y=p.y+y;
      return;
    }
  }
  throw Error("Interação inacessível: "+id);
}

function talk(g,id,choice) {
  nearby(g,id);
  const result=g.interact(id,choice);
  assert.ok(result,id);
  return result;
}

function walkAcross(g, axis, at, other, direction, accepted=true) {
  g.player[axis]=at-direction*10;
  g.player[axis==="x"?"y":"x"]=other;
  for(let i=0;i<24 && !g.pendingTravel;i++) g.step(1/60,{[axis]:direction});
  assert.ok(g.pendingTravel, "A faixa de saída deve reagir à caminhada");
  return g.respondToTravel(accepted);
}

function defeat(g,id) {
  const e=g.enemies.find(e=>e.id===id);
  assert.ok(e,id);
  let spot;
  for(const [x,y] of [[0,43],[-43,0],[43,0],[0,-43]]) {
    if(!g.collision.blocked(e.x+x,e.y+y,7)){spot={x:e.x+x,y:e.y+y};break;}
  }
  assert.ok(spot,id);
  Object.assign(g.player,spot);
  for(let ticks=0; ticks<1700 && e.hp; ticks++) {
    if(g.player.hp < 60) g.use("red_tonic");
    g.step(1/60,{attack:ticks%40===0,aim:e});
  }
  assert.equal(e.hp,0,id);
}
test("geometria dos pontos de diálogo, entradas e spawns",()=>{
  for(const [zone,region] of Object.entries(regions)) {
    const col=buildCollision(zone);
    for(const [id,p] of Object.entries({...region.sites,spawn:region.spawn,...Object.fromEntries(region.enemies.map(([id,,x,y])=>[id,[x,y]]))}))
      assert.equal(col.blocked(...p,7),false,zone+" "+id);
    const spawn={x:region.spawn[0],y:region.spawn[1]};
    for (const [id,[x,y]] of Object.entries(region.sites))
      assert.ok(route(col,spawn,{x,y},7).length,zone+" "+id+" deve ser alcançável a pé");
  }
});

test("três capítulos, viagem a pé e ambos os desfechos salvos",()=>{
  const g=new Session({slot:"laboratorio"});
  assert.equal(g.journal(3).missions[0].status,"bloqueada");
  assert.equal(walkAcross(g,"x",-609,13,-1),false);
  assert.equal(g.zone,"village");
  for(const id of ["konrad","elsbeth","brunna","gerda","otto"]) talk(g,id,"accept");
  talk(g,"old_stone");
  for(const id of ["herb_north","herb_east","herb_south"]) talk(g,id);
  talk(g,"herb_north");
  assert.equal(g.campaign.bag.silverleaf,3);
  for(const [id] of regions.village.enemies) defeat(g,id);
  for(const id of ["konrad","elsbeth","gerda","otto","brunna"]) talk(g,id,"turn_in");
  assert.equal(g.journal().fame.village,5);
  assert.ok(g.equip("iron_sword"));
  assert.ok(g.equip("leather_torso"));
  assert.equal(walkAcross(g,"y",-204,524,-1),true);
  for(const [id] of regions.crypt.enemies) defeat(g,id);
  assert.equal(walkAcross(g,"y",-297,0,-1),true);
  talk(g,"brunna","invite");
  assert.equal(g.journal().currentChapter,2);
  assert.equal(walkAcross(g,"x",-609,13,-1,false),false);
  assert.equal(walkAcross(g,"x",-609,13,-1),true);
  assert.equal(walkAcross(g,"y",-202,0,-1),false);
  talk(g,"signe"); talk(g,"mathilde"); talk(g,"rikard");
  assert.ok(walkAcross(g,"y",-202,0,-1));
  talk(g,"beatrice","ensaio");
  assert.ok(walkAcross(g,"x",272,133,1));
  talk(g,"nicasia");
  assert.ok(walkAcross(g,"y",179,0,1));
  assert.ok(walkAcross(g,"y",179,0,1));
  talk(g,"rikard");
  assert.ok(walkAcross(g,"y",311,0,1));
  talk(g,"brunna");
  assert.equal(g.journal().currentChapter,3);
  assert.ok(walkAcross(g,"x",-609,13,-1));
  assert.ok(walkAcross(g,"y",-202,0,-1));
  assert.ok(walkAcross(g,"x",272,133,1));
  talk(g,"nicasia");
  assert.ok(walkAcross(g,"y",179,0,1));
  talk(g,"kian");
  assert.ok(walkAcross(g,"y",179,0,1));
  assert.ok(walkAcross(g,"y",311,0,1));
  talk(g,"gerda"); talk(g,"elsbeth");
  talk(g,"brunna","abrigo");
  talk(g,"crossing");
  assert.ok(walkAcross(g,"x",-609,13,-1));
  assert.ok(walkAcross(g,"y",-202,0,-1));
  assert.ok(walkAcross(g,"x",272,133,1));
  talk(g,"nicasia");
  assert.ok(walkAcross(g,"y",179,0,1));
  talk(g,"beatrice");
  assert.ok(walkAcross(g,"x",272,133,1));
  assert.deepEqual(talk(g,"nicasia").choices.map(c=>c.id),["casamento","amizade"]);
  g.lab.mark();
  talk(g,"nicasia","casamento");
  assert.equal(g.journal().ending,"casamento");
  g.save();
  g.lab.repeat();
  assert.equal(g.journal().ending,null);
  talk(g,"nicasia","amizade");
  assert.equal(g.journal().ending,"amizade");
  g.load();
  assert.equal(g.journal().ending,"casamento");
  talk(g,"nicasia","amizade");
  assert.equal(g.journal().ending,"casamento");
  assert.ok(g.journal().missions.every(m=>m.status==="concluída"));
});
test("rotina de trabalho, reunião, abrigo e ameaça noturna",()=>{
  const g=new Session({slot:"laboratorio"});
  const initial={...g.residents.brunna};
  g.lab.advance(15);
  assert.notEqual(g.residents.brunna.x,initial.x);
  g.seconds=secondsAt(18.2);
  g.lab.advance(12);
  assert.equal(g.residents.brunna.activity,"na reunião");
  g.seconds=secondsAt(20.2);
  g.lab.advance(12);
  assert.ok(g.residents.brunna.inside);
  assert.ok(g.enemies.some(e=>e.kind==="shadow"));
});
