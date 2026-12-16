import { isNight, residentsAway } from "./clock.js";
import { chapterFourCast, chapterNumber, chapters, guidedMission, nicasiaVisitsVillage, realmVoiceIds } from "./campaign.js";
import { ambushSpawns, cryptChamberOf, cryptEnemies, cryptWay, nextPassageAccess, regionNames, regions, waitingPlaces } from "./regions.js";
import { personName } from "./social.js";
import succession from "./data/succession.js";
import { cryptChambers, cryptStages } from "./data/crypt-chambers.js";

const site=(zone,id)=>({zone,id});
const cryptChambersName=index=>cryptChambers[index].name;
const zoneOf={
  konrad:"village",elsbeth:"village",brunna:"village",gerda:"village",otto:"village",crossing:"village",
  signe:"city",mathilde:"city",rikard:"city",beatrice:"hall",kian:"hall",henry:"hall",leif:"city"
};
const gateOrder=cryptStages.map(([id])=>id);
const herbage=["herb_north","herb_east","herb_south"];
const delegates=["falkenberg","eichenwald","silberhain"];

export function atMarkedStone(actor) {
  const [x,y]=regions.village.sites.old_stone;
  return !!actor && !actor.inside && Math.hypot(actor.x-x,actor.y-y)<=55;
}

export function stoneMeeting(s) {
  const stone=site("village","old_stone");
  if (s.zone!=="village") return stone;
  if (s.campaign.civic?.injuries?.elara)
    return {zone:"village",instruction:"Elara está em recuperação. Consulte a situação dela em Vida da vila."};
  if (residentsAway(s.hour)) return {...site("village","wait_morning"),instruction:waitForResident(s,"elara")};
  if (atMarkedStone(s.residents.elara))
    return {...site("village","elara"),instruction:"Fale com Elara junto à Pedra Marcada."};
  return {...stone,instruction:"Aguarde Elara na Pedra Marcada, perto do ancoradouro."};
}

function questDestinations(s,quest) {
  const destinations=missionTargets(s,quest);
  // A tracked errand outside the crypt must not send the player back to a sealed stair.
  if (s.zone==="crypt" && s.campaign.expedition && !s.campaign.expedition.finished) {
    const stage=cryptStages.find(([id])=>!s.cleared[id]);
    if (!stage && !s.campaign.expedition.opened?.crypt_reliquary && s.cryptHere().chamber===4 &&
        destinations.length && destinations.every(d=>d.zone!=="crypt"))
      return [{...site("crypt","crypt_reliquary"),instruction:"Recolha o tesouro do relicário antes de sair ao norte.",detour:true}];
    if (stage && (quest.id==="guardian" || quest.id==="shard_door" ||
        destinations.length && destinations.every(d=>d.zone!=="crypt")))
      return [{...site("crypt",stage[0]),instruction:stage[2],detour:quest.id!=="guardian"}];
  }
  // When the only contact is recovering, give the same next step on the map and in the journal.
  if (destinations.length!==1) return destinations;
  const [{id,zone}]=destinations;
  const injuries=s.campaign.civic?.injuries;
  if (zone!=="village" || !id || !injuries?.[id]) return destinations;
  const name=personName(id);
  if (id==="elsbeth" || injuries.elsbeth)
    return [{zone,instruction:name+" está em recuperação. Consulte Vida da vila no Diário."}];
  if (s.zone===zone && residentsAway(s.hour))
    return [{...site(zone,"wait_morning"),instruction:name+" está em recuperação. Espere até as 7h "+waitingPlaces.village.where+" para falar com Elsbeth."}];
  return [{...site(zone,"elsbeth"),instruction:name+" está em recuperação. Pergunte a Elsbeth pelo ferimento."}];
}

function missionTargets(s,quest) {
  const {quests,flags,talked,kills}=s.campaign;
  if (quest.id==="guardian") {
    const stage=gateOrder.find(id=>!s.cleared[id]);
    return stage?[site("crypt",stage)]:[];
  }
  if (quest.id==="delegations") return delegates
    .filter(id=>!flags.houseBriefs?.[id]).map(id=>site("hall",id));
  if (quest.id==="treaty_counts" && quests.treaty_counts==="active" && !quest.progress.every(p=>p.have>=p.need))
    return ["rikard","otto"].filter(id=>!flags.treatyNotes?.[id]).map(id=>site(zoneOf[id],id));
  if (quest.id==="escort" && flags.escortPlan) {
    const open=ambushSpawns.filter(([id])=>!s.cleared[id]);
    return open.length && quests.escort==="active" ? open.map(([id])=>site("village",id)) : [site("village","julian")];
  }
  if (quest.id==="old_marks") return [stoneMeeting(s)];
  if (quest.id==="shard_door") {
    const stage=gateOrder.find(id=>!s.cleared[id]);
    return [site("crypt",s.zone==="crypt" && stage ? stage : "crypt_reliquary")];
  }
  if (["julian","elara"].includes(quest.target)) {
    const cast=chapterFourCast(s.campaign);
    const zone=cast.village.includes(quest.target)?"village":quest.target==="elara"?"city":"hall";
    return [site(zone,quest.target)];
  }
  if (quest.id==="field_review") return [site("village","nicasia")];
  if (quest.id==="brothers_trial" && quests.brothers_trial==="active" && !quest.progress.every(p=>p.have>=p.need)) {
    if (flags.trialBrother==="henry") return [site("village","otto")];
    if (s.zone!=="village") return [{...site("village","konrad"),instruction:"Faça a ronda em Grünwald a partir das 20h."}];
    const live=s.enemies.filter(e=>e.kind==="shadow" && e.hp>0 && !e.fading);
    if (isNight(s.hour) && live.length)
      return live.map(e=>({zone:"village",id:e.id,instruction:"Derrote as sombras na ronda de Grünwald."}));
    return [{...site("village","wait_morning"),patrol:true,
      instruction:"Espere pela ronda das 20h no banco da estalagem de Grünwald."}];
  }
  if (quest.id==="realm_voices" && quests.realm_voices==="active" && !quest.progress.every(p=>p.have>=p.need))
    return realmVoiceIds.filter(id=>!flags.realmVoices?.[id]).map(id=>site(zoneOf[id],id));
  if (quest.status==="em andamento" && quests[quest.id]==="active") {
    if (quest.id==="herbs") {
      const available=herbage.filter(id=>!s.harvested[id]);
      return available.length?available.map(id=>site("village",id)):[{...site("village","wait_morning"),restock:true}];
    }
    if (quest.id==="oldstone" && !flags.old_stone) return [site("village","old_stone")];
    if (quest.id==="voices") return ["brunna","elsbeth","gerda"].filter(id=>!talked[id]).map(id=>site("village",id));
    if (quest.id==="road" || quest.id==="forge") {
      const enemies=regions.village.enemies.filter(([,kind])=>kind==="wolf"?
        quest.id==="road" && kills.wolf<2:quest.id==="forge" || kills.bandit<3);
      const open=enemies.filter(([id])=>!s.cleared[id]);
      return open.length?open.map(([id])=>site("village",id)):[{...site("village","wait_morning"),restock:true}];
    }
  }
  const zone=quest.target==="nicasia"?(nicasiaVisitsVillage(s.campaign)?"village":"archives"):zoneOf[quest.target];
  return zone?[site(zone,quest.target)]:[];
}

// After the last mission of the last chapter the HUD used to go blank and the Diário only said
// "Capítulo concluído.", so the player could not tell whether something was missing. The card
// says the story pauses there (the heir is chapter 5, docs/project-state/CAMPANHA-E-CANONE.md)
// and points to what stays open: Otto's board, the village works and new crypt expeditions.
export const campaignRest={id:"campaign_rest",title:"Enquanto as Casas decidem",status:"livre",progress:[],resident:null,
  instruction:"A sucessão fica para depois. Até lá, há pedidos no quadro de Otto, obras em Grünwald e novas expedições à Cripta do Marco Partido."};
export const campaignCrowned={...campaignRest,title:succession.rest.title,instruction:succession.rest.instruction};
export function campaignResting(campaign) {
  return chapterNumber(campaign)===chapters.length && chapters.at(-1).missions.every(m=>campaign.quests[m.id]==="done");
}

function residentWaitPoint(s,id) {
  if (!s.residents[id]?.inside || !residentsAway(s.environment.hour) || s.campaign.civic?.injuries?.[id]) return null;
  return regions[s.zone].sites.wait_morning;
}

const waitForResident=(s,id)=>personName(id)+" já se recolheu. Espere até as 7h "+waitingPlaces[s.zone].where+".";

export function benchTask(s) {
  if (s.zone!=="village") return null;
  const quest=guidedMission(s.campaign);
  if (!quest) return null;
  const [target]=missionTargets(s,quest);
  if (target?.patrol) return "patrol";
  if (target?.restock) return quest.id==="herbs"?"herbs":"road";
  return null;
}

const restockHint=id=>id==="herbs"
  ?"Os canteiros já foram colhidos. Espere até a próxima manhã no banco da estalagem."
  :"A estrada está livre por hoje. Espere até a próxima manhã no banco da estalagem.";

// O texto e a seta do HUD devem refletir a mesma missão e o mesmo destino.
export function hudGuidance(s) {
  const quest=guidedMission(s.campaign);
  const destinations=quest?questDestinations(s,quest):[];
  return {objective:journeyObjective(s,quest,destinations),guide:questMarkers(s,quest,destinations)?.points??[]};
}

export function journeyObjective(s,quest=guidedMission(s.campaign),destinations=null) {
  if (!quest) return campaignResting(s.campaign) ? {...(s.campaign.flags.heir?campaignCrowned:campaignRest),progress:[]} : null;
  const name=personName(quest.target);
  destinations??=questDestinations(s,quest);
  const contact=destinations.length===1 && destinations[0].id===quest.target ? destinations[0].zone : null;
  const where=contact && contact!==s.zone ? (contact==="hall" || contact==="archives" ? " no " : " em ")+regionNames[contact] : "";
  let instruction=quest.detail;
  if (quest.status==="pronta para entregar" && name) instruction="Volte e fale com "+name+where+".";
  else if (quest.id==="invitation") instruction="Receba o convite com Brunna na forja.";
  else if (quest.status==="disponível" && name && quest.target!=="nicasia") instruction="Fale com "+name+where+".";
  const progress=quest.status==="em andamento" ? quest.progress.filter(p=>p.have<p.need) : [];
  if (destinations[0]?.instruction) instruction=destinations[0].instruction;
  else if (destinations.length===1 && destinations[0].zone===s.zone) {
    const {id}=destinations[0];
    if (destinations[0].restock) instruction=restockHint(quest.id);
    else if (residentWaitPoint(s,id)) instruction=waitForResident(s,id);
  }
  const actor=s.residents[quest.target];
  const resident=actor && !actor.inside && destinations.some(dest=>dest.id===quest.target && dest.zone===s.zone)
    ? quest.target : null;
  const detour=destinations[0]?.detour;
  return {id:quest.id,title:detour?"Saída da cripta":quest.title,instruction,
    progress:detour?[]:progress,status:quest.status,resident};
}

export function questMarkers(s,quest=guidedMission(s.campaign),destinations=null) {
  if (!quest) return null;

  const points=[];
  let note=null;
  const here=s.zone==="crypt"?s.cryptHere():null;
  destinations??=questDestinations(s,quest);
  for (const destination of destinations) {
    const {zone,id}=destination;
    // In the crypt a target in another chamber is reached through the next door.
    if (zone==="crypt" && s.zone==="crypt") {
      const def=cryptEnemies(s.campaign.expedition).find(([enemy])=>enemy===id);
      const [x,y]=regions.crypt.sites[id]??def?.slice(2)??[0,0];
      const goal=cryptChamberOf(x,y);
      const door=goal>=0 && goal!==here.chamber?cryptWay(here.chamber,goal,here.variant):null;
      if (door) {
        if (!points.length) {
          points.push({x:(door.span[0]+door.span[1])/2,y:door.at-door.direction*16});
          note="Próxima passagem · "+(door.chamber!=null?cryptChambersName(door.chamber):regionNames[door.to]);
        }
        continue;
      }
    }
    if (zone!==s.zone) {
      const exit=nextPassageAccess(s.zone,zone,s.campaign,s.cleared,here);
      if (exit && !points.length) {
        points.push(exit.point);
        note=exit.restriction??"Próxima passagem para "+exit.point.name;
      }
      continue;
    }
    if (destination.instruction) note=destination.instruction;
    if (!id) continue;
    const resident=s.residents[id];
    const coords=regions[zone].sites[id];
    if (resident && !resident.inside) {points.push({x:resident.x,y:resident.y});continue;}
    if (coords) {
      points.push({x:coords[0],y:coords[1]});
      if (destination.restock) note=restockHint(quest.id);
      continue;
    }
    const enemy=s.enemies.find(e=>e.id===id && e.hp>0);
    const spawn=regions[zone].enemies.find(def=>def[0]===id);
    if (enemy || spawn) {points.push({x:enemy?.x??spawn[2],y:enemy?.y??spawn[3]});continue;}
    const rest=residentWaitPoint(s,id);
    if (rest && !points.some(p=>p.x===rest[0] && p.y===rest[1])) {
      points.push({x:rest[0],y:rest[1]});
      note=destinations.length===1?waitForResident(s,id):"Espere os moradores até as 7h "+waitingPlaces[s.zone].where+".";
    }
  }
  return {title:destinations[0]?.detour?"Saída da cripta":quest.title,points,note};
}

export function residentMarker(s) {
  const id=s.campaign.trackedResident;
  const name=personName(id);
  if (typeof id!=="string" || !name) return null;

  const flags=s.campaign.flags;
  const duty=id==="konrad"?flags.konradDuty:null;
  const post=duty==="wait"?flags.konradPost:null;
  const postNote="Espera no posto combinado.";
  const present=id!=="nicasia" || s.residentDefinitions(s.zone).nicasia;
  const resident=present && Object.hasOwn(s.residents,id)?s.residents[id]:null;
  if (resident && !resident.inside) {
    const point={x:resident.x,y:resident.y};
    if (duty==="follow") return {name,point,note:"Está acompanhando você."};
    if (post) return {name,point,note:postNote};
    const meeting=resident.activity==="na reunião" || resident.activity==="conversando na praça";
    const note=resident.covered?(meeting?"Na reunião, ao abrigo da chuva.":"Ao abrigo da chuva."):
      meeting?"Na reunião dos moradores.":null;
    return {name,point,note};
  }

  const zone=resident?s.zone:post?.zone??Object.keys(regions).find(zone=>Object.hasOwn(s.residentDefinitions(zone),id));
  if (!Object.hasOwn(regions,zone)) return null;
  if (zone!==s.zone) {
    const passage=nextPassageAccess(s.zone,zone,s.campaign,s.cleared,s.zone==="crypt"?s.cryptHere():null);
    if (!passage) return {name,point:null,note:`Destino · ${regionNames[zone]}`};
    const direction=passage.restriction??`Próxima passagem · ${passage.point.name}`;
    return {name,point:passage.point,note:post?`${postNote} ${direction}`:direction};
  }
  if (s.campaign.civic?.injuries?.[id])
    return {name,point:null,note:"Em recuperação. Volte quando retomar as atividades."};
  const rest=resident?.inside && residentsAway(s.environment.hour)?regions[s.zone].sites.wait_morning:null;
  return {name,point:rest?{x:rest[0],y:rest[1]}:null,
    note:rest?"Já se recolheu. Espere o amanhecer "+waitingPlaces[s.zone].where+".":"Indisponível no momento."};
}
