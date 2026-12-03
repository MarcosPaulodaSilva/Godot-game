import test from "node:test";
import assert from "node:assert/strict";
import { Session } from "../game/session.js";
import { Menus } from "../game/menus.js";
import { createGameControls } from "../game/controls.js";
import { MenuCanvas } from "../game/menu-canvas.js";
import { MemoryStorage } from "../engine/save.js";

const dock=(s,id)=>{
  const npc=s.residents[id];
  s.player.x=npc.x;s.player.y=npc.y;
};
function mockCanvas() {
  const drawn=[];
  const ctx={
    drawn,fillText(text){drawn.push(text);},measureText(text){return {width:text.length*8};},
    save(){},restore(){},fillRect(){},strokeRect(){},beginPath(){},rect(){},clip(){}
  };
  return ctx;
}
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
test("falas originais, seleção de missão, compra, venda e atributos",()=>{
  const s=new Session(),menu=new Menus(s);
  dock(s,"konrad");
  assert.ok(menu.key("KeyE"));
  assert.match(menu.model().text,/Bandidos e lobos estão fechando nossa rota/);
  assert.ok(menu.action("choose","accept"));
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
  assert.ok(menu.action("character"));
  assert.ok(menu.action("invest","vit"));assert.equal(s.player.maxHp,118);
  assert.ok(menu.action("reset"));assert.equal(menu.model().points,2);
  dock(s,"otto");assert.ok(menu.talk("otto","shop"));
  assert.ok(menu.model().stock.some(i=>i.id==="red_tonic"));
  assert.ok(menu.action("buy","red_tonic"));assert.equal(s.campaign.bag.red_tonic,3);
  assert.ok(menu.action("sell","red_tonic"));assert.equal(s.campaign.bag.red_tonic,2);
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
