import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { MemoryStorage } from "../engine/save.js";
import { regions } from "../game/regions.js";
import { Session } from "../game/session.js";

// Real slot contents written by older versions (see fixtures/saves/README.md).
// Every journey a player kept from those versions has to open, play and save again.
const folder=new URL("./fixtures/saves/",import.meta.url);
const fixtures=readdirSync(folder).filter(name=>name.endsWith(".json")).sort();

function open(raw) {
  const storage=new MemoryStorage();
  const s=new Session({slot:"jornada-1",storage});
  storage.setItem(s.saves.key("jornada-1"),raw);
  assert.equal(s.load(),true);
  return {s,storage};
}

test("há saves de cada época do formato",()=>{
  for (const era of ["0.7.3","0.8.0","0.10.0","0.10.19","0.10.22","0.10.47"])
    assert.ok(fixtures.some(name=>name.startsWith(era+"-")),era);
});

for (const name of fixtures) {
  test(`save da ${name.replace(".json","")} abre, joga e grava`,()=>{
    const raw=readFileSync(new URL(name,folder),"utf8");
    const old=JSON.parse(raw).state;
    const {s,storage}=open(raw);
    assert.equal(s.saves.recovered,null);
    assert.equal(s.zone,old.zone);
    assert.equal(s.campaign.coins,old.campaign.coins);
    for (const [id,count] of Object.entries(old.campaign.bag)) assert.ok((s.campaign.bag[id]??0)>=count,id);
    assert.equal(s.collision.blocked(s.player.x,s.player.y,7),false);
    const [w,h]=regions[s.zone].size;
    assert.ok(Math.abs(s.player.x)<=w/2 && Math.abs(s.player.y)<=h/2);
    for (let i=0;i<180;i++) s.step(1/60,{x:i%120<60?1:-1,y:0});
    s.save();
    const again=open(storage.getItem(s.saves.key("jornada-1"))).s;
    // Compared as stored: JSON writes -0 as 0, which is the same position.
    const stored=v=>JSON.parse(JSON.stringify(v));
    assert.deepEqual(stored(again.snapshot()),stored(s.snapshot()));
    // Older journeys are migrated once; the new copy keeps the previous file as backup.
    assert.equal(storage.getItem(s.saves.key("jornada-1")+"-backup"),raw);
  });
}
