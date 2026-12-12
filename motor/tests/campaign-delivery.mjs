import test from "node:test";
import assert from "node:assert/strict";
import { chapterNumber, createCampaign, guidedMission, interactCampaign } from "../game/campaign.js";

test("a primeira remessa reúne os documentos da cheia e abre o trabalho em Grünwald",()=>{
  const s=createCampaign();
  Object.assign(s.quests,{invitation:"done",register:"done",flour:"done",caravan:"done",audience:"done"});
  assert.match(interactCampaign(s,"nicasia",null,"archives").text,/planta de Kian/);
  assert.equal(guidedMission(s).id,"release");
  assert.equal(s.quests.survey,undefined);
  const pending=structuredClone(s);
  const {xp,coins}=pending;
  const release=interactCampaign(pending,"rikard",null,"city");
  assert.match(release.text,/liberada.*Brunna/);
  assert.doesNotMatch(release.text,/amanhã/);
  assert.equal(chapterNumber(pending),2);
  assert.equal(guidedMission(pending).id,"delivery");
  assert.deepEqual(["survey","plans"].map(id=>pending.quests[id]),["done","done"]);
  assert.match(interactCampaign(pending,"brunna",null,"village").text,/Gerda e Elsbeth/);
  assert.equal(chapterNumber(pending),3);
  assert.deepEqual(["delivery","survey","plans"].map(id=>pending.quests[id]),["done","done","done"]);
  assert.equal(pending.xp-xp,75);
  assert.equal(pending.coins-coins,70);
  assert.equal(guidedMission(pending).id,"flood");
  interactCampaign(pending,"brunna",null,"village");
  assert.equal(pending.xp-xp,75);
  assert.equal(pending.coins-coins,70);

  interactCampaign(pending,"nicasia",null,"village");
  assert.equal(pending.quests.field_review,undefined);
  interactCampaign(pending,"gerda",null,"village");
  interactCampaign(pending,"elsbeth",null,"village");
  interactCampaign(pending,"nicasia",null,"village");
  assert.equal(pending.quests.field_review,"done");
});

test("uma jornada que já entregou a remessa antes da mudança conserva os objetivos pendentes",()=>{
  const s=createCampaign();
  Object.assign(s.quests,{invitation:"done",delivery:"done",survey:"done"});
  assert.equal(guidedMission(s).id,"plans");
  interactCampaign(s,"kian",null,"hall");
  assert.equal(s.quests.plans,"done");
  assert.equal(guidedMission(s).id,"flood");
});

test("uma remessa antiga já liberada pode ser registrada sem pular o relato pendente",()=>{
  const s=createCampaign();
  Object.assign(s.quests,{invitation:"done",release:"done"});
  assert.match(interactCampaign(s,"brunna",null,"village").text,/notícias da cheia no Arquivo/);
  assert.equal(chapterNumber(s),3);
  assert.equal(guidedMission(s).id,"survey");
  interactCampaign(s,"nicasia",null,"archives");
  assert.equal(guidedMission(s).id,"plans");
});
