export const inventoryAtlas=["head","torso","hands","legs","boots","amulet","ring","ancient_shard",
  "red_tonic","stamina_tonic","herbal_draught","silverleaf","wolf_pelt","bandit_token","document","pouch"];
const atlasNames=new Set(inventoryAtlas);
const weapons={sword:"sword",greatsword:"greatsword",daggers:"dagger",bow:"bow"};

export function itemIcon(item) {
  if (item.family) return weapons[item.family]??"pouch";
  if (item.type==="shield") return "shield";
  if (atlasNames.has(item.id)) return item.id;
  if (atlasNames.has(item.slot)) return item.slot;
  if (item.type==="consumable") return "red_tonic";
  return item.type==="quest"?"document":"pouch";
}

export async function loadItemIcons(loadImage) {
  const paths=[...inventoryAtlas.map(id=>[id,`../assets/new-world/icon/${id}.png`]),
    ...[...Object.values(weapons),"shield"].map(id=>[id,`../assets/combat/${id}.png`])];
  return new Map(await Promise.all(paths.map(async ([id,path])=>[id,await loadImage(new URL(path,import.meta.url))])));
}
