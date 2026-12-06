import catalog from "./data/equipment.json" with { type: "json" };

export const slots=["main","secondary","bow","head","torso","hands","legs","boots","amulet","ring1","ring2"];
export const rarityOrder=["common","uncommon","rare","epic","legendary"];
// Keys 1, 2 and 3 drink from these spaces during play. A new journey starts with the three
// tonics; the player can drag any consumable into a space or empty it. The belt reads the bag,
// so a space shows the stack without holding items of its own.
export const belt=["red_tonic","stamina_tonic","herbal_draught"];
export const beltSize=belt.length;
// Stock a shop only sells after a story flag. The item sheet reads the same list to say when it opens.
export const lockedStock=[{shop:"brunna",id:"warden_blade",flag:"guardian",after:"depois que o Guardião Sem Nome cair"},
  // Mathilde's fair brings some crypt-grade pieces once Vadronia trusts the road, so chapter 1 savings have a use.
  ...["shade_knives","sentry_helm","rune_gloves"].map(id=>({shop:"mathilde",id,quest:"audience",after:"depois da audiência com Beatrice"})),
  ...["tide_coat","captain_legs","shadow_boots","castle_shield","blackwood_bow"].map(id=>({shop:"mathilde",id,quest:"delivery",after:"depois da primeira remessa"}))];
export const stockUnlocked=(entry,campaign)=>entry.flag?!!campaign.flags[entry.flag]:campaign.quests[entry.quest]==="done";
export const beltable=item=>item?.type==="consumable" && !!item.effect;
// Quest pieces and unique finds stay with the player; everything else can be left on the ground.
export const droppable=item=>!!item && item.type!=="quest" && !item.unique;
export const itemFor=id=>Object.hasOwn(catalog.items,id)?catalog.items[id]:null;
export const isDagger=item=>item?.family==="daggers";

// Brunna's refinement. The forge improves a model of gear the player owns: every copy of that
// item id gets the bonus, as the smith reworks both blades of a pair or both rings. Common
// pieces take one refinement, uncommon two, rarer ones three. Each step adds the piece's main
// trait: +1 damage on a weapon, +1 block on a shield, +1 armour on armour and +3 life on
// jewellery or cloth without armour. Selling the last copy forgets the work.
const refineSteps={common:1,uncommon:2,rare:3,epic:3,legendary:3};
const refineBase={common:20,uncommon:50,rare:100,epic:150,legendary:250};
export const refinable=item=>!!item?.slot && Object.hasOwn(refineSteps,item.rarity);
export const refineMax=item=>refinable(item)?refineSteps[item.rarity]:0;
export function refineTrait(item) {
  if (item.type==="weapon") return "damage";
  if (item.type==="shield") return "block";
  return item.stats?.armor?"armor":"hp";
}
export const refineStep=item=>refineTrait(item)==="hp"?3:1;
// Crowns for the next step from level n: a third of the piece's worth per step already taken, plus one.
export const refineCost=(item,n)=>Math.round(Math.max(item.price??0,refineBase[item.rarity])*.35*(n+1));
export const refineLevel=(upgrades,id)=>Math.min(refineMax(itemFor(id)),upgrades?.[id]??0);
export function itemStats(item,upgrades) {
  const n=item?refineLevel(upgrades,item.id):0;
  if (!n) return item?.stats??{};
  const trait=refineTrait(item);
  return {...item.stats,[trait]:(item.stats?.[trait]??0)+n*refineStep(item)};
}
export const shieldAvailable=(equipment,mode="sword")=>mode==="sword" &&
  itemFor(equipment.main)?.family==="sword" && itemFor(equipment.secondary)?.type==="shield";

function matches(item,slot) {
  return !!item && (item.slot===slot || item.slot==="ring" && (slot==="ring1" || slot==="ring2") ||
    isDagger(item) && slot==="secondary");
}

export function offHandFits(equipment,item) {
  const main=itemFor(equipment.main);
  return item?.type==="shield" && main?.family==="sword" || isDagger(item) && isDagger(main);
}

export function equippedCopies(equipment,id) {
  return Object.values(equipment).filter(value=>value===id).length;
}

export function targetSlot(equipment,item) {
  if (isDagger(item) && equipment.secondary===item.id && equipment.main!==item.id) return "secondary";
  if (item?.slot!=="ring") return item?.slot??null;
  return !equipment.ring1?"ring1":!equipment.ring2?"ring2":"ring1";
}

export function withEquipped(equipped,id,slot=targetSlot(equipped,itemFor(id))) {
  const item=itemFor(id);
  if (!matches(item,slot) || slot==="secondary" && !offHandFits(equipped,item)) return null;
  const next={...equipped,[slot]:id};
  if (slot==="main" && !offHandFits(next,itemFor(next.secondary))) delete next.secondary;
  return next;
}

export function equip(bag,equipped,id,slot=targetSlot(equipped,itemFor(id))) {
  const next=withEquipped(equipped,id,slot);
  if (!next || equipped[slot]!==id && !(bag[id]>equippedCopies(equipped,id))) return false;
  if (!next.secondary) delete equipped.secondary;
  Object.assign(equipped,next);
  return true;
}

export function bonuses(equipped,mode="sword",hand="main",upgrades={}) {
  const total={};
  for (const [slot,id] of Object.entries(equipped)) {
    const item=itemFor(id);
    if (!matches(item,slot)) continue;
    if (slot==="secondary" && (mode==="bow" || !offHandFits(equipped,item)) ||
        slot==="main" && mode==="bow" || slot==="bow" && mode!=="bow") continue;
    for (const [name,value] of Object.entries(itemStats(item,upgrades))) {
      if (isDagger(item) && slot!==hand && (name==="damage" || name==="stagger")) continue;
      total[name]=(total[name]??0)+value;
    }
  }
  return total;
}

// Life and breath come from everything the hero wears, whatever weapon is in hand, so
// switching to the bow with Q never shrinks the life bar (until 0.10.47 it cut the hit
// points a sword or shield had added and they did not come back).
export function vitalBonuses(equipped,upgrades={}) {
  const total={hp:0,stamina:0};
  for (const [slot,id] of Object.entries(equipped)) {
    const item=itemFor(id);
    if (!matches(item,slot) || slot==="secondary" && !offHandFits(equipped,item)) continue;
    const stats=itemStats(item,upgrades);
    for (const name of Object.keys(total)) total[name]+=stats[name]??0;
  }
  return total;
}

export function compare(equipped,id,slot=targetSlot(equipped,itemFor(id)),upgrades={}) {
  const next=withEquipped(equipped,id,slot);
  if (!next) return {};
  const mode=slot==="bow"?"bow":"sword";
  const hand=slot==="secondary" && isDagger(itemFor(id))?"secondary":"main";
  const before=bonuses(equipped,mode,hand,upgrades);
  const after=bonuses(next,mode,hand,upgrades);
  return Object.fromEntries([...new Set([...Object.keys(before),...Object.keys(after)])]
    .map(name=>[name,Math.round(((after[name]??0)-(before[name]??0))*1000)/1000]));
}

// Brunna buys gear. Otto and Mathilde buy supplies and pelts. Quest items stay with the player.
export function buyerAccepts(shop,item) {
  if (!item?.price || item.unique || item.type==="quest") return false;
  return shop==="brunna" ? !!item.slot : ["otto","mathilde"].includes(shop) && ["material","consumable"].includes(item.type);
}
// A refined piece sells for a fifth of what its refinement cost on top of the usual price.
export function sellValue(item,refined=0) {
  if (!item?.price || item.unique || item.type==="quest") return 0;
  let worth=0;
  for (let n=0;n<refined;n++) worth+=refineCost(item,n);
  return item.id==="wolf_pelt"?7:Math.max(1,Math.floor(item.price*(item.type==="material"?.55:.42)+worth*.2));
}
// Bag order: weapons, off hand, armour from head to feet, jewellery, then supplies.
const kindOrder=["main","secondary","bow","head","torso","hands","legs","boots","amulet","ring","consumable","material","quest"];
export const kindRank=item=>{
  const at=kindOrder.indexOf(item.type==="weapon" && item.family!=="bow"?"main":item.slot??item.type);
  return at<0?kindOrder.length:at;
};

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
