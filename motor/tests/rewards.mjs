import test from "node:test";
import assert from "node:assert/strict";
import { chapters, createCampaign, interactCampaign } from "../game/campaign.js";

test("as missões dos capítulos 2 e 3 pagam coroas e XP uma vez",()=>{
  const s=createCampaign();
  s.quests.invitation="done";
  const {coins,xp}=s;
  interactCampaign(s,"signe");
  assert.equal(s.quests.register,"done");
  assert.equal(s.xp,xp+10);
  assert.equal(s.coins,coins);
  interactCampaign(s,"mathilde");
  assert.equal(s.quests.flour,"done");
  assert.equal(s.coins,coins+15);
  assert.equal(s.xp,xp+25);
  interactCampaign(s,"mathilde");
  assert.equal(s.xp,xp+25,"repetir a conversa não paga de novo");
  const reward=id=>chapters.flatMap(c=>c.missions).find(m=>m.id===id).reward;
  const total=key=>chapters.slice(1).flatMap(c=>c.missions).reduce((sum,m)=>sum+(m.reward[key]??0),0);
  assert.ok(total("xp")>=300,"os capítulos 2 e 3 levam o jogador alguns níveis adiante");
  assert.equal(chapters[0].missions.slice(0,5).reduce((sum,m)=>sum+m.reward.xp,0),165);
  assert.equal(reward("ending").xp,undefined);
});
