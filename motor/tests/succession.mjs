import test from "node:test";
import assert from "node:assert/strict";
import { Session } from "../game/session.js";
import { campaignLetters, chapterNumber, chapters, interactCampaign, realmVoiceIds } from "../game/campaign.js";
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
});

test("saves do fim do Capítulo 4 abrem no Capítulo 5",()=>{
  const s=chapterFive();
  s.lab.visit("hall");
  const copy=new Session({slot:"laboratorio"});
  copy.restore(structuredClone(s.snapshot()));
  assert.equal(copy.journal().currentChapter,5);
  assert.equal(copy.journal(5).title,"O herdeiro de Vadronia");
});
