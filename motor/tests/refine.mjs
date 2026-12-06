import test from "node:test";
import assert from "node:assert/strict";
import { Session } from "../game/session.js";
import { Menus } from "../game/menus.js";
import { MenuCanvas } from "../game/menu-canvas.js";
import { MemoryStorage } from "../engine/save.js";
import { catalog, itemFor, refineCost, refineMax, sellValue } from "../game/equipment.js";
import { combatStats } from "../game/progression.js";

const dock=(s,id)=>{const npc=s.residents[id];s.player.x=npc.x;s.player.y=npc.y;};
const mockCanvas=()=>new Proxy({measureText:t=>({width:String(t).length*7})},{get:(o,k)=>k in o?o[k]:()=>{},set:()=>true});

test("Brunna aprimora a arma pela conversa, cobra e respeita o limite da raridade",()=>{
  const s=new Session({slot:"laboratorio"});
  dock(s,"brunna");
  const talk=s.interact("brunna","topics");
  assert.ok(talk.choices.some(c=>c.id==="refine"));
  s.campaign.coins=500;
  const before=combatStats(s).damage;
  const offer=s.interact("brunna","refine");
  const sword=offer.choices.find(c=>c.id==="refine:rusty_sword");
  assert.match(sword.label,/Espada de Viagem → \+1 \(\+1 dano\) · 7 coroas/);
  const after=s.interact("brunna","refine:rusty_sword");
  assert.match(after.text,/Espada de Viagem \+1/);
  assert.equal(s.campaign.coins,493);
  assert.equal(combatStats(s).damage,before+1);
  // A comum aceita um trabalho só.
  assert.ok(!after.choices.some(c=>c.id==="refine:rusty_sword"));
  assert.equal(s.refine("rusty_sword"),false);
  assert.equal(s.campaign.coins,493);
  s.campaign.bag.river_oath=1;
  s.campaign.coins=1000;
  const item=itemFor("river_oath");
  assert.equal(refineMax(item),3);
  for (let n=0;n<3;n++) assert.ok(s.refine("river_oath"));
  assert.equal(s.campaign.coins,1000-refineCost(item,0)-refineCost(item,1)-refineCost(item,2));
  assert.equal(s.refine("river_oath"),false);
  s.campaign.coins=0;
  s.campaign.bag.iron_sword=1;
  assert.equal(s.refine("iron_sword"),false,"sem coroas nada muda");
  assert.match(s.interact("brunna","refine:iron_sword").text,/Faltam coroas/);
  assert.equal(s.campaign.upgrades.iron_sword,undefined);
});

test("cada peça ganha o seu traço e a vida do aprimoramento vale com o arco na mão",()=>{
  const s=new Session({slot:"laboratorio"});
  s.campaign.coins=2000;
  for (const id of ["leather_torso","round_shield","copper_ring","hood","trail_knives","shortbow"]) s.campaign.bag[id]=(s.campaign.bag[id]??0)+1;
  s.campaign.bag.trail_knives=2;
  const armor=combatStats(s).defense;
  s.equip("leather_torso");s.refine("leather_torso");
  assert.equal(combatStats(s).defense,armor+3);
  const hp=s.player.maxHp;
  s.equip("copper_ring");s.refine("copper_ring");
  assert.equal(s.player.maxHp,hp+4+3);
  s.refine("hood");s.equip("hood");
  assert.equal(s.campaign.upgrades.hood,1,"capuz sem armadura ganha vida");
  assert.ok(s.refine("round_shield"));
  // As duas adagas do par usam o mesmo molde.
  s.equip("trail_knives","main");s.equip("trail_knives","secondary");
  const pair=combatStats(s);
  assert.ok(s.refine("trail_knives"));
  assert.equal(combatStats(s).damage,pair.damage+1);
  assert.equal(combatStats(s).secondaryAttack.damage,pair.secondaryAttack.damage+1);
  s.equip("shortbow");
  const max=s.player.maxHp;
  s.step(1/60,{swap:true});
  assert.equal(s.player.weapon,"bow");
  assert.equal(s.player.maxHp,max);
});

test("aprimoramento aparece no inventário, vale na venda, some com a última cópia e persiste no save",()=>{
  const storage=new MemoryStorage();
  const s=new Session({storage,slot:"laboratorio"});
  s.campaign.coins=1000;
  s.campaign.bag.iron_sword=2;
  assert.ok(s.refine("iron_sword") && s.refine("iron_sword"));
  const menu=new Menus(s),panel=new MenuCanvas(menu);
  menu.key("KeyI");
  assert.ok(menu.action("select","iron_sword"));
  const sel=menu.model().selected;
  assert.equal(sel.refined,2);
  assert.equal(sel.stats.find(st=>st.id==="damage").value,itemFor("iron_sword").stats.damage+2);
  assert.ok(sel.sale.value>sellValue(itemFor("iron_sword")));
  panel.draw(mockCanvas(),960,540);
  s.save();
  const restored=new Session({storage,slot:"laboratorio"});
  assert.ok(restored.load());
  assert.equal(restored.campaign.upgrades.iron_sword,2);
  assert.equal(combatStats(restored).damage,combatStats(s).damage);
  dock(s,"brunna");
  const coins=s.campaign.coins;
  assert.ok(s.sell("iron_sword","brunna"));
  assert.equal(s.campaign.coins,coins+sellValue(itemFor("iron_sword"),2));
  assert.equal(s.campaign.upgrades.iron_sword,2,"ainda há uma cópia");
  assert.ok(s.sell("iron_sword","brunna"));
  assert.equal(s.campaign.upgrades.iron_sword,undefined);
});

test("save com aprimoramento inválido é recusado",()=>{
  const storage=new MemoryStorage();
  const s=new Session({storage,slot:"laboratorio"});
  s.campaign.upgrades={rusty_sword:2};
  assert.throws(()=>s.save(),/Aprimoramentos inválidos/);
  s.campaign.upgrades={nao_existe:1};
  assert.throws(()=>s.save(),/Aprimoramentos inválidos/);
  s.campaign.upgrades={iron_sword:1};
  s.save();
  const back=new Session({storage,slot:"laboratorio"});
  assert.ok(back.load());
});

test("todas as peças do catálogo têm limite e custo de aprimoramento",()=>{
  for (const item of Object.values(catalog.items).filter(i=>i.slot)) {
    assert.ok(refineMax(item)>=1,item.id);
    assert.ok(refineCost(item,0)>=7,item.id);
  }
});
