import { clearSegment } from "./routes.js";
import { districts, villageAt } from "./data/districts.js";
import { bondAction, bondOptions, bondView } from "./bonds.js";
import { SaveSlots, MemoryStorage } from "../engine/save.js";
import { ambushCleared, campaignLetters, chapters, chapterFourCast, createCampaign, nicasiaVisitsVillage, getChapterJournal, interactCampaign, recordCampaignEvent, shardAtReliquary, trackableStatuses } from "./campaign.js";
import { curfewHour, dayAt, dayLength, hourAt, hoursLater, isNight, nearSunrise, periodAt, secondsAt, skyAt } from "./clock.js";
import { belt, beltable, lockedStock, stockUnlocked, beltSize, buyerAccepts, catalog, droppable, compare, equip, bonuses, sellValue, equippedCopies, expeditionLoot, isDagger, itemFor, offHandFits, targetSlot, weight } from "./equipment.js";
import { ambushSpawns, buildCollision, cryptEnemies, cryptLayout, cryptMasonry, detectExit, guestResidents, regions, travelOffer } from "./regions.js";
import { createEnemy, createFighter, cryptActor, cryptWake, isEnemyKind, stepCombat } from "./combat.js";
import { faceTowards, residentPlan, stepResident } from "./residents.js";
import { approach, defendWithKonrad, konradCoveringRetreat, konradMaxHp, nightSpawns, patrol } from "./night-watch.js";
import { advanceCivic, civicState, communityAction, communityOptions, communityView, elsbethRounds, finishVillageNight, recordCivicKill, recordDiscovery, recordHouseSupport, recordNightDefense, recordNightPresence, villageChatter } from "./community.js";
import { advanceSocial, personName, socialAction, socialGreeting, socialOptions, socialPrice, socialView } from "./social.js";
import { activeSkill, attributeInfo, bowDrawTime, canTrain, combatStats, rank, skills } from "./progression.js";
import { Laboratory } from "./laboratory.js";
import { houseFollowup, houses } from "./houses.js";
import { journeyObjective } from "./objectives.js";
import { settleUrgentRequest } from "./community.js";
import { itemIcon } from "./item-art.js";

const iconFor=id=>{const item=id && itemFor(id);return item?itemIcon(item):null;};

const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const point = ([x,y]) => ({x,y});
const ceremonyNicasia={home:villageAt(315,574),work:villageAt(680,521),meet:villageAt(690,523),job:"aguardando na praça",
  stops:[[...villageAt(668,510),"conversando com quem chegou para os votos"],
    [...villageAt(675,508),"conferindo o espaço perto do poço"]]};
const fieldNicasia={home:villageAt(315,574),work:villageAt(689,221),
  meet:villageAt(706,217),rainMeet:villageAt(696,210),shelter:villageAt(696,210),
  job:"conferindo as marcas da cheia",offset:8,
  stops:[[...villageAt(717,212),"comparando no mapa as marcas deixadas no barranco"],
    [...villageAt(735,199),"verificando a cabeceira da ponte"]]};
const settledNicasia={...fieldNicasia,meet:villageAt(736,521),rainMeet:villageAt(300,592),errands:[
  {from:13,to:14.5,point:villageAt(245,572),activity:"recebendo os relatos de quem chegou pela estrada"}
]};
const stashSites={village:"village_stash",city:"city_stash"};
const beltInterval=.9, noticeTime=3.5;
// Items left on the ground: one pile per item within a step, a limit per map so a careless
// session cannot bury a district, and a reach that matches the other interactions.
const pileLimit=24, pileMerge=18, pilePrefix="pile:";
const isPile=id=>typeof id==="string" && id.startsWith(pilePrefix);
// 2: colisão traçada sobre as pinturas (máscara em docs/arte/novos-mapas/colisao).
// 3: pátios, margens e ruas abertos; entulho da ruína e carroça no lugar desenhado.
// 4: Vadronia redesenhada, compacta e na escala dos personagens.
const mapEdition=4;
const retracedVillage=3;
const redrawnCity=4;
const previousOutdoorSizes={village:[1280,720],city:[1024,680]};
const mapFor = zone => Object.hasOwn(regions,zone) ? regions[zone] : null;
const collisionFor=(zone,cleared,expedition)=>buildCollision(zone,cleared,expedition?.seed??null,expedition?.layoutVersion??1);
const cryptSites={
  crypt_inscription:"Inscrições da cripta",crypt_chest:"Baú da Sentinela",crypt_altar:"Altar de descanso",
  crypt_reliquary:"Relicário do Guardião",crypt_branch:"Baú do desvio"
};
const siteNames={
  ...cryptSites,
  old_stone:"Pedra Marcada",crossing:"Travessia",village_stash:"Baú da jornada",city_stash:"Baú da jornada",
  village_crate:"Reserva da estalagem",supply_crate:"Caixote da praça",forge_tools:"Ferramentas da forja",
  market_crate:"Sacos de farinha",market_manifest:"Comprovante da feira",
  wait_morning:"Esperar até de manhã",wedding:"Praça da vila",herb_north:"Ervas da margem",
  herb_south:"Ervas da horta",herb_east:"Ervas da estrada"
};
function encounterScope(zone,day,expedition) {
  if (zone==="village") return day;
  if (zone==="crypt") return `${expedition?.number??0}:${expedition?.seed??0}`;
  return null;
}
const atRisk=item=>item && !item.unique && ["material","consumable"].includes(item.type);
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
const cryptStages=[
  ["crypt-sentry","Sentinela dos Glifos","Derrote a Sentinela dos Glifos para abrir o primeiro portão."],
  ["crypt-captain","Colosso de Basalto","O Colosso de Basalto guarda a passagem para o altar."],
  ["crypt-guardian","Guardião Sem Nome","O Guardião Sem Nome protege o relicário e a saída ao norte."]
];

function validate(s) {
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

// The skill on R as the HUD shows it: its initial and how far the interval has run.
function hudSkill(s) {
  const skill=activeSkill(s), left=s.player.skillCooldown??0;
  return {id:skill.id,name:skill.name,cost:skill.cost,ready:left>0?1-left/skill.cooldown:1};
}

export class Session {
  constructor({ slot="jornada-1", storage=new MemoryStorage() }={}) {
    this.saves=new SaveSlots(storage,validate);
    this.saves.key(slot);
    if (slot==="laboratorio-marco") throw new Error("O marco não é uma jornada");
    this.slot=slot;
    this.lab=new Laboratory(this);
    this.seconds=secondsAt(8);
    this.campaign=createCampaign();
    this.equipped={main:"rusty_sword",secondary:"round_shield"};
    this.cleared={};
    this.harvested={};
    this.encounters={};
    this.ground={};
    this.player=createFighter(...regions.village.spawn);
    this.notices=[];
    this.seenBag=null;
    this.place("village");
    advanceCivic(this);
  }
  get hour() { return hourAt(this.seconds); }
  get outdoors() {return this.zone==="village" || this.zone==="city";}
  get weather() {return skyAt(this.seconds);}
  get localWeather() {return this.outdoors?this.weather:null;}
  get environment() {
    const hour=this.hour;
    return {day:dayAt(this.seconds),hour,period:periodAt(hour),night:isNight(hour),
      outdoors:this.outdoors,weather:this.localWeather};
  }
  get level() {return 1+Math.floor(this.campaign.xp/100);}
  get attributes() {return this.campaign.attributes??={vit:5,str:5,dex:5,int:5,vig:5};}
  get points() {return Math.max(0,(this.level-1)*2-Object.values(this.attributes).reduce((n,v)=>n+v-5,0));}
  maxStamina() {return 90+2*this.attributes.vig+(this.stats().stamina??0);}
  stats() {return bonuses(this.equipped,this.player.weapon);}
  get carriedWeight() {return weight(this.campaign.bag);}
  get capacity() {
    return Math.round((28+(this.attributes.str-5)*2+(this.attributes.vig-5)*.75)*100)/100;
  }
  get skillPoints() {
    const spent=Object.values(this.campaign.skills?.ranks??{}).reduce((n,k)=>n+k,0);
    return Math.max(0,this.level-1-spent+(this.campaign.skills?.ranks?.pulse?1:0));
  }
  trainSkill(id) {
    if (!canTrain(this,id)) return false;
    const record=this.campaign.skills??={active:"pulse",ranks:{}};
    record.ranks[id]=rank(this.campaign,id)+1;
    return true;
  }
  bindSkill(id) {
    if (!Object.hasOwn(skills,id) || !skills[id].cost || !rank(this.campaign,id)) return false;
    (this.campaign.skills??={active:"pulse",ranks:{}}).active=id;
    return true;
  }
  resetBuild() {
    delete this.campaign.attributes;
    delete this.campaign.skills;
    this.updateStats();
    this.player.skillWard=0;
    this.player.skillFollow=0;
  }
  skillView() {
    return {points:this.skillPoints,active:activeSkill(this).id,cooldown:this.player.skillCooldown??0,
      list:Object.entries(skills).map(([id,skill])=>({id,...skill,rank:rank(this.campaign,id),canTrain:canTrain(this,id)}))};
  }
  improveAttribute(id) {
    if (!Object.hasOwn(attributeInfo,id) || !this.points || this.attributes[id]>=25) return false;
    this.attributes[id]++;this.updateStats();return true;
  }
  trackQuest(id) {
    const q=chapters.map((_,i)=>this.journal(i+1)).flatMap(j=>j.missions).find(m=>m.id===id);
    if (!q || !trackableStatuses.includes(q.status)) return false;
    this.campaign.trackedQuest=id;return true;
  }
  selectTitle(id) {
    const t=civicState(this);
    if (id!=="" && !Object.hasOwn(t.titles,id)) return false;
    t.title=t.title===id?"":id;return true;
  }
  journal(number) { return getChapterJournal(this.campaign,number); }

  interactionName(id) {
    if (isPile(id)) {
      const pile=this.pile(id);
      return pile?itemFor(pile.id).name+(pile.count>1?` ×${pile.count}`:""):null;
    }
    return id==="old_stone"?"Examinar pedra marcada":id&&(personName(id)??houses[id]?.envoy??siteNames[id]);
  }

  sceneProgress() {
    if (this.zone==="village") {
      const stone=point(regions.village.sites.old_stone);
      return {
        harvested:Object.keys(this.harvested).filter(id=>this.harvested[id]),
        bridgeWork:this.campaign.flags.work??null,bridgeSurveyed:this.campaign.quests.inspect==="done",
        ceremony:!!this.campaign.flags.betrothed,
        markedStone:this.campaign.quests.oldstone==="active" && !this.campaign.flags.old_stone &&
          distance(this.player,stone)<=112 && clearSegment(this.collision,this.player,stone,1)
      };
    }
    if (this.zone==="crypt") {
      const expedition=this.campaign.expedition;
      const layout=cryptLayout(expedition?.seed??null,expedition?.layoutVersion??1);
      return {
        masonry:cryptMasonry(layout),
        gates:layout.gates.map(([id,span])=>({span,open:!!this.cleared[id]})),
        guardianDefeated:!!this.cleared["crypt-guardian"],opened:{...expedition?.opened}
      };
    }
    if (this.zone==="hall") return {archiveOpen:this.campaign.quests.audience==="done"};
    return {};
  }

  // Read the active scene without rebuilding inventory or the chapter journal.
  worldView() {
    const p=this.player,swing=p.swing;
    const main=p.weapon==="bow"?"bow":itemFor(this.equipped.main)?.family??null;
    const offHand=itemFor(this.equipped.secondary);
    const off=main!=="bow" && offHandFits(this.equipped,offHand)?offHand.family??offHand.type:null;
    const id=this.nearestInteraction();
    const interaction=this.interactionName(id);
    return {
      zone:this.zone,environment:{...this.environment,seconds:this.seconds},
      interaction,interactionAction:this.residents[id]?"Falar com "+interaction:
        id?.startsWith("herb_")?"Colher folha-prata":isPile(id)?"Recolher "+interaction:interaction,
      objective:journeyObjective(this),letter:campaignLetters(this.campaign).find(letter=>letter.unread)??null,
      progress:this.sceneProgress(),
      player:{x:p.x,y:p.y,facing:p.facing,animation:p.animation,frame:p.frame,
        hp:p.hp,maxHp:p.maxHp,stamina:p.stamina,maxStamina:this.maxStamina(),weapon:p.weapon,
        level:this.level,xp:this.campaign.xp%100/100,skill:hudSkill(this),
        main,off,bowCharge:p.bowCharge,
        mainIcon:iconFor(p.weapon==="bow"?this.equipped.bow:this.equipped.main),
        offIcon:off?iconFor(this.equipped.secondary):null,
        attack:swing?{mode:swing.mode,action:swing.action,hand:swing.hand,time:swing.time,reach:swing.reach,
          cone:swing.cone,aim:{...swing.aim}}:null},
      residents:Object.entries(this.residents).filter(([,a])=>!a.inside)
        .map(([id,a])=>({id,x:a.x,y:a.y,facing:a.facing,frame:a.frame,activity:a.activity,covered:!!a.covered})),
      enemies:this.enemies.filter(e=>e.hp>0).map(e=>({id:e.id,kind:e.kind,x:e.x,y:e.y,
        sprite:this.zone==="crypt"?cryptActor(e).sprite:e.kind,facing:e.facing,frame:e.frame,
        hp:e.hp,maxHp:e.maxHp,windup:e.windup,fading:!!e.fading,technique:e.technique?{...e.technique}:null})),
      projectiles:this.projectiles.map(shot=>({...shot})),
      belt:this.beltSlots().map((id,i)=>({id,key:i+1,count:id?this.campaign.bag[id]??0:0,
        ready:p.beltCooldown>0?1-p.beltCooldown/beltInterval:1})),
      ground:this.piles().map(pile=>({key:pile.key,id:pile.id,count:pile.count,x:pile.x,y:pile.y,near:id===pile.key})),
      notices:this.notices.filter(n=>this.seconds-n.at<noticeTime)
        .map(n=>({text:n.text,tone:n.tone,age:this.seconds-n.at,life:noticeTime}))
    };
  }

  view() {
    const region=regions[this.zone];
    const chapter=this.journal();
    const tasks=socialView(this,chapter.fame);
    const guard=this.residents.konrad;
    const guardHp=this.campaign.flags.konradHp??konradMaxHp;
    const expedition=this.zone==="crypt" ? this.cryptView() : null;
    const fieldGoal=this.zone==="village" && chapter.missions.some(m=>m.id==="field_review" && m.status==="em andamento");
    const envoysToHear=this.zone==="hall" && this.campaign.quests.confidence==="done" && this.campaign.quests.council!=="done"
      ? new Set(chapter.houses?.filter(house=>!house.heard).map(house=>house.id)) : new Set();
    const targets=[];
    for (const [id,[x,y]] of Object.entries(region.sites)) {
      if (!this.siteVisible(id)) continue;
      const name=id===stashSites[this.zone] ? "Baú da jornada" : cryptSites[id];
      targets.push({id,x,y,near:this.canReach({x,y}),
        ...(name?{name}:{}),
        ...(id==="crossing" ? {work:this.campaign.flags.work??null} : {}),
        objective:id==="wedding" && this.campaign.flags.betrothed || tasks.jobs.some(j=>j.target===id && j.status!=="done")});
    }
    for (const [id,actor] of Object.entries(this.residents)) {
      if (!actor.inside) targets.push({id,name:personName(id)??houses[id]?.envoy??id,x:actor.x,y:actor.y,near:this.canReach(actor),activity:actor.activity,covered:!!actor.covered,objective:id==="nicasia" && fieldGoal || envoysToHear.has(id) || tasks.jobs.some(j=>j.target===id && j.status!=="done")});
    }
    const bag=[];
    for (const [id,count] of Object.entries(this.campaign.bag)) {
      if (count>0 && Object.hasOwn(catalog.items,id)) bag.push({id,count,item:catalog.items[id],comparison:compare(this.equipped,id)});
    }
    return structuredClone({
      zone:this.zone,hour:this.hour,weather:this.weather,expedition,day:dayAt(this.seconds),environment:this.environment,
      character:{hp:this.player.hp,maxHp:this.player.maxHp,stamina:this.player.stamina,maxStamina:this.maxStamina(),level:this.level,
        bowDraw:this.player.bowCharge==null?null:this.player.bowCharge/bowDrawTime,
        xp:this.campaign.xp%100,nextXp:100,attributes:this.attributes,attributeInfo,points:this.points,bonuses:this.stats(),derived:combatStats(this),skills:this.skillView()},
      companion:{
        duty:this.campaign.flags.konradDuty??"post",hp:guardHp,maxHp:konradMaxHp,
        region:this.campaign.flags.konradInjuryZone??this.campaign.flags.konradPost?.zone??(guard?this.zone:"village"),
        present:!!guard && !guard.inside,activity:guard?.activity??(guardHp===0?"ferido":"em outro local")
      },
      status:{raidBreaches:this.campaign.flags.nightBreaches??0,shadowsDefeated:this.campaign.flags.shadowsDefeated??0,
        shadowsDissipating:this.zone==="village" && nearSunrise(this.seconds)},
      bonds:bondView(this.campaign,chapter.fame.village,nicasiaVisitsVillage(this.campaign)),
      targets,bag,weight:this.carriedWeight,capacity:this.capacity,coins:this.campaign.coins,equipped:this.equipped,chapter,community:communityView(this),social:tasks,chatter:villageChatter(this),
      travel:this.pendingTravel ? {allowed:this.pendingTravel.allowed,message:this.pendingTravel.message} : null
    });
  }

  residentDefinitions(zone) {
    const base=this.storyResidents(zone);
    const cast=chapterFourCast(this.campaign);
    if (zone==="hall" && cast.hallAway.length) return Object.fromEntries(Object.entries(base).filter(([id])=>!cast.hallAway.includes(id)));
    if (zone==="city" && cast.city.length) return {...base,...Object.fromEntries(cast.city.map(id=>[id,guestResidents.city[id]]))};
    if (zone==="village" && cast.village.length) {
      const stage=this.campaign.quests.escort==="done"?"stone":"escort";
      return {...base,...Object.fromEntries(cast.village.map(id=>[id,guestResidents.village[stage][id]]))};
    }
    return base;
  }

  // The ambush only exists while the escort is under way and until its three attackers fall.
  ambushHere(zone) {
    const c=this.campaign;
    return zone==="village" && c.quests.escort==="active" && c.flags.escortPlan && !ambushCleared(c)
      ? ambushSpawns.filter(([id])=>!this.cleared[id]) : [];
  }

  storyResidents(zone) {
    const visiting=nicasiaVisitsVillage(this.campaign);
    if (zone==="village" && visiting) {
      const flags=this.campaign.flags;
      const visit=flags.betrothed?ceremonyNicasia:flags.crossingVisitedTogether?settledNicasia:fieldNicasia;
      return {...regions.village.residents,nicasia:visit};
    }
    if (zone==="archives" && visiting) {
      const {nicasia,...other}=regions.archives.residents;
      return other;
    }
    return regions[zone].residents;
  }

  // A resident's day can bend to what happens in the village, such as Elsbeth's morning visit.
  routine(id,definitions) {
    const def=definitions[id];
    return id==="elsbeth" && this.zone==="village"?elsbethRounds(def,civicState(this).injuries,definitions):def;
  }

  initialResident(id,def) {
    const injured=civicState(this).injuries[id];
    if (id==="konrad" && this.zone==="village" && isNight(this.hour) && this.campaign.flags.konradHp!==0) {
      const [x,y,activity]=patrol[Math.floor((this.seconds%dayLength-secondsAt(20))/9)%patrol.length];
      return {x,y,r:6,frame:0,inside:false,activity};
    }
    const plan=residentPlan(def,this.hour,this.seconds,this.localWeather,!!injured);
    return {...point(plan.point),r:6,frame:0,inside:!!plan.inside,covered:!!plan.covered,activity:plan.activity};
  }

  canReach(target) {
    return !!target && !target.inside && distance(this.player,target)<=35 &&
      clearSegment(this.collision,this.player,target,1);
  }

  siteVisible(id) {
    const flags=this.campaign.flags;
    if (id.startsWith("herb_")) return !this.harvested[id];
    return id!=="wedding" || !!flags.betrothed || flags.ending==="casamento";
  }

  // E acts on the target the hero is facing: a target in front counts as up to 14 units closer
  // and one behind as 14 units farther, so a pile at the feet does not steal a conversation ahead.
  nearestInteraction() {
    let nearest=null,best=Infinity;
    const p=this.player, [fx,fy]={down:[0,1],up:[0,-1],left:[-1,0],right:[1,0]}[p.facing]??[0,0];
    const check=(id,target)=>{
      const d=distance(p,target);
      if (!this.canReach(target)) return;
      const facing=d>.5?((target.x-p.x)*fx+(target.y-p.y)*fy)/d:0;
      const score=d-14*facing;
      if (score<best) {nearest=id;best=score;}
    };
    for (const [id,position] of Object.entries(regions[this.zone].sites))
      if (this.siteVisible(id)) check(id,point(position));
    for (const [id,actor] of Object.entries(this.residents)) check(id,actor);
    for (const pile of this.piles()) check(pile.key,pile);
    return nearest;
  }

  rememberEncounters() {
    if (this.activeEncounter==null) return;
    const scope=this.activeEncounter;
    const living={};
    for (const e of this.enemies) {
      if (e.hp<=0 || this.cleared[e.id]) continue;
      living[e.id]={x:e.x,y:e.y,hp:e.hp,techniqueWait:e.techniqueWait,nextRune:e.nextRune};
    }
    this.encounters[this.zone]={scope,living};
  }

  place(zone, arrival=regions[zone]?.spawn) {
    const collision=collisionFor(zone,this.cleared,this.campaign.expedition);
    const p=point(arrival);
    if (collision.blocked(p.x,p.y,this.player.r)) throw new Error("Chegada bloqueada em "+zone);
    this.rememberEncounters();
    this.zone=zone;
    this.collision=collision;
    this.activeEncounter=encounterScope(zone,dayAt(this.seconds),this.campaign.expedition);
    Object.assign(this.player,p,{swing:null,dodge:0,guard:0,invulnerable:0,bowCharge:null});
    this.pendingTravel=null;
    this.projectiles=[];
    const saved=this.encounters[zone];
    delete this.encounters[zone];
    const living=saved?.scope===this.activeEncounter?saved.living:{};
    const nightHere=zone==="village" && isNight(this.hour);
    const extra=nightHere?nightSpawns.filter(([id])=>!nearSunrise(this.seconds) || living[id]):[];
    const roster=zone==="crypt"?cryptEnemies(this.campaign.expedition):[...regions[zone].enemies,...extra,...this.ambushHere(zone)];
    const might=zone==="crypt"?cryptWake(this.campaign.expedition?.number):1;
    this.enemies=roster.filter(([id])=>!this.cleared[id]).map(def=>{
      const e=createEnemy(def,might),old=living[e.id];
      if (old) {
        const location=collision.blocked(old.x,old.y,e.r)?{x:e.x,y:e.y}:{x:old.x,y:old.y};
        Object.assign(e,old,location);
      }
      if (e.kind==="shadow" && nearSunrise(this.seconds)) e.fading=true;
      return e;
    });
    const definitions=this.residentDefinitions(zone);
    this.residents=Object.fromEntries(Object.keys(definitions)
      .map(id=>[id,this.initialResident(id,this.routine(id,definitions))]));
    this.sky=this.localWeather;
    const guardFlags=this.campaign.flags;
    const post=guardFlags.konradPost;
    let guardPosition;
    if (guardFlags.konradDuty==="follow" && guardFlags.konradHp!==0) {
      const beside={x:p.x-18,y:p.y};
      guardPosition=collision.blocked(beside.x,beside.y,6) ? p : beside;
    } else if (guardFlags.konradDuty==="wait" && post?.zone===zone) {
      guardPosition=post;
    }
    if (guardPosition) {
      this.residents.konrad={x:guardPosition.x,y:guardPosition.y,r:6,frame:0,inside:false,activity:guardFlags.konradDuty==="wait"?"de vigia":"acompanhando"};
    } else if (this.residents.konrad && guardFlags.konradDuty==="wait" && post) {
      delete this.residents.konrad;
    }
  }

  step(dt=1/60,input={}) {
    if (!Number.isFinite(input.x ?? 0) || !Number.isFinite(input.y ?? 0)) throw new RangeError("Movimento inválido");
    if (!Number.isFinite(dt) || dt<=0 || dt>0.05) throw new RangeError("Passo de simulação inválido");
    if (this.pendingTravel?.allowed) return;
    this.noticeGains();
    this.noticeLoad();
    const before={ x:this.player.x,y:this.player.y };
    const day=dayAt(this.seconds);
    this.seconds+=dt;
    const dawn=dayAt(this.seconds)!==day;
    if (dawn) {
      this.resetVillageEncounters();
      if (this.zone==="village") {
        this.activeEncounter=dayAt(this.seconds);
        for (const def of regions.village.enemies)
          if (!this.enemies.some(e=>e.id===def[0] && e.hp>0)) this.enemies.push(createEnemy(def));
        this.enemies=this.enemies.filter(e=>e.hp>0 && e.kind!=="shadow");
      }
    }
    if (dawn || Math.floor(this.seconds*4)!==Math.floor((this.seconds-dt)*4)) {
      advanceSocial(this);advanceCivic(this);this.updateStats();
    }
    const hour=this.hour,night=isNight(hour),weather=this.localWeather;
    if (weather!==this.sky) {
      if (weather && this.sky) {
        const place=this.zone==="village"?"Grünwald":"Vadronia";
        this.notify({chuva:`A chuva começa a cair sobre ${place}.`,névoa:`Uma névoa baixa cobre ${place}.`,limpo:`O tempo abre sobre ${place}.`}[weather]);
      }
      this.sky=weather;
    }
    if (this.zone==="village" && night) {
      if (!nearSunrise(this.seconds)) recordNightPresence(this,dt);
      if (nearSunrise(this.seconds)) {
        for (const enemy of this.enemies) if (enemy.kind==="shadow") {
          enemy.fading=true;
          enemy.windup=0;
        }
      } else for (const def of nightSpawns) {
        const id=def[0];
        if (!this.cleared[id] && !this.enemies.some(e=>e.id===id)) this.enemies.push(createEnemy(def));
      }
    }
    this.player.beltCooldown=Math.max(0,(this.player.beltCooldown??0)-dt);
    if (Number.isInteger(input.belt) && input.belt>=0) this.quickUse(input.belt);
    stepCombat(this,dt,input);
    if (!this.player.hp) { this.rescue(); return; }
    const definitions=this.residentDefinitions(this.zone);
    const injuries=civicState(this).injuries;
    const shadows=this.zone==="village" && night?this.enemies.filter(e=>e.kind==="shadow" && e.hp>0 && !e.fading):[];
    for (const [id,actor] of Object.entries(this.residents)) {
      const def=this.routine(id,definitions);
      if (id==="konrad") {
        this.moveKonrad(actor,def,dt,night);
      } else if (def) {
        const injured=!!injuries[id];
        const fleeing=!actor.inside && !injured && shadows.some(shadow=>
          distance(actor,shadow)<=60 && clearSegment(this.collision,actor,shadow,1));
        stepResident(actor,def,this.collision,this.seconds,hour,dt,weather,injured,fleeing);
      } else if (id==="nicasia") {
        if (night) {
          const home=this.zone==="archives"?regions.archives.residents.nicasia:fieldNicasia;
          stepResident(actor,home,this.collision,this.seconds,hour,dt,weather);
          continue;
        }
        actor.inside=false;
        const leavingArchive=this.zone==="archives";
        const exit=leavingArchive?{x:0,y:172}:point(villageAt(76,573));
        actor.activity=leavingArchive?"a caminho de Grünwald":"voltando ao Arquivo";
        approach(actor,exit,this.collision,dt,72);
        if (distance(actor,exit)<=3) delete this.residents.nicasia;
      }
    }
    const exchange=villageChatter(this,true);
    const speaker=exchange && this.residents[exchange.speaker];
    if (speaker && speaker.activity==="na reunião") {
      const listener=this.residents[exchange.listener];
      if (listener && !listener.inside && distance(listener,speaker)<115) {
        faceTowards(speaker,listener);
        faceTowards(listener,speaker);
        speaker.activity="conversando na praça";
      }
    }
    const exit=detectExit(this.zone,before,this.player);
    if (exit) {
      // A dodge that slides over a passage only stops at its edge. Asking to travel
      // would pause a fight, such as the Sentinel's next to the crypt entrance.
      const offer=this.player.dodge>0?null:travelOffer(exit,this.campaign,this.cleared);
      this.pendingTravel=offer;
      // A declined or locked crossing leaves the player on the approach.
      this.player[exit.axis]=exit.at-14*exit.direction;
    }
  }

  moveKonrad(guard,definition,dt,night) {
    const flags=this.campaign.flags;
    const duty=flags.konradDuty??"post";
    if (flags.konradHp===0) {
      guard.inside=true;
      guard.activity="ferido";
      return;
    }
    guard.inside=false;
    const rune=this.zone==="crypt" && this.enemies.find(e=>e.hp>0 && e.technique?.shape==="rune" &&
      distance(guard,e.technique)<=e.technique.range+guard.r)?.technique;
    if (rune) {
      const away=distance(guard,rune)>1?Math.atan2(guard.y-rune.y,guard.x-rune.x):0;
      const radius=rune.range+guard.r+14;
      const safe=[0,Math.PI/2,-Math.PI/2,Math.PI].map(turn=>({
        x:rune.x+Math.cos(away+turn)*radius,y:rune.y+Math.sin(away+turn)*radius
      })).find(p=>!this.collision.blocked(p.x,p.y,guard.r));
      if (safe) {
        guard.activity="afastando-se da runa";
        approach(guard,safe,this.collision,dt,158);
        return;
      }
    }
    if (defendWithKonrad(this,guard,dt,duty,night)) return;
    if (duty==="wait") {
      guard.activity="de vigia";
      guard.frame=0;
      return;
    }
    if (duty==="follow") {
      const offset=this.player.x>=guard.x?-22:22;
      const goal={x:this.player.x+offset,y:this.player.y+9};
      guard.activity=konradCoveringRetreat(this)?"cobrindo seu recuo":"acompanhando";
      if (distance(guard,this.player)>29 && !this.collision.blocked(goal.x,goal.y,6)) {
        approach(guard,goal,this.collision,dt,166);
      } else guard.frame=0;
      return;
    }
    if (night) {
      const [x,y,activity]=patrol[Math.floor((this.seconds%dayLength-secondsAt(20))/9)%patrol.length];
      approach(guard,{x,y},this.collision,dt,74);
      guard.activity=distance(guard,{x,y})<=4?activity:"na ronda";
    } else if (definition) {
      stepResident(guard,definition,this.collision,this.seconds,this.hour,dt,this.localWeather);
    }
  }

  respondToTravel(accept) {
    const offer=this.pendingTravel;
    this.pendingTravel=null;
    if (!accept || !offer?.allowed) return false;
    if (offer.hours) this.skipTo(hoursLater(this.seconds,offer.hours));
    if (offer.id==="crypt_portal") this.beginExpedition();
    this.place(offer.to,offer.arrival);
    if (this.campaign.expedition && ["crypt_exit","crypt_retreat"].includes(offer.id)) {
      this.secureCryptLoot(this.campaign.expedition);
      if (offer.id==="crypt_exit") {
        this.campaign.expedition.finished=true;
        delete this.encounters.crypt;
      }
    }
    advanceSocial(this);
    advanceCivic(this);
    return true;
  }

  interact(id,choice) {
    if (isPile(id)) return this.pickUp(id);
    if (!Object.hasOwn(regions[this.zone].sites,id) && !Object.hasOwn(this.residents,id)) return null;
    const actor=this.residents[id];
    const where=actor ?? point(regions[this.zone].sites[id]);
    if (!this.canReach(where)) return null;
    if (id==="wait_morning") return this.waitForMorning(choice);
    if (id===stashSites[this.zone]) return {text:"Este baú guarda o equipamento desta jornada.",choices:[],stash:true};
    if (id==="konrad" && choice==="treat_guard") {
      const hp=this.campaign.flags.konradHp??konradMaxHp;
      if (hp===0 || hp>=konradMaxHp || !(this.campaign.bag.red_tonic>0))
        return {text:"O tônico só ajuda Konrad se ele estiver ferido, mas ainda de pé, e se você tiver um Tônico Rubro.",choices:[]};
      this.consumeItem("red_tonic");
      this.campaign.flags.konradHp=Math.min(konradMaxHp,hp+24);
      this.campaign.flags.konradTreated=true;
      return {text:"Konrad aceita o tônico e para um instante antes de erguer o escudo de novo.",choices:[]};
    }
    if (id==="wedding" && this.campaign.flags.betrothed && (this.hour<6 || this.hour>=20))
      return {text:"A praça já se esvaziou. A cerimônia acontece durante o dia, quando a vila pode se reunir.",choices:[]};
    if (id==="nicasia" && !this.residentDefinitions(this.zone).nicasia)
      return {text:this.zone==="archives"
        ?"Nicasia ajusta a bolsa. «Vou a Grünwald conferir a margem. Encontre-me junto ao ancoradouro.»"
        :"Nicasia recolhe a régua. «Vou levar as anotações ao Arquivo. Podemos rever o que você encontrou lá.»",choices:[]};
    if (id==="nicasia" && this.zone==="village" && choice==="see_crossing"
      && distance(where,point(fieldNicasia.work))>82)
      return {text:"Nicasia prefere conversar na margem. Procure-a junto ao ancoradouro durante o dia.",choices:[]};
    if (id==="crypt_inscription") {
      return {text:"Ninguém sabe ler os sinais gravados. Ao lado deles, alguém que voltou daqui riscou avisos a carvão: «Saia da linha quando o Colosso firmar os braços no chão. Se a pedra tremer, afaste-se do Guardião. Se um círculo acender sob seus pés, saia dele e espere o segundo sinal.»",choices:[]};
    }
    if (id==="crypt_reliquary" && this.zone==="crypt" && this.cleared["crypt-guardian"]) {
      const shard=shardAtReliquary(this.campaign,choice);
      if (shard && choice!=="claim") {
        if (choice==="shard") return shard;
        const chest=this.cryptObject(id,choice);
        return {text:chest.text+" "+shard.text,choices:[...chest.choices,...shard.choices]};
      }
    }
    if (id.startsWith("crypt_") && this.zone==="crypt") return this.cryptObject(id,choice);
    if (id==="crossing" && this.campaign.quests.inspect==="done" && this.campaign.flags.work==="abrigo") {
      if (choice==="rest") {
        this.player.stamina=this.maxStamina();
        return {text:"Você recuperou o fôlego no abrigo da travessia.",choices:[]};
      }
      return {text:"O banco do abrigo está seco e fora do vento.",choices:[{id:"rest",label:"Descansar"}]};
    }
    if (id.startsWith("herb_")) {
      if (this.harvested[id]) return {text:"O canteiro já foi colhido.",choices:[]};
      this.harvested[id]=true;
      recordCampaignEvent(this.campaign,"silverleaf");
      return {text:"Folha-prata recolhida.",choices:[]};
    }
    if (id==="old_stone") recordDiscovery(this,"oldstone");
    advanceSocial(this);
    const pledgeNews=actor?houseFollowup(this.campaign,id):null;
    const result=actor && choice==="topics"?{text:"O que gostaria de conversar?",choices:[]}:
      choice==="house_followup" && pledgeNews?{text:pledgeNews,choices:[]}:
      bondAction(this.campaign,id,choice) ?? socialAction(this,id,choice) ?? this.service(id,choice) ?? communityAction(this,id,choice) ?? interactCampaign(this.campaign,id,choice,this.zone);
    if (result.housePledge) recordHouseSupport(this,result.housePledge);
    if (actor) {
      faceTowards(actor,this.player);
      result.context??=socialGreeting(this,id,actor);
      const primary=result.choices;
      const privateDecision=id==="nicasia" && primary.some(o=>o.id==="casamento");
      const secondary=[...bondOptions(this.campaign,id),...this.serviceOptions(id),...socialOptions(this,id),...communityOptions(this,id)];
      if (pledgeNews) secondary.unshift({id:"house_followup",label:"Como chegou o apoio do salão?"});
      if (id==="konrad" && this.campaign.flags.konradHp>0 && this.campaign.flags.konradHp<konradMaxHp && this.campaign.bag.red_tonic>0)
        secondary.unshift({id:"treat_guard",label:"Oferecer um Tônico Rubro a Konrad"});
      let choices;
      if (privateDecision) choices=primary;
      else if (choice==="topics") choices=secondary;
      else choices=[...primary,...(secondary.length?[{id:"topics",label:"Outros assuntos"}]:[])];
      if (choice==="topics") result.text="O que gostaria de conversar?";
      const personalQuests={konrad:"road",brunna:"forge",elsbeth:"herbs",otto:"voices",gerda:"oldstone"};
      if (Object.hasOwn(personalQuests,id) && this.campaign.quests[personalQuests[id]]==="done" && !choices.some(c=>c.id==="chat"))
        choices.push({id:"chat",label:"Conversar"});
      result.choices=choices.filter((o,i,a)=>a.findIndex(p=>p.id===o.id)===i);
    }
    advanceSocial(this);
    advanceCivic(this);
    if (id==="konrad" && choice==="wait" && this.campaign.flags.konradDuty==="wait")
      this.campaign.flags.konradPost={x:where.x,y:where.y,zone:this.zone};
    if (id==="konrad" && choice==="post" && this.campaign.flags.konradDuty==="post") {
      delete this.campaign.flags.konradPost;
      if (this.zone!=="village") delete this.residents.konrad;
    }
    this.updateStats();
    return result;
  }

  skipTo(seconds) {
    const dawn=dayAt(seconds)>dayAt(this.seconds);
    this.seconds=seconds;
    if (dawn) {
      this.resetVillageEncounters();
      settleUrgentRequest(this);
    }
  }

  waitForMorning(choice) {
    if (this.hour>=7 && this.hour<curfewHour)
      return {text:"Os moradores já estão em atividade.",choices:[]};
    if (choice!=="wait")
      return {text:"Você pode se abrigar aqui e esperar os moradores começarem o trabalho.",choices:[{id:"wait",label:"Aguardar até as 7h"}]};
    const day=dayAt(this.seconds)-1;
    this.skipTo((day+Number(isNight(this.hour)))*dayLength+secondsAt(7));
    this.place(this.zone,[this.player.x,this.player.y]);
    advanceSocial(this);
    advanceCivic(this);
    return {text:"Agora são sete da manhã.",choices:[]};
  }

  resetVillageEncounters() {
    finishVillageNight(this);
    this.harvested={};
    delete this.encounters.village;
    for (const [id] of regions.village.enemies) delete this.cleared[id];
    for (const [id] of nightSpawns) delete this.cleared[id];
    if (this.campaign.flags.konradHp===0) delete civicState(this).injuries.konrad;
    delete this.campaign.flags.konradHp;
    delete this.campaign.flags.konradInjuryZone;
    delete this.campaign.flags.raidReachedSquare;
  }

  defeated(enemy,source="player") {
    if (this.cleared[enemy.id]) return;
    this.cleared[enemy.id]=true;
    if (enemy.id.startsWith("ambush-")) this.campaign.flags.ambushDefeated=(this.campaign.flags.ambushDefeated??0)+1;
    const type=["veteran","archer"].includes(enemy.kind)?"bandit":enemy.kind;
    recordCivicKill(this,enemy.kind);
    if (regions[this.zone].gates?.some(([id])=>id===enemy.id))
      this.collision=collisionFor(this.zone,this.cleared,this.campaign.expedition);
    if (enemy.kind==="shadow") {
      if (source==="player") {
        this.campaign.xp+=12;
        this.campaign.flags.shadowsDefeated=(this.campaign.flags.shadowsDefeated??0)+1;
        if (this.zone==="village" && isNight(this.hour)) recordNightDefense(this);
      }
    } else if (["captain","sentry","hound","husk","rune_shard","rune_wisp"].includes(enemy.kind)) {
      const minor=enemy.kind.startsWith("rune_") && enemy.id!=="crypt-branch";
      this.campaign.coins+=minor?2:enemy.kind==="captain"?20:9;
      this.campaign.xp+=minor?5:enemy.kind==="captain"?35:16;
    } else recordCampaignEvent(this.campaign,type);
    this.updateStats();
  }

  secureCryptLoot(expedition) {
    expedition.riskLoot={};
    for (const pile of this.piles("crypt")) delete pile.risk;
  }

  loseCryptLoot(expedition) {
    const unpairedByItem=new Map();
    for (const [id,count] of Object.entries(this.campaign.bag)) {
      if (!atRisk(itemFor(id))) continue;
      const entry=expedition.entry ? expedition.entry[id]??0 : count;
      const acquired=expedition.riskLoot ? expedition.riskLoot[id]??0 : Math.max(0,count-entry);
      const atRiskCount=Math.min(count,acquired);
      this.campaign.bag[id]-=Math.floor(atRiskCount/2);
      unpairedByItem.set(id,atRiskCount%2);
    }
    const piles=this.piles("crypt");
    // Carry the odd unit forward so splitting loot never changes the loss per item.
    for (const pile of piles) {
      if (!pile.risk || !atRisk(itemFor(pile.id))) continue;
      const atRiskCount=pile.risk+(unpairedByItem.get(pile.id)??0);
      pile.count-=Math.floor(atRiskCount/2);
      unpairedByItem.set(pile.id,atRiskCount%2);
    }
    const remaining=piles.filter(pile=>pile.count>0);
    if (remaining.length) this.ground.crypt=remaining;
    else delete this.ground.crypt;
    this.secureCryptLoot(expedition);
  }

  rescue() {
    const coins=this.campaign.coins;
    const crypt=this.zone==="crypt";
    // Falling in the village costs a tenth of the purse, 10 crowns at least, so it never undercuts Elsbeth.
    this.campaign.coins=Math.max(0,coins-(crypt?Math.floor(coins*.2):Math.max(10,Math.floor(coins*.1))));
    this.campaign.xp-=Math.min(this.campaign.xp%100,crypt?10:8);
    const expedition=this.campaign.expedition;
    if (crypt && expedition) this.loseCryptLoot(expedition);
    this.updateStats();
    this.player.hp=this.player.maxHp; this.player.stamina=this.maxStamina();
    this.place("village");
    if (crypt) delete this.encounters.crypt;
  }

  equip(id,slot=targetSlot(this.equipped,itemFor(id))) {
    const ok=equip(this.campaign.bag,this.equipped,id,slot);
    if (ok) {this.player.bowCharge=null;this.updateStats();}
    return ok;
  }

  updateStats() {
    const stats=this.stats();
    this.player.maxHp=100+2*this.attributes.vit+(stats.hp??0)+6*(this.level-1);
    this.player.stamina=Math.min(this.player.stamina,this.maxStamina());
    this.player.hp=Math.min(this.player.hp,this.player.maxHp);
  }

  beginExpedition() {
    const previous=this.campaign.expedition;
    if (!previous || previous.finished) {
      const number=(previous?.number??0)+1;
      let seed=1000+37*number+this.level;
      if (previous?.layoutVersion===2 && cryptLayout(seed).variant===cryptLayout(previous.seed).variant) seed++;
      this.campaign.expedition={number,seed,layoutVersion:2,encounterVersion:2,opened:{},riskLoot:{},finished:false};
      // A new expedition draws a new crypt; whatever was left on the old floor stays behind.
      delete this.ground.crypt;
      if (previous?.finished) {
        for (const [id] of cryptEnemies(this.campaign.expedition)) delete this.cleared[id];
      }
    }
    const state=this.campaign.expedition;
    state.variant=cryptLayout(state.seed,state.layoutVersion??1).variant;
    this.campaign.expedition.entry={...this.campaign.bag};
  }

  cryptView() {
    const state=this.campaign.expedition;
    const layout=cryptLayout(state?.seed??null,state?.layoutVersion??1);
    const stages=cryptStages.map(([id,name,objective])=>({id,name,objective,cleared:!!this.cleared[id]}));
    return {...state,variant:layout.variant,name:layout.name,stages,
      objective:stages.find(stage=>!stage.cleared)?.objective??"O relicário e a saída ao norte estão livres.",
      actors:this.enemies.filter(e=>e.hp>0).map(e=>({id:e.id,x:e.x,y:e.y,hp:e.hp,maxHp:e.maxHp,...cryptActor(e)})),
      danger:this.enemies.filter(e=>e.hp>0 && e.technique).map(e=>({id:e.id,x:e.x,y:e.y,...e.technique}))};
  }

  cryptObject(id,choice) {
    const state=this.campaign.expedition??={number:1,seed:1038,opened:{},finished:false,entry:{...this.campaign.bag}};
    const gate={crypt_chest:"crypt-sentry",crypt_altar:"crypt-captain",crypt_reliquary:"crypt-guardian",crypt_branch:"crypt-branch"}[id];
    if (!this.cleared[gate]) return {text:"O encontro nesta sala ainda está ativo.",choices:[]};
    if (state.opened[id]) return {text:"Já usado nesta expedição.",choices:[]};
    const altar=id==="crypt_altar";
    if (choice!=="claim") return {text:altar?"Um altar oferece um breve descanso.":"Você encontrou um baú nas ruínas.",choices:[{id:"claim",label:altar?"Descansar":"Abrir baú"}]};
    state.opened[id]=true;
    if (altar) {
      this.player.hp=Math.min(this.player.maxHp,this.player.hp+Math.ceil(this.player.maxHp*.35));
      this.player.stamina=this.maxStamina();
      return {text:"O altar recuperou parte da sua vida e todo o fôlego.",choices:[]};
    }
    const owned={...this.campaign.bag};
    for (const stash of Object.values(this.campaign.stashes??{}))
      for (const [id,count] of Object.entries(stash)) owned[id]=(owned[id]??0)+count;
    const item=expeditionLoot(owned,state.seed,id,this.level);
    this.campaign.bag[item]=(this.campaign.bag[item]??0)+1;
    if (atRisk(itemFor(item))) {
      const risk=state.riskLoot??={};
      risk[item]=(risk[item]??0)+1;
    }
    return {text:`Você encontrou ${catalog.items[item].name}.`,choices:[]};
  }

  unequip(slot) {
    if (!Object.hasOwn(this.equipped,slot)) return false;
    delete this.equipped[slot];
    if (slot==="bow") this.player.weapon="sword";
    if (slot==="main") {
      if (isDagger(itemFor(this.equipped.secondary))) this.equipped.main=this.equipped.secondary;
      delete this.equipped.secondary;
    }
    this.player.bowCharge=null;
    this.updateStats();
    return true;
  }

  stock(shop) {
    const unlocked=lockedStock.filter(entry=>entry.shop===shop && stockUnlocked(entry,this.campaign)).map(entry=>entry.id);
    return [...(Object.hasOwn(catalog.shops,shop)?catalog.shops[shop]:[]),...unlocked];
  }

  price(id,shop="brunna") {
    const supply=civicState(this).metrics.supplies;
    const reputation=socialPrice(this,shop);
    const factor=supply<34?1.12:supply>=82?.94:1;
    return Math.max(1,Math.round(catalog.items[id].price*reputation*factor));
  }

  // Elsbeth charges for the wounds she closes: 1 crown for every 4 missing hit points, 12 at least.
  treatmentPrice() {
    return Math.max(12,Math.ceil((this.player.maxHp-this.player.hp)/4));
  }

  serviceOptions(id) {
    const actions={mathilde:[["shop","Ver mercadorias da feira"]],brunna:[["shop","Ver mercadorias"]],otto:[["shop","Ver mercadorias"],["rest","Descansar por 8 coroas"],["pelts","Vender peles por 7 coroas cada"]],elsbeth:[["treatment",`Tratamento por ${this.treatmentPrice()} coroas`]]};
    return (actions[id]??[]).map(([id,label])=>({id,label}));
  }

  service(id,choice) {
    const p=this.player, bag=this.campaign.bag;
    if (choice==="shop" && this.stock(id).length) return {text:"Mercadorias disponíveis.",choices:[],shop:id};
    if (id==="elsbeth" && choice==="treatment") {
      const price=this.treatmentPrice();
      if (this.campaign.coins<price || p.hp>=p.maxHp) return {text:`O tratamento requer um ferimento e ${price} coroas.`,choices:[]};
      this.campaign.coins-=price;p.hp=p.maxHp;
      return {text:"Elsbeth tratou seus ferimentos.",choices:[]};
    }
    if (id==="otto" && choice==="pelts") {
      const count=bag.wolf_pelt??0;
      if (!count) return {text:"Você ainda não tem peles para vender.",choices:[]};
      bag.wolf_pelt=0;
      this.campaign.coins+=count*sellValue(itemFor("wolf_pelt"));
      this.acknowledgeBag();
      return {text:`Otto comprou ${count} peles.`,choices:[]};
    }
    if (id==="otto" && choice==="rest") {
      if (this.campaign.coins<8) return {text:"O descanso custa 8 coroas.",choices:[]};
      this.campaign.coins-=8;
      this.skipTo(hoursLater(this.seconds,7));
      p.hp=p.maxHp;p.stamina=this.maxStamina();
      this.place(this.zone,[p.x,p.y]);
      return {text:"Você descansou sete horas na estalagem.",choices:[]};
    }
    return null;
  }

  sell(id,shop) {
    const seller=this.residents[shop], item=Object.hasOwn(catalog.items,id)?catalog.items[id]:null;
    const count=this.campaign.bag[id]??0;
    if (!this.canReach(seller) || !buyerAccepts(shop,item) || !count) return false;
    if (count<=equippedCopies(this.equipped,id)) return false;
    this.campaign.bag[id]--;
    this.campaign.coins+=sellValue(item);
    this.acknowledgeBag();
    return true;
  }

  buy(id, shop) {
    const seller=this.residents[shop];
    if (!this.canReach(seller)) return false;
    if (!this.stock(shop).includes(id)) return false;
    const item=catalog.items[id], cost=this.price(id,shop);
    const held=(this.campaign.bag[id]??0)+Object.values(this.campaign.stashes??{}).reduce((n,bag)=>n+(bag[id]??0),0);
    if (this.campaign.coins<cost || item.unique && held) return false;
    this.campaign.coins-=cost;
    this.campaign.bag[id]=(this.campaign.bag[id]??0)+1;
    this.acknowledgeBag();
    return true;
  }

  availableStash() {
    const key=stashSites[this.zone];
    const coords=key && regions[this.zone].sites[key];
    if (!coords || !this.canReach(point(coords))) return null;
    const storage=this.campaign.stashes??={};
    return storage[this.zone]??={};
  }

  transfer(id,count,toStash) {
    const stash=this.availableStash();
    const item=itemFor(id);
    if (!stash || !item || item.type==="quest" || !Number.isSafeInteger(count) || count<=0) return false;
    const bag=this.campaign.bag;
    const from=toStash?bag:stash, to=toStash?stash:bag;
    const reserved=toStash?equippedCopies(this.equipped,id):0;
    if ((from[id]??0)-reserved<count) return false;
    from[id]-=count;
    to[id]=(to[id]??0)+count;
    this.acknowledgeBag();
    return true;
  }

  // Why a consumable cannot be used now, in words for the panels and the HUD. Null when it can.
  useProblem(id) {
    const item=itemFor(id), effect=item?.effect, p=this.player;
    if (!effect) return "Este item não pode ser usado.";
    if (!(this.campaign.bag[id]>0)) return `Você não tem ${item.name}.`;
    const hurt=effect.heal && p.hp<p.maxHp, tired=effect.stamina && p.stamina<this.maxStamina();
    if (hurt || tired) return null;
    if (effect.heal && effect.stamina) return "Vida e fôlego já estão cheios.";
    return effect.heal?"Sua vida já está cheia.":"Seu fôlego já está cheio.";
  }

  use(id) {
    if (this.useProblem(id)) return false;
    const effect=itemFor(id).effect, p=this.player;
    const hp=p.hp, stamina=p.stamina;
    const heal=effect.heal && p.hp<p.maxHp ? effect.heal+combatStats(this).tonicBonus : 0;
    const energy=effect.stamina && p.stamina<this.maxStamina() ? effect.stamina : 0;
    this.consumeItem(id);
    p.hp=Math.min(p.maxHp,p.hp+heal);
    p.stamina=Math.min(this.maxStamina(),p.stamina+energy);
    this.lastEffect={hp:Math.round(p.hp-hp),stamina:Math.round(p.stamina-stamina)};
    return true;
  }

  // Keys 1 to 3 drink from the belt without pausing. A short interval stops a whole stack
  // from being emptied in one fight, and dodging or swinging keeps the hands busy.
  quickUse(index) {
    if (!Number.isInteger(index) || index<0 || index>=beltSize) return false;
    const id=this.beltSlots()[index], item=itemFor(id), p=this.player;
    if ((p.beltCooldown??0)>0 || p.dodge || p.swing) return false;
    if (!item) {this.notify(`O espaço ${index+1} do cinto está vazio.`,"warn");return false;}
    const problem=this.useProblem(id);
    if (problem) {this.notify(problem,"warn");return false;}
    this.use(id);
    p.beltCooldown=beltInterval;
    p.bowCharge=null;
    p.guard=0;
    const {hp,stamina}=this.lastEffect;
    this.notify([hp&&`+${hp} PV`,stamina&&`+${stamina} de fôlego`].filter(Boolean).join(" · ")+" · "+item.name,"use");
    return true;
  }

  // The belt holds a shortcut to a consumable, not the item itself.
  beltSlots() {return [...(this.campaign.belt??belt)];}
  setBelt(index,id) {
    if (!Number.isInteger(index) || index<0 || index>=beltSize) return false;
    if (id!==null && !beltable(itemFor(id))) return false;
    const slots=this.beltSlots();
    const before=slots.indexOf(id);
    if (id!==null && before===index) return true;
    // Moving a tonic to an occupied space swaps the two, like the action bars of Flare and Luanti.
    if (id!==null && before>=0) slots[before]=slots[index];
    slots[index]=id;
    this.campaign.belt=slots;
    return true;
  }

  piles(zone=this.zone) {return this.ground[zone]??[];}
  pile(key) {return this.piles().find(pile=>pile.key===key)??null;}
  // How many copies can leave the bag: worn pieces stay on the body.
  freeCount(id) {return Math.max(0,(this.campaign.bag[id]??0)-equippedCopies(this.equipped,id));}
  dropProblem(id,count=1) {
    const item=itemFor(id);
    if (!item || !(this.campaign.bag[id]>0)) return "Você não tem este item.";
    if (!droppable(item)) return item.type==="quest"?"Itens de missão ficam com você.":"Uma peça única não se deixa para trás.";
    if (!Number.isSafeInteger(count) || count<=0) return "Escolha quantas unidades largar.";
    if (this.freeCount(id)<count) return this.freeCount(id)?`Só ${this.freeCount(id)} estão livres na mochila.`:"Desequipe a peça antes de largá-la.";
    if (this.pendingTravel?.allowed) return "Termine a travessia antes de largar itens.";
    if (this.piles().length>=pileLimit && !this.dropLanding(id).pile) return "Já há itens demais no chão por aqui.";
    return null;
  }
  dropLanding(id) {
    const p=this.player;
    const ahead={down:[0,17],up:[0,-14],left:[-15,0],right:[15,0]}[p.facing]??[0,0];
    let spot={x:p.x+ahead[0],y:p.y+ahead[1]};
    if (this.collision.blocked(spot.x,spot.y,4) || !clearSegment(this.collision,p,spot,1)) spot={x:p.x,y:p.y};
    const pile=this.piles().find(other=>other.id===id && distance(other,spot)<=pileMerge && this.canReach(other));
    return {spot,pile};
  }
  // The pile lands a short step in front of the player, or at the feet against a wall.
  // It stays on this map in the save until picked up.
  drop(id,count=1) {
    if (this.dropProblem(id,count)) return null;
    let {spot,pile}=this.dropLanding(id);
    const piles=this.ground[this.zone]??=[];
    if (!pile) {
      pile={key:`${pilePrefix}${id}:${Math.round(this.seconds*1000)}:${piles.length}`,id,count:0,x:Math.round(spot.x),y:Math.round(spot.y)};
      piles.push(pile);
    }
    pile.count+=count;
    this.campaign.bag[id]-=count;
    if (!this.campaign.bag[id]) delete this.campaign.bag[id];
    // Crypt finds left on the floor keep their risk, so a rescue cannot be dodged by dropping them.
    const risk=this.zone==="crypt"?this.campaign.expedition?.riskLoot:null;
    if (risk?.[id]>0) {
      const moved=Math.min(risk[id],count);
      risk[id]-=moved;
      pile.risk=(pile.risk??0)+moved;
    }
    this.seenBag=null;
    return {...pile};
  }
  pickUp(key) {
    const piles=this.ground[this.zone]??[], at=piles.findIndex(pile=>pile.key===key), pile=piles[at];
    if (!pile || !this.canReach(pile)) return null;
    piles.splice(at,1);
    if (!piles.length) delete this.ground[this.zone];
    this.campaign.bag[pile.id]=(this.campaign.bag[pile.id]??0)+pile.count;
    if (pile.risk && this.zone==="crypt" && this.campaign.expedition) {
      const risk=this.campaign.expedition.riskLoot??={};
      risk[pile.id]=(risk[pile.id]??0)+pile.risk;
    }
    const item=itemFor(pile.id);
    return {text:`Você recolheu ${pile.count>1?pile.count+" × ":""}${item.name}.`,choices:[],pickedUp:{id:pile.id,count:pile.count}};
  }

  notify(text,tone="info") {
    this.notices.push({text,tone,at:this.seconds});
    if (this.notices.length>4) this.notices.shift();
  }

  // Items and coins that arrive during play, in a dialogue or from a chest are announced on
  // the HUD. Trades and the stash reset the reference, because the player made those changes.
  noticeGains() {
    const before=this.seenBag;
    this.acknowledgeBag();
    if (!before) return;
    for (const [id,count] of Object.entries(this.seenBag)) {
      const gain=count-(before[id]??0);
      if (gain<=0) continue;
      if (id==="$coins") this.notify(`+${gain} coroas`,"coins");
      else if (itemFor(id)) this.notify(`+${gain} ${itemFor(id).name}`,"item");
    }
  }
  acknowledgeBag() {this.seenBag={...this.campaign.bag,$coins:this.campaign.coins};}
  // Crossing the weight limit slows the hero, so the HUD says so at that moment, also after a
  // purchase or a pickup, like the burdened messages of NetHack. Loading a save stays quiet.
  noticeLoad() {
    const heavy=this.carriedWeight>this.capacity, before=this.seenHeavy;
    this.seenHeavy=heavy;
    if (before===undefined || before===heavy) return;
    const kg=n=>n.toLocaleString("pt-BR",{maximumFractionDigits:2});
    const load=`${kg(this.carriedWeight)} de ${kg(this.capacity)} kg`;
    if (heavy) this.notify(`Sobrecarga · ${load} · mais lento e cansa mais`,"warn");
    else this.notify(`Carga normal de novo · ${load}`,"info");
  }

  consumeItem(id) {
    this.campaign.bag[id]--;
    const risk=this.zone==="crypt"?this.campaign.expedition?.riskLoot:null;
    if (risk?.[id]>0) risk[id]--;
  }

  snapshot() {
    return structuredClone({
      mapEdition,
      zone:this.zone,seconds:this.seconds,player:this.player,campaign:this.campaign,
      equipped:this.equipped,cleared:this.cleared,harvested:this.harvested,encounters:this.encounters,enemies:this.enemies,residents:this.residents,projectiles:this.projectiles,
      ground:this.ground
    });
  }
  restore(state) {
    const {zone,seconds,player,campaign,equipped,cleared,harvested={},encounters={},enemies,residents,projectiles=null,ground={}}=structuredClone(state);
    const copy={zone,seconds,player,campaign,equipped,cleared,harvested,encounters,enemies,residents,projectiles:projectiles??[],ground};
    validate({...copy,mapEdition:state.mapEdition});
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
    const collision=collisionFor(copy.zone,copy.cleared,copy.campaign.expedition);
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
    // Apply migrations and derived stats to the candidate before replacing the live journey.
    const restored=Object.assign(Object.create(Session.prototype),copy,{
      collision,pendingTravel:null,activeEncounter:encounterScope(zone,dayAt(seconds),campaign.expedition)
    });
    settleUrgentRequest(restored);
    if (zone==="hall")
      for (const id of Object.keys(houses)) residents[id]??=restored.initialResident(id,regions.hall.residents[id]);
    const definitions=restored.residentDefinitions(zone);
    if (definitions.nicasia && !residents.nicasia)
      residents.nicasia=restored.initialResident("nicasia",definitions.nicasia);
    // Chapter 4 guests come and go with the story; a save follows where they are now.
    for (const id of ["leif","elara","julian"]) {
      if (definitions[id] && !residents[id]) residents[id]=restored.initialResident(id,definitions[id]);
      if (!definitions[id]) delete residents[id];
    }
    const injuries=civicState(restored).injuries;
    for (const [id,actor] of Object.entries(residents)) {
      const def=definitions[id];
      if (relocated && id==="konrad" && following) {
        Object.assign(actor,{x:player.x,y:player.y,inside:false,marchKey:null});
        continue;
      }
      if (relocated && id==="konrad" && flags.konradDuty==="wait" && flags.konradPost?.zone===zone) {
        Object.assign(actor,{x:flags.konradPost.x,y:flags.konradPost.y,inside:false,marchKey:null});
        continue;
      }
      if (!def || !relocated && !collision.blocked(actor.x,actor.y,actor.r) &&
          (!actor.inside || !isNight(restored.hour) && !injuries[id])) continue;
      // A household entrance can move without making a resident reappear during the night.
      const position=restored.initialResident(id,def);
      Object.assign(actor,position,{routeKey:null});
    }
    restored.updateStats();
    Object.assign(this,restored);
  }
  save() { this.saves.save(this.slot,this.snapshot()); }
  load() {
    const state=this.saves.load(this.slot);
    if (!state) return false;
    this.restore(state);
    this.notices=[];
    this.seenBag=null;
    this.seenHeavy=undefined;
    return true;
  }
}
