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
