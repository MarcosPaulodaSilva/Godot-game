import test from "node:test";
import assert from "node:assert/strict";
import { Session } from "../game/session.js";
import { Menus } from "../game/menus.js";
import { MenuCanvas } from "../game/menu-canvas.js";
import { createGameControls } from "../game/controls.js";
import { MemoryStorage } from "../engine/save.js";
import { combatStats } from "../game/progression.js";
const combatSlow=s=>combatStats(s).heavy;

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

test("um espaço do cinto sem estoque diz onde conseguir mais",()=>{
  // A new journey starts with the stamina tonic and the infusion on the belt but none in the bag.
  const s=new Session();
  const {menu}=open(s);
  assert.equal(s.campaign.bag.stamina_tonic??0,0);
  assert.ok(menu.action("beltSlot",1));
  assert.equal(menu.model().notice.text,`Sem Tônico da Ronda na mochila. À venda com Otto por ${s.price("stamina_tonic","otto")} coroas.`);
  assert.equal(menu.model().selected,null);
  assert.ok(menu.action("beltSlot",2));
  assert.match(menu.model().notice.text,/^Sem Infusão de Folha-prata na mochila\. À venda com Mathilde por \d+ coroas\.$/);
  // With copies in the bag the space opens the sheet instead.
  assert.ok(menu.action("beltSlot",0));
  assert.equal(menu.model().selected.id,"red_tonic");
});

test("cada espaço do cinto no inventário mostra quanto resta, inclusive 1 e 0",()=>{
  const s=new Session();
  s.campaign.bag.red_tonic=1;s.campaign.bag.stamina_tonic=4;delete s.campaign.bag.herbal_draught;
  const menu=new Menus(s),panel=new MenuCanvas(menu),texts=[];
  const ctx={...mockCanvas(),fillText(text,x,y){texts.push({text:String(text),x,y,color:this.fillStyle});}};
  menu.key("KeyI");panel.draw(ctx,960,540);
  // The number in the lower right corner of each belt space, read from where it was drawn.
  const corner=index=>{
    const r=beltCell(panel,index);
    return texts.filter(t=>t.x>r.x+r.w/2 && t.x<r.x+r.w && t.y>r.y+r.h/2 && t.y<=r.y+r.h);
  };
  assert.deepEqual(corner(0).map(t=>t.text),["1"]);
  assert.deepEqual(corner(1).map(t=>t.text),["4"]);
  const empty=corner(2);
  assert.deepEqual(empty.map(t=>t.text),["0"]);
  assert.equal(empty[0].color,"#efaa8b");
  // In the bag a single copy still has no number, so only the belt changes.
  const bag=bagCell(panel,"red_tonic");
  assert.equal(texts.filter(t=>t.x>bag.x+bag.w/2 && t.x<bag.x+bag.w && t.y>bag.y+bag.h/2 && t.y<=bag.y+bag.h).length,0);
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

test("o HUD avisa quando a carga passa do limite e quando volta ao normal",()=>{
  const game=createGameControls({storage:new MemoryStorage(),slot:"laboratorio"}),s=game.session;
  const warned=()=>game.worldView().notices.filter(n=>/Sobrecarga|Carga normal/.test(n.text));
  // The first frame only records the load.
  game.tick(1/60);
  assert.equal(warned().length,0);
  s.campaign.bag.wolf_pelt=10;
  assert.ok(s.drop("wolf_pelt",10));
  // Fill the bag to just under the limit, then pick the pile up.
  s.campaign.bag.iron_sword=Math.floor((s.capacity-s.carriedWeight)/3);
  game.tick(1/60);
  assert.ok(s.carriedWeight<=s.capacity && s.carriedWeight+2>s.capacity);
  assert.equal(warned().length,0);
  press(game,"KeyE");game.tick(1/60);
  assert.ok(s.carriedWeight>s.capacity);
  const over=warned().at(-1);
  assert.equal(over.tone,"warn");
  assert.match(over.text,/^Sobrecarga · [\d,]+ de [\d,]+ kg · mais lento e cansa mais$/);
  assert.ok(combatSlow(s));
  // The warning wins the HUD over the item gain and does not repeat while still overloaded.
  game.tick(1/60);game.tick(1/60);
  assert.equal(warned().length,1);
  s.drop("iron_sword",s.campaign.bag.iron_sword);
  game.tick(1/60);
  assert.match(warned().at(-1).text,/^Carga normal de novo · /);
  // Loading a save resets the reference without a message.
  s.save();assert.ok(s.load());game.tick(1/60);
  assert.equal(warned().length,0);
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

test("a quantidade da ficha acompanha a pilha quando ela muda, e o Delete larga o que a ficha mostra",()=>{
  const s=new Session();
  s.campaign.bag.red_tonic=3;s.campaign.bag.wolf_pelt=2;
  const menu=new Menus(s);
  menu.key("KeyI");menu.action("select","red_tonic");
  assert.equal(menu.model().selected.amount,3);
  // A tonic drunk from the belt during the fight: the sheet and Delete follow the 2 left.
  s.campaign.bag.red_tonic=2;
  assert.equal(menu.model().selected.amount,2);
  assert.equal(menu.model().selected.drop.problem,null);
  assert.ok(menu.key("Delete"));
  assert.equal(menu.model().notice.tone,"good");
  assert.equal(s.campaign.bag.red_tonic,undefined);
  assert.equal(s.piles()[0].count,2);
  // The whole stack keeps meaning the whole stack when more arrive.
  menu.action("select","wolf_pelt");
  s.campaign.bag.wolf_pelt=5;
  assert.equal(menu.model().selected.amount,5);
  // A smaller number the player chose stays, and shrinks only when the stack does.
  menu.action("amount",-3);
  assert.equal(menu.model().selected.amount,2);
  s.campaign.bag.wolf_pelt=7;
  assert.equal(menu.model().selected.amount,2);
  s.campaign.bag.wolf_pelt=1;
  assert.equal(menu.model().selected.amount,1);
  assert.ok(menu.key("Delete"));
  assert.equal(s.campaign.bag.wolf_pelt,undefined);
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

import { itemContext } from "../game/item-context.js";
import { catalog } from "../game/equipment.js";

test("a ficha diz para que serve o item e onde achar mais, a partir das regras do jogo",()=>{
  const s=new Session();
  const pelt=itemContext(s,"wolf_pelt");
  assert.deepEqual(pelt.origins,["Cai dos lobos das matas"]);
  assert.ok(pelt.uses.includes("Otto: pedidos que podem aparecer no quadro: Reservas para o Armazém (2) e Despensa Baixa (3)"));
  const token=itemContext(s,"bandit_token");
  assert.equal(token.uses[0],'Missão "Ferro recuperado": Brunna pede 2, você tem 0');
  // Only the supply and medicine requests take items, so the road alert is not listed for tokens.
  assert.ok(!token.uses.some(u=>u.includes("Alerta na Estrada")));
  s.campaign.quests.forge="done";
  assert.ok(!itemContext(s,"bandit_token").uses.some(u=>u.startsWith("Missão")));
  assert.ok(!itemContext(s,"iron_sword").origins.some(o=>o.startsWith("Recompensa")));
  assert.ok(itemContext(s,"red_tonic").origins.includes(`À venda com Otto por ${s.price("red_tonic","otto")} coroas`));
  assert.ok(itemContext(s,"hood").origins.includes("Baú da Sentinela, na cripta"));
  assert.deepEqual(itemContext(s,"ancient_shard").uses,["Nenhum pedido aberto usa este item agora"]);
  // Every item has somewhere to come from: the starting kit, a shop that opens later, or a reward already received.
  assert.deepEqual(itemContext(s,"rusty_sword").origins,["Veio com você desde a chegada à vila"]);
  assert.deepEqual(itemContext(s,"warden_blade").origins,["À venda com Brunna depois que o Guardião Sem Nome cair"]);
  s.campaign.flags.guardian=true;
  assert.deepEqual(itemContext(s,"warden_blade").origins,[`À venda com Brunna por ${s.price("warden_blade","brunna")} coroas`]);
  s.campaign.quests.oldstone="done";
  assert.deepEqual(itemContext(s,"old_amulet").origins,['Recebido em "Pedra que não tem nome"']);
  for (const id of Object.keys(catalog.items)) assert.ok(itemContext(s,id).origins.length,`${id} sem Onde achar`);
  s.campaign.bag.silverleaf=1;
  const {menu,panel,ctx,redraw}=open(s);
  const leaf=centre(bagCell(panel,"silverleaf"));
  panel.click(leaf.x,leaf.y);redraw();
  assert.ok(ctx.drawn.includes("Serve para"));
  assert.ok(ctx.drawn.includes("Onde achar"));
  assert.ok(ctx.drawn.includes("Favor de Gerda"));
  assert.equal(menu.model().selected.id,"silverleaf");
});

test("o botão direito e o F abrem as ações do item, e cada ação faz o mesmo que o gesto",()=>{
  const s=new Session();
  s.campaign.bag.wolf_pelt=3;s.campaign.bag.copper_ring=1;s.campaign.bag.stamina_tonic=1;
  const {menu,panel,ctx,redraw}=open(s);
  const pelt=centre(bagCell(panel,"wolf_pelt"));
  assert.ok(panel.press(pelt.x,pelt.y,2));
  assert.deepEqual(menu.model().contextMenu.actions,["Largar 1 no chão","Largar a pilha (3)"]);
  redraw();
  assert.ok(ctx.drawn.includes("Largar a pilha (3)"));
  const first=panel.contextHits[0];
  assert.ok(panel.press(first.x+5,first.y+5));
  assert.equal(s.campaign.bag.wolf_pelt,2);
  assert.equal(s.piles()[0].count,1);
  assert.equal(menu.model().contextMenu,null);
  redraw();
  // A press away from the menu closes it without acting.
  const ring=centre(bagCell(panel,"copper_ring"));
  panel.press(ring.x,ring.y,2);
  assert.deepEqual(menu.model().contextMenu.actions,["Equipar em anel esquerdo","Equipar em anel direito","Largar no chão"]);
  redraw();
  assert.ok(panel.press(5,5));
  assert.equal(menu.model().contextMenu,null);
  panel.press(ring.x,ring.y,2);
  menu.key("Digit2");
  assert.equal(s.equipped.ring2,"copper_ring");
  redraw();
  const worn=centre(panel.drags.find(d=>d.source.kind==="slot" && d.source.slot==="ring2"));
  panel.press(worn.x,worn.y,2);
  assert.deepEqual(menu.model().contextMenu.actions,["Desequipar","Passar para Anel esquerdo","Largar no chão"]);
  menu.key("Digit2");
  assert.deepEqual([s.equipped.ring1,s.equipped.ring2],["copper_ring",undefined]);
  // F opens the menu for the chosen item; Escape closes it before leaving the page.
  menu.action("select","stamina_tonic");
  menu.key("KeyF");
  assert.deepEqual(menu.model().contextMenu.actions,["Usar","Trocar com o espaço 1","Trocar com o espaço 3","Tirar do espaço 2","Largar no chão"]);
  // Without a pointer, the list opens beside the chosen cell instead of over the sheet.
  redraw();
  const tonic=bagCell(panel,"stamina_tonic"),line=panel.contextHits[0];
  assert.ok(line.x>=tonic.x+tonic.w && line.x<tonic.x+tonic.w+12,"the list starts right after the cell");
  assert.ok(line.y>=tonic.y && line.y<tonic.y+tonic.h,"the list lines up with the cell");
  menu.key("Escape");
  assert.equal(menu.model().contextMenu,null);
  assert.equal(menu.page,"inventory");
  menu.key("KeyF");menu.key("Digit2");
  assert.deepEqual(s.beltSlots(),["stamina_tonic","red_tonic","herbal_draught"]);
  assert.equal(menu.model().notice.text,"Tônico da Ronda no espaço 1 do cinto; Tônico Rubro passou para o 2.");
});

test("pôr no cinto um tônico num espaço ocupado avisa qual atalho sai ou troca de lugar",()=>{
  const s=new Session();
  s.campaign.bag.herbal_draught=1;
  s.setBelt(2,null);
  const {menu}=open(s);
  menu.action("select","herbal_draught");
  menu.key("KeyF");
  // The infusion is off the belt: spaces 1 and 2 would push their tonic out, space 3 is free.
  assert.deepEqual(menu.model().contextMenu.actions.slice(1,4),
    ["Pôr no espaço 1 · sai Tônico Rubro","Pôr no espaço 2 · sai Tônico da Ronda","Pôr no cinto · espaço 3"]);
  menu.key("Digit3");
  assert.equal(menu.model().contextMenu,null);
  assert.deepEqual(s.beltSlots(),["red_tonic","herbal_draught",null]);
  assert.equal(menu.model().notice.text,"Infusão de Folha-prata no espaço 2 do cinto, no lugar de Tônico da Ronda.");
  // The number keys of the inventory say the same, and a free space needs no note.
  menu.key("Digit3");
  assert.deepEqual(s.beltSlots(),["red_tonic",null,"herbal_draught"]);
  assert.equal(menu.model().notice.text,"Infusão de Folha-prata no espaço 3 do cinto.");
  menu.key("Digit1");
  assert.equal(menu.model().notice.text,"Infusão de Folha-prata no espaço 1 do cinto; Tônico Rubro passou para o 3.");
  assert.deepEqual(s.beltSlots(),["herbal_draught",null,"red_tonic"]);
});

test("o E escolhe o alvo à frente do herói quando há dois ao alcance",()=>{
  const s=new Session();
  s.campaign.bag.wolf_pelt=1;s.campaign.bag.red_tonic=3;
  const p=s.player;
  // Find an open spot away from the residents and sites.
  p.facing="down";
  const ahead=s.drop("wolf_pelt",1);
  p.facing="up";
  const behind=s.drop("red_tonic",1);
  assert.notEqual(ahead.key,behind.key);
  const front={x:p.x,y:p.y+12}, back={x:p.x,y:p.y-8};
  Object.assign(s.pile(ahead.key),front);Object.assign(s.pile(behind.key),back);
  assert.deepEqual(Object.keys(s.residents).filter(id=>s.canReach(s.residents[id])),[],"no resident within reach of the start");
  p.facing="down";
  assert.equal(s.nearestInteraction(),ahead.key,"the pile ahead wins though the other is closer");
  p.facing="up";
  assert.equal(s.nearestInteraction(),behind.key);
});

test("no controle, Y abre as ações, o direcional escolhe e A confirma, inclusive para o cinto",()=>{
  const game=createGameControls(),s=game.session;
  s.campaign.bag.stamina_tonic=2;
  const pad=pressed=>({axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:pressed.includes(i)}))});
  const tap=i=>{game.gamepad(pad([i]));game.gamepad(pad([]));};
  game.gamepad(pad([]));
  tap(8);
  assert.equal(game.view().page,"inventory");
  game.drawPanel(mockCanvas(),960,540);
  for (let i=0;i<20 && game.view().selected?.id!=="stamina_tonic";i++) tap(15);
  assert.equal(game.view().selected.id,"stamina_tonic");
  tap(3);
  assert.deepEqual(game.view().contextMenu.actions,["Usar","Trocar com o espaço 1","Trocar com o espaço 3","Tirar do espaço 2","Largar 1 no chão","Largar a pilha (2)"]);
  assert.equal(game.view().contextMenu.focus,0);
  tap(13);tap(13);
  assert.equal(game.view().contextMenu.focus,2);
  tap(0);
  assert.equal(game.view().contextMenu,null);
  assert.deepEqual(s.beltSlots(),["red_tonic","herbal_draught","stamina_tonic"]);
  tap(3);tap(1);
  assert.equal(game.view().contextMenu,null);
  assert.equal(game.view().page,"inventory","B closes the list before the inventory");
});

test("sem item escolhido, F, E, Delete e 1 2 3 dizem como escolher em vez de não fazer nada",()=>{
  const s=new Session();
  s.campaign.bag.wolf_pelt=2;
  const menu=new Menus(s);
  menu.key("KeyI");
  const bag={...s.campaign.bag}, belt=[...s.beltSlots()], equipped={...s.equipped};
  for (const code of ["KeyF","KeyE","Delete","Digit2"]) {
    menu.notice=null;
    assert.ok(menu.key(code));
    assert.equal(menu.contextMenu,null);
    assert.match(menu.model().notice.text,/Escolha um item primeiro/);
  }
  assert.deepEqual(s.campaign.bag,bag);
  assert.deepEqual(s.beltSlots(),belt);
  assert.deepEqual(s.equipped,equipped);
  assert.deepEqual(s.piles(),[]);
  // Once chosen, the same keys act on the item, and dropping the last one asks again.
  menu.action("select","wolf_pelt");
  assert.equal(menu.selected,"wolf_pelt");
  assert.ok(menu.key("Delete"));
  assert.equal(s.campaign.bag.wolf_pelt??0,0);
  assert.equal(menu.selected,null);
  menu.key("KeyF");
  assert.match(menu.model().notice.text,/Escolha um item primeiro/);
  // An empty tab says so instead.
  menu.action("filter","materials");
  menu.key("KeyE");
  assert.match(menu.model().notice.text,/Nada na mochila nesta aba/);
});

test("o rodapé do inventário lista só as teclas que fazem algo com o item escolhido, e E ou F num item sem ação explicam",()=>{
  const s=new Session();
  s.campaign.bag.wolf_pelt=2;s.campaign.bag.iron_sword=1;s.campaign.bag.ancient_shard=1;
  const menu=new Menus(s);
  menu.key("KeyI");
  const keys=id=>{menu.action("select",id);return menu.model().keys;};
  menu.selected=null;
  assert.deepEqual(menu.model().keys,["Setas · escolher","ESC · voltar"]);
  assert.deepEqual(keys("red_tonic"),["Setas · escolher","E · usar","F · ações","1 2 3 · cinto","− + · quantidade","Delete · largar","ESC · voltar"]);
  assert.deepEqual(keys("iron_sword"),["Setas · escolher","E · equipar","F · ações","Delete · largar","ESC · voltar"]);
  // The worn sword has no free copy, so Delete is not offered; E takes it off.
  assert.deepEqual(keys("rusty_sword"),["Setas · escolher","E · desequipar","F · ações","ESC · voltar"]);
  assert.deepEqual(keys("wolf_pelt"),["Setas · escolher","F · ações","− + · quantidade","Delete · largar","ESC · voltar"]);
  assert.deepEqual(keys("ancient_shard"),["Setas · escolher","ESC · voltar"]);
  // E on something that is neither used nor worn says so instead of doing nothing.
  menu.action("select","wolf_pelt");menu.notice=null;
  menu.key("KeyE");
  assert.match(menu.model().notice.text,/Pele de Lobo não se usa nem se veste/);
  assert.equal(s.campaign.bag.wolf_pelt,2);
  // F on a quest piece with no action explains why no list opens.
  menu.action("select","ancient_shard");menu.notice=null;
  menu.key("KeyF");
  assert.equal(menu.contextMenu,null);
  assert.match(menu.model().notice.text,/Fragmento do Guardião não se usa, não se veste e fica com você/);
  menu.action("select","wolf_pelt");
  // The panel draws the same list.
  const panel=new MenuCanvas(menu),ctx=mockCanvas();
  panel.draw(ctx,960,540);
  assert.ok(ctx.drawn.includes("Setas · escolher    F · ações    − + · quantidade    Delete · largar    ESC · voltar"));
});

test("o rodapé mostra − e + só quando a pilha tem mais de uma cópia livre, e as teclas mudam o que o Delete larga",()=>{
  const s=new Session();
  s.campaign.bag.wolf_pelt=3;
  const menu=new Menus(s);
  menu.key("KeyI");
  menu.action("select","wolf_pelt");
  assert.ok(menu.model().keys.includes("− + · quantidade"));
  // The keys the footer names do what it says: two presses of − leave 1, and Delete drops that one.
  menu.key("Minus");menu.key("NumpadSubtract");
  assert.equal(menu.model().selected.amount,1);
  menu.key("Equal");
  assert.equal(menu.model().selected.amount,2);
  menu.key("Minus");
  menu.key("Delete");
  assert.equal(s.campaign.bag.wolf_pelt,2);
  menu.key("Delete");menu.key("Delete");
  // With the last copy there is nothing to choose, so the hint leaves the footer.
  s.campaign.bag.wolf_pelt=1;
  menu.action("select","wolf_pelt");
  assert.deepEqual(menu.model().keys,["Setas · escolher","F · ações","Delete · largar","ESC · voltar"]);
  // A worn sword with a spare copy counts only the free one.
  s.campaign.bag.rusty_sword=2;
  menu.action("select","rusty_sword");
  assert.ok(!menu.model().keys.includes("− + · quantidade"));
});

test("a ficha do tônico mostra a cura com os atributos e de onde vem o extra",()=>{
  const s=new Session();
  const {menu,ctx,redraw}=open(s);
  menu.action("select","red_tonic");
  redraw();
  // With the starting attributes the heal is the tonic's own and needs no breakdown.
  assert.equal(menu.model().selected.use.heal,40);
  assert.ok(ctx.drawn.includes("Recupera 40 PV"));
  assert.ok(!ctx.drawn.some(t=>/do tônico \+/.test(t)));
  // Intelligence 7 and Vitality 7 add 2×2+1 = 5, the same extra the drink gives in play.
  s.attributes.int=7;s.attributes.vit=7;
  redraw();
  assert.equal(menu.model().selected.use.heal,45);
  assert.ok(ctx.drawn.includes("Recupera 45 PV"));
  assert.ok(ctx.drawn.join(" ").includes("40 de base + 5 de Vitalidade e Inteligência"));
  s.player.hp=10;
  assert.ok(s.use("red_tonic"));
  assert.equal(s.player.hp,55);
  // The descriptions carry no numbers, so they never contradict the computed line.
  for (const id of ["red_tonic","stamina_tonic","herbal_draught"]) {
    menu.action("select",id);
    assert.doesNotMatch(menu.model().selected.item.desc,/\d/);
  }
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

test("o analógico tem zona morta redonda: um empurrão quase horizontal mantém o ângulo",()=>{
  const game=createGameControls({slot:"laboratorio"}),s=game.session;
  s.lab.visit("crypt");s.enemies=[];
  const stick=(x,y)=>({axes:[x,y],buttons:Array.from({length:16},()=>({pressed:false}))});
  game.gamepad(stick(0,0));
  const start={x:s.player.x,y:s.player.y};
  game.gamepad(stick(.12,.12));
  for (let i=0;i<20;i++) game.tick(1/60);
  assert.equal(Math.hypot(s.player.x-start.x,s.player.y-start.y),0,"dentro da zona morta, o herói não anda");
  game.gamepad(stick(.9,.17));
  for (let i=0;i<20;i++) game.tick(1/60);
  const dx=s.player.x-start.x,dy=s.player.y-start.y;
  assert.ok(dx>10,"anda para a direita");
  assert.ok(dy>dx*.1,"e um pouco para baixo, como o analógico pede (antes, o eixo y abaixo de 0,2 sumia)");
});

test("trocar de arma ou usar a habilidade no meio do golpe não se perde: espera o golpe acabar",()=>{
  const game=createGameControls({slot:"laboratorio"}),s=game.session;
  s.lab.visit("crypt");s.enemies=[];
  s.campaign.bag.shortbow=1;s.equip("shortbow");
  const tap=code=>{game.key(code,true);game.tick(1/60);game.key(code,false);};
  tap("KeyJ");
  assert.ok(s.player.swing,"o golpe começou");
  const swing=s.player.swing;
  let frames=0;
  while (s.player.swing===swing && s.player.swing.time>.05 && frames++<30) game.tick(1/60);
  tap("KeyQ");
  assert.equal(s.player.weapon,"sword","no meio do golpe a troca espera");
  for (let i=0;i<40 && s.player.weapon==="sword";i++) game.tick(1/60);
  assert.equal(s.player.weapon,"bow","a troca acontece quando o golpe termina");
});
