import catalog from "./data/equipment.json" with { type: "json" };

export const slots=["main","secondary","bow","head","torso","hands","legs","boots","amulet","ring1","ring2"];
export const rarityOrder=["common","uncommon","rare","epic","legendary"];
export const itemFor=id=>Object.hasOwn(catalog.items,id)?catalog.items[id]:null;
export const shieldAvailable=(equipment,mode="sword")=>mode!=="bow" && !["greatsword","daggers"].includes(itemFor(equipment.main)?.family);

function matches(item,slot) {
  return item?.slot===slot || item?.slot==="ring" && (slot==="ring1" || slot==="ring2");
}
export function equippedCopies(equipment,id) {
  return Object.values(equipment).filter(value=>value===id).length;
}
export function targetSlot(equipment,item) {
  if (item?.slot!=="ring") return item?.slot??null;
  return !equipment.ring1?"ring1":!equipment.ring2?"ring2":"ring1";
}

export function equip(bag,equipped,id,slot=targetSlot(equipped,itemFor(id))) {
  const item=itemFor(id);
  if (!matches(item,slot) || equipped[slot]!==id && !(bag[id]>equippedCopies(equipped,id))) return false;
  equipped[slot]=id;
  return true;
}

export function bonuses(equipped,mode="sword") {
  const total={};
  for (const [slot,id] of Object.entries(equipped)) {
    const item=itemFor(id);
    if (!matches(item,slot)) continue;
    if (slot==="secondary" && !shieldAvailable(equipped,mode) ||
       slot==="main" && mode==="bow" || slot==="bow" && mode!=="bow") continue;
    for (const [name,value] of Object.entries(item.stats??{})) total[name]=(total[name]??0)+value;
  }
  return total;
}
export function compare(equipped,id,slot=targetSlot(equipped,itemFor(id))) {
  const item=itemFor(id);
  if (!matches(item,slot)) return {};
  const mode=slot==="bow"?"bow":"sword";
  const before=bonuses(equipped,mode);
  const after=bonuses({...equipped,[slot]:id},mode);
  return Object.fromEntries([...new Set([...Object.keys(before),...Object.keys(after)])]
    .map(name=>[name,Math.round(((after[name]??0)-(before[name]??0))*1000)/1000]));
}

export function weight(bag) {
  return Math.round(Object.entries(bag).reduce((n,[id,q])=>n+q*(itemFor(id)?.weight??0),0)*100)/100;
}

export function expeditionLoot(bag,seed,kind,level) {
  const channel={crypt_chest:"chest",crypt_branch:"branch",crypt_reliquary:"reliquary"}[kind];
  const loot=Object.values(catalog.items).filter(it=>it.loot?.includes(channel) && !bag[it.id]);
  if (!loot.length) return "red_tonic";
  // Treasure on the main path is dependable. Side rooms and the reliquary can upgrade rarity.
  const offset={chest:11,branch:37,reliquary:79}[channel];
  const mixed=Math.imul(seed+offset,2654435761)>>>0;
  const roll=mixed%100;
  let tier;
  if (channel==="chest") tier=roll<25?2:roll<85?1:0;
  else if (channel==="branch") tier=roll<30?3:2;
  else tier=roll<15 && level>=5?4:roll<72?3:2;
  const eligible=loot.filter(item=>rarityOrder.indexOf(item.rarity)===tier);
  const pool=eligible.length?eligible:loot.filter(item=>rarityOrder.indexOf(item.rarity)<=tier);
  return pool.length?pool[(mixed>>>8)%pool.length].id:"red_tonic";
}
export {catalog};
