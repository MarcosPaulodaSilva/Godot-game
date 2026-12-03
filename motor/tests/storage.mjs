import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FileStorage } from "../engine/file-storage.js";
import { SaveSlots, MemoryStorage } from "../engine/save.js";
import { hourAt, secondsAt } from "../game/clock.js";
import { Session } from "../game/session.js";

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

test("backup também aparece no menu quando o arquivo principal sumiu",()=>{
  const memory=new MemoryStorage(),slots=new SaveSlots(memory,()=>{});
  const slot="jornada-1",key=slots.key(slot);
  memory.setItem(key+"-backup",'{"version":1,"state":{"coins":64}}');
  assert.equal(slots.has(slot),true);
  assert.equal(slots.load(slot).coins,64);
  assert.equal(slots.recovered,slot);
  assert.equal(memory.getItem(key),null);
});

test("save truncado por dentro recupera outra geração e não troca a sessão ativa se faltar backup",()=>{
  const storage=new MemoryStorage(),s=new Session({storage});
  s.campaign.coins=58;
  s.save();
  s.campaign.coins=62;
  s.save();
  const key=s.saves.key(s.slot),damaged=JSON.parse(storage.getItem(key));
  damaged.state.residents.konrad=null;
  storage.setItem(key,JSON.stringify(damaged));
  assert.ok(s.load());
  assert.equal(s.campaign.coins,58);
  assert.equal(s.saves.recovered,s.slot);
  s.campaign.coins=77;
  const live=s.snapshot(),collision=s.collision;
  storage.setItem(key+"-backup","{");
  assert.throws(()=>s.load(),/Morador inválido/);
  assert.deepEqual(s.snapshot(),live);
  assert.equal(s.collision,collision);
  damaged.state.residents.konrad=live.residents.konrad;
  damaged.state.enemies[0].kind="ausente";
  storage.setItem(key,JSON.stringify(damaged));
  assert.throws(()=>s.load(),/Inimigo inválido/);
  assert.deepEqual(s.snapshot(),live);
});

test("restaurar dados extras preserva os serviços e o slot da jornada",()=>{
  const s=new Session();
  const saved=s.snapshot(),saves=s.saves;
  saved.lab=null;
  saved.saves=null;
  saved.slot="laboratorio";
  saved.seconds+=2;
  s.restore(saved);
  assert.equal(s.saves,saves);
  assert.equal(s.slot,"jornada-1");
  assert.equal(s.lab.session,s);
  assert.equal(s.seconds,saved.seconds);
});
