import test from "node:test";
import assert from "node:assert/strict";
import { ambientFolk, folkRoutes } from "../game/ambient-folk.js";
import { buildCollision } from "../game/regions.js";

test("os figurantes de Vadronia andam só por chão livre", () => {
  const collision=buildCollision("city");
  for (const [id,points] of Object.entries(folkRoutes)) {
    for (let i=1;i<points.length;i++) {
      const [ax,ay]=points[i-1],[bx,by]=points[i];
      for (let k=0;k<=20;k++) {
        const x=ax+(bx-ax)*k/20,y=ay+(by-ay)*k/20;
        assert.ok(!collision.blocked(x,y,4),`${id} passa por um sólido em ${Math.round(x)},${Math.round(y)}`);
      }
    }
  }
});

test("de noite e fora da capital as ruas ficam com os guardas ou vazias", () => {
  assert.ok(ambientFolk("city",100,12).length>=8);
  assert.ok(ambientFolk("city",100,23).every(f=>f.sprite==="guard"));
  assert.equal(ambientFolk("village",100,12).length,0);
});
