import { nicasiaVisitsVillage, trackableStatuses } from "./campaign.js";
import { nextPassage, regions } from "./regions.js";

const site=(zone,id)=>({zone,id});
const zoneOf={
  konrad:"village",elsbeth:"village",brunna:"village",gerda:"village",otto:"village",crossing:"village",
  signe:"city",mathilde:"city",rikard:"city",beatrice:"hall",kian:"hall"
};
const gateOrder=["crypt-sentry","crypt-captain","crypt-guardian"];
const herbage=["herb_north","herb_east","herb_south"];
const delegates=["falkenberg","eichenwald","silberhain"];

function questDestinations(s,quest) {
  const {quests,flags,talked,kills}=s.campaign;
  if (quest.id==="guardian") {
    const stage=gateOrder.find(id=>!s.cleared[id]);
    return stage?[site("crypt",stage)]:[];
  }
  if (quest.id==="delegations") return delegates
    .filter(id=>!flags.houseBriefs?.[id]).map(id=>site("hall",id));
  if (quest.id==="ending" && flags.betrothed) return [site("village","wedding")];
  if (quest.id==="field_review") return [site("village","nicasia")];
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

export function questMarkers(s) {
  const id=s.campaign.trackedQuest;
  if (!id) return null;
  const chapters=[s.journal(1),s.journal(2),s.journal(3)];
  const quest=chapters.flatMap(chapter=>chapter.missions).find(q=>q.id===id && trackableStatuses.includes(q.status));
  if (!quest) return null;

  const points=[];
  let note=null;
  for (const destination of questDestinations(s,quest)) {
    const {zone,id}=destination;
    if (zone!==s.zone) {
      const passage=nextPassage(s.zone,zone);
      if (passage && !points.length) {
        points.push(passage);
        note="Próxima passagem para "+passage.name;
      }
      continue;
    }
    const resident=s.residents[id];
    const coords=regions[zone].sites[id];
    if (resident && !resident.inside) {points.push({x:resident.x,y:resident.y});continue;}
    if (coords) {
      points.push({x:coords[0],y:coords[1]});
      if (destination.restock) note="Aguarde o próximo amanhecer para retomar a busca.";
      continue;
    }
    const enemy=s.enemies.find(e=>e.id===id && e.hp>0);
    const spawn=regions[zone].enemies.find(def=>def[0]===id);
    if (enemy || spawn) {points.push({x:enemy?.spawnX??spawn[2],y:enemy?.spawnY??spawn[3]});continue;}
    const rest=regions[zone].sites.wait_morning;
    if (resident?.inside && s.environment.night && rest && !points.some(p=>p.x===rest[0] && p.y===rest[1])) {
      points.push({x:rest[0],y:rest[1]});
      note="Espere os moradores retomarem suas atividades.";
    }
  }
  return {title:quest.title,points,note};
}
