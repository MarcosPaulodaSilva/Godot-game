import test from "node:test";
import assert from "node:assert/strict";
import { accessSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { Session } from "../game/session.js";
import { Menus } from "../game/menus.js";
import { MenuCanvas } from "../game/menu-canvas.js";
import { createGameControls } from "../game/controls.js";
import { drawMapHud } from "../game/map-art.js";
import { belt, catalog } from "../game/equipment.js";
import { itemIcon, pieceIcons } from "../game/item-art.js";

function mockCanvas() {
  const drawn=[];
  return {drawn,fillText(text){drawn.push(text);},measureText:text=>({width:String(text).length*8}),
    save(){},restore(){},fillRect(){},strokeRect(){},beginPath(){},rect(){},clip(){},drawImage(){}};
}
const press=(game,code)=>{game.key(code,true);game.key(code,false);};
const dock=(s,id)=>{const npc=s.residents[id];s.player.x=npc.x;s.player.y=npc.y;};

test("a grade mostra só cópias livres e o boneco abre a peça vestida ou filtra o espaço vazio",()=>{
  const s=new Session(),menu=new Menus(s),panel=new MenuCanvas(menu),ctx=mockCanvas();
  s.campaign.bag.copper_ring=2;s.campaign.bag.hood=1;
  assert.ok(s.equip("copper_ring","ring1"));
  menu.key("KeyI");
  panel.draw(ctx,960,540);
  const cells=panel.hit.filter(h=>h.action==="select").map(h=>h.value);
  // The worn sword and shield live in the figure; the second ring stays in the bag.
  assert.ok(!cells.includes("rusty_sword") && !cells.includes("round_shield"));
  assert.ok(cells.includes("copper_ring"));
  assert.equal(menu.model().visible.find(r=>r.id==="copper_ring").free,1);
  const head=panel.hit.find(h=>h.action==="slot" && h.value==="head");
  assert.ok(panel.click(head.x+2,head.y+2));
  assert.equal(menu.model().slotFilter,"Cabeça");
  assert.deepEqual(menu.model().visible.map(r=>r.id),["hood"]);
  panel.draw(ctx,960,540);
  const main=panel.hit.find(h=>h.action==="slot" && h.value==="main");
  assert.ok(panel.click(main.x+2,main.y+2));
  const sheet=menu.model().selected;
  assert.equal(sheet.id,"rusty_sword");
  assert.equal(sheet.equipped,true);
  ctx.drawn.length=0;panel.draw(ctx,960,540);
  assert.ok(ctx.drawn.includes("Em uso · Mão principal"));
  assert.ok(ctx.drawn.includes("Desequipar"));
  assert.ok(menu.action("filter","all"));
  assert.equal(menu.model().slotFilter,null);
});

test("setas escolhem na grade, E equipa ou usa e a ficha compara os números",()=>{
  const game=createGameControls(),s=game.session;
  s.campaign.bag.iron_sword=1;
  s.player.hp=30;
  press(game,"KeyI");
  game.drawPanel(mockCanvas(),960,540);
  press(game,"ArrowRight");
  const first=game.view().selected.id;
  assert.equal(first,game.view().visible[0].id);
  // Sort by type puts weapons first.
  assert.equal(first,"iron_sword");
  const damage=game.view().selected.stats.find(stat=>stat.id==="damage");
  assert.deepEqual([damage.value,damage.delta],[5,3]);
  assert.equal(game.view().selected.replaces,"Espada de Viagem");
  press(game,"KeyE");
  assert.equal(s.equipped.main,"iron_sword");
  assert.match(game.view().notice.text,/Espada de Ferro em mão principal/);
  game.drawPanel(mockCanvas(),960,540);
  while (game.view().selected?.id!=="red_tonic") press(game,"ArrowRight");
  press(game,"KeyE");
  assert.ok(s.player.hp>30);
  assert.equal(s.campaign.bag.red_tonic,1);
  s.player.hp=s.player.maxHp;
  press(game,"KeyE");
  assert.deepEqual(game.view().notice,{text:"Sua vida já está cheia.",tone:"warn"});
  assert.equal(s.campaign.bag.red_tonic,1);
});

test("o cinto bebe com 1, 2 e 3 sem pausar, com intervalo e aviso no HUD",()=>{
  const game=createGameControls(),s=game.session;
  assert.deepEqual(belt,["red_tonic","stamina_tonic","herbal_draught"]);
  s.player.hp=40;s.campaign.bag.stamina_tonic=1;
  const seconds=s.seconds;
  press(game,"Digit1");game.tick(1/60);
  assert.ok(s.seconds>seconds);
  assert.equal(s.player.hp,80);
  assert.equal(s.campaign.bag.red_tonic,1);
  press(game,"Digit1");game.tick(1/60);
  assert.equal(s.campaign.bag.red_tonic,1,"o intervalo segura o segundo gole");
  for (let i=0;i<60;i++) game.tick(1/60);
  s.player.stamina=10;
  press(game,"Digit2");game.tick(1/60);
  assert.equal(s.campaign.bag.stamina_tonic,0);
  for (let i=0;i<60;i++) game.tick(1/60);
  press(game,"Digit3");game.tick(1/60);
  const view=game.worldView();
  assert.deepEqual(view.belt.map(slot=>[slot.id,slot.count]),[["red_tonic",1],["stamina_tonic",0],["herbal_draught",0]]);
  assert.deepEqual(view.notices.map(n=>n.text),["+40 PV · Tônico Rubro","+42 de fôlego · Tônico da Ronda","Você não tem Infusão de Folha-prata."]);
  const ctx=mockCanvas();
  drawMapHud(ctx,view,960,540,new Map());
  assert.ok(ctx.drawn.includes("1"));
  assert.ok(!ctx.drawn.includes("2") && !ctx.drawn.includes("3"));
  // The d-pad drinks too.
  s.player.hp=20;
  for (let i=0;i<60;i++) game.tick(1/60);
  const buttons=Array.from({length:16},()=>({pressed:false}));
  game.gamepad({axes:[0,0],buttons});
  buttons[14].pressed=true;game.gamepad({axes:[0,0],buttons});game.tick(1/60);
  assert.equal(s.campaign.bag.red_tonic,0);
  ctx.drawn.length=0;
  drawMapHud(ctx,game.worldView(),960,540,new Map());
  assert.ok(!ctx.drawn.includes("1") && ctx.drawn.includes("+40 PV · Tônico Rubro"));
  // With the middle tonic gone, space 3 stays on the right, where the d-pad sends it; after a
  // gamepad press the spaces show the d-pad arrows.
  s.campaign.bag.red_tonic=5;s.campaign.bag.herbal_draught=4;
  const at=[];
  drawMapHud({...mockCanvas(),fillText(text,x){at.push([text,x]);}},game.worldView(),960,540,new Map());
  const keyX=key=>at.find(([text])=>text===key)?.[1];
  assert.equal(keyX("▲"),undefined);
  assert.equal(keyX("▶")-keyX("◀"),2*40);
  for (let i=0;i<300;i++) game.tick(1/60);
  assert.equal(game.worldView().notices.length,0);
});

test("ganhos fora das lojas viram aviso; compras e o baú não repetem o que o jogador fez",()=>{
  const s=new Session(),menu=new Menus(s);
  s.step(1/60,{});
  s.campaign.bag.wolf_pelt=(s.campaign.bag.wolf_pelt??0)+2;
  s.campaign.coins+=9;
  s.step(1/60,{});
  assert.deepEqual(s.worldView().notices.map(n=>n.text),["+2 Pele de Lobo","+9 coroas"]);
  dock(s,"otto");
  assert.ok(menu.talk("otto","shop"));
  assert.ok(menu.action("buy","red_tonic"));
  assert.match(menu.model().notice.text,/Comprou Tônico Rubro/);
  menu.page=null;
  s.step(1/60,{});
  assert.equal(s.worldView().notices.length,2);
  // A reload starts without old notices.
  s.save();assert.ok(s.load());
  s.step(1/60,{});
  assert.equal(s.worldView().notices.length,0);
});

test("comércio mostra preço de venda, ignora peças vestidas e marca melhorias",()=>{
  const s=new Session(),menu=new Menus(s),panel=new MenuCanvas(menu);
  s.campaign.bag.leather_torso=1;s.campaign.bag.wolf_pelt=3;s.campaign.coins=500;
  dock(s,"brunna");
  assert.ok(menu.talk("brunna","shop"));
  let m=menu.model();
  assert.deepEqual(m.sell.map(row=>row.id),["leather_torso"]);
  assert.equal(m.sell[0].value,14);
  const sword=m.stock.find(row=>row.id==="iron_sword");
  assert.deepEqual(sword.gain,{stat:"damage",delta:3});
  const ctx=mockCanvas();
  panel.draw(ctx,960,540);
  assert.ok(ctx.drawn.includes("+14 c"));
  assert.ok(ctx.drawn.includes(`${sword.price} c`));
  assert.ok(ctx.drawn.includes("+3 dano"));
  dock(s,"otto");menu.page=null;
  assert.ok(menu.talk("otto","shop"));
  m=menu.model();
  assert.deepEqual(m.sell.map(row=>row.id).sort(),["red_tonic","wolf_pelt"]);
  assert.equal(m.sell.find(row=>row.id==="wolf_pelt").value,7);
});

test("a venda de todas as peles a Otto aparece só na conversa",()=>{
  const s=new Session({slot:"laboratorio"}),menu=new Menus(s);
  s.campaign.bag.wolf_pelt=3;
  dock(s,"otto");
  s.step();
  const coins=s.campaign.coins;
  assert.ok(menu.talk("otto","pelts"));
  assert.match(menu.model().text,/Otto comprou 3 peles/);
  assert.equal(s.campaign.bag.wolf_pelt,0);
  assert.equal(s.campaign.coins,coins+21);
  assert.ok(menu.key("Escape"));
  s.step();
  assert.deepEqual(s.worldView().notices,[]);
});

test("o baú move uma peça ou a pilha inteira",()=>{
  const s=new Session({slot:"laboratorio"}),menu=new Menus(s),panel=new MenuCanvas(menu);
  s.campaign.bag.stamina_tonic=4;
  s.lab.visit("village","village_stash");
  s.campaign.bag.wolf_pelt=1;
  const pile=s.drop("wolf_pelt");
  assert.ok(pile);
  assert.ok(menu.key("KeyE"));
  assert.equal(menu.page,"stash");
  panel.draw(mockCanvas(),960,540);
  const all=panel.hit.find(h=>h.action==="deposit" && h.value.id==="stamina_tonic" && h.value.count===4);
  assert.ok(panel.click(all.x+2,all.y+2));
  assert.equal(s.campaign.bag.stamina_tonic,0);
  assert.equal(s.campaign.stashes.village.stamina_tonic,4);
  panel.draw(mockCanvas(),960,540);
  const one=panel.hit.find(h=>h.action==="withdraw" && h.value.id==="stamina_tonic" && h.value.count===1);
  assert.ok(panel.click(one.x+2,one.y+2));
  assert.equal(s.campaign.bag.stamina_tonic,1);
  assert.ok(menu.key("Escape"));
  assert.ok(menu.key("Escape"));
  assert.ok(menu.talk(pile.key));
  s.step();
  assert.deepEqual(s.worldView().notices.map(n=>n.text),["+1 Pele de Lobo"]);
});

test("cada peça de equipamento tem ícone próprio, e descrições e nomes não se repetem",()=>{
  const pieces=Object.values(catalog.items).filter(item=>item.slot);
  assert.equal(pieceIcons.length,pieces.length);
  const digests=new Set();
  for (const item of pieces) {
    assert.equal(itemIcon(item),item.id);
    const file=new URL(`../assets/new-world/icon/items/${item.id}.png`,import.meta.url);
    accessSync(file);
    digests.add(createHash("sha1").update(readFileSync(file)).digest("hex"));
  }
  assert.equal(digests.size,pieces.length);
  const items=Object.values(catalog.items);
  assert.equal(new Set(items.map(item=>item.desc)).size,items.length);
  assert.equal(new Set(items.map(item=>item.name)).size,items.length);
});

test("a penalidade de carga e os atalhos cabem na mochila compacta",()=>{
  const s=new Session(),menu=new Menus(s),panel=new MenuCanvas(menu),ctx=mockCanvas();
  s.campaign.bag.echo_knives=40;
  menu.key("KeyI");
  menu.action("select","echo_knives");
  for (const [w,h] of [[960,540],[640,360],[960,540]]) {
    const labels=[];
    ctx.fillText=(str,x,y)=>labels.push({str,x,y,end:x+ctx.measureText(str).width});
    panel.draw(ctx,w,h);
    const bag=panel.regions.find(r=>r.key==="inventory:bag");
    const warning=labels.filter(l=>/Sobrecarga|cansa|lento/.test(l.str));
    assert.match(warning.map(l=>l.str).join(" "),/Sobrecarga.*lento.*cansa/);
    assert.ok(warning.every(l=>l.end<=bag.x+bag.w && l.y<bag.y));
    const keys=labels.filter(l=>l.x===bag.x && l.y>panel.panelRect.y+panel.panelRect.h-40);
    assert.ok(keys.every(l=>l.end<=w-32),JSON.stringify(keys));
    for (const hint of menu.model().keys) assert.ok(keys.some(l=>l.str.includes(hint)),hint);
    menu.key("KeyF");
    panel.draw(ctx,w,h);
    assert.ok(panel.contextHits.length>0);
    assert.ok(panel.contextHits.every(r=>r.y+r.h<=panel.panelRect.y+panel.panelRect.h-52));
    menu.key("Escape");
  }
});
