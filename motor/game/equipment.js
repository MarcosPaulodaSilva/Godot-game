import catalog from "./data/equipment.json" with { type: "json" };

export function equip(bag, equipped, id) {
  const item = catalog.items[id];
  if (!item?.slot || !(bag[id] > 0)) return false;
  equipped[item.slot] = id;
  return true;
}

export function bonuses(equipped) {
  const total = {};
  for (const [slot, id] of Object.entries(equipped)) {
    const item = catalog.items[id];
    if (item?.slot !== slot) continue;
    for (const [name, value] of Object.entries(item.stats ?? {}))
      total[name] = (total[name] ?? 0) + value;
  }
  return total;
}

export function compare(equipped, id) {
  const item = catalog.items[id];
  if (!item?.slot) return {};
  const before = bonuses(equipped);
  const after = bonuses({ ...equipped, [item.slot]: id });
  return Object.fromEntries([...new Set([...Object.keys(before), ...Object.keys(after)])]
    .map(name => [name, (after[name] ?? 0) - (before[name] ?? 0)]));
}

export { catalog };
