import test from "node:test";
import assert from "node:assert/strict";
import { Session } from "../game/session.js";
import { campaignLetters, chapterNumber, chapters, interactCampaign, realmVoiceIds } from "../game/campaign.js";
import { regions } from "../game/regions.js";
import { questMarkers } from "../game/objectives.js";

const done=ids=>Object.fromEntries(ids.map(id=>[id,"done"]));
const beforeFive=chapters.slice(0,4).flatMap(c=>c.missions.map(m=>m.id));

function chapterFive(flags={}) {
  const s=new Session({slot:"laboratorio"});
  Object.assign(s.campaign.quests,done(beforeFive));
  Object.assign(s.campaign.flags,{guardian:true,ending:"amizade",escortPlan:"proteger",treatyPromise:"abrigo",
    houseStances:{falkenberg:"julian",eichenwald:"henry",silberhain:"tempo"},crownFriend:true},flags);
  s.lab.setHour(11);
  return s;
}

test("o Capítulo 5 começa depois da conversa com Nicasia, com a carta de Beatrice",()=>{
  const s=chapterFive();
  assert.equal(chapterNumber(s.campaign),5);
  const letter=campaignLetters(s.campaign).find(l=>l.id==="crown");
  assert.ok(letter?.unread);
  assert.equal(s.worldView().objective.id,"crown_letter");
  const reply=interactCampaign(s.campaign,"beatrice");
  assert.match(reply.text,/Konrad, Otto e Elsbeth/);
  assert.equal(s.campaign.quests.crown_letter,"done");
  assert.equal(s.campaign.quests.realm_voices,"active");
  assert.equal(campaignLetters(s.campaign).find(l=>l.id==="crown").unread,false);
});

test("as vozes do reino dependem da escolta e do tratado e levam de volta a Beatrice",()=>{
  const s=chapterFive({escortPlan:"avancar",treatyPromise:"escolta"});
  interactCampaign(s.campaign,"beatrice");
  assert.match(interactCampaign(s.campaign,"beatrice").text,/Ainda faltam vozes/);
  assert.match(interactCampaign(s.campaign,"konrad").text,/correu na frente/);
  assert.match(interactCampaign(s.campaign,"otto").text,/escolta até a fronteira/);
  assert.match(interactCampaign(s.campaign,"elsbeth").text,/braço aberto/);
  assert.match(interactCampaign(s.campaign,"signe").text,/turnos/);
  assert.match(interactCampaign(s.campaign,"rikard").text,/quatro carroças/);
  assert.deepEqual(s.campaign.flags.realmVoices,{konrad:"henry",otto:"julian",elsbeth:"ambos",signe:"ambos",rikard:"julian"});
  assert.notEqual(interactCampaign(s.campaign,"konrad").text,s.campaign.flags.realmVoices.konrad,"a voz não se repete");
  const {coins,xp}=s.campaign;
  assert.match(interactCampaign(s.campaign,"beatrice").text,/cada um serve para uma coisa/);
  assert.equal(s.campaign.quests.realm_voices,"done");
  assert.equal(s.campaign.coins,coins+15);
  assert.equal(s.campaign.xp,xp+25);
});

test("o mapa aponta as vozes que faltam e o Diário conta quem já falou",()=>{
  const s=chapterFive();
  interactCampaign(s.campaign,"beatrice");
  interactCampaign(s.campaign,"konrad");
  const mission=s.view().chapter.missions.find(m=>m.id==="realm_voices");
  assert.deepEqual(mission.progress.map(p=>p.have),[1,0,0,0,0]);
  s.lab.visit("village");
  s.campaign.trackedQuest="realm_voices";
  const markers=questMarkers(s,mission);
  assert.ok(markers.points.length>=1,"aponta Otto e Elsbeth na vila");
  for (const id of realmVoiceIds.slice(1)) interactCampaign(s.campaign,id);
  assert.equal(s.worldView().objective.status,"pronta para entregar");
});

test("Kian e Nicasia falam do novo reinado sem escolher um irmão",()=>{
  const s=chapterFive({ending:"casamento"});
  assert.doesNotMatch(interactCampaign(s.campaign,"kian").text,/Nebelheim sobre a mesa/,"antes da carta Kian espera");
  interactCampaign(s.campaign,"beatrice");
  assert.match(interactCampaign(s.campaign,"kian").text,/Nebelheim/);
  assert.equal(s.campaign.quests.kian_road,"done");
  const record=interactCampaign(s.campaign,"nicasia",null,"archives").text;
  assert.match(record,/não vou dizer/);
  assert.match(record,/não precisa escolher por mim/);
  assert.equal(s.campaign.quests.nicasia_record,"done");
  assert.match(interactCampaign(s.campaign,"kian").text,/Seja quem for/);
  assert.match(interactCampaign(s.campaign,"nicasia",null,"archives").text,/Quando minha mãe escrever/);
});

test("saves do fim do Capítulo 4 abrem no Capítulo 5",()=>{
  const s=chapterFive();
  s.lab.visit("hall");
  const copy=new Session({slot:"laboratorio"});
  copy.restore(structuredClone(s.snapshot()));
  assert.equal(copy.journal().currentChapter,5);
  assert.equal(copy.journal(5).title,"O herdeiro de Vadronia");
});

function afterVoices(flags={}) {
  const s=chapterFive(flags);
  interactCampaign(s.campaign,"beatrice");
  for (const id of realmVoiceIds) interactCampaign(s.campaign,id);
  interactCampaign(s.campaign,"beatrice");
  return s;
}

test("a prova com Henry pede duas peles a Otto sem fechar o menu dele",()=>{
  const s=afterVoices();
  const prompt=interactCampaign(s.campaign,"beatrice");
  assert.deepEqual(prompt.choices.map(c=>c.id),["henry","julian"]);
  assert.match(interactCampaign(s.campaign,"beatrice","henry").text,/Duas peles de lobo/);
  assert.equal(s.campaign.quests.brothers_trial,"active");
  assert.doesNotMatch(interactCampaign(s.campaign,"otto").text,/forra/,"sem peles, Otto segue com a conversa de sempre");
  s.lab.visit("village");
  s.player.x=s.residents.otto.x; s.player.y=s.residents.otto.y+14;
  assert.ok(s.interact("otto").choices.length>0,"e o menu dele continua com as opções");
  s.lab.visit("village");
  const markers=questMarkers(s,s.view().chapter.missions.find(m=>m.id==="brothers_trial"));
  assert.ok(markers.points.length>=1,"o mapa aponta Otto");
  s.campaign.bag.wolf_pelt=3;
  assert.match(interactCampaign(s.campaign,"otto").text,/forra as caixas/);
  assert.equal(s.campaign.bag.wolf_pelt,1);
  assert.match(interactCampaign(s.campaign,"beatrice").text,/Henry fechou a conta/);
  assert.equal(s.campaign.quests.brothers_trial,"done");
});

test("a escolha na primeira audiência permite ouvir Otto e entregar as peles na mesma visita",()=>{
  const s=chapterFive();
  const briefing=interactCampaign(s.campaign,"beatrice");
  assert.deepEqual(briefing.choices.map(choice=>choice.id),["henry","julian"]);
  assert.match(interactCampaign(s.campaign,"beatrice","henry").text,/Duas peles de lobo/);
  s.campaign.bag.wolf_pelt=2;
  assert.match(interactCampaign(s.campaign,"otto").text,/quantas camas/);
  assert.equal(s.campaign.bag.wolf_pelt,2);
  assert.match(interactCampaign(s.campaign,"otto").text,/forra as caixas/);
  assert.equal(s.campaign.bag.wolf_pelt,0);
  assert.match(interactCampaign(s.campaign,"beatrice").text,/Henry fechou a conta/);
  assert.notEqual(s.campaign.quests.crown_council,"done");
  assert.equal(s.view().chapter.missions.find(m=>m.id==="crown_council").status,"bloqueada");
  assert.match(interactCampaign(s.campaign,"beatrice").text,/Ainda faltam vozes/);
});

test("a prova com Julian conta duas sombras derrotadas depois da escolha",()=>{
  const s=afterVoices();
  s.campaign.flags.shadowsDefeated=5;
  interactCampaign(s.campaign,"beatrice","julian");
  assert.match(interactCampaign(s.campaign,"beatrice").text,/só chegam à noite/);
  const trial=()=>s.view().chapter.missions.find(m=>m.id==="brothers_trial");
  assert.deepEqual(trial().progress.map(p=>p.have),[0],"sombras de antes da prova não contam");
  s.campaign.flags.shadowsDefeated=7;
  assert.equal(s.worldView().objective.status,"pronta para entregar");
  assert.match(interactCampaign(s.campaign,"beatrice").text,/aprendeu a esperar/);
});

test("o herdeiro soma Casas, reino, prova e relato; empate fica com Henry",async()=>{
  const {decideHeir}=await import("../game/campaign.js");
  const c={flags:{houseStances:{falkenberg:"julian",eichenwald:"henry",silberhain:"tempo"},
    realmVoices:{konrad:"julian",otto:"julian",elsbeth:"ambos",signe:"ambos",rikard:"henry"},trialBrother:"julian"}};
  assert.deepEqual(decideHeir(c,"ambos"),{heir:"julian",score:2,houses:0,realm:1});
  assert.equal(decideHeir({flags:{...c.flags,trialBrother:"henry"}},"ambos").heir,"henry","0 + 1 − 1 = empate: Henry");
  assert.equal(decideHeir({flags:{...c.flags,trialBrother:"henry"}},"ambos").score,0);
  assert.equal(decideHeir({flags:{...c.flags,trialBrother:"henry"}},"julian").heir,"julian");
});

test("o Conselho final escreve o herdeiro, o título e a cena dos irmãos",()=>{
  const s=afterVoices();
  interactCampaign(s.campaign,"beatrice","julian");
  s.campaign.flags.shadowsDefeated=(s.campaign.flags.shadowsDefeated??0)+2;
  interactCampaign(s.campaign,"beatrice");
  assert.match(interactCampaign(s.campaign,"beatrice").text,/Kian e Nicasia/,"o Conselho espera Kian e Nicasia");
  interactCampaign(s.campaign,"kian");
  interactCampaign(s.campaign,"nicasia",null,"archives");
  const prompt=interactCampaign(s.campaign,"beatrice");
  assert.deepEqual(prompt.choices.map(c=>c.id),["henry","julian","ambos"]);
  const announcement=interactCampaign(s.campaign,"beatrice","julian").text;
  assert.match(announcement,/Julian Morigan será o herdeiro/);
  assert.match(announcement,/Chanceler do Tesouro/);
  assert.match(announcement,/Guardião da Estrada Real/);
  assert.equal(s.campaign.flags.heir,"julian");
  assert.match(interactCampaign(s.campaign,"kian").text,/Agora que minha mãe escreveu o nome/);
  assert.match(interactCampaign(s.campaign,"nicasia",null,"archives").text,/Copiei o nome do herdeiro/);
  assert.match(interactCampaign(s.campaign,"henry").text,/Os dois, então/);
  assert.equal(s.campaign.quests.after_crown,"done");
  assert.match(interactCampaign(s.campaign,"julian").text,/cobrar por escrito/);
  assert.ok(chapters[4].missions.every(m=>s.campaign.quests[m.id]==="done"));
  const rest=s.worldView().objective;
  assert.equal(rest.title,"O reino segue");
  assert.match(rest.instruction,/Guardião da Estrada Real/);
  const journal=s.journal(5);
  assert.equal(journal.heir,"julian");
  assert.ok(journal.roadWarden);
});

test("o Diário do Capítulo 5 mostra o herdeiro e o título em 960 × 540 e 640 × 360",async()=>{
  const {Menus}=await import("../game/menus.js");
  const {MenuCanvas}=await import("../game/menu-canvas.js");
  const s=chapterFive({heir:"julian",roadWarden:true});
  for (const m of chapters[4].missions) s.campaign.quests[m.id]="done";
  for (const [w,h] of [[960,540],[640,360]]) {
    const menu=new Menus(s);
    menu.page="pause";
    assert.ok(menu.action("journal"));
    assert.ok(menu.action("chapter",5));
    const drawn=[];
    const ctx={fillText(text){drawn.push(String(text));},measureText:text=>({width:String(text).length*8}),
      save(){},restore(){},fillRect(){},strokeRect(){},beginPath(){},rect(){},clip(){},drawImage(){}};
    new MenuCanvas(menu).draw(ctx,w,h);
    const all=drawn.join(" ");
    assert.match(all,/O livro da Coroa/);
    assert.match(all,/Julian Morigan, herdeiro/);
  }
});

test("a ronda aponta só sombras presentes e termina com Beatrice",()=>{
  const s=afterVoices();
  interactCampaign(s.campaign,"beatrice","julian");
  s.campaign.trackedQuest="brothers_trial";
  s.lab.visit("village");
  for (const hour of [12,19.7,5.99]) {
    s.lab.setHour(hour);
    s.step();
    assert.match(s.worldView().objective.instruction,/20h/);
    const [x,y]=regions.village.sites.wait_morning;
    assert.ok(questMarkers(s).points.some(p=>p.x===x && p.y===y));
    assert.match(s.worldView().objective.instruction,/banco/);
  }
  s.lab.visit("village","wait_morning");
  assert.ok(s.interact("wait_morning","patrol").timePassed);
  assert.equal(s.hour,20);
  s.step();
  const enemies=s.enemies.filter(e=>e.kind==="shadow");
  assert.equal(enemies.length,2);
  for (const e of enemies) {
    assert.ok(questMarkers(s).points.some(p=>p.x===e.x && p.y===e.y));
    e.hp=0;
    s.defeated(e,"player");
    assert.ok(!questMarkers(s).points.some(p=>p.x===e.x && p.y===e.y));
  }
  assert.match(s.worldView().objective.instruction,/Beatrice/);
});
