// "Onde achar" and "Serve para" on the item sheet. Everything here is read from the rules that
// already move items (missions, the village board, works, shops, crypt chests and enemy drops),
// so the sheet cannot promise a use the game does not have.
import { chapters, createCampaign, itemDrops } from "./campaign.js";
import { communityItemSources, communityItemUses } from "./community.js";
import { catalog, itemFor, lockedStock } from "./equipment.js";

const lootSources={chest:"Baú da Sentinela, na cripta",branch:"Baú do desvio, na cripta",reliquary:"Relicário do Guardião, na cripta"};
const limit=5;
const startingKit=new Set(Object.keys(createCampaign().bag));

export function itemContext(session,id) {
  const item=itemFor(id);
  if (!item) return {origins:[],uses:[]};
  const quests=session.campaign.quests, bag=session.campaign.bag;
  const name=npc=>npc?session.interactionName(npc)??npc:null;
  const missions=chapters.flatMap(chapter=>chapter.missions);
  const origins=[], uses=[];

  if (itemDrops[id]) origins.push(itemDrops[id]);
  for (const mission of missions)
    if (mission.reward.item===id && quests[mission.id]!=="done") origins.push(`Recompensa de "${mission.title}"`);
  for (const shop of Object.keys(catalog.shops))
    if (session.stock(shop).includes(id)) origins.push(`À venda com ${name(shop)} por ${session.price(id,shop)} coroas`);
  for (const channel of item.loot??[]) origins.push(lootSources[channel]);
  for (const npc of communityItemSources(id)) origins.push(`Favor de ${name(npc)}`);
  for (const entry of lockedStock)
    if (entry.id===id && !session.stock(entry.shop).includes(id)) origins.push(`À venda com ${name(entry.shop)} ${entry.after}`);
  if (startingKit.has(id)) origins.push("Veio com você desde a chegada à vila");
  // A one-time reward already received still tells where the piece came from.
  if (!origins.length)
    for (const mission of missions) if (mission.reward.item===id) origins.push(`Recebido em "${mission.title}"`);

  for (const mission of missions) {
    if (mission.reward.take!==id || quests[mission.id]==="done") continue;
    const have=bag[id]??0;
    uses.push(`Missão "${mission.title}": ${name(mission.target)} pede ${mission.reward.count}, você tem ${have}`);
  }
  for (const use of communityItemUses(id)) uses.push(use.npc?`${name(use.npc)}: ${use.text}`:use.text);
  if (["quest","material"].includes(item.type) && !uses.length) uses.push("Nenhum pedido aberto usa este item agora");

  return {origins:origins.slice(0,limit),uses:uses.slice(0,limit)};
}
