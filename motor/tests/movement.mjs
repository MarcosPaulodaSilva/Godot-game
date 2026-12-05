import test from "node:test";
import assert from "node:assert/strict";
import { CollisionWorld } from "../engine/collision.js";
import { buildCollision } from "../game/regions.js";
import { districts, villageAt, villageArrival } from "../game/data/districts.js";
import { route } from "../game/routes.js";

test("andar reto rente à ponta de um obstáculo desliza em vez de travar",()=>{
  const world=new CollisionWorld();
  world.addRect(10,-20,10,17);              // its bottom edge stops 3 units above the path
  const body={x:0,y:0,r:7};
  for (let i=0;i<20;i++) world.move(body,2,0);
  assert.ok(body.x>30,"passou pela ponta");
  assert.equal(world.blocked(body.x,body.y,body.r),false);
  const wall=new CollisionWorld();
  wall.addRect(10,-40,10,80);               // a real wall still stops the body
  const front={x:0,y:0,r:7};
  for (let i=0;i<20;i++) wall.move(front,2,0);
  assert.ok(front.x<3.5 && Math.abs(front.y)<.01);
});

// A "snag" is a spot where holding one direction does not move the body, although a
// small sideways shift would let it pass. That is what reads as an invisible wall.
function snags(zone,grid=8) {
  const c=buildCollision(zone),{scale,source:[width,height]}=districts[zone],r=7;
  let free=0,count=0;
  for (let py=4;py<height;py+=grid) for (let px=4;px<width;px+=grid) {
    const x=(px-width/2)*scale,y=(py-height/2)*scale;
    if (c.blocked(x,y,r)) continue;
    free++;
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const body={x,y,r};
      for (let f=0;f<6;f++) c.move(body,dx*2.5,dy*2.5);
      if (Math.hypot(body.x-x,body.y-y)>=1) continue;
      for (let o=1;o<=r;o++) if ([-1,1].some(side=>{
        const q={x:x+(dx?0:side*o),y:y+(dy?0:side*o)};
        return !c.blocked(q.x,q.y,r) && !c.blocked(q.x+dx*3,q.y+dy*3,r) && !c.blocked(q.x+dx*6,q.y+dy*6,r);
      })) {count++;break;}
    }
  }
  return {free,count};
}

test("Grünwald e Vadronia quase não têm pontos de travar em área aberta",()=>{
  for (const zone of ["village","city"]) {
    const {free,count}=snags(zone);
    assert.ok(free>2500,zone);
    assert.ok(count/free<.004,`${zone}: ${count} pontos de travar em ${free}`);
  }
});

test("sem sobreposição de telhado sobre chão transitável, e o campo ao norte da ponte é alcançável",()=>{
  for (const zone of ["village","city"]) assert.deepEqual(districts[zone].roofs,[]);
  const c=buildCollision("village");
  const start={x:villageArrival[0],y:villageArrival[1]};
  for (const point of [[840,120],[812,104],[900,140]]) {
    const [x,y]=villageAt(...point);
    assert.equal(c.blocked(x,y,7),false,String(point));
    assert.ok(route(c,start,{x,y},7).length>0,String(point));
  }
});
