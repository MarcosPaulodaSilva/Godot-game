import { catalog } from "./equipment.js";

export const inventoryAtlas=["head","torso","hands","legs","boots","amulet","ring","ancient_shard",
  "red_tonic","stamina_tonic","herbal_draught","silverleaf","wolf_pelt","bandit_token","document","pouch"];
const atlasNames=new Set(inventoryAtlas);
// Every piece of equipment has its own icon, built by art-tools/item-icons.mjs.
export const pieceIcons=Object.values(catalog.items).filter(item=>item.slot).map(item=>item.id);
const pieces=new Set(pieceIcons);

export function itemIcon(item) {
  if (pieces.has(item.id)) return item.id;
  if (atlasNames.has(item.id)) return item.id;
  if (atlasNames.has(item.slot)) return item.slot;
  if (item.type==="consumable") return "red_tonic";
  return item.type==="quest"?"document":"pouch";
}

export async function loadItemIcons(loadImage) {
  const paths=[...inventoryAtlas.map(id=>[id,`../assets/new-world/icon/${id}.png`]),
    ...pieceIcons.map(id=>[id,`../assets/new-world/icon/items/${id}.png`])];
  return new Map(await Promise.all(paths.map(async ([id,path])=>[id,await loadImage(new URL(path,import.meta.url))])));
}
