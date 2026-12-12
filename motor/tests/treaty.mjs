import test from "node:test";
import assert from "node:assert/strict";
import { Session } from "../game/session.js";
import { Menus } from "../game/menus.js";
import { campaignLetters, chapterNumber, createCampaign, interactCampaign, shardAtReliquary } from "../game/campaign.js";
import { councilScores, decideStances } from "../game/houses.js";
import { questMarkers } from "../game/objectives.js";
import { guestResidents, regions } from "../game/regions.js";
import { route } from "../game/routes.js";

const chapterThree=["road","herbs","forge","oldstone","voices","guardian","invitation","register","flour","caravan",
  "audience","dispatch","release","delivery","survey","plans","flood","relief","field_review","work","inspect",
  "confidence","delegations","council","ending"];
const done=ids=>Object.fromEntries(ids.map(id=>[id,"done"]));
const moveTo=(s,id)=>Object.assign(s.player,{x:s.residents[id].x,y:s.residents[id].y});

function afterChapterThree(ending="amizade",extra=[]) {
  const s=new Session({slot:"laboratorio"});
  Object.assign(s.campaign.quests,done(chapterThree),done(extra));
  Object.assign(s.campaign.flags,{guardian:true,ending,work:"abrigo",reportWitnesses:"anonimo",
    housePledge:{id:"eichenwald",metric:"supplies",amount:16}});
  s.campaign.bag.ancient_shard=1;
  s.lab.setHour(11);
  return s;
}

test("fechar o registro com Nicasia abre o Capítulo 4 sem escolher um vínculo",()=>{
  const c=createCampaign();
  Object.assign(c.quests,done(chapterThree.filter(id=>id!=="ending")));
  assert.equal(chapterNumber(c),3);
  const reply=interactCampaign(c,"nicasia",null,"archives");
  assert.match(reply.text,/cópia do termo/);
  assert.deepEqual(reply.choices,[]);
  assert.deepEqual(c.flags,{});
  assert.equal(c.quests.ending,"done");
  assert.equal(chapterNumber(c),4);
  const letter=campaignLetters(c).find(l=>l.id==="summons");
  assert.ok(letter?.unread);
  interactCampaign(c,"beatrice");
  assert.equal(c.quests.summons,"done");
  assert.equal(campaignLetters(c).find(l=>l.id==="summons").unread,false);
});

test("proposta e pedido de tempo legados levam ao Arquivo e preservam o histórico",()=>{
  for (const pending of ["betrothed","endingDeferred"]) {
    const g=afterChapterThree();
    delete g.campaign.quests.ending;
    delete g.campaign.flags.ending;
    g.campaign.flags[pending]=true;
    g.save();
    assert.ok(g.load());
    assert.match(g.journal(3).missions.find(m=>m.id==="ending").detail,/Volte ao Arquivo/);
    if (pending==="betrothed") assert.match(interactCampaign(g.campaign,"wedding","vows","village").text,/Encontre Nicasia no Arquivo/);
    assert.notEqual(g.campaign.quests.ending,"done");
    assert.match(interactCampaign(g.campaign,"nicasia",null,"archives").text,/podemos deixá-la para depois/);
    assert.equal(g.journal().currentChapter,4);
    assert.equal(g.campaign.flags[pending],true);
    assert.equal(g.campaign.flags.ending,undefined);
  }
});

test("escuta, amizade, aproximação e tempo ficam fora da progressão dos capítulos",()=>{
  const g=afterChapterThree();
  delete g.campaign.quests.ending;
  delete g.campaign.flags.ending;
  g.lab.visit("archives");
  moveTo(g,"nicasia");
  const topics=()=>g.interact("nicasia","topics").choices.map(({id})=>id);
  assert.ok(!topics().includes("bond:pace"));
  assert.ok(g.interact("nicasia","bond:margin").choices.some(o=>o.id==="bond:quiet"));
  g.interact("nicasia","bond:quiet");
  assert.equal(g.campaign.flags.nicasiaMargin,"respeitou");
  assert.ok(!topics().includes("bond:pace"));
  g.interact("nicasia");
  assert.equal(g.journal().currentChapter,4);
  assert.ok(topics().includes("bond:pace"));
  const chapterQuests={...g.campaign.quests};
  for (const [pace,status] of [["aproximar","Conhecendo-se melhor"],["amizade","Amizade"],["tempo","Tempo para conversar"]]) {
    assert.ok(g.interact("nicasia","bond:pace").choices.some(o=>o.id===`bond:${pace}`));
    g.interact("nicasia",`bond:${pace}`);
    g.save();
    assert.ok(g.load());
    assert.equal(g.campaign.flags.nicasiaPace,pace);
    assert.equal(g.view().bonds.find(bond=>bond.id==="nicasia").status,status);
    assert.deepEqual(g.campaign.quests,chapterQuests);
    assert.equal(g.campaign.flags.ending,undefined);
    assert.equal(g.campaign.flags.betrothed,undefined);
  }
});

test("o tratado de Henry precisa dos números de Rikard e Otto",()=>{
  const c=createCampaign();
  Object.assign(c.quests,done(chapterThree),done(["summons","north_guests"]));
  assert.match(interactCampaign(c,"henry").text,/dois números/);
  assert.equal(c.quests.treaty_counts,"active");
  assert.match(interactCampaign(c,"henry","comprovado").text,/Ainda faltam/);
  assert.match(interactCampaign(c,"rikard").text,/três carroças/);
  assert.match(interactCampaign(c,"otto").text,/Doze camas/);
  const prompt=interactCampaign(c,"henry");
  assert.deepEqual(prompt.choices.map(o=>o.id),["abrigo","escolta","comprovado"]);
  const {coins,xp}=c;
  interactCampaign(c,"henry","escolta");
  assert.equal(c.flags.treatyPromise,"escolta");
  assert.equal(c.quests.treaty_counts,"done");
  assert.equal(c.coins,coins+20);
  assert.equal(c.xp,xp+25);
});

test("cada Casa declara uma posição a partir do que viu",()=>{
  const state=(flags)=>({flags:{housePledge:{id:"falkenberg"},...flags}});
  assert.deepEqual(councilScores(state({})),{falkenberg:1,eichenwald:-1,silberhain:0},"a afinidade da bíblia");
  assert.deepEqual(councilScores(state({treatyPromise:"escolta",escortPlan:"avancar",councilTestimony:"ambos"})),
    {falkenberg:0,eichenwald:-1,silberhain:0});
  const s=state({treatyPromise:"comprovado",escortPlan:"proteger",councilTestimony:"julian"});
  const speeches=decideStances(s);
  assert.equal(speeches.length,3);
  assert.deepEqual(s.flags.houseStances,{falkenberg:"julian",eichenwald:"julian",silberhain:"julian"},"um relato inclina quem estava indeciso");
  const henry=state({treatyPromise:"abrigo",escortPlan:"avancar",councilTestimony:"henry",housePledge:{id:"silberhain"}});
  decideStances(henry);
  assert.deepEqual(henry.flags.houseStances,{falkenberg:"julian",eichenwald:"henry",silberhain:"henry"});
});

test("Leif e Elara chegam com a convocação e partem depois do Conselho",()=>{
  const s=afterChapterThree();
  s.lab.visit("city");
  assert.equal(s.residents.leif,undefined);
  s.campaign.quests.summons="done";
  s.lab.visit("city");
  assert.ok(s.residents.leif && s.residents.elara);
  assert.ok(s.view().targets.some(t=>t.id==="leif" && t.name==="Leif"));
  s.campaign.quests.house_council="done";
  s.lab.visit("city");
  assert.equal(s.residents.leif,undefined);
  assert.equal(s.residents.elara,undefined);
});

test("os convidados do tratado têm paradas caminháveis e se recolhem na hospedagem da Guilda",()=>{
  const g=afterChapterThree("amizade",["summons"]);
  for (const [zone,cast] of [["city",guestResidents.city],["village",guestResidents.village.escort],
    ["village",guestResidents.village.stone]]) {
    g.lab.visit(zone);
    for (const [id,def] of Object.entries(cast)) {
      for (const [x,y] of [def.home,def.work,def.shelter,...def.stops].filter(Boolean)) {
        assert.ok(!g.collision.blocked(x,y,7),`${zone} ${id} ${x}, ${y}`);
        assert.ok(route(g.collision,g.player,{x,y},7).length,`${zone} ${id} ${x}, ${y}`);
      }
    }
  }
  g.lab.setHour(18.8);
  g.lab.visit("city");
  for (let i=0;i<4;i++) {
    g.lab.advance(8);
    for (const id of ["leif","elara"]) {
      const guest=g.residents[id];
      assert.ok(!g.collision.blocked(guest.x,guest.y,guest.r),id);
    }
  }
  assert.ok(g.residents.leif.inside && g.residents.elara.inside);
  g.save();
  assert.ok(g.load());
  for (const id of ["leif","elara"]) {
    const guest=g.residents[id];
    assert.ok(guest.inside);
    assert.ok(Math.hypot(guest.x-guestResidents.city[id].home[0],guest.y-guestResidents.city[id].home[1])<=1.2);
  }
});

test("a emboscada só aparece durante a escolta e conta cada inimigo uma vez",()=>{
  const s=afterChapterThree("amizade",["summons","north_guests","pine_guests"]);
  s.lab.visit("village");
  assert.ok(!s.enemies.some(e=>e.id.startsWith("ambush-")));
  s.lab.visit("hall");
  Object.assign(s.campaign.flags,{escortPlan:"avancar"});
  s.campaign.quests.escort="active";
  s.step();
  assert.equal(s.residents.julian.activity,"saindo para a escolta");
  s.lab.advance(12);
  assert.equal(s.residents.julian,undefined,"Julian deixou o salão sem precisar recarregar o mapa");
  s.lab.visit("village");
  const ambush=s.enemies.filter(e=>e.id.startsWith("ambush-"));
  assert.equal(ambush.length,3);
  assert.ok(s.residents.julian && s.residents.elara);
  const markers=questMarkers(s,s.view().chapter.missions.find(m=>m.id==="escort"));
  assert.equal(markers.points.length,3,"o mapa aponta os três atacantes");
  ambush[0].hp=0;
  s.defeated(ambush[0]);
  s.defeated(ambush[0]);
  assert.equal(s.campaign.flags.ambushDefeated,1);
  s.lab.visit("city");
  s.lab.visit("village");
  assert.equal(s.enemies.filter(e=>e.id.startsWith("ambush-")).length,2,"quem caiu não volta");
  for (const e of s.enemies.filter(e=>e.id.startsWith("ambush-"))) {e.hp=0;s.defeated(e);}
  moveTo(s,"julian");
  assert.match(s.interact("julian").text,/rápido demais/);
  assert.equal(s.campaign.quests.escort,"done");
  moveTo(s,"elara");
  assert.match(s.interact("elara").text,/quando chegarmos à Pedra Marcada/);
  assert.notEqual(s.campaign.quests.old_marks,"done");
  const [x,y]=regions.village.sites.old_stone;
  const marksQuest=s.view().chapter.missions.find(m=>m.id==="old_marks");
  assert.deepEqual(questMarkers(s,marksQuest).points,[{x,y}]);
  s.lab.advance(20);
  moveTo(s,"elara");
  assert.ok(Math.hypot(s.player.x-x,s.player.y-y)<=55);
  s.interact("elara");
  assert.equal(s.campaign.quests.old_marks,"done");
  s.step();
  assert.equal(s.residents.elara.activity,"deixando a região");
  s.lab.advance(20);
  assert.equal(s.residents.elara,undefined);
  assert.equal(s.residents.julian,undefined);
  s.lab.visit("city");
  s.lab.visit("village");
  assert.ok(!s.enemies.some(e=>e.id.startsWith("ambush-")));
  assert.equal(s.residents.elara,undefined);
});

test("o relicário pede o Fragmento e mantém o baú da expedição",()=>{
  const s=afterChapterThree("amizade",["summons","north_guests","pine_guests","escort","old_marks"]);
  s.beginExpedition();
  s.cleared["crypt-guardian"]=true;
  s.lab.visit("crypt","crypt_reliquary");
  delete s.campaign.bag.ancient_shard;
  const missing=s.interact("crypt_reliquary");
  assert.match(missing.text,/não está com ele/);
  assert.ok(missing.choices.some(o=>o.id==="claim"));
  s.campaign.bag.ancient_shard=1;
  const offer=s.interact("crypt_reliquary");
  assert.match(offer.text,/três sulcos/);
  assert.doesNotMatch(offer.text,/diário de Heinrich/);
  assert.deepEqual(offer.choices.map(o=>o.id),["claim","shard"]);
  assert.match(s.interact("crypt_reliquary","shard").text,/três traços/);
  assert.equal(s.campaign.quests.shard_door,"done");
  assert.equal(s.campaign.bag.ancient_shard,1,"o fragmento continua com o jogador");
  assert.match(s.interact("crypt_reliquary","claim").text,/encontrou/);
  assert.match(interactCampaign(s.campaign,"nicasia",null,"archives").text,/os traços que copiou atrás do relicário/);

  const ledgerFirst=afterChapterThree("amizade",["summons","north_guests","pine_guests","kings_ledger","escort","old_marks"]);
  assert.match(shardAtReliquary(ledgerFirst.campaign).text,/diário de Heinrich/);
});

test("saves do fim do Capítulo 3 seguem para o Capítulo 4 e guardam os hóspedes",()=>{
  const s=afterChapterThree("casamento");
  s.lab.visit("village");
  const old=structuredClone(s.snapshot());
  const g=new Session({slot:"laboratorio"});
  g.restore(old);
  assert.equal(g.journal().currentChapter,4);
  assert.ok(g.residents.nicasia,"casada, Nicasia continua em Grünwald até a convocação");
  g.campaign.quests.summons="done";
  g.lab.visit("city");
  const mid=structuredClone(g.snapshot());
  delete mid.residents.leif;
  const h=new Session({slot:"laboratorio"});
  h.restore(mid);
  assert.ok(h.residents.leif,"a carga recoloca Leif na cidade");
  h.campaign.quests.house_council="done";
  h.restore(structuredClone(h.snapshot()));
  assert.equal(h.residents.leif,undefined,"e o tira depois do Conselho");
});

test("o diário mostra o quarto capítulo e a posição das Casas",()=>{
  const s=afterChapterThree("amizade",["summons","north_guests","pine_guests","kings_ledger","treaty_counts",
    "escort","old_marks","shard_door","hypotheses","kian_night"]);
  Object.assign(s.campaign.flags,{treatyPromise:"comprovado",escortPlan:"proteger"});
  s.lab.visit("hall");
  moveTo(s,"beatrice");
  s.interact("beatrice","julian");
  const journal=s.journal();
  assert.equal(journal.chapters,5);
  assert.equal(journal.title,"O tratado do rei");
  assert.ok(journal.crownFriend);
  assert.deepEqual(journal.stances.map(h=>h.stance),["julian","julian","julian"]);
  const menu=new Menus(s);
  menu.page="pause";
  assert.ok(menu.action("journal"));
  assert.ok(menu.action("chapter",4));
  assert.equal(menu.model().chapter,4);
  assert.equal(menu.model().stances.length,3);
  assert.equal(menu.action("chapter",6),false);
  assert.ok(s.journal().fame.city>=8);
});

test("os pontos dos hóspedes e da emboscada ficam em chão alcançável",async()=>{
  const { route }=await import("../game/routes.js");
  const { ambushSpawns, buildCollision, guestResidents, regions }=await import("../game/regions.js");
  const spots={city:Object.values(guestResidents.city),
    village:[...Object.values(guestResidents.village.escort),...Object.values(guestResidents.village.stone)]};
  for (const [zone,defs] of Object.entries(spots)) {
    const c=buildCollision(zone);
    const [sx,sy]=regions[zone].spawn;
    for (const def of defs) for (const [x,y] of [def.work,...def.stops])
      assert.ok(route(c,{x:sx,y:sy},{x,y},7).length,`${zone} ${x},${y}`);
  }
  const c=buildCollision("village");
  for (const [id,,x,y] of ambushSpawns) assert.ok(!c.blocked(x,y,9),id);
});

test("as falas do Conselho citam o plano de escolta e a promessa que aconteceram",()=>{
  const speak=flags=>{const c=createCampaign();Object.assign(c.flags,flags);return decideStances(c).join(" ");};
  const ahead=speak({escortPlan:"avancar",councilTestimony:"julian",treatyPromise:"abrigo"});
  assert.match(ahead,/Silberhain apoia Julian/);
  assert.doesNotMatch(ahead,/delegação em primeiro lugar/);
  assert.match(ahead,/foi à frente/);
  const guarded=speak({escortPlan:"proteger",treatyPromise:"abrigo"});
  assert.match(guarded,/delegação em primeiro lugar/);
  const counted=speak({escortPlan:"avancar",councilTestimony:"henry",treatyPromise:"abrigo"});
  assert.match(counted,/Silberhain apoia Henry/);
  assert.doesNotMatch(counted,/só promete o que foi comprovado/);
});

test("o Diário chama a cripta pelo nome do cânone",async()=>{
  const {default:reference}=await import("../game/data/reference.json",{with:{type:"json"}});
  assert.ok(!JSON.stringify(reference).includes("Pedra-Muda"));
  assert.equal(reference.places.ruins.name,"Cripta do Marco Partido");
});

test("no fim da campanha o HUD e o Diário dizem que a história pausa e o que segue aberto",async()=>{
  const {journeyObjective}=await import("../game/objectives.js");
  const chapterFour=["summons","north_guests","pine_guests","kings_ledger","treaty_counts","escort","old_marks",
    "shard_door","hypotheses","kian_night","house_council"];
  const s=afterChapterThree("amizade",chapterFour);
  assert.equal(s.worldView().objective.id,"after_council","a conversa com Nicasia ainda guia o jogador");
  s.campaign.quests.after_council="done";
  assert.equal(s.worldView().objective.id,"crown_letter","o Capítulo 5 continua a história");
  const {chapters}=await import("../game/campaign.js");
  for (const m of chapters.at(-1).missions) s.campaign.quests[m.id]="done";
  const rest=s.worldView().objective;
  assert.equal(rest.id,"campaign_rest");
  assert.match(rest.instruction,/quadro de Otto/);
  assert.match(rest.instruction,/Cripta do Marco Partido/);
  assert.equal(rest.resident,null);
  const menu=new Menus(s);
  menu.page="pause";
  assert.ok(menu.action("journal"));
  assert.equal(menu.model().guide.title,"Enquanto as Casas decidem","o Diário mostra o cartão no lugar de \"Capítulo concluído.\"");
  const fresh=new Session({slot:"laboratorio"});
  assert.equal(journeyObjective(fresh,null),null,"fora do fim da campanha, sem missão continua sem cartão");
});

test("a emboscada cresce com o nível do herói e o Fragmento desperta a cripta inteira",async()=>{
  const {ambushMight,cryptWake,roadMight}=await import("../game/combat.js");
  assert.equal(ambushMight(1),1);
  assert.ok(Math.abs(ambushMight(11)-1.8)<1e-9);
  assert.equal(ambushMight(30),1.8,"o reforço tem teto");
  const s=afterChapterThree("amizade",["summons","north_guests","pine_guests"]);
  Object.assign(s.campaign.flags,{escortPlan:"proteger"});
  s.campaign.quests.escort="active";
  s.campaign.xp=1000;
  s.lab.visit("village");
  const veteran=s.enemies.find(e=>e.id==="ambush-2");
  assert.equal(veteran.maxHp,Math.round(65*ambushMight(s.level)));
  assert.ok(veteran.maxHp>65,"no nível do Capítulo 4 o veterano da emboscada não é o da estrada");
  const bandit=s.enemies.find(e=>e.id==="bandit-1");
  if (bandit) assert.equal(bandit.maxHp,Math.round(42*roadMight(s.level)),"os bandidos da estrada seguem a regra da estrada, não a da emboscada");
  // Segunda expedição: com o Fragmento a caminho do relicário, o Guardião vem no despertar máximo.
  const c=afterChapterThree("amizade",["summons","north_guests","pine_guests","escort","old_marks"]);
  c.beginExpedition();
  c.lab.visit("crypt","crypt_reliquary");
  const guardian=c.enemies.find(e=>e.kind==="guardian");
  assert.equal(guardian.might,cryptWake(5));
  c.campaign.quests.shard_door="done";
  c.lab.visit("village");
  c.lab.visit("crypt","crypt_reliquary");
  assert.equal(c.enemies.find(e=>e.kind==="guardian").might??1,cryptWake(c.campaign.expedition.number),"depois do relicário a cripta volta ao normal");
});

test("a estrada acompanha o herói depois do nível 3 e paga na mesma proporção",async()=>{
  const {roadMight}=await import("../game/combat.js");
  assert.equal(roadMight(1),1);
  assert.equal(roadMight(3),1,"o Capítulo 1 fica como está");
  assert.ok(Math.abs(roadMight(7)-1.2)<1e-9);
  assert.equal(roadMight(30),1.5,"o reforço da estrada tem teto");
  const s=afterChapterThree("amizade",["summons","north_guests","pine_guests"]);
  s.campaign.xp=1000;
  s.lab.visit("village");
  const wolf=s.enemies.find(e=>e.kind==="wolf" && e.hp>0) ?? (()=>{throw new Error("sem lobo na estrada");})();
  assert.equal(wolf.might,roadMight(s.level));
  const before={xp:s.campaign.xp,coins:s.campaign.coins};
  s.defeated(wolf);
  assert.ok(s.campaign.xp-before.xp>10,"o lobo mais forte rende mais experiência");
});

test("cada queda na mesma expedição acalma a cripta um passo, até o primeiro despertar",async()=>{
  const {cryptWake}=await import("../game/combat.js");
  const c=afterChapterThree("amizade",["summons","north_guests","pine_guests","escort","old_marks"]);
  c.beginExpedition();
  c.lab.visit("crypt","crypt_reliquary");
  assert.equal(c.enemies.find(e=>e.kind==="guardian").might,cryptWake(5));
  c.rescue();
  assert.ok(c.notices.some(n=>/A cripta se acalma/.test(n.text)));
  c.lab.visit("crypt","crypt_reliquary");
  assert.equal(c.enemies.find(e=>e.kind==="guardian").might,cryptWake(4),"depois de uma queda, um passo a menos");
  c.campaign.expedition.falls=10;
  c.lab.visit("village");c.lab.visit("crypt","crypt_reliquary");
  assert.equal(c.enemies.find(e=>e.kind==="guardian").might??1,1,"nunca abaixo do primeiro despertar");
  c.campaign.expedition.finished=true;
  c.lab.visit("village");c.beginExpedition();
  assert.equal(c.campaign.expedition.falls,undefined,"uma expedição nova começa sem quedas");
});

test("a espera por Elara sobrevive ao save e termina no ancoradouro",()=>{
  const s=afterChapterThree("amizade",["summons","north_guests","pine_guests","escort"]);
  s.campaign.trackedQuest="old_marks";
  s.lab.visit("village");
  const [x,y]=regions.village.sites.old_stone;
  const [wx,wy]=regions.village.sites.wait_morning;
  for (const hour of [19.5,23,1,5.9]) {
    s.lab.setHour(hour);
    assert.deepEqual(questMarkers(s).points,[{x:wx,y:wy}]);
    assert.match(s.worldView().objective.instruction,/Elara.*7h/);
  }
  s.save();
  assert.ok(s.load());
  assert.match(questMarkers(s).note,/7h/);
  Object.assign(s.player,{x,y});
  assert.match(s.interact("old_stone").text,/7h/);
  assert.notEqual(s.campaign.quests.old_marks,"done");
  s.waitForMorning("wait");
  s.lab.advance(20);
  const elara=s.residents.elara;
  assert.deepEqual(questMarkers(s).points,[{x:elara.x,y:elara.y}]);
  assert.match(s.worldView().objective.instruction,/Fale com Elara/);
  assert.equal(s.worldView().objective.resident,"elara");
  Object.assign(s.player,{x,y});
  assert.ok(s.canReach(elara));
  assert.equal(s.nearestInteraction(),"elara");
  moveTo(s,"elara");
  s.interact("elara");
  assert.equal(s.campaign.quests.old_marks,"done");
});
