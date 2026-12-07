// The journey as it is stored: the limits a save must respect, the checks that reject a damaged
// one and the migrations that bring every older edition to the current rules. Session.restore
// only places residents afterwards; anything that changes the stored shape belongs here.
// Each published edition has a real save in tests/fixtures/saves, opened by tests/save-compat.mjs.
import { districts } from "./data/districts.js";
import { beltSize, beltable, droppable, isDagger, itemFor, offHandFits, refineMax } from "./equipment.js";
import { buildCollision, cryptChamberOf, cryptDoors, cryptVariant, regions } from "./regions.js";
import { isEnemyKind } from "./combat.js";
import { nightSpawns } from "./night-watch.js";
import { skills } from "./progression.js";

const point = ([x,y]) => ({x,y});
const mapFor = zone => Object.hasOwn(regions,zone) ? regions[zone] : null;
export const stashSites={village:"village_stash",city:"city_stash"};
// Items left on the ground: a limit per map so a careless session cannot bury a district.
export const pileLimit=24, pilePrefix="pile:";
export const isPile=id=>typeof id==="string" && id.startsWith(pilePrefix);
// 2: colisão traçada sobre as pinturas (máscara em docs/arte/novos-mapas/colisao).
// 3: pátios, margens e ruas abertos; entulho da ruína e carroça no lugar desenhado.
// 4: Vadronia redesenhada, compacta e na escala dos personagens.
export const mapEdition=4;
const retracedVillage=3;
const redrawnCity=4;
const previousOutdoorSizes={village:[1280,720],city:[1024,680]};
const record=value=>!!value && typeof value==="object" && !Array.isArray(value);
const validBody=body=>record(body) && [body.x,body.y,body.r].every(Number.isFinite) && body.r>0;
function validTechnique(attack) {
  return record(attack) && ["lane","circle","rune"].includes(attack.shape) && typeof attack.name==="string" &&
    [attack.time,attack.duration,attack.dx,attack.dy,attack.range,attack.halfWidth,attack.damage,attack.recovery,attack.phase].every(Number.isFinite) &&
    attack.time>=0 && attack.time<=attack.duration && attack.duration>0 && attack.range>0 &&
    attack.halfWidth>=0 && attack.damage>0 && attack.recovery>=0 &&
    (attack.shape!=="rune" || [attack.x,attack.y].every(Number.isFinite) &&
      Number.isSafeInteger(attack.remaining) && attack.remaining>=0);
}
const statIds=["vit","str","dex","int","vig"];

export function validateJourney(s) {
  if (!s || !mapFor(s.zone) || !Number.isFinite(s.seconds) || s.seconds<0 || !validBody(s.player) || !record(s.campaign))
    throw new Error("Jornada inválida");
  for (const key of ["x","y","hp","maxHp","stamina","elapsed","guard","dodge","invulnerable"])
    if (!Number.isFinite(s.player[key])) throw new Error("Estado do personagem inválido");
  if (s.player.hp<0 || s.player.hp>s.player.maxHp || s.player.stamina<0 || !["down","left","up","right"].includes(s.player.facing) || !["sword","bow"].includes(s.player.weapon))
    throw new Error("Atributos inválidos");
  for (const id of ["coins","xp"])
    if (!Number.isSafeInteger(s.campaign[id]) || s.campaign[id]<0) throw new Error("Progresso inválido");
  for (const key of ["quests","flags","talked","kills","bag"])
    if (!s.campaign[key] || typeof s.campaign[key]!=="object" || Array.isArray(s.campaign[key])) throw new Error("Campanha inválida");
  for (const value of Object.values(s.campaign.bag))
    if (!Number.isSafeInteger(value) || value<0) throw new Error("Quantidade inválida");
  const attributes=s.campaign.attributes;
  if (attributes!==undefined && (!record(attributes) ||
      statIds.some(id=>!Number.isInteger(attributes[id]) || attributes[id]<5 || attributes[id]>25)))
    throw new Error("Atributos de progressão inválidos");
  if (s.campaign.civic!=null && (!record(s.campaign.civic) ||
      s.campaign.civic.injuries!=null && !record(s.campaign.civic.injuries)))
    throw new Error("Estado da comunidade inválido");
  if (s.campaign.skills !== undefined) {
    const {active,ranks}=s.campaign.skills??{};
    if (!ranks || typeof ranks!=="object" || Array.isArray(ranks) || !Object.hasOwn(skills,active) || !skills[active].cost ||
        active!=="pulse" && !ranks[active]) throw new Error("Habilidades inválidas");
    for (const [id,n] of Object.entries(ranks))
      if (!Object.hasOwn(skills,id) || !Number.isInteger(n) || n<1 || n>skills[id].max)
        throw new Error("Graduação inválida");
  }
  // Brunna's refinements (0.10.52): item id → steps taken, within the piece's limit.
  if (s.campaign.upgrades !== undefined && (!record(s.campaign.upgrades) ||
      Object.entries(s.campaign.upgrades).some(([id,n])=>!Number.isInteger(n) || n<1 || n>refineMax(itemFor(id)))))
    throw new Error("Aprimoramentos inválidos");
  if (s.campaign.stashes !== undefined) {
    const storage=s.campaign.stashes;
    if (!storage || typeof storage!=="object" || Array.isArray(storage)) throw new Error("Baús inválidos");
    for (const [zone,bag] of Object.entries(storage)) {
      if (!Object.hasOwn(stashSites,zone) || !bag || typeof bag!=="object" || Array.isArray(bag) ||
          Object.values(bag).some(n=>!Number.isSafeInteger(n) || n<0)) throw new Error("Conteúdo de baú inválido");
    }
  }
  if (s.encounters !== undefined) {
    if (!s.encounters || typeof s.encounters!=="object" || Array.isArray(s.encounters))
      throw new Error("Memória de áreas inválida");
    for (const [zone,area] of Object.entries(s.encounters)) {
      if (!["village","crypt"].includes(zone) || !area?.living || typeof area.living!=="object" || Array.isArray(area.living) ||
          !["number","string"].includes(typeof area.scope)) throw new Error("Área salva inválida");
      for (const enemy of Object.values(area.living))
        if (!enemy || ![enemy.x,enemy.y,enemy.hp].every(Number.isFinite) || enemy.hp<=0)
          throw new Error("Encontro salvo inválido");
    }
  }
  const beltState=s.campaign.belt;
  if (beltState!==undefined && (!Array.isArray(beltState) || beltState.length!==beltSize ||
      beltState.some(id=>id!==null && !beltable(itemFor(id))) ||
      new Set(beltState.filter(Boolean)).size!==beltState.filter(Boolean).length)) throw new Error("Cinto inválido");
  if (s.ground!==undefined) {
    if (!record(s.ground)) throw new Error("Itens no chão inválidos");
    for (const [zone,piles] of Object.entries(s.ground)) {
      if (!mapFor(zone) || !Array.isArray(piles) || piles.length>pileLimit) throw new Error("Itens no chão inválidos");
      for (const pile of piles)
        if (!record(pile) || !isPile(pile.key) || !droppable(itemFor(pile.id)) || !Number.isSafeInteger(pile.count) || pile.count<=0 ||
            ![pile.x,pile.y].every(Number.isFinite) || pile.risk!==undefined && (!Number.isSafeInteger(pile.risk) || pile.risk<0 || pile.risk>pile.count))
          throw new Error("Item no chão inválido");
    }
  }
  const riskLoot=s.campaign.expedition?.riskLoot;
  if (riskLoot!==undefined && (!riskLoot || typeof riskLoot!=="object" || Array.isArray(riskLoot) ||
      Object.values(riskLoot).some(n=>!Number.isSafeInteger(n) || n<0))) throw new Error("Espólio inválido");
  if (!record(s.equipped) || !record(s.cleared) || !Array.isArray(s.enemies) ||
      !record(s.residents) || s.harvested!==undefined && !record(s.harvested))
    throw new Error("Conteúdo do save inválido");
  for (const actor of Object.values(s.residents))
    if (!validBody(actor)) throw new Error("Morador inválido");
  for (const enemy of s.enemies)
    if (!validBody(enemy) || typeof enemy.id!=="string" || !isEnemyKind(enemy.kind) ||
        ![enemy.hp,enemy.maxHp,enemy.spawnX,enemy.spawnY,enemy.windup,enemy.recovery].every(Number.isFinite) ||
        enemy.technique!=null && !validTechnique(enemy.technique))
      throw new Error("Inimigo inválido");
  if (s.projectiles!=null && (!Array.isArray(s.projectiles) || s.projectiles.some(shot=>
    !record(shot) || ![shot.x,shot.y,shot.vx,shot.vy,shot.life,shot.damage].every(Number.isFinite))))
    throw new Error("Projétil inválido");
  // A closed door or revised wall may occupy the exact coordinates of an older save.
  const previousSize=s.mapEdition===undefined?previousOutdoorSizes[s.zone]:null;
  const [width,height]=previousSize??regions[s.zone].size;
  if (Math.abs(s.player.x)>width/2 || Math.abs(s.player.y)>height/2)
    throw new Error("Posição do save fora da região");
}

// Returns a validated, migrated copy of a stored journey; the argument is never changed.
// relocated: the player was moved to the spawn because the old map no longer matches.
// following: Konrad escorts the player and must stand beside them.
export function readJourney(state) {
  const {zone,seconds,player,campaign,equipped,cleared,harvested={},encounters={},enemies,residents,projectiles=null,ground={}}=structuredClone(state);
  const copy={zone,seconds,player,campaign,equipped,cleared,harvested,encounters,enemies,residents,projectiles:projectiles??[],ground};
  validateJourney({...copy,mapEdition:state.mapEdition});
  if (!campaign.singleDaggers) {
    // Older journeys stored each pair as one item. Preserve both blades and the loadout.
    for (const bag of [campaign.bag,...Object.values(campaign.stashes??{}),campaign.expedition?.entry??{}]) {
      for (const id of Object.keys(bag)) if (isDagger(itemFor(id))) bag[id]*=2;
    }
    if (isDagger(itemFor(equipped.main)) && campaign.bag[equipped.main]>=2) equipped.secondary=equipped.main;
    if (player.swing?.mode==="daggers") player.swing=null;
    campaign.singleDaggers=true;
  }
  if (!offHandFits(equipped,itemFor(equipped.secondary))) delete equipped.secondary;
  if (campaign.flags.guardian) {
    // Older versions treated the one-time fragment as a tradeable material.
    for (const stash of Object.values(campaign.stashes??{})) {
      if (!stash.ancient_shard) continue;
      campaign.bag.ancient_shard=(campaign.bag.ancient_shard??0)+stash.ancient_shard;
      delete stash.ancient_shard;
    }
    campaign.bag.ancient_shard ||= 1;
  }
  player.bowCharge=null;
  player.guard=0;
  // 0.10.96: the crypt became separate chambers. An expedition from before keeps its plan,
  // seed and victories; its creatures wake again at their new posts, and a hero saved inside
  // goes on from the chamber of the next encounter.
  let cryptArrival=null;
  const expedition=campaign.expedition;
  if (expedition && (expedition.layoutVersion??1)<3) {
    expedition.layoutVersion=3;
    delete copy.encounters.crypt;
    if (zone==="crypt") cryptArrival=cryptResume(copy.cleared,expedition);
  }
  if (zone==="crypt" && !cryptArrival && cryptChamberOf(player.x,player.y)<0) cryptArrival=cryptResume(copy.cleared,expedition);
  if (cryptArrival) {
    Object.assign(player,point(cryptArrival),{swing:null,dodge:0,guard:0});
    copy.enemies=[];copy.projectiles=[];
  }
  const chamber=zone==="crypt"?Math.max(0,cryptChamberOf(player.x,player.y)):0;
  const collision=buildCollision(zone,copy.cleared,campaign.expedition?.seed??null,chamber);
  // Saves from before the escort update may be missing Konrad in destination maps.
  const flags=copy.campaign.flags;
  const following=flags.konradDuty==="follow" && flags.konradHp!==0;
  const oldExterior=state.mapEdition===undefined && !!districts[zone];
  const edition=state.mapEdition??0;
  const oldVillage=edition<retracedVillage;
  // The old Vadronia coordinates point to other streets in the new painting.
  const oldCity=edition<redrawnCity;
  const relocated=oldExterior || oldCity && zone==="city";
  if (oldCity && copy.ground.city) for (const pile of copy.ground.city) Object.assign(pile,point(regions.city.spawn));
  if (relocated || collision.blocked(copy.player.x,copy.player.y,7)) {
    Object.assign(copy.player,point(regions[copy.zone].spawn),{swing:null,dodge:0,guard:0});
  }
  if (oldVillage) {
    const villageRoster=[...regions.village.enemies,...nightSpawns];
    const starts=new Map(villageRoster.map(([id,,x,y])=>[id,{x,y}]));
    for (const [id,enemy] of Object.entries(encounters.village?.living??{}))
      if (starts.has(id)) Object.assign(enemy,starts.get(id));
    if (zone==="village") for (const enemy of enemies) {
      const position=starts.get(enemy.id);
      if (position) Object.assign(enemy,position,{spawnX:position.x,spawnY:position.y,marchKey:null,lastSeen:null,windup:0});
    }
  }
  const post=flags.konradPost;
  if (post && (post.zone==="village" && oldVillage || post.zone==="city" && oldCity))
    Object.assign(post,point(regions[post.zone].spawn));
  if (oldExterior) copy.projectiles=[];
  if (following && !copy.residents.konrad) {
    copy.residents.konrad={x:copy.player.x,y:copy.player.y,r:6,inside:false,frame:0,activity:"acompanhando"};
  }
  return {journey:copy,collision,relocated,following,cryptArrival};
}

// Where a hero saved in the old single-room crypt goes on: the chamber of the next encounter.
function cryptResume(cleared,expedition) {
  const variant=cryptVariant(expedition?.seed??null);
  const chamber=cleared["crypt-captain"]?4:cleared["crypt-sentry"]?3:0;
  const door=cryptDoors(chamber,variant).find(d=>d.side==="south");
  return [(door.span[0]+door.span[1])/2,door.at-30];
}
