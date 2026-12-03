import test from "node:test";
import assert from "node:assert/strict";
import { equip, bonuses, compare } from "../game/equipment.js";

test("troca exige posse, compara e substitui o equipamento do mesmo espaço", () => {
  const worn = {};
  const bag = { rusty_sword: 1, round_shield: 1 };
  assert.ok(equip(bag, worn, "rusty_sword"));
  assert.ok(equip(bag, worn, "round_shield"));
  assert.equal(equip(bag, worn, "iron_sword"), false);
  assert.equal(compare(worn, "iron_sword").damage, 3);
  bag.iron_sword = 1;
  assert.ok(equip(bag, worn, "iron_sword"));
  assert.deepEqual(bonuses(worn), { damage: 5, block: 4 });
});
