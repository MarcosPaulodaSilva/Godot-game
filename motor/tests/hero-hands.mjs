import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { heroCarry, heroHands } from "../game/data/hero-hands.js";

// Largura e altura de um PNG lidas do cabeçalho.
const size=path=>{const b=readFileSync(path);return [b.readUInt32BE(16),b.readUInt32BE(20)];};

test("cada quadro do herói tem as duas mãos marcadas dentro da figura",()=>{
  const frames=[...Array.from({length:12},(_,i)=>"hero-"+i),
    ...["run-a","run-b","dash"].flatMap(m=>["down","left","right","up"].map(d=>`hero-${m}-${d}`))];
  for (const name of frames) {
    const hands=heroHands[name];
    assert.ok(hands,name);
    const [w,h]=size(new URL(`../assets/new-world/actor/${name}.png`,import.meta.url));
    for (const [x,y] of [hands.main,hands.off]) assert.ok(x>=0 && x<w && y>=h*.3 && y<h*.75,`${name}: ${x},${y}`);
  }
  for (const d of ["down","up","left","right"]) assert.ok(Number.isFinite(heroCarry[d].main) && Number.isFinite(heroCarry[d].off));
});

test("o golpe tem quadro de preparo e de golpe nas quatro direções, com a mão e o ângulo da arma",()=>{
  for (const pose of ["a","b"]) for (const d of ["down","left","right","up"]) {
    const name=`hero-attack-${pose}-${d}`,hands=heroHands[name];
    assert.ok(hands && Number.isFinite(hands.angle),name);
    const [w,h]=size(new URL(`../assets/new-world/actor/${name}.png`,import.meta.url));
    for (const [x,y] of [hands.main,hands.off]) assert.ok(x>=0 && x<w && y>=0 && y<h,`${name}: ${x},${y}`);
  }
});

test("todo arco do catálogo tem cores para ser desenhado com a corda puxada",async ()=>{
  const { bowLooks }=await import("../game/data/bow-looks.js");
  const { catalog }=await import("../game/equipment.js");
  const bows=Object.values(catalog.items).filter(item=>item.slot==="bow").map(item=>item.id);
  assert.ok(bows.length>=5);
  for (const id of bows) {
    const look=bowLooks[id];
    assert.ok(look,id);
    for (const key of ["dark","light","grip","tips","string"]) assert.match(look[key],/^#[0-9a-f]{6}$/,`${id}.${key}`);
  }
});
