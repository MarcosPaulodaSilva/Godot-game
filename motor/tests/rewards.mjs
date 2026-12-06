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

test("a feira de Mathilde abre peças épicas com a audiência e a primeira remessa",async()=>{
  const { Session }=await import("../game/session.js");
  const s=new Session({slot:"laboratorio"});
  assert.ok(!s.stock("mathilde").includes("sentry_helm"));
  s.campaign.quests.audience="done";
  assert.ok(s.stock("mathilde").includes("sentry_helm"));
  assert.ok(!s.stock("mathilde").includes("tide_coat"));
  s.campaign.quests.delivery="done";
  assert.ok(s.stock("mathilde").includes("tide_coat"));
  assert.ok(!s.stock("mathilde").some(id=>["warden_helm","morigan_mail"].includes(id)),"lendárias continuam só na cripta");
});

test("um lobo que avista o jogador chama o outro da dupla",async()=>{
  const { Session }=await import("../game/session.js");
  const s=new Session({slot:"laboratorio"});
  s.lab.visit("village");
  const [a,b]=["wolf-1","wolf-2"].map(id=>s.enemies.find(e=>e.id===id));
  const { clearSegment }=await import("../game/routes.js");
  // Find open ground the near wolf sees and the far wolf cannot.
  const spot=[120,140,160].flatMap(r=>Array.from({length:32},(_,i)=>({x:a.x+Math.cos(i*Math.PI/16)*r,y:a.y+Math.sin(i*Math.PI/16)*r})))
    .find(p=>!s.collision.blocked(p.x,p.y,7) && clearSegment(s.collision,a,p,1) &&
      (Math.hypot(p.x-b.x,p.y-b.y)>175 || !clearSegment(s.collision,b,p,1)));
  assert.ok(spot);
  Object.assign(s.player,spot);
  s.step(1/60);
  assert.ok(a.lastSeen,"o lobo mais próximo vê o jogador");
  assert.ok(b.lastSeen,"o outro lobo vem junto");
});
