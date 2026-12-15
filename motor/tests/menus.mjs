import test from "node:test";
import assert from "node:assert/strict";
import { accessSync } from "node:fs";
import { Session } from "../game/session.js";
import { Menus } from "../game/menus.js";
import { createGameControls } from "../game/controls.js";
import { MenuCanvas } from "../game/menu-canvas.js";
import { MemoryStorage } from "../engine/save.js";
import { villageArrival } from "../game/data/districts.js";
import { catalog } from "../game/equipment.js";
import { itemIcon, loadItemIcons } from "../game/item-art.js";

const dock=(s,id)=>{
  const npc=s.residents[id];
  s.player.x=npc.x;s.player.y=npc.y;
};
function mockCanvas() {
  const drawn=[],positions=[];
  const ctx={
    drawn,positions,fillText(text,x,y){drawn.push(text);positions.push({text,x,y});},measureText(text){return {width:text.length*8};},
    save(){},restore(){},fillRect(){},strokeRect(){},beginPath(){},rect(){},clip(){}
  };
  return ctx;
}
test("o retrato e as escolhas cabem juntos em um diálogo a 640 × 360",()=>{
  const session=new Session({storage:new MemoryStorage()}),menu=new Menus(session);
  dock(session,"konrad");
  assert.ok(menu.key("KeyE"));
  const portrait={},images=[];
  const panel=new MenuCanvas(menu,new Map([["portrait:konrad",portrait]])),ctx=mockCanvas();
  ctx.drawImage=(image,x,y,w,h)=>images.push({image,x,y,w,h});
  assert.ok(panel.draw(ctx,640,360));
  assert.equal(images.length,1);
  const [face]=images;
  assert.equal(face.image,portrait);
  assert.ok(face.x>=0 && face.x+face.w<panel.panelRect.x && face.y+face.h<360);
  assert.equal(panel.hit.length,menu.model().choices.length);
  assert.ok(panel.hit.every(({x,y,w,h})=>x+w<640 && y+h<360));
});

test("I e ESC abrem menus operáveis com teclado, clique, pausa e save",()=>{
  const store=new MemoryStorage(),s=new Session({storage:store});
  const menu=new Menus(s),canvas=new MenuCanvas(menu),ctx=mockCanvas();
  assert.ok(canvas.key("KeyI"));
  assert.ok(canvas.draw(ctx,960,540));
  assert.ok(ctx.drawn.includes("Mochila · 32 coroas"));
  const tonic=canvas.hit.find(h=>h.action==="select"&&h.value==="red_tonic");
  assert.ok(canvas.click(tonic.x+4,tonic.y+4));
  assert.equal(menu.model().selected.id,"red_tonic");
  s.player.hp=50;
  assert.ok(menu.action("use"));
  assert.equal(s.player.hp,90);
  const seconds=s.seconds;
  menu.step(1/60,{x:1});
  assert.equal(s.seconds,seconds);
  canvas.key("Escape");
  assert.ok(menu.action("slots"));
  assert.ok(menu.action("save"));
  s.campaign.coins=2;
  assert.ok(menu.action("load"));
  assert.equal(s.campaign.coins,32);
  canvas.key("Escape");assert.ok(menu.action("settings"));
  assert.ok(menu.action("set",{key:"master",setting:.25}));
  assert.equal(new Menus(new Session({storage:store,slot:"jornada-2"})).prefs.master,.25);
  assert.equal(s.saves.load("jornada-2"),null);
  assert.equal(menu.action("set",{key:"master",setting:2}),false);
  canvas.key("Escape");assert.ok(menu.action("journal"));
  assert.ok(menu.action("chapter",3));
  assert.equal(menu.model().missions[0].status,"bloqueada");
});

test("o Diário mostra o próximo passo da entrega, o prazo e a conclusão no histórico",()=>{
  const s=new Session({slot:"laboratorio"}),menu=new Menus(s),canvas=new MenuCanvas(menu);
  const text=()=>{
    const ctx=mockCanvas();
    assert.ok(canvas.draw(ctx,960,540));
    return ctx.drawn.join(" ");
  };
  dock(s,"eliza");
  s.interact("eliza","social:promise:village_delivery");
  canvas.key("Escape");
  assert.ok(menu.action("journal"));
  assert.match(text(),/Recolha a encomenda perto do poço da praça de Grünwald/);
  assert.match(text(),/Entregue até o amanhecer do dia 2/);

  s.lab.visit("village","supply_crate");
  s.interact("supply_crate","collect");
  assert.match(text(),/Leve a encomenda até Otto em Grünwald/);
  s.seconds=419.99;
  s.step();
  assert.match(text(),/Cesto para a estalagem · atrasado/);
  assert.doesNotMatch(text(),/Entregue até o amanhecer/);

  s.lab.setHour(8);s.lab.visit("village");
  dock(s,"otto");
  s.interact("otto","social:deliver:village_delivery");
  assert.doesNotMatch(text(),/Cesto para a estalagem/);
  assert.ok(menu.action("history"));
  assert.match(text(),/Cesto para a estalagem · concluído com atraso/);
});

test("inventário mostra o ícone e a raridade sem mudar a seleção do item",async()=>{
  const icons=await loadItemIcons(url=>{
    accessSync(url);
    return {width:24,height:24,id:url.pathname.split("/").at(-1)};
  });
  for (const item of Object.values(catalog.items)) assert.ok(icons.has(itemIcon(item)),item.id);
  const session=new Session(),menu=new Menus(session),panel=new MenuCanvas(menu,icons);
  const ctx=mockCanvas(),iconsDrawn=[];
  ctx.drawImage=(icon,...box)=>iconsDrawn.push({id:icon.id,box});
  panel.key("KeyI");panel.draw(ctx,960,540);
  const tonic=panel.hit.find(h=>h.action==="select"&&h.value==="red_tonic");
  assert.ok(panel.click(tonic.x+10,tonic.y+10));
  iconsDrawn.length=0;panel.draw(ctx,960,540);
  assert.equal(menu.model().selected.id,"red_tonic");
  assert.ok(ctx.drawn.includes("Tônico Rubro"));
  assert.ok(ctx.drawn.includes("Comum · Consumível"));
  // The tonic appears in the bag grid, in its belt space and on the sheet; the worn sword sits in the figure.
  assert.equal(iconsDrawn.filter(({id})=>id==="red_tonic.png").length,3);
  assert.ok(iconsDrawn.some(({id})=>id==="rusty_sword.png"));
  const ring=Object.values(catalog.items).find(item=>item.slot==="ring" && item.rarity==="rare");
  session.campaign.bag[ring.id]=1;
  assert.ok(menu.action("select",ring.id));
  ctx.drawn.length=0;panel.draw(ctx,960,540);
  assert.ok(ctx.drawn.includes("Raro · Anel"));
  assert.ok(ctx.drawn.some(line=>line.startsWith("0,1 kg · vale")));
});
test("Tab alcança as respostas de uma conversa longa numa janela compacta",()=>{
  const s=new Session(),menu=new Menus(s),panel=new MenuCanvas(menu),ctx=mockCanvas();
  dock(s,"konrad");
  assert.ok(menu.talk("konrad"));
  menu.dialogue.text="Konrad percorre a estrada e confere os portões com os moradores. ".repeat(18);
  const first=menu.dialogue.choices[0].id;
  const last=menu.dialogue.choices.at(-1).id;
  panel.draw(ctx,640,360);
  assert.equal(panel.hit.length,0,"o texto está acima das escolhas");
  assert.ok(panel.key("Tab"));
  panel.draw(ctx,640,360);
  assert.ok(panel.hit.some(target=>target.value===first));
  assert.ok(panel.key("FocusPrevious"));
  panel.draw(ctx,640,360);
  assert.ok(panel.hit.some(target=>target.value===last));
  assert.ok(panel.key("Tab"));
  panel.draw(ctx,640,360);
  assert.ok(panel.key("Enter"));
  assert.equal(s.campaign.quests.road,"active");
});

test("falas originais, seleção de missão, compra, venda e atributos",()=>{
  const s=new Session(),menu=new Menus(s);
  dock(s,"konrad");
  assert.ok(menu.key("KeyE"));
  assert.match(menu.model().text,/Bandidos e lobos estão fechando nossa rota/);
  assert.ok(menu.action("choose","accept"));
  menu.key("Escape");assert.equal(menu.page,null);
  menu.key("Escape");assert.ok(menu.action("journal"));assert.ok(menu.action("track","road"));
  assert.equal(menu.model().tracked,"road");
  s.campaign.quests.road="done";
  assert.ok(menu.talk("konrad"));
  assert.ok(menu.action("choose","chat"));
  const first=menu.model().text;
  assert.ok(menu.action("choose","chat"));
  assert.notEqual(menu.model().text,first);
  menu.key("Escape");
  s.campaign.xp=100;
  menu.key("KeyI");
  assert.ok(menu.action("character"));
  assert.ok(menu.action("invest","vit"));assert.equal(s.player.maxHp,120);
  assert.ok(menu.action("reset"));assert.equal(menu.model().points,2);
  dock(s,"otto");assert.ok(menu.talk("otto","shop"));
  assert.ok(menu.model().stock.some(i=>i.id==="red_tonic"));
  assert.ok(menu.action("buy","red_tonic"));assert.equal(s.campaign.bag.red_tonic,3);
  assert.ok(menu.action("sell","red_tonic"));assert.equal(s.campaign.bag.red_tonic,2);
});

test("E encontra o mesmo diálogo sem montar a visão inteira da campanha",()=>{
  const s=new Session(),menu=new Menus(s);
  dock(s,"konrad");
  s.view=()=>{throw new Error("A conversa montou todos os painéis");};
  assert.ok(menu.key("KeyE"));
  assert.equal(menu.model().speaker,"konrad");
});

test("a missão segue no HUD ao sair da conversa e o diário agrupa o restante",()=>{
  const s=new Session(),menu=new Menus(s),panel=new MenuCanvas(menu),ctx=mockCanvas();
  assert.equal(s.worldView().objective.instruction,"Fale com Konrad.");
  dock(s,"elsbeth");
  assert.match(s.worldView().interactionAction,/Falar com Elsbeth/);
  assert.ok(panel.key("KeyE"));
  assert.ok(panel.draw(ctx,960,540));
  assert.ok(ctx.positions.find(p=>p.text==="Elsbeth").y>270);
  assert.ok(panel.key("KeyE"));
  assert.equal(s.campaign.trackedQuest,"herbs");
  assert.ok(panel.key("Escape"));
  const goal=s.worldView().objective;
  assert.equal(goal.id,"herbs");
  assert.equal(goal.status,"em andamento");
  assert.equal(goal.progress[0].have,0);
  s.campaign.bag.silverleaf=3;
  assert.equal(s.worldView().objective.instruction,"Volte e fale com Elsbeth.");
  assert.ok(panel.key("KeyE"));
  assert.ok(panel.key("KeyE"));
  assert.ok(panel.key("Escape"));
  assert.equal(s.worldView().objective.id,"road");
  assert.ok(panel.key("Escape"));
  assert.deepEqual(menu.model().options,["resume","journal","map","slots","settings"]);
  assert.ok(menu.action("journal"));
  assert.ok(!menu.model().visible.some(m=>m.id==="herbs"));
  assert.ok(menu.action("history"));
  assert.ok(menu.model().visible.some(m=>m.id==="herbs" && m.status==="concluída"));
  assert.ok(menu.action("chapter",2));
  assert.ok(menu.model().visible.every(m=>m.status==="bloqueada"));
});


test("entrada do jogo liga WASD, ESC, I e seleção no Canvas",()=>{
  const game=createGameControls();
  const x=game.session.player.x;
  game.key("KeyD",true);
  game.tick(1/60);
  assert.ok(game.session.player.x>x);
  game.key("KeyI",true);
  game.key("KeyI",false);
  assert.equal(game.view().page,"inventory");
  const pausedX=game.session.player.x;
  game.tick(1/60);
  assert.equal(game.session.player.x,pausedX);
  assert.ok(game.drawPanel(mockCanvas(),960,540));
  game.key("Escape",true);
  game.key("Escape",false);
  assert.equal(game.view().page,"pause");
  game.key("Escape",true);
  assert.equal(game.view().page,null);
  game.clear();
  game.tick(1/60);
  assert.equal(game.session.player.x,pausedX);
});

test("escolha de jornada mantém a partida ativa e pede confirmação ao recuperar um save",()=>{
  const storage=new MemoryStorage(),s=new Session({storage});
  const old=new Session({storage,slot:"jornada-2"});
  old.campaign.coins=55;
  old.save();
  old.campaign.coins=68;
  old.save();
  storage.setItem(old.saves.key(old.slot),"{");
  storage.setItem(old.saves.key("jornada-3"),"{");

  const menu=new Menus(s);
  assert.ok(menu.key("Escape"));
  assert.ok(menu.action("slots"));
  assert.ok(menu.action("slot","jornada-3"));
  assert.equal(menu.session,s);
  assert.match(menu.model().error,/não pôde/);
  menu.page="title";
  assert.ok(menu.action("play"));
  assert.ok(menu.action("slot","jornada-2"));
  assert.ok(menu.action("start"));
  assert.equal(menu.model().recoveryToConfirm,true);
  assert.equal(menu.session.campaign.coins,55);
  assert.ok(menu.action("start"));
  assert.equal(menu.page,null);
  assert.equal(storage.getItem(old.saves.key(old.slot)),"{");
});


test("controle e áudio usam adaptadores sem depender de tela ou dispositivo",()=>{
  const voices=[];
  const game=createGameControls({createVoice:path=>{
    const voice={path,paused:true,play(){this.paused=false;},pause(){this.paused=true;}};
    voices.push(voice);
    return voice;
  }});
  const start=game.session.player.x;
  const buttons=Array.from({length:10},()=>({pressed:false}));
  game.gamepad({axes:[.8,0],buttons});
  game.tick(1/60);
  assert.ok(game.session.player.x>start);
  assert.match(voices[0].path,/village\.ogg$/);
  buttons[8].pressed=true;
  game.gamepad({axes:[0,0],buttons});
  assert.equal(game.view().page,"inventory");
  game.stopAudio();
  assert.equal(voices[0].paused,true);
});

test("Jogar abre a chegada apenas em jornadas novas e opções não iniciam a campanha",()=>{
  const game=createGameControls({title:true});
  function click(label) {
    const ctx=mockCanvas();
    assert.ok(game.drawPanel(ctx,720,400));
    const spot=ctx.positions.find(p=>p.text===label);
    assert.ok(spot,label);
    assert.ok(game.pointer({button:0,down:true,screen:{x:spot.x+2,y:spot.y-7}}));
    game.pointer({button:0,down:false});
  }
  function key(code) {game.key(code,true);game.key(code,false);}
  assert.equal(game.view().page,"title");
  click("Opções");
  assert.equal(game.view().page,"settings");
  key("KeyI");
  assert.equal(game.view().page,"settings");
  key("Escape");
  click("Jogar");
  assert.equal(game.view().page,"slots");
  assert.equal(game.view().hasSave,false);
  click("Começar jornada");
  assert.equal(game.view().page,"intro");
  assert.match(game.view().paragraphs.join(" "),/entrada da vila/);
  assert.doesNotMatch(game.view().paragraphs.join(" "),/Grünwald|Vadronia|Konrad|Nicasia/);
  const before=game.session.seconds;
  key("KeyI");game.tick(1/60);
  assert.equal(game.view().page,"intro");
  assert.equal(game.session.seconds,before);
  click("Entrar na vila");
  assert.equal(game.view().page,null);
  assert.equal(game.session.zone,"village");
  assert.deepEqual([game.session.player.x,game.session.player.y],villageArrival);
  assert.equal(game.session.seconds,before);
  game.tick(1/60);
  assert.ok(game.session.seconds>before);
});

test("abertura pode ser pulada, e save e Laboratório passam direto",()=>{
  const storage=new MemoryStorage();
  const enter=slot=>{
    const s=new Session({storage,slot}),menu=new Menus(s);
    menu.page="title";
    assert.ok(menu.action("play"));
    assert.ok(menu.action("start"));
    return menu;
  };
  const fresh=enter("jornada-1");
  assert.equal(fresh.page,"intro");
  assert.ok(fresh.key("Escape"));
  assert.equal(fresh.page,null);
  const old=new Session({storage,slot:"jornada-2"});
  old.campaign.coins=99;old.campaign.xp=156;
  old.save();
  const title=new Menus(new Session({storage}));
  title.page="title";
  title.action("play");
  assert.equal(title.action("save"),false);
  assert.ok(title.action("slot","jornada-2"));
  assert.equal(title.model().hasSave,true);
  assert.ok(title.action("start"));
  assert.equal(title.page,null);
  assert.equal(title.session.campaign.coins,99);
  assert.equal(title.session.campaign.xp,156);
  assert.equal(enter("laboratorio").page,null);
});

test("um save com erro preserva o slot, e outra jornada abre pelo mesmo menu",()=>{
  const s=new Session(),menu=new Menus(s);
  const storage=s.saves.storage,key=s.saves.key(s.slot);
  storage.setItem(key,"{");
  menu.page="title";
  menu.action("play");
  assert.ok(menu.action("start"));
  assert.equal(menu.page,"slots");
  assert.match(menu.model().error,/save não pôde/);
  assert.equal(storage.getItem(key),"{");
  menu.action("slot","jornada-3");
  assert.equal(menu.model().error,null);
  menu.action("start");
  assert.equal(menu.page,"intro");
  assert.ok(menu.key("Enter"));
  assert.equal(menu.page,null);
});

test("M e L alternam mapa e diário sem avançar o relógio nem cancelar uma conversa",()=>{
  const s=new Session({slot:"laboratorio"}),m=new Menus(s);
  const time=s.seconds;
  assert.ok(m.key("KeyM"));
  assert.equal(m.model().page,"map");
  m.step(1,{});
  m.key("KeyL");
  assert.equal(m.page,"journal");
  assert.equal(s.seconds,time);
  m.key("KeyL");assert.equal(m.page,null);
  dock(s,"konrad");m.key("KeyE");
  m.key("KeyM");m.key("KeyL");
  assert.equal(m.page,"dialogue");
  m.key("Escape");
  m.keys.bind("dodge","KeyL");
  assert.equal(m.key("KeyL"),false);
  m.key("Escape");
  assert.equal(m.model().shortcuts.journal,undefined);
});

test("Tab alcança as missões fora da janela e a escolha volta ao cabeçalho",()=>{
  const s=new Session({slot:"laboratorio"}),m=new Menus(s),p=new MenuCanvas(m),ctx=mockCanvas();
  m.key("KeyL");
  const draw=()=>p.draw(ctx,640,360);
  draw();
  assert.ok(p.scrollable);
  const count=p.journalRows.length;
  for (let i=1;i<count;i++) {
    p.key("Tab");draw();
    assert.equal(p.hit[p.focus]?.journalIndex,i);
  }
  const last=p.hit[p.focus];
  assert.equal(last.action,"track");
  assert.ok(p.offsets.get("journal")>0);
  p.key("Enter");draw();
  assert.equal(m.model().tracked,last.value);
  assert.equal(p.offsets.get("journal"),0);
});

test("Shift+Tab vai à última missão e soltar Shift antes de Tab não prende a seleção",()=>{
  const controls=createGameControls({slot:"laboratorio"}),ctx=mockCanvas();
  const draw=()=>controls.drawPanel(ctx,640,360);
  controls.key("KeyL",true);controls.key("KeyL",false);draw();
  const panel=controls.panel;
  controls.key("Tab",true,true);controls.key("Tab",false);draw();
  assert.equal(panel.hit[panel.focus].journalIndex,panel.journalRows.length-1);
  controls.key("Tab",true);controls.key("Tab",false);draw();
  assert.equal(panel.hit[panel.focus].journalIndex,0);
});

test("o Diário abre o mapa no objetivo e permite voltar sem perder a missão",()=>{
  const s=new Session({slot:"laboratorio"}),m=new Menus(s);
  m.key("KeyL");
  const {mapped,tracked}=m.model();
  assert.ok(mapped);
  assert.ok(m.action("quest_map"));
  assert.equal(m.page,"map");
  assert.ok(m.model().tracked.points.length);
  m.key("Escape");
  assert.equal(m.page,"journal");
  assert.equal(m.model().tracked,tracked);
  m.action("history");
  assert.equal(m.action("quest_map"),false);
});
