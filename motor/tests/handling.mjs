import test from "node:test";
import assert from "node:assert/strict";
import { Session } from "../game/session.js";
import { Menus } from "../game/menus.js";
import { MenuCanvas } from "../game/menu-canvas.js";
import { createGameControls } from "../game/controls.js";
import { MemoryStorage } from "../engine/save.js";

function mockCanvas() {
  const drawn=[];
  return {drawn,fillText(text){drawn.push(text);},measureText:text=>({width:String(text).length*8}),
    save(){},restore(){},fillRect(){},strokeRect(){},beginPath(){},rect(){},clip(){},drawImage(){},
    ellipse(){},fill(){},stroke(){}};
}
const press=(game,code)=>{game.key(code,true);game.key(code,false);};
const centre=r=>({x:r.x+r.w/2,y:r.y+r.h/2});
function open(session) {
  const menu=new Menus(session),panel=new MenuCanvas(menu),ctx=mockCanvas();
  menu.key("KeyI");panel.draw(ctx,960,540);
  return {menu,panel,ctx,redraw:()=>{ctx.drawn.length=0;panel.draw(ctx,960,540);}};
}
// A full drag: press on the source, travel, let go on the target (or a free point).
function drag(panel,from,to,over=true) {
  assert.ok(panel.press(from.x,from.y));
  panel.move((from.x+to.x)/2,(from.y+to.y)/2);
  panel.move(to.x,to.y);
  return panel.release(to.x,to.y,over);
}
const bagCell=(panel,id)=>panel.drags.find(d=>d.source.kind==="bag" && d.source.id===id);
const slotCell=(panel,slot)=>panel.drops.find(d=>d.target.kind==="slot" && d.target.slot===slot);
const beltCell=(panel,index)=>panel.drops.find(d=>d.target.kind==="belt" && d.target.index===index);

test("arrastar equipa da mochila, troca anéis entre as mãos e devolve peças à mochila",()=>{
  const s=new Session();
  s.campaign.bag.iron_sword=1;s.campaign.bag.copper_ring=1;s.campaign.bag.trail_ring=1;
  const {menu,panel,redraw}=open(s);
  assert.ok(drag(panel,centre(bagCell(panel,"iron_sword")),centre(slotCell(panel,"main"))));
  assert.equal(s.equipped.main,"iron_sword");
  assert.equal(s.equipped.secondary,"round_shield");
  redraw();
  // A ring dropped on the torso is refused with the reason.
  assert.equal(drag(panel,centre(bagCell(panel,"copper_ring")),centre(slotCell(panel,"torso"))),false);
  assert.match(menu.model().notice.text,/não serve em torso/);
  redraw();
  assert.ok(drag(panel,centre(bagCell(panel,"copper_ring")),centre(slotCell(panel,"ring1"))));
  redraw();
  assert.ok(drag(panel,centre(bagCell(panel,"trail_ring")),centre(slotCell(panel,"ring2"))));
  redraw();
  assert.ok(drag(panel,centre(slotCell(panel,"ring1")),centre(slotCell(panel,"ring2"))));
  assert.deepEqual([s.equipped.ring1,s.equipped.ring2],["trail_ring","copper_ring"]);
  redraw();
  // The shield cannot go to the main hand, and the swap leaves everything in place.
  assert.equal(drag(panel,centre(slotCell(panel,"secondary")),centre(slotCell(panel,"main"))),false);
  assert.equal(s.equipped.main,"iron_sword");
  redraw();
  const bag=panel.drops.find(d=>d.target.kind==="bag");
  assert.ok(drag(panel,centre(slotCell(panel,"ring2")),{x:bag.x+10,y:bag.y+bag.h-20}));
  assert.equal(s.equipped.ring2,undefined);
  assert.equal(menu.model().visible.find(r=>r.id==="copper_ring").free,1);
});

test("um toque curto continua selecionando e soltar fora da janela cancela",()=>{
  const s=new Session();
  s.campaign.bag.wolf_pelt=4;
  const {menu,panel,redraw}=open(s);
  const pelt=centre(bagCell(panel,"wolf_pelt"));
  assert.ok(panel.press(pelt.x,pelt.y));
  assert.ok(panel.release(pelt.x+2,pelt.y+1));
  assert.equal(menu.model().selected.id,"wolf_pelt");
  redraw();
  assert.equal(drag(panel,pelt,{x:5,y:5},false),false);
  assert.equal(s.campaign.bag.wolf_pelt,4);
  assert.equal(s.piles().length,0);
});

test("o cinto aceita qualquer consumível pelo arrastar ou pelas teclas 1, 2 e 3 e guarda a escolha no save",()=>{
  const storage=new MemoryStorage();
  const game=createGameControls({storage,slot:"jornada-2"}),s=game.session;
  s.campaign.bag.herbal_draught=2;s.campaign.bag.stamina_tonic=1;
  press(game,"KeyI");
  game.drawPanel(mockCanvas(),960,540);
  // Choose the infusion and put it in space 1: the red tonic moves to the infusion's old space.
  while (game.view().selected?.id!=="herbal_draught") press(game,"ArrowRight");
  press(game,"Digit1");
  assert.deepEqual(s.beltSlots(),["herbal_draught","stamina_tonic","red_tonic"]);
  assert.match(game.view().notice.text,/espaço 1 do cinto/);
  // Pressing the same key again takes it out.
  press(game,"Digit1");
  assert.deepEqual(s.beltSlots(),[null,"stamina_tonic","red_tonic"]);
  press(game,"Digit1");
  // Equipment never goes on the belt.
  const {menu,panel}=open(s);
  const sword=panel.drags.find(d=>d.source.kind==="slot" && d.source.slot==="main");
  assert.equal(drag(panel,centre(sword),centre(beltCell(panel,1))),false);
  assert.equal(menu.model().notice.text,"Só consumíveis vão para o cinto.");
  panel.draw(mockCanvas(),960,540);
  // Dragging a belt space over another swaps them; dragging it away only empties the space.
  const beltSource=i=>panel.drags.find(d=>d.source.kind==="belt" && d.source.index===i);
  assert.ok(drag(panel,centre(beltSource(2)),centre(beltCell(panel,1))));
  assert.deepEqual(s.beltSlots(),["herbal_draught","red_tonic","stamina_tonic"]);
  panel.draw(mockCanvas(),960,540);
  assert.ok(drag(panel,centre(beltSource(2)),{x:5,y:5}));
  assert.deepEqual(s.beltSlots(),["herbal_draught","red_tonic",null]);
  assert.equal(s.campaign.bag.stamina_tonic,1);
  assert.equal(s.piles().length,0);
  press(game,"KeyI");
  s.player.hp=40;
  press(game,"Digit1");game.tick(1/60);
  assert.equal(s.campaign.bag.herbal_draught,1);
  for (let i=0;i<60;i++) game.tick(1/60);
  press(game,"Digit3");game.tick(1/60);
  assert.ok(s.notices.some(n=>n.text==="O espaço 3 do cinto está vazio."));
  assert.equal(game.worldView().belt[0].id,"herbal_draught");
  s.save();
  const copy=new Session({storage,slot:"jornada-2"});
  assert.ok(copy.load());
  assert.deepEqual(copy.beltSlots(),["herbal_draught","red_tonic",null]);
  const broken=copy.snapshot();broken.campaign.belt=["iron_sword",null,null];
  assert.throws(()=>copy.restore(broken),/Cinto inválido/);
});

test("largar no chão separa a pilha, junta montes próximos e E recolhe tudo com aviso no HUD",()=>{
  const storage=new MemoryStorage();
  const game=createGameControls({storage,slot:"jornada-3"}),s=game.session;
  s.campaign.bag.wolf_pelt=5;
  press(game,"KeyI");
  game.drawPanel(mockCanvas(),960,540);
  while (game.view().selected?.id!=="wolf_pelt") press(game,"ArrowRight");
  assert.equal(game.view().selected.amount,5);
  press(game,"Minus");press(game,"Minus");
  assert.equal(game.view().selected.amount,3);
  const ctx=mockCanvas();game.drawPanel(ctx,960,540);
  assert.ok(ctx.drawn.includes("3 de 5"));
  assert.ok(ctx.drawn.includes("Largar no chão · 3"));
  press(game,"Delete");
  assert.equal(s.campaign.bag.wolf_pelt,2);
  assert.equal(s.piles().length,1);
  assert.equal(s.piles()[0].count,3);
  press(game,"Delete");
  assert.equal(s.campaign.bag.wolf_pelt,undefined);
  assert.equal(s.piles().length,1,"the second drop joins the first pile");
  assert.equal(s.piles()[0].count,5);
  assert.equal(game.view().selected,null);
  // Quest pieces and worn copies stay with the player.
  s.campaign.bag.bandit_token=1;
  assert.equal(s.dropProblem("bandit_token",1),"Itens de missão ficam com você.");
  assert.equal(s.dropProblem("rusty_sword",1),"Desequipe a peça antes de largá-la.");
  assert.equal(s.drop("rusty_sword",1),null);
  press(game,"KeyI");
  // The pile is saved on this map and drawn by the world view.
  s.save();
  const copy=new Session({storage,slot:"jornada-3"});
  assert.ok(copy.load());
  assert.equal(copy.piles()[0].count,5);
  const pile=game.worldView().ground[0];
  assert.deepEqual([pile.id,pile.count,pile.near],["wolf_pelt",5,true]);
  assert.equal(game.worldView().interactionAction,"Recolher Pele de Lobo ×5");
  game.tick(1/60);
  press(game,"KeyE");
  assert.equal(game.view().page,null,"picking up does not open a conversation");
  game.tick(1/60);
  assert.equal(s.campaign.bag.wolf_pelt,5);
  assert.equal(s.piles().length,0);
  assert.ok(game.worldView().notices.some(n=>n.text==="+5 Pele de Lobo"));
});

test("arrastar para fora do painel larga a quantidade escolhida ou a peça vestida",()=>{
  const s=new Session();
  s.campaign.bag.red_tonic=6;s.campaign.bag.hood=1;
  assert.ok(s.equip("hood","head"));
  const {menu,panel,redraw}=open(s);
  const tonic=centre(bagCell(panel,"red_tonic"));
  panel.click(tonic.x,tonic.y);
  menu.action("amount",-4);
  redraw();
  assert.equal(bagCell(panel,"red_tonic").source.count,2);
  assert.ok(drag(panel,tonic,{x:20,y:20}));
  assert.equal(s.campaign.bag.red_tonic,4);
  assert.equal(s.piles()[0].count,2);
  redraw();
  const hood=panel.drags.find(d=>d.source.kind==="slot" && d.source.slot==="head");
  assert.ok(drag(panel,centre(hood),{x:20,y:520}));
  assert.equal(s.equipped.head,undefined);
  assert.equal(s.campaign.bag.hood,undefined);
  assert.deepEqual(s.piles().map(p=>p.id).sort(),["hood","red_tonic"]);
});

test("na cripta, o espólio largado continua em risco e uma nova expedição limpa o chão",()=>{
  const s=new Session();
  s.beginExpedition();
  s.place("crypt");
  s.campaign.bag.wolf_pelt=3;
  s.campaign.expedition.riskLoot={wolf_pelt:2};
  const pile=s.drop("wolf_pelt",3);
  assert.equal(pile.risk,2);
  assert.equal(s.campaign.expedition.riskLoot.wolf_pelt,0);
  assert.ok(s.pickUp(pile.key));
  assert.equal(s.campaign.expedition.riskLoot.wolf_pelt,2);
  s.drop("wolf_pelt",1);
  assert.equal(s.piles("crypt").length,1);
  s.campaign.expedition.finished=true;
  s.place("village");
  s.beginExpedition();
  assert.equal(s.piles("crypt").length,0);
});

test("o chão de cada mapa tem limite e o save recusa montes inválidos",()=>{
  const s=new Session();
  s.campaign.bag.red_tonic=40;
  for (let i=0;i<24;i++) {
    s.player.x+=i%2?-30:30;
    assert.ok(s.drop("red_tonic",1),"drop "+i);
    s.player.y+=i%2?25:0;
  }
  const spread=s.piles().length;
  assert.ok(spread>1);
  const state=s.snapshot();
  state.ground.village[0].count=-1;
  assert.throws(()=>s.restore(state),/Item no chão inválido/);
  const quest=s.snapshot();
  quest.ground.village[0].id="bandit_token";
  assert.throws(()=>s.restore(quest),/Item no chão inválido/);
});

test("o limite de montes usa o ponto de queda para decidir se a pilha pode crescer",()=>{
  const s=new Session();
  s.collision={blocked:()=>false};
  s.campaign.bag.red_tonic=26;
  Object.assign(s.player,{x:110,y:100,facing:"right"});
  const first=s.drop("red_tonic");
  for (let i=1;i<24;i++) {
    s.player.x=110+i*40;
    assert.ok(s.drop("red_tonic"));
  }
  assert.equal(s.piles().length,24);

  Object.assign(s.player,{x:100,facing:"right"});
  assert.equal(s.drop("red_tonic")?.key,first.key);
  assert.equal(s.pile(first.key).count,2);

  Object.assign(s.player,{x:130,facing:"right"});
  assert.equal(s.drop("red_tonic"),null);
  assert.equal(s.campaign.bag.red_tonic,1);
  assert.equal(s.piles().length,24);
});

test("largar perto de uma parede mantém o item do lado do personagem",()=>{
  const s=new Session();
  s.collision={blocked:(x,y,radius)=>Math.abs(x-120)<=radius};
  s.campaign.bag.red_tonic=2;
  Object.assign(s.player,{x:130,y:100,facing:"left"});
  const far=s.drop("red_tonic");
  Object.assign(s.player,{x:100,facing:"right"});
  const near=s.drop("red_tonic");
  assert.notEqual(near.key,far.key);
  assert.equal(near.x,115);
  assert.ok(s.pickUp(near.key));
  assert.equal(s.pile(far.key).count,1);
});
