import test from "node:test";
import assert from "node:assert/strict";
import { Session } from "../game/session.js";
import { Menus } from "../game/menus.js";
import { MenuCanvas } from "../game/menu-canvas.js";
import { MemoryStorage } from "../engine/save.js";
import { drawMapHud } from "../game/map-art.js";
import { regions } from "../game/regions.js";
import { trackableStatuses } from "../game/campaign.js";

function mockCanvas() {
  const drawn=[];
  return {drawn,fillText(text){drawn.push(String(text));},measureText:text=>({width:String(text).length*8}),
    save(){},restore(){},fillRect(){},strokeRect(){},beginPath(){},rect(){},clip(){},drawImage(){}};
}
const done=ids=>Object.fromEntries(ids.map(id=>[id,"done"]));
const chapterThree=["road","herbs","forge","oldstone","voices","guardian","invitation","register","flour","caravan",
  "audience","dispatch","release","delivery","survey","plans","flood","relief","field_review","work","inspect",
  "confidence","delegations","council","ending"];

test("a jornada salva sozinha ao viajar e ao trocar de jornada, mas nunca no título",()=>{
  const storage=new MemoryStorage(),s=new Session({storage,slot:"jornada-1"}),menu=new Menus(s);
  menu.page="title";
  assert.equal(menu.autosave(),false);
  assert.equal(s.saves.has("jornada-1"),false);
  menu.page=null;
  s.pendingTravel={allowed:true,to:"city",arrival:regions.city.spawn,hours:3};
  menu.page="travel";
  assert.ok(menu.action("travel",true));
  assert.equal(s.saves.peek("jornada-1").zone,"city");
  assert.ok(s.worldView().notices.some(n=>n.text==="Jornada salva"));
  // Leaving for another slot keeps the coins earned since the crossing.
  s.campaign.coins=77;
  menu.page="slots";menu.returnSlots="pause";
  assert.ok(menu.action("slot","jornada-2"));
  assert.equal(s.saves.peek("jornada-1").campaign.coins,77);
  // Refusing the crossing writes nothing.
  const other=menu.session;
  other.pendingTravel={allowed:true,to:"city",arrival:regions.city.spawn};
  menu.page="travel";menu.action("travel",false);
  assert.equal(other.saves.has("jornada-2"),false);
});

test("a tela de saves resume cada jornada sem carregá-la",()=>{
  const storage=new MemoryStorage(),s=new Session({storage,slot:"jornada-2"});
  s.campaign.xp=250;s.save();
  storage.setItem("projeto-r-js-v1-jornada-3","{quebrado");
  const menu=new Menus(new Session({storage,slot:"jornada-1"}));
  menu.page="slots";menu.returnSlots="title";
  const m=menu.model();
  assert.equal(m.summaries["jornada-1"],"Vazia · nova jornada");
  assert.match(m.summaries["jornada-2"],/^Capítulo 1 · Dia 1 · Nível 3 · Grünwald$/);
  assert.equal(m.summaries["jornada-3"],"Save danificado");
  assert.equal(menu.session.saves.recovered,null);
  const ctx=mockCanvas(),canvas=new MenuCanvas(menu);
  assert.ok(canvas.draw(ctx,960,540));
  assert.ok(ctx.drawn.includes("Jornada 2") && ctx.drawn.includes("Capítulo 1 · Dia 1 · Nível 3 · Grünwald"));
});

test("as missões do Capítulo 4 podem ser rastreadas pelo Diário",()=>{
  const s=new Session({slot:"laboratorio"});
  Object.assign(s.campaign.quests,done([...chapterThree,"summons"]));
  Object.assign(s.campaign.flags,{guardian:true,ending:"amizade"});
  const open=s.journal(4).missions.find(q=>trackableStatuses.includes(q.status));
  assert.ok(open,"há uma missão aberta no Capítulo 4");
  assert.ok(s.trackQuest(open.id));
  assert.equal(s.campaign.trackedQuest,open.id);
});

test("setas escolhem nas listas curtas e ajustam as Opções; o HUD mostra nível, números e o R",()=>{
  const storage=new MemoryStorage(),menu=new Menus(new Session({storage})),canvas=new MenuCanvas(menu);
  menu.page="pause";
  canvas.draw(mockCanvas(),960,540);
  assert.ok(canvas.key("ArrowDown"));
  assert.equal(canvas.hit[canvas.focus].action,"journal");
  assert.ok(canvas.key("ArrowUp"));
  assert.ok(canvas.key("ArrowUp"));
  assert.equal(canvas.hit[canvas.focus].action,"settings");
  menu.page="settings";
  canvas.draw(mockCanvas(),960,540);
  assert.ok(canvas.key("ArrowLeft"));
  assert.equal(menu.prefs.master,.75);
  canvas.draw(mockCanvas(),960,540);
  assert.ok(canvas.key("ArrowRight"));canvas.draw(mockCanvas(),960,540);
  assert.ok(canvas.key("ArrowRight"));
  assert.equal(menu.prefs.master,1);
  const ctx=mockCanvas();
  canvas.draw(ctx,960,540);
  assert.ok(ctx.drawn.includes("Esquivar · Espaço"));
  const hud=mockCanvas();
  drawMapHud(hud,menu.session.worldView(),960,540,new Map());
  assert.ok(hud.drawn.includes("Nv 1") && hud.drawn.includes("110/110") && hud.drawn.includes("R"));
});

test("o título e a pausa mostram a versão lida de package.json",async()=>{
  const {default:pkg}=await import("../package.json",{with:{type:"json"}});
  const menu=new Menus(new Session({storage:new MemoryStorage(),slot:"jornada-1"}));
  for (const [page,label] of [["title","Versão "+pkg.version],["pause","v"+pkg.version]]) {
    menu.page=page;
    assert.equal(menu.model().version,pkg.version);
    const ctx=mockCanvas();
    assert.ok(new MenuCanvas(menu).draw(ctx,960,540));
    assert.ok(ctx.drawn.includes(label),`${page}: ${label}`);
  }
});
