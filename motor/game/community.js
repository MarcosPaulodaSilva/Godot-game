import { personName, personalAdjustment, recordCareMemory } from "./social.js";
import { curfewHour, dayAt } from "./clock.js";
import data from "./data/reference.json" with {type:"json"};
import { recordMissedUrgent } from "./social.js";

const goods={security:["bandit_token",7,"konrad"],supplies:["wolf_pelt",6,"otto"],medicine:["silverleaf",9,"elsbeth"]};
const works={palisade:["security",11],infirmary:["medicine",10],storehouse:["supplies",9]};
const keys=["security","supplies","medicine","morale"];
const shadowInjuryCause="Ataque durante a retirada para casa";
const done=(s,id)=>s.campaign.quests[id]==="done";
const occupied=(s,id)=>s.campaign.bag[id]??0;
const gift=(s,id,n=1)=>{s.campaign.bag[id]=occupied(s,id)+n;};
const dayOf=s=>dayAt(s.seconds);
const say=(text,choices=[])=>({text,choices:choices.map(([id,label])=>({id,label}))});

// What the village does with a material, read from the same tables the actions above use.
const reserveNames={security:"segurança",supplies:"suprimentos",medicine:"remédios"};
const favorGifts={brunna:"red_tonic",gerda:"silverleaf"};
export function communityItemUses(id) {
  const uses=[];
  for (const [key,[item,,npc]] of Object.entries(goods)) {
    if (item!==id) continue;
    uses.push({npc,text:`reforça as reservas de ${reserveNames[key]} de Grünwald`});
    for (const [work,[metric]] of Object.entries(works))
      if (metric===key) uses.push({npc:data.works[work].npc,text:`material para a obra ${data.works[work].name}`});
    // Only the supply and medicine requests take items from the bag; the others count kills or coins.
    if (!["supplies","medicine"].includes(key)) continue;
    const board=[Object.hasOwn(data.daily,key) && `${data.daily[key].name} (2)`,Object.hasOwn(data.needs,key) && `${data.needs[key].name} (${data.needs[key].need})`].filter(Boolean);
    if (board.length) uses.push({npc:"otto",text:`pedidos que podem aparecer no quadro: ${board.join(" e ")}`});
  }
  if (id==="silverleaf") uses.push({npc:null,text:"Cuida de moradores feridos"});
  return uses;
}
export const communityItemSources=id=>Object.entries(favorGifts).filter(([,item])=>item===id).map(([npc])=>npc);

export function civicState(s) {
  const civic=s.campaign.civic??={
    metrics:{security:68,supplies:64,medicine:60,morale:66},works:{},relations:{},
    reputation:0,contributions:0,daily:null,urgent:null,places:{},kills:{},memories:{},titles:{},title:"",
    favors:{},injuries:{},lastDay:dayOf(s),lastBreaches:s.campaign.flags.nightBreaches??0
  };
  civic.injuries??={};
  return civic;
}

function change(state,key,value) {
  state.metrics[key]=Math.max(0,Math.min(100,state.metrics[key]+value));
}
export function recordHouseSupport(s,pledge) {
  change(civicState(s),pledge.metric,pledge.amount);
}

export function recordNightDefense(s) {
  const state=civicState(s),day=dayOf(s);
  if (state.nightDefense?.day!==day) state.nightDefense={day,defeated:0};
  state.nightDefense.defeated++;
}

export function recordShadowInjury(s,id) {
  const state=civicState(s);
  if (state.injuries[id]) return;
  state.injuries[id]={severity:2,day:dayOf(s),cause:shadowInjuryCause};
  change(state,"medicine",-2);
}

// Nights the player spends in Grünwald are played out on the map. A night spent elsewhere,
// asleep at the inn or waiting for the morning is settled at dawn by the village's own defense:
// the security reserve, Konrad on his rounds and the lantern at the crossing.
const watchedNight=20;
const villagers=["otto","gerda","brunna","henning","eliza","elsbeth"];
export function recordNightPresence(s,dt) {
  const state=civicState(s),day=dayOf(s);
  if (state.nightWatch?.day!==day) state.nightWatch={day,seconds:0};
  state.nightWatch.seconds+=dt;
}
export function konradGuardsVillage(s) {
  const flags=s.campaign.flags;
  if (flags.konradHp===0) return false;
  const duty=flags.konradDuty??"post";
  return duty==="post" || duty==="wait" && (flags.konradPost?.zone??"village")==="village";
}
export function nightOutlook(s,state=civicState(s)) {
  const guard=konradGuardsVillage(s);
  const lit=s.campaign.flags.work==="lanterna" && done(s,"inspect");
  const strength=state.metrics.security+(guard?12:0)+(lit?4:0);
  return {guard,strength,risk:strength>=52?"firme":strength>=42?"frágil":"exposta"};
}

// In the morning Elsbeth walks to the door of a neighbour who is recovering at home.
export function elsbethRounds(def,injuries,definitions) {
  const patient=Object.keys(injuries??{}).find(id=>id!=="elsbeth" && definitions[id]?.home);
  if (!def || !patient || injuries.elsbeth) return def;
  return {...def,errands:[{from:7.5,to:9.5,point:definitions[patient].home,
    activity:`visitando ${personName(patient)??patient} em recuperação`}]};
}

export function finishVillageNight(s) {
  const state=civicState(s),day=dayOf(s)-1,flags=s.campaign.flags;
  const defeated=state.nightDefense?.day===day?state.nightDefense.defeated:0;
  let breaches=Object.keys(flags.raidReachedSquare??{}).length;
  const wounded=Object.keys(state.injuries).filter(id=>{
    const injury=state.injuries[id];
    return injury.day===day && injury.cause===shadowInjuryCause;
  });
  const watched=state.nightWatch?.day===day && state.nightWatch.seconds>=watchedNight;
  delete state.nightDefense;
  delete state.nightWatch;
  let absent=false,guard;
  if (!watched && !breaches && day>=1) {
    const outlook=nightOutlook(s,state);
    guard=outlook.guard;
    if (outlook.risk!=="firme") {
      absent=true;breaches=1;
      // advanceCivic charges the reserves for each new breach, as it does after a night on the map.
      flags.nightBreaches=(flags.nightBreaches??0)+1;
      const exposed=villagers.filter(id=>!state.injuries[id]);
      if (outlook.risk==="exposta" && exposed.length) {
        const id=exposed[(day*7)%exposed.length];
        state.injuries[id]={severity:2,day,cause:shadowInjuryCause};
        change(state,"medicine",-2);
        wounded.push(id);
      }
    }
  }
  if (!breaches && !defeated && !wounded.length) return;
  state.lastNight={day,defeated,breaches,wounded};
  if (absent) Object.assign(state.lastNight,{absent,guard,reported:false});
  if (defeated && !breaches) change(state,"morale",2);
}

// Each reserve settles, at its usual daily pace, on what the village sustains by itself.
// Contributions lift a reserve above that level for a few days; works, finished missions and
// the support of a House raise the level itself, and wounded neighbours lower the spirits.
const dailyPace={security:s=>done(s,"road")?2:.5,supplies:()=>2,medicine:s=>done(s,"herbs")?2.5:1,morale:()=>1};
export function villageTargets(s,state=civicState(s)) {
  const flags=s.campaign.flags,guardian=flags.guardian?1:0;
  const pledge=flags.housePledge;
  const support=key=>pledge?.metric===key && Number.isFinite(pledge.amount)?Math.round(pledge.amount/2):0;
  const level=id=>state.works[id]?.level??0;
  const helped=Object.keys(data.quests).filter(id=>done(s,id)).length;
  const wounded=Object.keys(state.injuries).length;
  return {
    security:44+(done(s,"road")?12:0)+6*level("palisade")+6*guardian+support("security"),
    supplies:46+(done(s,"road")?6:0)+(done(s,"delivery")?6:0)+6*level("storehouse")+support("supplies"),
    medicine:44+(done(s,"herbs")?10:0)+6*level("infirmary")+support("medicine"),
    morale:48+2*Math.min(5,helped)+2*Math.min(5,levelSum(state))+5*guardian-3*wounded+support("morale")
  };
}

function relation(s,id) {
  const bond=data.bonds[id];
  return Math.max(-5,Math.min(10,(bond && done(s,bond.quest)?bond.min:0)+(civicState(s).relations[id]??0)+personalAdjustment(s.campaign,id)));
}
function take(s,id,n) {
  if (occupied(s,id)<n) return false;
  s.campaign.bag[id]-=n;
  return true;
}
function crowns(s,n) {
  if (s.campaign.coins<n) return false;
  s.campaign.coins-=n;
  return true;
}
function reward(s,xp,coins=0) {
  s.campaign.xp+=xp;
  s.campaign.coins+=coins;
}
function donate(state) {
  state.contributions++;
  if (state.contributions%4===0) state.reputation++;
}
// The 12-crown shares that still separate a work from its next level (0 once it is finished).
function workShares(p,def) {return p.level<def.max?Math.ceil(Math.max(0,def.need[p.level+1]-p.progress)/12):0;}
function project(state,id) {return state.works[id]??={progress:0,level:0};}
function levelSum(state) {return Object.values(state.works).reduce((n,w)=>n+w.level,0);}
function currentDaily(s,state) {
  const day=dayOf(s);
  if (state.daily?.day!==day) state.daily={day,id:Object.keys(data.daily)[(day*17+5)%4],status:"available",bandit:0,wolf:0,project:0};
  return state.daily;
}
export function settleUrgentRequest(s,state=civicState(s)) {
  const task=state.urgent;
  if (task?.status!=="active") return;
  // Earlier saves could record the full donation while leaving the request active.
  if (task.day>=state.lastDay && task.id==="morale" && ready(s,task,true)) {
    completeTask(s,state,task,data.needs.morale,true);
    return;
  }
  if (task.day>=dayOf(s)) return;
  task.status="expired";
  // Saves from before expiration was recorded may already include this day's penalty.
  if (task.day<state.lastDay) return;
  change(state,task.id,-3);
  recordMissedUrgent(s,task.id,data.needs[task.id].name);
}
function currentUrgent(s,state) {
  const day=dayOf(s);
  if (state.urgent?.day!==day) {
    settleUrgentRequest(s,state);
    const id=keys.reduce((a,b)=>state.metrics[a]<=state.metrics[b]?a:b);
    state.urgent={day,id,status:state.metrics[id]<48?"available":"none",progress:0};
  }
  return state.urgent;
}
function ready(s,task,urgent=false) {
  if (urgent) {
    if (task.id==="security" || task.id==="morale") return task.progress>=data.needs[task.id].need;
    return occupied(s,goods[task.id][0])>=data.needs[task.id].need;
  }
  switch(task.id) {
    case "roadwatch":return task.bandit>=2 && task.wolf>=1;
    case "supplies":return occupied(s,"wolf_pelt")>=2;
    case "medicine":return occupied(s,"silverleaf")>=2;
    case "works":return task.project>=20;
  }
}
function completeTask(s,state,task,def,urgent) {
  if (["medicine","supplies"].includes(task.id)) take(s,goods[task.id][0],urgent?def.need:2);
  task.status="done";
  reward(s,def.xp,def.gold??def.reward);
  if (urgent) {change(state,task.id,12);change(state,"morale",3);state.reputation++;}
}
function taskAction(s,state,task,action,urgent=false) {
  if (!done(s,"road") || task.status==="none") return say("O quadro ainda não tem esse pedido.");
  const def=(urgent?data.needs:data.daily)[task.id];
  if (action==="accept" && task.status==="available") task.status="active";
  if (action==="donate" && urgent && task.id==="morale" && task.status==="active") {
    if (!ready(s,task,true) && !crowns(s,def.need)) return say(`O fundo precisa de ${def.need} coroas disponíveis.`);
    task.progress=def.need;
    action="complete";
  }
  if (action==="complete" && task.status==="active" && ready(s,task,urgent)) {
    completeTask(s,state,task,def,urgent);
    return say("Pedido concluído. Grünwald recebeu sua ajuda.");
  }
  if (task.status==="done") return say("Pedido concluído hoje.");
  const choice=task.status==="available"?"accept":ready(s,task,urgent)?"complete":urgent&&task.id==="morale"?"donate":null;
  return say(def.desc,choice?[[`${urgent?"urgent":"daily"}:${choice}`,{accept:"Aceitar pedido",complete:"Entregar pedido",donate:"Contribuir com 25 coroas"}[choice]]]:[]);
}

export function recordDiscovery(s,id) {
  const state=civicState(s);
  if (Object.hasOwn(data.places,id) && !state.places[id]) {
    state.places[id]={day:dayOf(s),hour:s.hour};
    reward(s,data.places[id].xp);
  }
}
export function recordCivicKill(s,kind) {
  const state=civicState(s);
  state.kills[kind]=(state.kills[kind]??0)+1;
  const daily=currentDaily(s,state);
  if (daily.id==="roadwatch" && daily.status==="active" && ["bandit","wolf"].includes(kind)) daily[kind]++;
  const urgent=currentUrgent(s,state);
  if (urgent.id==="security" && urgent.status==="active" && ["bandit","wolf","shadow"].includes(kind)) urgent.progress++;
}

export function advanceCivic(s) {
  const state=civicState(s),day=dayOf(s),breaches=s.campaign.flags.nightBreaches??0;
  if (s.zone==="village" && state.lastNight?.reported===false) {
    state.lastNight.reported=true;
    const wounded=state.lastNight.wounded.map(id=>personName(id)??id).join(", ");
    s.notify?.(wounded?`Durante a noite, sombras chegaram à praça e feriram ${wounded}.`:
      "Durante a noite, sombras chegaram à praça de Grünwald.","warn");
  }
  if (s.zone==="village") {
    recordDiscovery(s,"village");
    if (s.player.x>306) recordDiscovery(s,"bridge");
    if (s.player.x>410) recordDiscovery(s,"danger");
    if (s.player.x>460 && s.player.y< -151) recordDiscovery(s,"gate");
  }
  if (s.zone==="crypt") {
    recordDiscovery(s,"ruins");
    if (s.player.y< -127) recordDiscovery(s,"warden");
  }
  if (breaches>state.lastBreaches) {
    const count=breaches-state.lastBreaches;
    change(state,"security",-count*2);
    change(state,"supplies",-count);
    change(state,"morale",-count*2);
    state.lastBreaches=breaches;
  }
  if (s.campaign.flags.konradHp===0 && !state.injuries.konrad)
    state.injuries.konrad={severity:2,day,cause:"Ronda noturna"};
  if (day>state.lastDay) {
    const days=day-state.lastDay;
    settleUrgentRequest(s,state);
    const targets=villageTargets(s,state);
    for (const key of keys) {
      const gap=targets[key]-state.metrics[key];
      change(state,key,Math.sign(gap)*Math.min(Math.abs(gap),days*dailyPace[key](s)));
    }
    state.metrics.security=Math.max(state.metrics.security,34+8*project(state,"palisade").level);
    state.metrics.supplies=Math.max(state.metrics.supplies,32+8*project(state,"storehouse").level);
    state.metrics.medicine=Math.max(state.metrics.medicine,30+8*project(state,"infirmary").level);
    for (const id of Object.keys(state.injuries)) {
      if ((state.injuries[id].severity-=days)<=0) delete state.injuries[id];
    }
    state.lastDay=day;
    recordDiscovery(s,"dawn");
  }
  const tests={
    first_help:Object.keys(data.quests).some(id=>done(s,id)),road_guard:done(s,"road")&&state.metrics.security>=60,
    chronicler:Object.keys(state.places).length>=6,bestiary:Object.keys(state.kills).length>=4,
    builder:levelSum(state)>=5,storyteller:state.compiled,
    trusted:Object.keys(data.bonds).filter(id=>relation(s,id)>=data.bonds[id].min).length>=3,warden:s.campaign.flags.guardian
  };
  for (const id of Object.keys(tests)) if (tests[id] && !state.titles[id]) {
    state.titles[id]={day};
    reward(s,data.titles[id].xp);
  }
}

function eligible(s,state,id) {
  return {otto_village:true,konrad_road:done(s,"road")||state.places.danger,
    elsbeth_leaf:done(s,"herbs")||occupied(s,"silverleaf"),brunna_iron:done(s,"forge")||occupied(s,"bandit_token"),
    gerda_stone:done(s,"oldstone")||state.places.oldstone,ruins_echo:state.places.ruins,
    night_watch:state.places.dawn,common_work:levelSum(state)>0}[id];
}

export function communityOptions(s,npc) {
  const t=civicState(s),options=[];
  if (npc==="otto" && done(s,"road")) {
    options.push(["daily:show","Pedido do dia"]);
    if (currentUrgent(s,t).status!=="none") options.push(["urgent:show","Necessidade urgente"]);
  }
  for (const [id,def] of Object.entries(data.works))
    if (def.npc===npc) options.push([`work:${id}`,def.name]);
  for (const [key,[,,giver]] of Object.entries(goods))
    if (giver===npc) options.push([`support:${key}`,"Doar material à vila"]);
  for (const [id,d] of Object.entries(data.memories))
    if (d.speaker===npc && eligible(s,t,id) && !t.memories[id]) options.push([`memory:${id}`,d.name]);
  if (npc==="gerda") {
    if (Object.keys(t.places).length>=4 && !t.notes) options.push(["notes","Compartilhar crônicas"]);
    if (Object.keys(t.memories).length>=6 && !t.compiled) options.push(["compile","Organizar o arquivo"]);
  }
  const bond=data.bonds[npc];
  if (bond && relation(s,npc)>=bond.min && t.favors[npc]!==dayOf(s)) options.push(["favor",bond.name]);
  if (t.injuries[npc]) options.push(["care:show","Cuidar do ferimento"]);
  if (npc==="elsbeth") for (const id of Object.keys(t.injuries))
    if (id!=="elsbeth") options.push([`clinic:${id}:show`,`Perguntar pelo ferimento de ${personName(id)??id}`]);
  return options.map(([id,label])=>({id,label}));
}

export function communityAction(s,npc,choice) {
  if (typeof choice!=="string") return null;
  const t=civicState(s);
  const [group,id,method]=choice.split(":");
  if (group==="daily" && npc==="otto") return taskAction(s,t,currentDaily(s,t),id);
  if (group==="urgent" && npc==="otto") return taskAction(s,t,currentUrgent(s,t),id,true);
  if (group==="work" && Object.hasOwn(data.works,id) && data.works[id].npc===npc) {
    const [key,gain]=works[id];
    const p=project(t,id), def=data.works[id];
    if (p.level===def.max) return say("A obra está concluída.");
    const contribute=(gold)=>{
      const contribution=gold?12:gain;
      p.progress+=contribution;change(t,"morale",.5);donate(t);
      const task=currentDaily(s,t);
      if (task.id==="works" && task.status==="active") task.project+=contribution;
      if (p.progress>=def.need[p.level+1]) {p.level++;t.reputation++;change(t,"morale",4);}
    };
    if (method==="gold" || method==="material") {
      const paid=method==="gold" ? crowns(s,12):take(s,goods[key][0],1);
      if (!paid) return say("Essa contribuição ainda não está disponível na sua bolsa.");
      contribute(method==="gold");
    }
    // One choice pays every 12-crown share the next level still needs, instead of a click per share.
    if (method==="level") {
      const shares=workShares(p,def);
      if (!shares || !crowns(s,12*shares)) return say("Essa contribuição ainda não está disponível na sua bolsa.");
      for (let i=0;i<shares;i++) contribute(true);
    }
    const shares=workShares(p,def),choices=p.level<def.max?[[`work:${id}:gold`,"Contribuir 12 coroas"],[`work:${id}:material`,"Contribuir com material"]]:[];
    if (shares>1 && s.campaign.coins>=12*shares) choices.splice(1,0,[`work:${id}:level`,`Pagar o nível ${p.level+1} (${12*shares} coroas)`]);
    return say(`${def.desc} · nível ${p.level}/${def.max} · ${p.progress}/${def.need[Math.min(def.max,p.level+1)]}`,choices);
  }
  if (group==="support" && Object.hasOwn(goods,id) && goods[id][2]===npc) {
    const [item,value]=goods[id];
    if (!take(s,item,1)) return say("Você ainda precisa desse material na bolsa.");
    change(t,id,value);change(t,"morale",1);donate(t);t.relations[npc]=(t.relations[npc]??0)+.25;
    return say("Material entregue às reservas de Grünwald.");
  }
  if (group==="memory" && Object.hasOwn(data.memories,id)) {
    const memory=data.memories[id];
    if (memory.speaker!==npc || !eligible(s,t,id)) return say("Essa conversa ainda não está disponível.");
    if (!t.memories[id]) {t.memories[id]={day:dayOf(s)};reward(s,memory.xp);}
    return say(memory.text);
  }
  if (npc==="gerda" && group==="notes" && !t.notes && Object.keys(t.places).length>=4) {
    t.notes=true;reward(s,30);return say("Gerda acrescentou suas descobertas ao relato de Grünwald.");
  }
  if (npc==="gerda" && group==="compile" && !t.compiled && Object.keys(t.memories).length>=6) {
    t.compiled=true;t.reputation++;reward(s,45,35);return say("As memórias agora fazem parte do Arquivo de Grünwald.");
  }
  if (group==="favor" && Object.hasOwn(data.bonds,npc)) {
    const d=data.bonds[npc];
    if (relation(s,npc)<d.min || t.favors[npc]===dayOf(s)) return say("Este favor ainda não está disponível.");
    const p=s.player;
    if (npc==="elsbeth" && p.hp>=p.maxHp || npc==="otto" && p.hp>=p.maxHp && p.stamina>=s.maxStamina()) return say("Guarde esse cuidado para quando precisar.");
    if (npc==="konrad") change(t,"security",3);
    if (npc==="elsbeth") p.hp=p.maxHp;
    if (npc==="brunna") gift(s,"red_tonic");
    if (npc==="otto") {p.hp=Math.min(p.maxHp,p.hp+Math.ceil(p.maxHp*.3));p.stamina=s.maxStamina();change(t,"morale",1);}
    if (npc==="gerda") gift(s,"silverleaf");
    t.favors[npc]=dayOf(s);return say(d.desc);
  }
  if (group==="care" || group==="clinic" && npc==="elsbeth") {
    const patient=group==="care"?npc:id;
    const operation=group==="care"?id:method;
    const injury=t.injuries[patient];
    if (!injury) return say("Esse morador está recuperado.");
    if (patient==="konrad" && s.campaign.flags.konradHp===0)
      return say("Já cuidei do ferimento de Konrad. Ele vai ficar em repouso até amanhecer.");
    if (injury.cared===dayOf(s)) return say("O morador já recebeu cuidados hoje.");
    if (operation==="herb" || operation==="gold") {
      if (!(operation==="herb"?take(s,"silverleaf",1):crowns(s,8+injury.severity*4))) return say("Faltam recursos para o cuidado.");
      injury.cared=dayOf(s);injury.severity--;
      if (injury.severity===0) delete t.injuries[patient];
      change(t,"morale",2);t.relations[patient]=(t.relations[patient]??0)+1;
      recordCareMemory(s,patient);
      const name=personName(patient)??"O morador";
      return say(injury.severity>0?`${name} ainda precisa repousar.`:`${name} já pode voltar ao trabalho.`);
    }
    const prefix=group==="clinic"?`clinic:${patient}`:"care";
    return say(injury.cause,[[prefix+":herb","Cuidar com Folha-prata"],[prefix+":gold",`Cuidar com ${8+injury.severity*4} coroas`]]);
  }
  return null;
}

// Works that still take crowns, with who takes them: the purse reminder names them.
export function openWorks(s) {
  const t=civicState(s);
  return Object.entries(data.works).filter(([id,def])=>project(t,id).level<def.max).map(([,def])=>({name:def.name,npc:def.npc}));
}

export function communityView(s) {
  const t=civicState(s);
  const daily=currentDaily(s,t),urgent=currentUrgent(s,t);
  const status=(task,isUrgent)=>task.status==="active" && ready(s,task,isUrgent)?"ready":task.status;
  return {
    metrics:t.metrics,projects:Object.entries(data.works).map(([id,info])=>({...info,...project(t,id)})),
    daily:done(s,"road")?{...data.daily[daily.id],...daily,status:status(daily,false)}:null,
    urgent:done(s,"road")&&urgent.status!=="none"?{...data.needs[urgent.id],...urgent,status:status(urgent,true)}:null,
    relations:Object.fromEntries(Object.keys(data.bonds).map(id=>[id,relation(s,id)])),
    places:Object.entries(t.places).map(([id,info])=>({id,...data.places[id],...info})),
    bestiary:t.kills,memories:Object.entries(t.memories).map(([id,info])=>({id,...data.memories[id],...info})),
    titles:Object.entries(data.titles).map(([id,def])=>({id,...def,unlocked:!!t.titles[id]})),
    activeTitle:t.title,injuries:t.injuries,targets:villageTargets(s,t),night:nightOutlook(s,t)
  };
}


export function villageChatter(s,start=false) {
  const t=civicState(s),day=dayOf(s);
  if (s.zone!=="village" || s.hour<18.55 || s.hour>=curfewHour) return null;
  const news={
    stores:{pair:["otto","brunna"],lines:[["otto","Alguém mexeu numa reserva. Vou conferir o que falta antes de servir."],
      ["brunna","Separe a peça de reposição. Se a conta fechar hoje, ninguém precisa parar o trabalho amanhã."]]},
    watch:{pair:["konrad","elsbeth"],lines:[["konrad","Encontrei marcas de sombra perto da praça. Algumas chegam até o poço."],
      ["elsbeth","Deixe um recado para os moradores. Quem chegar pela estrada não vai saber por onde desviar."]]},
    defense:{pair:["konrad","elsbeth"],lines:[["konrad","O viajante enfrentou as sombras. Nenhuma chegou à praça."],
      ["elsbeth","Bom saber. Hoje o pessoal pode ficar na praça até eu fechar o posto."]]},
    road:{pair:["gerda","otto"],lines:[["gerda","As rodas passaram na margem alta sem arrancar outra estaca."],
      ["otto","Então amanhã eu consigo receber a farinha antes de pôr o caldo no fogo."]]},
    security:{pair:["konrad","elsbeth"],lines:[["konrad","A paliçada não segura outra noite como a de ontem. Vou pedir ajuda no quadro de Otto."],
      ["elsbeth","Peça logo. Prefiro gastar pano com cerca do que com curativo."]]},
    supplies:{pair:["otto","eliza"],lines:[["otto","A despensa não fecha a semana. Amanhã o caldo vai sair mais ralo."],
      ["eliza","Eu colho o que der nos canteiros do sul. Uma pele de lobo também ajudaria a trocar por farinha."]]},
    medicine:{pair:["elsbeth","gerda"],lines:[["elsbeth","Sobraram três frascos no posto. Estou guardando para quem não consegue andar."],
      ["gerda","Na margem ainda tem Folha-prata. Quem for colher, que deixe o broto novo."]]},
    morale:{pair:["gerda","eliza"],lines:[["gerda","Hoje quase ninguém falou na reunião."],
      ["eliza","Gente cansada fica quieta. Uma boa notícia da estrada resolveria mais que discurso."]]}
  };
  const low=keys.filter(key=>t.metrics[key]<48).sort((a,b)=>t.metrics[a]-t.metrics[b])[0];
  const stories=s.campaign.social?.debts??{};
  const lastNight=t.lastNight?.day===day-1?t.lastNight:null;
  const variant=t.chatter?.day===day?t.chatter.variant:
    stories["property:village_crate"]?"stores":lastNight?.breaches?"watch":lastNight?.defeated?"defense":
      low ?? (done(s,"inspect")?"road":"usual");
  const conversation=news[variant]??data.chatter[day%data.chatter.length];
  if (t.chatter?.day!==day) {
    if (!start) return null;
    const [a,b]=conversation.pair.map(id=>s.residents[id]);
    if (!a || !b || a.inside || b.inside || a.activity!=="na reunião" || b.activity!=="na reunião" ||
        Math.hypot(a.x-b.x,a.y-b.y)>115) return null;
    t.chatter={day,started:s.seconds,variant};
  }
  const line=conversation.lines[Math.floor((s.seconds-t.chatter.started)/3.4)];
  return line?{speaker:line[0],listener:conversation.pair.find(id=>id!==line[0]),text:line[1]}:null;
}
