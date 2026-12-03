import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FileStorage } from "../engine/file-storage.js";
import { SaveSlots, MemoryStorage } from "../engine/save.js";
import { hourAt, secondsAt } from "../game/clock.js";

test("cinco minutos de luz e dois de noite, incluindo meia-noite", () => {
  assert.equal(hourAt(0), 6);
  assert.equal(hourAt(300), 20);
  assert.equal(hourAt(420), 6);
  for (let hour = 0; hour < 24; hour += 0.25)
    assert.ok(Math.abs(hourAt(secondsAt(hour)) - hour) < 1e-9);
});
test("restauração independente e saves persistentes", () => {
  const dir = mkdtempSync(join(tmpdir(), "projeto-r-test-"));
  try {
    const check = s => { if (!Number.isInteger(s.coins)) throw Error("Saldo inválido"); };
    const slots = new SaveSlots(new FileStorage(dir), check);
    slots.save("laboratorio-marco", { coins: 32 });
    slots.save("laboratorio", { coins: 12 });
    assert.equal(slots.load("jornada-1"), null);
    assert.equal(new SaveSlots(new FileStorage(dir), check).load("laboratorio-marco").coins, 32);
    assert.throws(() => slots.save("laboratorio", { coins: null }));
    assert.equal(slots.load("laboratorio").coins, 12);
    const memory = new MemoryStorage();
    memory.setItem(slots.key("laboratorio"), '{"version":0}');
    assert.throws(() => new SaveSlots(memory, check).load("laboratorio"));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("o backup conserva a última geração válida e não encobre uma versão futura",()=>{
  const memory=new MemoryStorage();
  const check=state=>{if (!Number.isInteger(state?.coins)) throw Error("Saldo inválido");};
  const slots=new SaveSlots(memory,check);
  const slot="jornada-1",key=slots.key(slot);
  slots.save(slot,{coins:32});
  const first=memory.getItem(key);
  slots.save(slot,{coins:84});
  assert.equal(memory.getItem(key+"-backup"),first);
  for (const broken of ["{","{}",'{"version":1,"state":null}']) {
    memory.setItem(key,broken);
    assert.equal(slots.load(slot).coins,32);
    assert.equal(slots.recovered,slot);
    assert.equal(memory.getItem(key),broken);
  }
  slots.save(slot,{coins:61});
  assert.equal(slots.load(slot).coins,61);
  assert.equal(slots.recovered,null);
  assert.equal(memory.getItem(key+"-backup"),first);
  const future='{"version":2,"state":{"coins":92}}';
  memory.setItem(key,future);
  assert.throws(()=>slots.load(slot),/incompatível/);
  assert.throws(()=>slots.save(slot,{coins:4}),/incompatível/);
  assert.equal(memory.getItem(key),future);
});
