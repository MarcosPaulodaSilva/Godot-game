import test from "node:test";
import assert from "node:assert/strict";
import { createNodeGame } from "../art-tools/node-host.mjs";
import { drawMapHud } from "../game/map-art.js";
import { regions } from "../game/regions.js";

// What the screen has to say without the player reading the manual: where the objective
// is, what E would use, which figures are foes, and that a column continues below.
let host;
test.before(async()=>{host=await createNodeGame({width:640,height:360});});
test.after(()=>host?.game.dispose());

function textCanvas() {
  const drawn=[];
  return {drawn,fillText(text){drawn.push(String(text));},measureText:text=>({width:String(text).length*7}),
    save(){},restore(){},fillRect(){},strokeRect(){},beginPath(){},rect(){},clip(){},drawImage(){},
    moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},arc(){}};
}

test("o objetivo rastreado e o alvo da tecla E chegam à tela",()=>{
  const {game,session:s}=host;
  s.lab.visit("village","village_crate");s.lab.setHour(13);
  const view=game.controls.worldView();
  assert.ok(view.guide.length>0,"Fale com Konrad aponta para algum lugar");
  assert.ok(view.interaction);
  assert.ok(view.interactionPoint && Number.isFinite(view.interactionPoint.x));
  assert.equal(view.panel,false);
  game.controls.key("Escape",true);game.controls.key("Escape",false);
  assert.equal(game.controls.worldView().panel,true,"com um painel aberto o mundo é só fundo");
  game.controls.key("Escape",true);game.controls.key("Escape",false);
  game.advance(0);
});

test("os inimigos da cripta têm nome e o Guardião ganha barra própria no HUD",()=>{
  const {game,session:s}=host;
  s.beginExpedition();s.lab.visit("crypt","crypt_reliquary");
  const view=game.controls.worldView();
  const guardian=view.enemies.find(e=>e.kind==="guardian");
  assert.equal(guardian.name,"Guardião Sem Nome");
  view.player={...view.player,x:guardian.x,y:guardian.y+80};
  const hud=textCanvas();
  drawMapHud(hud,view,960,540,new Map());
  assert.ok(hud.drawn.includes("Guardião Sem Nome"));
  assert.ok(hud.drawn.includes(`${guardian.hp}/${guardian.maxHp}`));
  assert.ok(hud.drawn.includes(view.player.skill.name),"a habilidade do R aparece pelo nome");
  game.advance(0);
  s.lab.visit("village");
  assert.ok(game.controls.worldView().enemies.every(e=>e.name===null));
});

test("em 640 × 360 o cinto e o resumo do inventário continuam alcançáveis",()=>{
  const {game}=host;
  const panel=game.controls.panel;
  game.controls.key("KeyI",true);game.controls.key("KeyI",false);
  game.advance(0);
  const max=panel.limits.get("inventory:doll");
  assert.ok(max>0,"a coluna do equipamento rola numa janela baixa");
  assert.ok(!panel.hit.some(h=>h.action==="beltSlot"));
  panel.scroll("inventory:doll",max);
  game.advance(0);
  assert.equal(panel.hit.filter(h=>h.action==="beltSlot").length,3);
  game.controls.key("KeyI",true);game.controls.key("KeyI",false);
});

test("o desenho do mundo aguenta seta, marcas e barras em todas as regiões",()=>{
  const {game,session:s}=host;
  for (const zone of Object.keys(regions)) {
    if (zone==="crypt") s.beginExpedition();
    s.lab.visit(zone);
    assert.doesNotThrow(()=>game.advance(0));
  }
});

test("pontos de atributo ou habilidade por gastar ficam marcados no nível do HUD",()=>{
  const {game,session:s}=host;
  s.lab.visit("village");
  const fresh=game.controls.worldView();
  assert.equal(fresh.player.unspent,s.points+s.skillPoints);
  const draw=view=>{const hud=textCanvas();drawMapHud(hud,view,960,540,new Map());return hud.drawn;};
  assert.ok(!draw({...fresh,player:{...fresh.player,unspent:0}}).some(t=>/^\+\d+$/.test(t)),"sem pontos, sem marca");
  assert.ok(draw({...fresh,player:{...fresh.player,unspent:3}}).includes("+3"));
});
