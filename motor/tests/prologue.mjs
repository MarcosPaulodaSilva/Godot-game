import test from "node:test";
import assert from "node:assert/strict";
import { createCanvas } from "@napi-rs/canvas";
import { createGameControls } from "../game/controls.js";
import { MemoryStorage } from "../engine/save.js";
import { drawPrologue, prologueFrame, prologueLength, prologueShots, shotView } from "../game/prologue.js";

const press=(game,code)=>{game.key(code,true);game.key(code,false);};
const run=(game,seconds)=>{for (let t=0;t<seconds;t+=.1) game.tick(.1);};

test("a abertura começa no preto, mostra cada cena com texto e termina no preto",()=>{
  assert.ok(prologueLength>20 && prologueLength<40,`duração ${prologueLength}`);
  assert.equal(prologueFrame(0).black,1);
  assert.equal(prologueFrame(prologueLength).done,true);
  assert.ok(prologueFrame(prologueLength-.05).black>.95);
  // Every shot gets a moment with its words fully legible and nothing else written over them.
  prologueShots.forEach((shot,i)=>{
    const legible=[];
    for (let t=0;t<prologueLength;t+=.05) {
      const frame=prologueFrame(t),texts=frame.shots.filter(s=>s.text>0);
      if (texts.length===1 && texts[0].index===i && texts[0].text===1 && frame.black<.05) legible.push(t);
    }
    assert.ok(legible.length*.05>=3,`cena ${i} legível por ${legible.length*.05}s`);
    assert.ok(shot.lines.every(line=>line.length<=70),`linhas curtas na cena ${i}`);
  });
  // The camera never leaves the painting, at the first and the last framing.
  const image={width:3344,height:1882};
  for (const shot of prologueShots) for (const p of [0,.5,1]) {
    const v=shotView(shot,p,image,960,540);
    assert.ok(v.x>=0 && v.y>=0 && v.x+v.w<=image.width+1e-6 && v.y+v.h<=image.height+1e-6);
    assert.ok(Math.abs(v.w/v.h-960/540)<1e-6);
  }
});

test("a abertura desenha sem pinturas e com elas, e o painel ocupa a tela inteira",async ()=>{
  const canvas=createCanvas(640,360),ctx=canvas.getContext("2d");
  const painting=createCanvas(320,180);
  painting.getContext("2d").fillStyle="#6a8";painting.getContext("2d").fillRect(0,0,320,180);
  for (const images of [null,new Map([["terrain:village",painting],["terrain:city",painting]])])
    for (const t of [0,3,10,20,prologueLength-.5]) assert.equal(drawPrologue(ctx,t,images,640,360).time,t);
});

test("qualquer tecla, clique ou botão do controle pula a abertura para o título",()=>{
  for (const skip of [
    game=>press(game,"KeyW"),
    game=>press(game,"Escape"),
    game=>{game.drawPanel(createCanvas(960,540).getContext("2d"),960,540);
      assert.ok(game.pointer({button:0,down:true,screen:{x:500,y:300}}));game.pointer({button:0,down:false});},
    game=>{game.gamepad({buttons:[],axes:[0,0]});game.gamepad({buttons:[{pressed:true}],axes:[0,0]});}
  ]) {
    const game=createGameControls({title:true,prologue:true,storage:new MemoryStorage()});
    assert.equal(game.view().page,"prologue");
    game.tick(.5);
    assert.equal(game.view().page,"prologue");
    skip(game);
    assert.equal(game.view().page,"title");
    // The title rises from black, and the key that skipped does not also pick a title choice.
    assert.ok(game.view().fade>0);
    run(game,1);
    assert.equal(game.view().fade,0);
    assert.equal(game.view().page,"title");
  }
});

test("a abertura vai sozinha ao título, não salva e respeita a opção de desligar",()=>{
  const storage=new MemoryStorage();
  const game=createGameControls({title:true,prologue:true,storage});
  run(game,prologueLength-1);
  assert.equal(game.view().page,"prologue");
  run(game,1.2);
  assert.equal(game.view().page,"title");
  assert.equal(game.autosave(),false);
  // Opções > Abertura ao abrir o jogo: off from the next launch on.
  const menus=createGameControls({title:true,prologue:true,storage});
  assert.equal(menus.view().page,"prologue");
  press(menus,"Space");
  assert.equal(menus.view().page,"title");
  const settings=createGameControls({title:true,prologue:true,storage});
  press(settings,"Space");
  settings.drawPanel(createCanvas(960,540).getContext("2d"),960,540);
  const panel=settings.panel;
  panel.focus=panel.hit.findIndex(h=>h.action==="settings");
  press(settings,"Enter");
  assert.equal(settings.view().page,"settings");
  settings.drawPanel(createCanvas(960,540).getContext("2d"),960,540);
  const toggle=panel.hit.find(h=>h.action==="set" && h.value.key==="prologue");
  assert.ok(toggle,"opção da abertura nas Opções");
  assert.ok(panel.click(toggle.x+2,toggle.y+2));
  assert.equal(createGameControls({title:true,prologue:true,storage}).view().page,"title");
  // Hosts that do not ask for the film (tests, the editor, the tools) open on the title as before.
  assert.equal(createGameControls({title:true,storage:new MemoryStorage()}).view().page,"title");
});
