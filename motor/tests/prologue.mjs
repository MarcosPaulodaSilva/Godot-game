import test from "node:test";
import assert from "node:assert/strict";
import { createCanvas } from "@napi-rs/canvas";
import { createGameControls } from "../game/controls.js";
import { MemoryStorage } from "../engine/save.js";
import { drawPrologue, prologueFrame, prologueLength, prologueShots } from "../game/prologue.js";

const press=(game,code)=>{game.key(code,true);game.key(code,false);};
const run=(game,seconds)=>{for (let t=0;t<seconds;t+=.1) game.tick(.1);};

test("a abertura começa no preto, mostra cada cena com texto e termina no preto",()=>{
  assert.ok(prologueLength>30 && prologueLength<45,`duração ${prologueLength}`);
  assert.equal(prologueFrame(0).black,1);
  assert.equal(prologueFrame(prologueLength).done,true);
  assert.ok(prologueFrame(prologueLength-.05).black>.95);
  // Every shot gets a moment with its words fully legible, then a cut through black.
  prologueShots.forEach((shot,i)=>{
    let legible=0,cut=false;
    for (let t=0;t<prologueLength;t+=.05) {
      const frame=prologueFrame(t);
      if (frame.index!==i) continue;
      if (frame.text===1 && frame.black<.05) legible+=.05;
      if (frame.black>.75 && frame.local>1) cut=true;
    }
    assert.ok(legible>=2.4,`cena ${i} legível por ${legible.toFixed(2)}s`);
    assert.ok(cut,`cena ${i} termina num corte`);
    assert.ok(shot.lines.every(line=>line.length<=70),`linhas curtas na cena ${i}`);
  });
  // The words of the last shot are gone before the title forms.
  const last=prologueShots.length-1,titleAt=prologueLength-prologueShots[last].length*.5;
  assert.equal(prologueFrame(titleAt).text,0);
});

test("a abertura é desenhada do zero em qualquer tamanho de tela",()=>{
  for (const [w,h] of [[960,540],[640,360],[1280,540]]) {
    const canvas=createCanvas(w,h),ctx=canvas.getContext("2d");
    let start=.5;
    const looks=prologueShots.map(shot=>{
      const middle=start+shot.length*.35;start+=shot.length;
      assert.equal(drawPrologue(ctx,middle,null,w,h).shot,shot);
      // The picture between the bars is lit and varied, not a flat fill or a black screen.
      const data=ctx.getImageData(0,Math.round(h*.1),w,Math.round(h*.6)).data;
      let sum=0;const colours=new Set();
      for (let k=0;k<data.length;k+=4*97) {sum+=data[k]+data[k+1]+data[k+2];colours.add(data[k]<<16|data[k+1]<<8|data[k+2]);}
      assert.ok(sum/(data.length/(4*97))>30,`${shot.id} em ${w}×${h} está escuro demais`);
      assert.ok(colours.size>20,`${shot.id} em ${w}×${h} tem só ${colours.size} cores`);
      return sum;
    });
    assert.equal(new Set(looks).size,looks.length,"cada cena é diferente");
  }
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
