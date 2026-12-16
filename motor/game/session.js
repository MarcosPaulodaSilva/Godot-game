import { clearSegment } from "./routes.js";
import { villageAt } from "./data/districts.js";
import { bondAction, bondOptions, bondView } from "./bonds.js";
import { SaveSlots, MemoryStorage } from "../engine/save.js";
import { ambushCleared, campaignLetters, chapters, chapterFourCast, createCampaign, nicasiaVisitsVillage, getChapterJournal, interactCampaign, recordCampaignEvent, shardAtReliquary, shardCalling, trackableStatuses } from "./campaign.js";
import { clockLabel, curfewHour, dayAt, dayLength, hourAt, hoursLater, isNight, nearSunrise, periodAt, secondsAt, skyAt } from "./clock.js";
import { belt, beltable, lockedStock, stockUnlocked, beltSize, buyerAccepts, catalog, droppable, compare, equip, bonuses, sellValue, equippedCopies, expeditionLoot, isDagger, itemFor, offHandFits, targetSlot, vitalBonuses, weight, refinable, refineCost, refineLevel, refineMax, refineStep, refineTrait } from "./equipment.js";
import { crossingArt, fixturePoints, isSeat, waitingPlaces, ambushSpawns, buildCollision, cryptChamberOf, cryptDoors, cryptEnemies, cryptLayout, cryptMasonry, cryptVariant, detectExit, exitsHere, guestResidents, nextPassage, regionNames, regions, travelOffer } from "./regions.js";
import { cryptChambers, cryptStages } from "./data/crypt-chambers.js";
import { counterTime, ambushMight, createEnemy, roadMight, createFighter, cryptActor, cryptWake, poiseOf, stepCombat } from "./combat.js";
import { faceTowards, residentPlan, stepResident } from "./residents.js";
import { approach, defendWithKonrad, konradCoveringRetreat, konradMaxHp, nightSpawns, patrol } from "./night-watch.js";
import { advanceCivic, civicState, communityAction, communityOptions, communityView, elsbethRounds, openWorks, finishVillageNight, recordCivicKill, recordDiscovery, recordHouseSupport, recordNightDefense, recordNightPresence, villageChatter } from "./community.js";
import { advanceSocial, personName, socialAction, socialGreeting, socialOptions, socialPrice, socialView } from "./social.js";
import { activeSkill, attributeInfo, bowDrawTime, canTrain, combatStats, levelInfo, rank, skills } from "./progression.js";
import { Laboratory } from "./laboratory.js";
import { isPile, mapEdition, pileLimit, pilePrefix, readJourney, stashSites, validateJourney } from "./journey-format.js";
import { houseFollowup, houses } from "./houses.js";
import { benchTask, atMarkedStone, hudGuidance, stoneMeeting } from "./objectives.js";
import { settleUrgentRequest } from "./community.js";
import { itemIcon } from "./item-art.js";
import { SceneBook, isDoor, isScenePile, protectedPoints, sceneDoors, sceneEnemies, scenePileKey, sceneSize, sceneSolids, workshopZone } from "./scenes.js";

const iconFor=id=>{const item=id && itemFor(id);return item?itemIcon(item):null;};

const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const point = ([x,y]) => ({x,y});
const treatyGuests=["leif","elara","julian"];
const fieldNicasia={home:villageAt(315,574),work:villageAt(689,221),
  meet:villageAt(706,217),rainMeet:villageAt(696,210),shelter:villageAt(696,210),
  job:"conferindo as marcas da cheia",offset:8,
  stops:[[...villageAt(717,212),"comparando no mapa as marcas deixadas no barranco"],
    [...villageAt(735,199),"verificando a cabeceira da ponte"]]};
const settledNicasia={...fieldNicasia,meet:villageAt(736,521),rainMeet:villageAt(300,592),errands:[
  {from:13,to:14.5,point:villageAt(245,572),activity:"recebendo os relatos de quem chegou pela estrada"}
]};
const beltInterval=.9, beltQueue=.45, noticeTime=3.5, purseHint=150;
// Piles closer than this merge into one when an item is dropped.
const pileMerge=18;
const mapFor = zone => Object.hasOwn(regions,zone) ? regions[zone] : null;
// In the crypt the collision is the chamber around `at` (the hero's position or arrival).
const chamberAround=at=>Math.max(0,cryptChamberOf(at?.x??0,at?.y??0));
const collisionFor=(zone,cleared,expedition,at)=>buildCollision(zone,cleared,expedition?.seed??null,zone==="crypt"?chamberAround(at):0);
const cryptGuards={crypt_chest:"crypt-sentry",crypt_altar:"crypt-captain",crypt_reliquary:"crypt-guardian",crypt_branch:"crypt-branch"};
const cryptSites={
  crypt_inscription:"Inscrições da cripta",crypt_chest:"Baú da Sentinela",crypt_altar:"Altar de descanso",
  crypt_reliquary:"Relicário do Guardião",crypt_branch:"Baú do desvio"
};
const siteNames={
  ...cryptSites,
  old_stone:"Pedra Marcada",crossing:"Travessia",village_stash:"Baú da jornada",city_stash:"Baú da jornada",
  village_crate:"Reserva da estalagem",supply_crate:"Caixa de provisões",forge_tools:"Tenazes de Henning",
  market_crate:"Reserva dos carregadores",market_manifest:"Comprovante da feira",
  wedding:"Praça da vila",herb_north:"Ervas da margem",
  herb_south:"Ervas da horta",herb_east:"Ervas da estrada"
};
function encounterScope(zone,day,expedition) {
  if (zone==="village") return day;
  if (zone==="crypt") return `${expedition?.number??0}:${expedition?.seed??0}`;
  return null;
}
const atRisk=item=>item && !item.unique && ["material","consumable"].includes(item.type);
// The skill on R as the HUD shows it: its initial and how far the interval has run.
function hudSkill(s) {
  const skill=activeSkill(s), left=s.player.skillCooldown??0;
  return {id:skill.id,name:skill.name,cost:skill.cost,remaining:left,ready:left>0?1-left/skill.cooldown:1};
}

export class Session {
  constructor({ slot="jornada-1", storage=new MemoryStorage(), scenes=new SceneBook(storage) }={}) {
    this.saves=new SaveSlots(storage,validateJourney);
    // Cenários do editor (scenes.js): camadas sobre Grünwald e Vadronia e o lugar da Oficina.
    this.scenery=scenes;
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
    this.feedback=[];
    this.seenBag=null;
    this.place("village");
    advanceCivic(this);
  }
  get hour() { return hourAt(this.seconds); }
  get outdoors() {return this.zone==="village" || this.zone==="city" || this.zone===workshopZone;}
  get weather() {return skyAt(this.seconds);}
  get localWeather() {return this.outdoors?this.weather:null;}
  get environment() {
    const hour=this.hour;
    return {day:dayAt(this.seconds),hour,period:periodAt(hour),night:isNight(hour),
      outdoors:this.outdoors,weather:this.localWeather};
  }
  get level() {return levelInfo(this.campaign.xp).level;}
  get attributes() {return this.campaign.attributes??={vit:5,str:5,dex:5,int:5,vig:5};}
  get points() {return this.pointsAt(this.level);}
  pointsAt(level) {return Math.max(0,(level-1)*2-Object.values(this.attributes).reduce((n,v)=>n+v-5,0));}
  maxStamina() {return 90+2*this.attributes.vig+vitalBonuses(this.equipped,this.campaign.upgrades).stamina;}
  stats() {return bonuses(this.equipped,this.player.weapon,"main",this.campaign.upgrades);}
  get carriedWeight() {return weight(this.campaign.bag);}
  get capacity() {
    return Math.round((28+(this.attributes.str-5)*2+(this.attributes.vig-5)*.75)*100)/100;
  }
  get skillPoints() {return this.skillPointsAt(this.level);}
  skillPointsAt(level) {
    const spent=Object.values(this.campaign.skills?.ranks??{}).reduce((n,k)=>n+k,0);
    return Math.max(0,level-1-spent+(this.campaign.skills?.ranks?.pulse?1:0));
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

  interactionName(id,piles) {
    if (isSeat(id)) return waitingPlaces[this.zone]?.name;
    if (isPile(id)) {
      const pile=this.pile(id,piles);
      return pile?itemFor(pile.id).name+(pile.count>1?` ×${pile.count}`:""):null;
    }
    if (isDoor(id)) return this.doorName(id);
    return id==="old_stone"?"Examinar pedra marcada":id&&(personName(id)??houses[id]?.envoy??siteNames[id]);
  }

  sceneProgress() {
    if (this.zone==="village") {
      const stone=point(regions.village.sites.old_stone);
      return {
        harvested:Object.keys(this.harvested).filter(id=>this.harvested[id]),
        bridgeWork:this.campaign.flags.work??null,bridgeSurveyed:this.campaign.quests.inspect==="done",
        markedStone:this.campaign.quests.oldstone==="active" && !this.campaign.flags.old_stone &&
          distance(this.player,stone)<=112 && clearSegment(this.collision,this.player,stone,1)
      };
    }
    if (this.zone==="crypt") {
      const expedition=this.campaign.expedition;
      const {chamber,variant}=this.cryptHere();
      const layout=cryptLayout(expedition?.seed??null);
      return {
        chamber,style:cryptChambers[chamber].style,
        masonry:cryptMasonry(layout,chamber),
        gates:cryptDoors(chamber,variant).map(door=>({span:door.art,side:door.side,
          open:door.side==="south"?travelOffer(door,this.campaign,this.cleared).allowed || door.to==="crypt":!door.requires || !!this.cleared[door.requires]})),
        guardianDefeated:!!this.cleared["crypt-guardian"],opened:{...expedition?.opened}
      };
    }
    if (this.zone==="hall") return {archiveOpen:this.campaign.quests.audience==="done"};
    return {};
  }

  // Read the active scene without rebuilding inventory or the chapter journal.
  worldView() {
    const {level,into,next}=levelInfo(this.campaign.xp);
    const p=this.player,swing=p.swing;
    const main=p.weapon==="bow"?"bow":itemFor(this.equipped.main)?.family??null;
    const offHand=itemFor(this.equipped.secondary);
    const off=main!=="bow" && offHandFits(this.equipped,offHand)?offHand.family??offHand.type:null;
    const scenery=this.sceneHere();
    const piles=this.piles(this.zone,scenery);
    const id=this.nearestInteraction(scenery,piles);
    const interaction=this.interactionName(id,piles);
    const {objective,guide}=this.zone===workshopZone?{objective:null,guide:[]}:hudGuidance(this);
    return {
      zone:this.zone,environment:{...this.environment,seconds:this.seconds},
      interaction,interactionAction:isSeat(id)?"Sentar "+waitingPlaces[this.zone].where:
        id===stashSites[this.zone]?"Abrir baú da jornada":
        id==="crossing" && this.campaign.flags.work && this.campaign.quests.inspect!=="done"?"Inspecionar a obra":
        id==="crossing" && this.campaign.flags.work==="abrigo"?"Descansar no abrigo":
        id==="crossing" && this.campaign.flags.work==="lanterna"?"Examinar a lanterna":
        id==="crossing"?"Examinar a travessia":
        id==="crypt_inscription"?"Ler inscrições":
        cryptGuards[id]?this.cryptAction(id):
        id==="market_manifest"?"Ler comprovante":
        ["supply_crate","forge_tools","market_crate","village_crate"].includes(id)?"Examinar "+interaction[0].toLowerCase()+interaction.slice(1):
        this.residents[id]?"Falar com "+interaction:
        id?.startsWith("herb_")?"Colher folha-prata":isPile(id)?"Recolher "+interaction:interaction,
      interactionPoint:this.interactionPoint(id,piles),
      objective,guide,letter:campaignLetters(this.campaign).find(letter=>letter.unread)??null,
      progress:this.sceneProgress(),scenery,
      player:{x:p.x,y:p.y,facing:p.facing,animation:p.animation,frame:p.frame,elapsed:p.elapsed,dodge:p.dodge,
        hp:p.hp,maxHp:p.maxHp,stamina:p.stamina,maxStamina:this.maxStamina(),winded:(p.windedCue??0)>0,weapon:p.weapon,
        level,xp:into/next,skill:hudSkill(this),unspent:this.pointsAt(level)+this.skillPointsAt(level),
        main,off,bowCharge:p.bowCharge,
        mainIcon:iconFor(p.weapon==="bow"?this.equipped.bow:this.equipped.main),
        offIcon:off?iconFor(this.equipped.secondary):null,
        attack:swing?{mode:swing.mode,action:swing.action,hand:swing.hand,time:swing.time,recovery:swing.recovery,reach:swing.reach,
          cone:swing.cone,aim:{...swing.aim},combo:swing.combo??0}:null,counter:(p.counter??0)>0,counterFraction:Math.min(1,Math.max(0,(p.counter??0)/counterTime))},
      residents:Object.entries(this.residents).filter(([,a])=>!a.inside)
        .map(([id,a])=>({id,x:a.x,y:a.y,facing:a.facing,frame:a.frame,activity:a.activity,covered:!!a.covered})),
      enemies:this.enemies.filter(e=>e.hp>0).map(e=>({id:e.id,kind:e.kind,x:e.x,y:e.y,
        sprite:this.zone==="crypt"?cryptActor(e).sprite:e.kind,facing:e.facing,frame:e.frame,
        hp:e.hp,maxHp:e.maxHp,windup:e.windup,windupGuard:!!e.windupGuard,fading:!!e.fading,name:this.zone==="crypt"?cryptActor(e).name:null,technique:e.technique?{...e.technique}:null,
        poise:poiseOf(e)?Math.min(1,(e.poiseHit??0)/poiseOf(e)):null,broken:e.broken??0})),
      projectiles:this.projectiles.map(shot=>({...shot})),
      belt:this.beltSlots().map((id,i)=>({id,key:i+1,count:id?this.campaign.bag[id]??0:0,
        ready:p.beltCooldown>0?1-p.beltCooldown/beltInterval:1})),
      ground:piles.map(pile=>({key:pile.key,id:pile.id,count:pile.count,x:pile.x,y:pile.y,near:id===pile.key})),
      notices:this.notices.filter(n=>this.seconds-n.at<noticeTime)
        .map(n=>({text:n.text,tone:n.tone,age:this.seconds-n.at,life:noticeTime}))
    };
  }

  view() {
    const {level,into,next}=levelInfo(this.campaign.xp);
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
      const name=this.interactionName(id);
      targets.push({id,x,y,near:this.canReach({x,y},id),
        ...(name?{name}:{}),
        ...(id==="crossing" ? {work:this.campaign.flags.work??null} : {}),
        objective:tasks.jobs.some(j=>j.target===id && j.status!=="done")});
    }
    for (const [id,actor] of Object.entries(this.residents)) {
      if (!actor.inside) targets.push({id,name:personName(id)??houses[id]?.envoy??id,x:actor.x,y:actor.y,near:this.canReach(actor),activity:actor.activity,covered:!!actor.covered,objective:id==="nicasia" && fieldGoal || envoysToHear.has(id) || tasks.jobs.some(j=>j.target===id && j.status!=="done")});
    }
    const bag=[];
    for (const [id,count] of Object.entries(this.campaign.bag)) {
      if (count>0 && Object.hasOwn(catalog.items,id)) bag.push({id,count,item:catalog.items[id],comparison:compare(this.equipped,id,undefined,this.campaign.upgrades)});
    }
    return structuredClone({
      zone:this.zone,hour:this.hour,weather:this.weather,expedition,day:dayAt(this.seconds),environment:this.environment,
      character:{hp:this.player.hp,maxHp:this.player.maxHp,stamina:this.player.stamina,maxStamina:this.maxStamina(),level,
        bowDraw:this.player.bowCharge==null?null:this.player.bowCharge/bowDrawTime,
        xp:into,nextXp:next,attributes:this.attributes,attributeInfo,points:this.pointsAt(level),bonuses:this.stats(),derived:combatStats(this),skills:this.skillView()},
      companion:{
        duty:this.campaign.flags.konradDuty??"post",hp:guardHp,maxHp:konradMaxHp,
        region:this.campaign.flags.konradInjuryZone??this.campaign.flags.konradPost?.zone??(guard?this.zone:"village"),
        present:!!guard && !guard.inside,activity:guard?.activity??(guardHp===0?"ferido":"em outro local")
      },
      status:{raidBreaches:this.campaign.flags.nightBreaches??0,shadowsDefeated:this.campaign.flags.shadowsDefeated??0,
        shadowsDissipating:this.zone==="village" && nearSunrise(this.seconds)},
      bonds:bondView(this.campaign,chapter.fame.village,nicasiaVisitsVillage(this.campaign)),
      targets,bag,weight:this.carriedWeight,capacity:this.capacity,coins:this.campaign.coins,equipped:this.equipped,upgrades:this.campaign.upgrades??{},chapter,community:communityView(this),social:tasks,chatter:villageChatter(this),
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
      const visit=flags.crossingVisitedTogether?settledNicasia:fieldNicasia;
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

  canReach(target,id,d=null) {
    if (isSeat(id) && distance(this.player,this.interactionPoint(id))>35) return false;
    return !!target && !target.inside && (d??distance(this.player,target))<=35 &&
      clearSegment(this.collision,this.player,target,1);
  }

  siteVisible(id) {
    const flags=this.campaign.flags;
    if (isSeat(id)) return this.hour<7 || this.hour>=curfewHour ||
      this.zone==="village" && (this.hour<18 || !!benchTask(this));
    if (id.startsWith("herb_")) return !this.harvested[id];
    return id!=="wedding" || flags.ending==="casamento";
  }

  // E acts on the target the hero is facing: a target in front counts as up to 14 units closer
  // and one behind as 14 units farther, so a pile at the feet does not steal a conversation ahead.
  // Where the thing the E key would use stands, so the screen can mark it.
  interactionPoint(id,piles) {
    if (!id) return null;
    const actor=this.residents[id];
    if (actor) return {x:actor.x,y:actor.y,person:true};
    if (isSeat(id)) {
      const [x,y]=waitingPlaces[this.zone].seats[id==="wait_right"?1:0].base;
      return {x,y};
    }
    if (id==="crossing" && this.campaign.flags.work) {
      const [x,y]=this.campaign.flags.work==="lanterna"?crossingArt.lamp:crossingArt.shelter;
      return {x,y,lift:this.campaign.flags.work==="lanterna"?41:50};
    }
    const site=fixturePoints[id]??regions[this.zone].sites[id];
    if (site) return {x:site[0],y:site[1]};
    const door=isDoor(id) && this.doorsHere().find(d=>d.id===id);
    if (door) return {x:door.x,y:door.y-6};
    const pile=this.pile(id,piles);
    return pile?{x:pile.x,y:pile.y}:null;
  }

  nearestInteraction(scenery=this.sceneHere(),piles=this.piles()) {
    let nearest=null,best=Infinity;
    const p=this.player, [fx,fy]={down:[0,1],up:[0,-1],left:[-1,0],right:[1,0]}[p.facing]??[0,0];
    const check=(id,target)=>{
      if (target.inside || Math.abs(p.x-target.x)>35 || Math.abs(p.y-target.y)>35) return;
      const d=distance(p,target);
      if (!this.canReach(target,id,d)) return;
      const facing=d>.5?((target.x-p.x)*fx+(target.y-p.y)*fy)/d:0;
      const score=d-14*facing;
      if (score<best) {nearest=id;best=score;}
    };
    const sites=regions[this.zone].sites;
    for (const id of Object.keys(sites)) {
      const [x,y]=sites[id];
      if (Math.abs(x-p.x)<=35 && Math.abs(y-p.y)<=35 && this.siteVisible(id)) check(id,{x,y});
    }
    for (const id of Object.keys(this.residents)) check(id,this.residents[id]);
    for (const pile of piles) check(pile.key,pile);
    for (const door of sceneDoors(scenery)) check(door.id,door);
    // At the meeting the inscription and Elara can share the same interaction radius.
    if (nearest==="old_stone" && this.campaign.quests.escort==="done" &&
        this.campaign.quests.old_marks!=="done" && this.canReach(this.residents.elara) &&
        stoneMeeting(this).id==="elara") return "elara";
    return nearest;
  }

  // Where the hero is in the crypt: the chamber and the plan of this expedition.
  cryptHere() {
    return {chamber:chamberAround(this.player),variant:cryptVariant(this.campaign.expedition?.seed??null)};
  }

  rememberEncounters() {
    if (this.activeEncounter==null) return;
    const scope=this.activeEncounter;
    // The other crypt chambers keep the creatures as the hero left them.
    const kept=this.zone==="crypt" && this.encounters.crypt?.scope===scope?this.encounters.crypt.living:{};
    const living={...kept};
    for (const e of this.enemies) {
      if (e.hp<=0 || this.cleared[e.id]) continue;
      living[e.id]={x:e.x,y:e.y,hp:e.hp,techniqueWait:e.techniqueWait,nextRune:e.nextRune};
    }
    this.encounters[this.zone]={scope,living};
  }

  // Collision of a zone with the scenery built in the editor on top (scenes.js).
  collisionIn(zone,at=this.player) {
    const collision=collisionFor(zone,this.cleared,this.campaign.expedition,at);
    const scene=this.scenery?.forZone(zone);
    if (!scene) return collision;
    if (zone===workshopZone) {
      const [w,h]=sceneSize(scene);
      collision.bounds={x:-w/2+6,y:-h/2+6,w:w-12,h:h-12};
    }
    const keep=zone===workshopZone?[scene.chegada]:protectedPoints(zone);
    for (const rect of sceneSolids(scene,keep).rects) collision.addRect(...rect);
    return collision;
  }
  sceneHere(zone=this.zone) {return this.scenery?.forZone(zone,this.campaign.flags.workshop?.scene)??null;}
  doorsHere() {return sceneDoors(this.sceneHere());}
  doorName(id) {
    const door=this.doorsHere().find(d=>d.id===id);
    if (!door) return null;
    if (door.destino==="voltar") {
      const from=this.campaign.flags.workshop?.from;
      return "Voltar para "+(regionNames[from?.zone]??"Grünwald");
    }
    return "Entrar em "+(this.scenery.scene(door.destino)?.nome??"lugar desconhecido");
  }
  // A passage placed in the editor: into a new scene (the workshop zone) or back to where the hero came from.
  useDoor(id) {
    const door=this.doorsHere().find(d=>d.id===id);
    if (!door || !this.canReach(door)) return null;
    const flags=this.campaign.flags,p=this.player;
    if (door.destino==="voltar") {
      const from=flags.workshop?.from;
      delete flags.workshop;
      try {this.place(from?.zone??"village",from?[from.x,from.y]:undefined);}
      catch {this.place(from?.zone??"village");}
      return {text:"",choices:[],moved:true};
    }
    const target=this.scenery.scene(door.destino);
    if (target?.base!=="vazio") return {text:"Esta passagem ainda não leva a lugar nenhum.",choices:[]};
    const from=this.zone===workshopZone?flags.workshop?.from:{zone:this.zone,x:Math.round(p.x),y:Math.round(p.y)};
    flags.workshop={scene:target.id,...(from?{from}:{})};
    this.place(workshopZone);
    return {text:"",choices:[],moved:true};
  }

  place(zone, arrival) {
    const scene=zone===workshopZone?this.sceneHere(zone):null;
    arrival??=scene?.chegada??regions[zone]?.spawn;
    // The workshop is a test bench: its creatures and finds come back on every visit.
    if (scene) {
      for (const id of Object.keys(this.cleared)) if (id.startsWith("cena-")) delete this.cleared[id];
      if (this.campaign.flags.sceneFinds) delete this.campaign.flags.sceneFinds[scene.id];
    }
    const p=point(arrival);
    const collision=this.collisionIn(zone,p);
    if (collision.blocked(p.x,p.y,this.player.r)) throw new Error("Chegada bloqueada em "+zone);
    this.rememberEncounters();
    if (zone!==this.zone) this.notices=this.notices.filter(n=>n.tone!=="weather");
    this.zone=zone;
    this.collision=collision;
    this.activeEncounter=encounterScope(zone,dayAt(this.seconds),this.campaign.expedition);
    Object.assign(this.player,p,{animation:"idle",frame:0,elapsed:0,swing:null,dodge:0,guard:0,invulnerable:0,bowCharge:null});
    this.pendingTravel=null;
    this.projectiles=[];
    const saved=this.encounters[zone];
    delete this.encounters[zone];
    const living=saved?.scope===this.activeEncounter?saved.living:{};
    const nightHere=zone==="village" && isNight(this.hour);
    const extra=nightHere?nightSpawns.filter(([id])=>!nearSunrise(this.seconds) || living[id]):[];
    const sceneRoster=zone===workshopZone && scene?sceneEnemies(scene):[];
    let roster=zone==="crypt"?cryptEnemies(this.campaign.expedition):[...regions[zone].enemies,...extra,...this.ambushHere(zone),...sceneRoster];
    if (zone==="crypt") {
      // Only the creatures of this chamber wake; the others wait in the encounter memory.
      const chamber=chamberAround(p);
      const elsewhere=roster.filter(([, ,x,y])=>cryptChamberOf(x,y)!==chamber).map(([id])=>id);
      roster=roster.filter(([id])=>!elsewhere.includes(id));
      const waiting=Object.fromEntries(Object.entries(living).filter(([id])=>elsewhere.includes(id)));
      this.encounters.crypt={scope:this.activeEncounter,living:waiting};
    }
    // Carrying the Fragment to the reliquary (chapter 4) wakes the whole crypt, so the Guardian
    // of that expedition is the chapter's climax and not a lighter copy of the first fight.
    this.enemies=roster.filter(([id])=>!this.cleared[id]).map(def=>{
      const e=createEnemy(def,this.enemyMight(def)),old=living[e.id];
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
    } else if (guardFlags.konradDuty==="wait" && post?.zone===zone &&
        (zone!=="crypt" || cryptChamberOf(post.x,post.y)===chamberAround(p))) {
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
          if (!this.enemies.some(e=>e.id===def[0] && e.hp>0)) this.enemies.push(createEnemy(def,this.enemyMight(def)));
        this.enemies=this.enemies.filter(e=>e.hp>0 && e.kind!=="shadow");
      }
    }
    if (dawn || Math.floor(this.seconds*4)!==Math.floor((this.seconds-dt)*4)) {
      advanceSocial(this);advanceCivic(this);this.updateStats();
    }
    const hour=this.hour,night=isNight(hour),weather=this.localWeather;
    if (weather!==this.sky) {
      if (weather && this.sky) {
        const place=this.zone==="village"?"Grünwald":this.zone==="city"?"Vadronia":this.sceneHere(this.zone)?.nome||"a Oficina";
        this.notify({chuva:`A chuva começa a cair sobre ${place}.`,névoa:`Uma névoa baixa cobre ${place}.`,limpo:`O tempo abre sobre ${place}.`}[weather],"weather");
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
        if (!this.cleared[id] && !this.enemies.some(e=>e.id===id)) this.enemies.push(createEnemy(def,this.enemyMight(def)));
      }
    }
    this.player.beltCooldown=Math.max(0,(this.player.beltCooldown??0)-dt);
    if (Number.isInteger(input.belt) && input.belt>=0) this.quickUse(input.belt);
    // A drink pressed mid-swing, mid-dodge or right after another waits a moment for free hands.
    else if (this.queuedBelt) {
      this.queuedBelt.time-=dt;
      if (this.queuedBelt.time<=0) this.queuedBelt=null;
      else this.quickUse(this.queuedBelt.index);
    }
    stepCombat(this,dt,input);
    if (!this.player.hp) { this.rescue(); return; }
    const definitions=this.residentDefinitions(this.zone);
    if (definitions.nicasia && !this.residents.nicasia)
      this.residents.nicasia=this.initialResident("nicasia",definitions.nicasia);
    for (const id of treatyGuests)
      if (definitions[id] && !this.residents[id]) this.residents[id]=this.initialResident(id,definitions[id]);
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
        const exit=nextPassage(this.zone,leavingArchive?"village":"archives");
        actor.activity=leavingArchive?"a caminho de Grünwald":"voltando ao Arquivo";
        approach(actor,exit,this.collision,dt,72);
        if (distance(actor,exit)<=3) delete this.residents.nicasia;
      } else if (treatyGuests.includes(id)) {
        const exit=nextPassage(this.zone,this.zone==="city"?"village":"city");
        if (actor.inside || !exit || distance(actor,exit)<=3) delete this.residents[id];
        else {
          actor.activity=this.zone==="hall"?"saindo para a escolta":"deixando a região";
          approach(actor,exit,this.collision,dt,72);
        }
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
    const exit=detectExit(this.zone,before,this.player,exitsHere(this.zone,this.zone==="crypt"?this.cryptHere():null));
    if (exit) {
      // A dodge that slides over a passage only stops at its edge. Asking to travel
      // would pause a fight, such as the Sentinel's next to the crypt entrance.
      const offer=this.player.dodge>0?null:travelOffer(exit,this.campaign,this.cleared);
      // A declined or locked crossing leaves the player on the approach.
      this.player[exit.axis]=exit.at-14*exit.direction;
      if (offer?.direct) {
        // Neighbouring rooms (the palace, the crypt chambers) open straight away; a locked
        // one says why on the HUD instead of a travel panel.
        if (offer.allowed) {this.pendingTravel=offer;this.respondToTravel(true);}
        else if (this.lockedNotice!==offer.id || this.seconds-(this.lockedAt??-99)>4) {
          this.notify(offer.message,"warn");
          this.lockedNotice=offer.id;this.lockedAt=this.seconds;
        }
      } else this.pendingTravel=offer;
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
      // At a corner the usual shoulder position can be inside a wall. Follow the
      // player's trail until both are on the same side, then leave room to turn.
      const nearby=distance(guard,this.player)<=29;
      if (nearby && clearSegment(this.collision,guard,this.player,guard.r)) {
        guard.frame=0;
      } else {
        const free=clearSegment(this.collision,this.player,goal,guard.r);
        const target=free && !nearby ? goal : {x:this.player.x,y:this.player.y};
        approach(guard,target,this.collision,dt,166);
      }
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
    const leavingCrypt=this.zone==="crypt" && offer.to==="village";
    this.place(offer.to,offer.arrival);
    if (offer.chamber!=null) this.notify(cryptChambers[offer.chamber].name,"title");
    else if (offer.id==="crypt_portal") {
      this.notify(cryptChambers[0].name,"title");
      this.notify("A grade da escada desce atrás de você: a saída só se abre depois do Guardião.","warn");
    }
    if (this.campaign.expedition && leavingCrypt) {
      this.secureCryptLoot(this.campaign.expedition);
      if (this.cleared["crypt-guardian"]) {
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
    if (isDoor(id)) return this.useDoor(id);
    if (!Object.hasOwn(regions[this.zone].sites,id) && !Object.hasOwn(this.residents,id)) return null;
    const actor=this.residents[id];
    const where=actor ?? point(regions[this.zone].sites[id]);
    if (!this.canReach(where,id)) return null;
    if (isSeat(id)) return this.waitForMorning(choice);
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
    if (id==="nicasia" && !this.residentDefinitions(this.zone).nicasia)
      return {text:this.zone==="archives"
        ?"Nicasia ajusta a bolsa. «Vou a Grünwald conferir a margem. Encontre-me junto ao ancoradouro.»"
        :"Nicasia recolhe a régua. «Vou levar as anotações ao Arquivo. Podemos rever o que você encontrou lá.»",choices:[]};
    if (id==="nicasia" && this.zone==="village" && choice==="see_crossing"
      && distance(where,point(fieldNicasia.work))>82)
      return {text:"Nicasia prefere conversar na margem. Procure-a junto ao ancoradouro durante o dia.",choices:[]};
    if (id==="elara" && this.zone==="village" && choice==null && this.campaign.quests.escort==="done"
      && this.campaign.quests.old_marks!=="done" && !atMarkedStone(where))
      return {text:"Elara guarda o carvão. «Mostre-me a inscrição quando chegarmos à Pedra Marcada, perto do ancoradouro.»",choices:[]};
    if (id==="crypt_inscription") {
      return {text:"Ninguém sabe ler os sinais gravados. Ao lado deles, alguém que voltou daqui riscou avisos a carvão: «A Sentinela atira três esferas azuis. Um aparo certeiro as devolve. Quando o Colosso baixar os braços, saia da faixa. Fuja da onda do Guardião. Se o ouro acender sob seus pés, corra. A segunda marca vem logo atrás.»",choices:[]};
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
    if (id==="crossing" && !this.campaign.flags.work) {
      const seen=this.campaign.quests.field_review==="done";
      return {text:seen?"A marca da cheia chega à tábua mais baixa. Leve as medidas a Brunna para escolher a obra.":
        "Há limo nas tábuas mais baixas. Quem vem do ancoradouro precisa passar por aqui, mesmo quando o rio sobe.",choices:[]};
    }
    if (id==="crossing" && this.campaign.quests.inspect==="done") {
      if (this.campaign.flags.work==="lanterna")
        return {text:isNight(this.hour)?"A lanterna ilumina as tábuas. As sombras perdem velocidade ao entrar no círculo de luz.":
          "O vidro da lanterna está limpo. À noite, a luz atrasa as sombras que tentam cruzar a ponte.",choices:[]};
      if (choice==="rest") {
        this.player.stamina=this.maxStamina();
        return {text:"Você recuperou o fôlego no abrigo da travessia.",choices:[]};
      }
      return {text:"O banco do abrigo está seco e fora do vento. Uma pausa aqui basta para recuperar o fôlego.",choices:[{id:"rest",label:"Recuperar o fôlego"}]};
    }
    if (id.startsWith("herb_")) {
      if (this.harvested[id]) return {text:"O canteiro já foi colhido.",choices:[]};
      this.harvested[id]=true;
      recordCampaignEvent(this.campaign,"silverleaf");
      return {text:"Folha-prata recolhida.",choices:[]};
    }
    if (id==="old_stone") {
      recordDiscovery(this,"oldstone");
      if (this.campaign.quests.escort==="done" && this.campaign.quests.old_marks!=="done")
        return {text:stoneMeeting(this).instruction,choices:[]};
    }
    advanceSocial(this);
    const greeting=actor?socialGreeting(this,id,actor):null;
    const pledgeNews=actor?houseFollowup(this.campaign,id):null;
    const result=actor && choice==="topics"?{text:greeting?.text??"Sobre o que quer conversar?",choices:[]}:
      choice==="house_followup" && pledgeNews?{text:pledgeNews,choices:[]}:
      bondAction(this.campaign,id,choice) ?? socialAction(this,id,choice) ?? this.service(id,choice) ?? communityAction(this,id,choice) ?? interactCampaign(this.campaign,id,choice,this.zone,greeting?.text);
    if (result.housePledge) recordHouseSupport(this,result.housePledge);
    if (actor && !result.timePassed) {
      faceTowards(actor,this.player);
      result.context??=greeting;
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

  dawnWarning() {
    if (this.campaign.civic?.urgent?.status==="active" ||
        Object.values(this.campaign.social?.jobs??{}).some(j=>j.status==="promised"))
      return " Há compromissos que vencem ao amanhecer.";
    return this.zone==="village"?" A noite passa sem sua ajuda na ronda.":"";
  }

  waitForMorning(choice) {
    const place=waitingPlaces[this.zone];
    if (!place) return null;
    const hour=this.hour, day=dayAt(this.seconds)-1;
    const task=benchTask(this);
    const restock=task==="herbs" || task==="road";
    const nextTime=until=>{
      const at=day*dayLength+secondsAt(until);
      return at<=this.seconds || restock?at+dayLength:at;
    };
    const morning=hour<7 || hour>=curfewHour;
    const choices=[];
    let text;
    if (task==="patrol") {
      text="A ronda de Julian começa às 20h. Deste banco dá para ver a estrada por onde chegam as sombras.";
      choices.push({id:"patrol",label:"Esperar a ronda das 20h"});
    } else if (restock) {
      text=task==="herbs"?"Os canteiros estão vazios. As folhas novas só estarão prontas pela manhã.":
        "A estrada está livre. Da estalagem você pode ver quem passa pelo portão ao amanhecer.";
    } else if (morning) {
      text=hour<7 && hour>=6?"O dia clareou. Faltam poucos minutos para o início do trabalho.":place.night;
    } else if (this.zone==="village" && hour<18) {
      text="Às 18h os moradores se reúnem na praça. Se chover, vêm para a frente da estalagem.";
      choices.push({id:"meeting",label:"Esperar a reunião das 18h"});
    } else {
      text="O banco está livre. Você pode voltar aqui depois das 19h30 para esperar até a manhã seguinte.";
    }
    if (morning || restock)
      choices.push({id:"wait",label:restock?"Esperar até as 7h da próxima manhã":"Esperar até as 7h"});
    const until={meeting:18,patrol:20,wait:7};
    if (!choices.some(o=>o.id===choice)) {
      if (choices.length) text+=" Esperar é grátis e não cura ferimentos.";
      if (choices.some(o=>dayAt(nextTime(until[o.id]))>day+1)) text+=this.dawnWarning();
      return {text,choices,context:{role:clockLabel(hour)}};
    }
    this.skipTo(nextTime(until[choice]));
    this.place(this.zone,[this.player.x,this.player.y]);
    advanceSocial(this);
    advanceCivic(this);
    const result=choice==="meeting"?(this.localWeather==="chuva"?"São 18h. A reunião é aqui, sob a cobertura da estalagem.":"São 18h. Os moradores se reúnem na praça."):
      choice==="patrol"?"São 20h. A ronda começou. Procure as sombras na estrada.":place.morning;
    return {text:result,choices:[],timePassed:true};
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

  // How awake an enemy is: the crypt by expedition (fully awake while the Fragment is on its way),
  // the chapter 4 ambush by the hero's level, and the road and its night shadows by the hero's level.
  enemyMight([id]) {
    if (this.zone==="crypt") {
      // Each fall in this expedition lets the crypt settle one step (12% less), down to its first
      // waking, so a hero who keeps losing to the same Guardian is not stuck forever.
      const expedition=this.campaign.expedition,wake=shardCalling(this.campaign)?5:(expedition?.number??1);
      return cryptWake(Math.max(1,wake-(expedition?.falls??0)));
    }
    if (id.startsWith("ambush-")) return ambushMight(this.level);
    return roadMight(this.level);
  }

  defeated(enemy,source="player") {
    if (this.cleared[enemy.id]) return;
    this.cleared[enemy.id]=true;
    if (enemy.id.startsWith("ambush-")) this.campaign.flags.ambushDefeated=(this.campaign.flags.ambushDefeated??0)+1;
    const type=["veteran","archer"].includes(enemy.kind)?"bandit":enemy.kind;
    recordCivicKill(this,enemy.kind);
    if (regions[this.zone].gates?.some(([id])=>id===enemy.id))
      this.collision=this.collisionIn(this.zone);
    if (enemy.kind==="shadow") {
      if (source==="player") {
        this.campaign.xp+=Math.round(12*(enemy.might??1));
        this.campaign.flags.shadowsDefeated=(this.campaign.flags.shadowsDefeated??0)+1;
        if (this.zone==="village" && isNight(this.hour)) recordNightDefense(this);
      }
    } else if (["captain","sentry","hound","husk","rune_shard","rune_wisp"].includes(enemy.kind)) {
      const minor=enemy.kind.startsWith("rune_") && enemy.id!=="crypt-branch";
      // A crypt that woke stronger on a later expedition pays in proportion.
      const might=enemy.might??1;
      this.campaign.coins+=Math.round((minor?2:enemy.kind==="captain"?20:9)*might);
      this.campaign.xp+=Math.round((minor?5:enemy.kind==="captain"?35:16)*might);
    } else {
      recordCampaignEvent(this.campaign,type);
      // A road foe that kept up with the hero (roadMight) pays the difference; the ambush keeps its fixed reward.
      const extra=(enemy.might??1)-1,[xp,coins]=type==="wolf"?[10,2]:[14,5];
      if (extra>0 && ["wolf","bandit"].includes(type) && !enemy.id.startsWith("ambush-")) {
        this.campaign.xp+=Math.round(xp*extra);this.campaign.coins+=Math.round(coins*extra);
      }
    }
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
    const lostXp=Math.min(levelInfo(this.campaign.xp).into,crypt?10:8);
    this.campaign.xp-=lostXp;
    // The screen shows the fall (impact.js): what it cost and where the hero wakes up.
    this.cue("fallen",{coins:coins-this.campaign.coins,xp:lostXp,crypt});
    const expedition=this.campaign.expedition;
    if (crypt && expedition) {
      this.loseCryptLoot(expedition);
      const before=this.enemyMight(["crypt-guardian"]);
      expedition.falls=(expedition.falls??0)+1;
      if (this.enemyMight(["crypt-guardian"])<before) this.notify("A cripta se acalma um pouco depois da sua queda · os guardiões voltam mais fracos nesta expedição","info");
    }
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
    const level=this.level,before=this.player.maxHp;
    this.player.maxHp=110+4*(this.attributes.vit-5)+vitalBonuses(this.equipped,this.campaign.upgrades).hp+6*(level-1);
    // A new level adds its hit points to the current ones too and says what it brought.
    if (this.seenLevel!==undefined && level>this.seenLevel) {
      this.player.hp+=Math.max(0,this.player.maxHp-before);
      const gained=level-this.seenLevel;
      this.notify(`Nível ${level}! +${2*gained} pontos de atributo e +${gained} de habilidade · Personagem no inventário (I)`,"info");
    }
    this.seenLevel=level;
    this.player.stamina=Math.min(this.player.stamina,this.maxStamina());
    this.player.hp=Math.min(this.player.hp,this.player.maxHp);
  }

  beginExpedition() {
    const previous=this.campaign.expedition;
    if (!previous || previous.finished) {
      const number=(previous?.number??0)+1;
      let seed=1000+37*number+this.level;
      if (previous?.layoutVersion>=2 && cryptVariant(seed)===cryptVariant(previous.seed)) seed++;
      this.campaign.expedition={number,seed,layoutVersion:3,encounterVersion:3,opened:{},riskLoot:{},finished:false};
      // A new expedition draws a new crypt; whatever was left on the old floor stays behind.
      delete this.ground.crypt;
      if (previous?.finished) {
        for (const [id] of cryptEnemies(this.campaign.expedition)) delete this.cleared[id];
      }
    }
    const state=this.campaign.expedition;
    state.variant=cryptVariant(state.seed);
    this.campaign.expedition.entry={...this.campaign.bag};
  }

  cryptView() {
    const state=this.campaign.expedition;
    const layout=cryptLayout(state?.seed??null);
    const stages=cryptStages.map(([id,name,objective])=>({id,name,objective,cleared:!!this.cleared[id]}));
    return {...state,variant:layout.variant,name:layout.name,stages,
      objective:stages.find(stage=>!stage.cleared)?.objective??"O relicário e a saída ao norte estão livres.",
      actors:this.enemies.filter(e=>e.hp>0).map(e=>({id:e.id,x:e.x,y:e.y,hp:e.hp,maxHp:e.maxHp,...cryptActor(e)})),
      danger:this.enemies.filter(e=>e.hp>0 && e.technique).map(e=>({id:e.id,x:e.x,y:e.y,...e.technique}))};
  }

  needsRest() {
    return this.player.hp<this.player.maxHp || this.player.stamina<this.maxStamina();
  }

  cryptAction(id) {
    if (!this.cleared[cryptGuards[id]]) return cryptSites[id]+" · bloqueado";
    const used=this.campaign.expedition?.opened[id];
    if (id==="crypt_altar") return used?"Altar apagado":this.needsRest()?"Descansar no altar":"Altar · descanso disponível";
    // Mesmo depois do saque, o fragmento pode ter uma interação própria.
    if (id==="crypt_reliquary") return used?"Examinar relicário":"Abrir relicário";
    return used?"Baú vazio":"Abrir "+cryptSites[id];
  }

  cryptObject(id,choice) {
    const state=this.campaign.expedition??={number:1,seed:1038,opened:{},finished:false,entry:{...this.campaign.bag}};
    const gate=cryptGuards[id];
    if (!this.cleared[gate]) return {text:cryptStages.find(([key])=>key===gate)?.[2]??
      "Uma criatura rúnica guarda o baú desta galeria. Derrote-a para abrir o baú.",choices:[]};
    const altar=id==="crypt_altar",relic=id==="crypt_reliquary";
    if (state.opened[id]) return {text:altar?"A luz do altar se apagou. Só voltará na próxima expedição.":
      relic?"Você já recolheu o tesouro do relicário.":"O baú está vazio. Você já recolheu o conteúdo.",choices:[]};
    if (altar && !this.needsRest()) return {text:"Sua vida e seu fôlego já estão completos. A luz do altar ficará acesa para quando precisar.",choices:[]};
    const healing=Math.min(this.player.maxHp-this.player.hp,Math.ceil(this.player.maxHp*.35));
    const rest=healing>0?"Recuperar "+healing+" de vida e o fôlego":"Recuperar o fôlego";
    if (choice!=="claim") return {text:altar?
      "A luz do altar restaura até 35% da vida e todo o fôlego. Só pode ser usada uma vez por expedição.":
      relic?"O selo do Guardião se rompeu. O relicário pode ser aberto.":"Sem a criatura de guarda, você pode abrir o baú.",
      choices:[{id:"claim",label:altar?rest:relic?"Abrir relicário":"Abrir baú"}]};
    state.opened[id]=true;
    this.cue(altar?"rest":"treasure",{x:this.player.x,y:this.player.y});
    if (altar) {
      this.player.hp+=healing;
      this.player.stamina=this.maxStamina();
      return {text:(healing>0?"Você recuperou "+healing+" de vida e todo o fôlego.":"Você recuperou todo o fôlego.")+" A luz do altar se apagou.",choices:[]};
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
    const actions={mathilde:[["shop","Ver mercadorias da feira"]],brunna:[["shop","Ver mercadorias"],["refine","Aprimorar peças na forja"]],otto:[["shop","Ver mercadorias"],["room","Perguntar pelo quarto · 8 coroas"],["pelts","Vender peles por 7 coroas cada"]],elsbeth:[["treatment",`Tratamento por ${this.treatmentPrice()} coroas`]]};
    return (actions[id]??[]).map(([id,label])=>({id,label}));
  }

  // Pieces Brunna can still improve: what the player carries (worn first), with the next step.
  refineOptions() {
    const traits={damage:"dano",block:"bloqueio",armor:"armadura",hp:"PV"};
    return Object.keys(this.campaign.bag).filter(id=>this.campaign.bag[id]>0 && refinable(itemFor(id)))
      .map(id=>{
        const item=itemFor(id),level=refineLevel(this.campaign.upgrades,id),max=refineMax(item);
        return {id,item,level,max,worn:Object.values(this.equipped).includes(id),cost:level<max?refineCost(item,level):null,
          gain:`+${refineStep(item)} ${traits[refineTrait(item)]}`};
      })
      .sort((a,b)=>b.worn-a.worn || a.item.name.localeCompare(b.item.name));
  }
  refine(id) {
    const item=itemFor(id),level=refineLevel(this.campaign.upgrades,id);
    if (!refinable(item) || !(this.campaign.bag[id]>0) || level>=refineMax(item)) return false;
    const cost=refineCost(item,level);
    if (this.campaign.coins<cost) return false;
    this.campaign.coins-=cost;
    (this.campaign.upgrades??={})[id]=level+1;
    this.updateStats();
    this.acknowledgeBag();
    return true;
  }
  refineDialog(note="") {
    const options=this.refineOptions();
    const open=options.filter(o=>o.cost!=null);
    const head=note?note+" ":"";
    if (!options.length) return {text:head+"«Traga uma arma ou peça de proteção e eu vejo o que o ferro aguenta.»",choices:[]};
    if (!open.length) return {text:head+"«Já tirei de cada peça tudo o que ela dá. Mais um golpe de martelo e eu a estrago.»",choices:[]};
    return {text:head+`«Cada peça aguenta um tanto de trabalho: comum uma vez, incomum duas, as melhores três. Se vender a última cópia, o trabalho vai junto.» Você tem ${this.campaign.coins} coroas.`,
      choices:open.slice(0,6).map(o=>({id:`refine:${o.id}`,
        label:`${o.item.name}${o.level?` +${o.level}`:""} → +${o.level+1} (${o.gain}) · ${o.cost} coroas`}))};
  }

  service(id,choice) {
    const p=this.player, bag=this.campaign.bag;
    if (choice==="shop" && this.stock(id).length) return {text:"Mercadorias disponíveis.",choices:[],shop:id};
    if (id==="brunna" && choice==="refine") return this.refineDialog();
    if (id==="brunna" && typeof choice==="string" && choice.startsWith("refine:")) {
      const target=choice.slice(7),item=itemFor(target);
      if (!item) return this.refineDialog();
      const before=refineLevel(this.campaign.upgrades,target);
      if (!this.refine(target)) return this.refineDialog(before>=refineMax(item)?`${item.name} não aguenta mais trabalho.`:`Faltam coroas para aprimorar ${item.name}.`);
      return this.refineDialog(`Brunna devolve ${item.name} +${before+1}, ainda morna da forja.`);
    }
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
    if (id==="otto" && choice==="room") {
      const end=hoursLater(this.seconds,7),wake=clockLabel(hourAt(end));
      const warning=dayAt(end)>dayAt(this.seconds)?this.dawnWarning():"";
      return {text:"Otto pega uma chave. «O quarto é seu por sete horas. Custa oito coroas.» Você acorda às "+wake+" com a vida e o fôlego completos."+warning,
        choices:[{id:"rest",label:"Pagar 8 coroas e dormir"}]};
    }
    if (id==="otto" && choice==="rest") {
      if (this.campaign.coins<8) return {text:"O descanso custa 8 coroas.",choices:[]};
      this.campaign.coins-=8;
      this.skipTo(hoursLater(this.seconds,7));
      p.hp=p.maxHp;p.stamina=this.maxStamina();
      this.place(this.zone,[p.x,p.y]);
      return {text:"Você descansou sete horas na estalagem. São "+clockLabel(this.hour)+". Vida e fôlego recuperados.",choices:[],timePassed:true};
    }
    return null;
  }

  sell(id,shop) {
    const seller=this.residents[shop], item=Object.hasOwn(catalog.items,id)?catalog.items[id]:null;
    const count=this.campaign.bag[id]??0;
    if (!this.canReach(seller) || !buyerAccepts(shop,item) || !count) return false;
    if (count<=equippedCopies(this.equipped,id)) return false;
    this.campaign.bag[id]--;
    this.campaign.coins+=sellValue(item,refineLevel(this.campaign.upgrades,id));
    // The last copy leaves with Brunna's work; a piece bought again starts plain.
    const kept=this.campaign.bag[id]+Object.values(this.campaign.stashes??{}).reduce((n,bag)=>n+(bag[id]??0),0);
    if (!kept && this.campaign.upgrades?.[id]) delete this.campaign.upgrades[id];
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
    if ((p.beltCooldown??0)>0 || p.dodge || p.swing) {
      if (this.queuedBelt?.index!==index) this.queuedBelt={index,time:beltQueue};
      return false;
    }
    this.queuedBelt=null;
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

  piles(zone=this.zone,scene) {return [...this.ground[zone]??[],...this.scenePiles(zone,scene)];}
  // Items placed in the editor lie on the ground until picked up once in this journey.
  scenePiles(zone=this.zone,scene=this.sceneHere(zone)) {
    if (!scene?.itens.length) return [];
    const taken=this.campaign.flags.sceneFinds?.[scene.id]??[];
    return scene.itens.map((item,i)=>({key:scenePileKey(scene,i),id:item.item,count:item.qtd,x:item.x,y:item.y,index:i}))
      .filter(pile=>!taken.includes(pile.index));
  }
  pile(key,piles=this.piles()) {return piles.find(pile=>pile.key===key)??null;}
  // How many copies can leave the bag: worn pieces stay on the body.
  freeCount(id) {return Math.max(0,(this.campaign.bag[id]??0)-equippedCopies(this.equipped,id));}
  dropProblem(id,count=1) {
    const item=itemFor(id);
    if (!item || !(this.campaign.bag[id]>0)) return "Você não tem este item.";
    if (!droppable(item)) return item.type==="quest"?"Itens de missão ficam com você.":"Uma peça única não se deixa para trás.";
    if (!Number.isSafeInteger(count) || count<=0) return "Escolha quantas unidades largar.";
    if (this.freeCount(id)<count) return this.freeCount(id)?`Só ${this.freeCount(id)} estão livres na mochila.`:"Desequipe a peça antes de largá-la.";
    if (this.pendingTravel?.allowed) return "Termine a travessia antes de largar itens.";
    if ((this.ground[this.zone]??[]).length>=pileLimit && !this.dropLanding(id).pile) return "Já há itens demais no chão por aqui.";
    return null;
  }
  dropLanding(id) {
    const p=this.player;
    const ahead={down:[0,17],up:[0,-14],left:[-15,0],right:[15,0]}[p.facing]??[0,0];
    let spot={x:p.x+ahead[0],y:p.y+ahead[1]};
    if (this.collision.blocked(spot.x,spot.y,4) || !clearSegment(this.collision,p,spot,1)) spot={x:p.x,y:p.y};
    const pile=(this.ground[this.zone]??[]).find(other=>other.id===id && distance(other,spot)<=pileMerge && this.canReach(other));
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
    if (isScenePile(key)) {
      const pile=this.scenePiles().find(p=>p.key===key),scene=this.sceneHere();
      if (!pile || !this.canReach(pile)) return null;
      const finds=this.campaign.flags.sceneFinds??={};
      (finds[scene.id]??=[]).push(pile.index);
      this.campaign.bag[pile.id]=(this.campaign.bag[pile.id]??0)+pile.count;
      return {text:`Você recolheu ${pile.count>1?pile.count+" × ":""}${itemFor(pile.id).name}.`,choices:[],pickedUp:{id:pile.id,count:pile.count}};
    }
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

  // Momentary events for sound and impact effects (hits, parries, chests). They are not
  // saved; the controls drain them every frame, and only the last few wait for a reader.
  cue(type,data={}) {
    this.feedback.push({...data,type});
    if (this.feedback.length>48) this.feedback.shift();
  }
  drainFeedback() {return this.feedback.splice(0);}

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
      const text=id==="$coins"?`+${gain} coroas`:itemFor(id)?`+${gain} ${itemFor(id).name}`:null;
      if (!text) continue;
      this.cue("gain",{x:this.player.x,y:this.player.y,text,tone:id==="$coins"?"coins":"item"});
      if (id==="$coins") {this.notify(text,"coins");this.noticePurse(before.$coins??0);}
      else this.notify(text,"item");
    }
  }
  // Crowns piled up with nowhere obvious to go: crossing 150 points to the works that still take
  // them, once a day. Playtests ended the campaign with 345 to 472 crowns unspent.
  noticePurse(before) {
    const coins=this.campaign.coins,day=dayAt(this.seconds),flags=this.campaign.flags;
    if (before>=purseHint || coins<purseHint || flags.purseHintDay===day) return;
    const works=openWorks(this);
    if (!works.length) return;
    flags.purseHintDay=day;
    this.notify(`Bolsa com ${coins} coroas · ${works.map(w=>`${w.name} (${personName(w.npc)??w.npc})`).join(", ")} aceita${works.length>1?"m":""} contribuições`,"info");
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
    const {journey:copy,collision,relocated,following,cryptArrival}=readJourney(state);
    const {zone,seconds,player,campaign,residents}=copy, flags=campaign.flags;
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
    if (!definitions.nicasia) delete residents.nicasia;
    // Chapter 4 guests come and go with the story; a save follows where they are now.
    for (const id of treatyGuests) {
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
    // Scenery from the editor may have changed since the save; never leave the hero inside it.
    restored.scenery=this.scenery;
    if (restored.sceneHere(zone)) {
      restored.collision=restored.collisionIn(zone);
      if (restored.collision.blocked(player.x,player.y,player.r))
        Object.assign(player,point(restored.sceneHere(zone).chegada??regions[zone].spawn));
    }
    // A save from the old crypt wakes the creatures of the chamber where the hero goes on.
    if (cryptArrival) restored.place("crypt",cryptArrival);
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
