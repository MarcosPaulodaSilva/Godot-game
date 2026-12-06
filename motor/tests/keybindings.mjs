import test from "node:test";
import assert from "node:assert/strict";
import { KeyBindings, validBindings, keyName, defaultBindings } from "../game/keybindings.js";
import { createGameControls } from "../game/controls.js";
import { createEnemy } from "../game/combat.js";
import { Menus } from "../game/menus.js";
import { MenuCanvas } from "../game/menu-canvas.js";
import { Session } from "../game/session.js";
import { ImpactFeedback } from "../game/impact.js";
import { MemoryStorage } from "../engine/save.js";

const dt=1/60;
function mockCanvas() {
  const drawn=[];
  return {drawn,fillText(text){drawn.push(String(text));},measureText:text=>({width:String(text).length*8}),
    save(){},restore(){},fillRect(){},strokeRect(){},beginPath(){},rect(){},clip(){},drawImage(){}};
}
const press=(controls,code)=>{controls.key(code,true);controls.key(code,false);};

test("trocar uma tecla devolve a antiga à outra ação e recusa as reservadas",()=>{
  const keys=new KeyBindings();
  assert.equal(keys.name("dodge"),"Espaço");
  assert.ok(keys.bind("dodge","KeyQ"));
  assert.equal(keys.code("dodge"),"KeyQ");
  assert.equal(keys.code("swap"),"Space");
  assert.deepEqual(keys.overrides(),{dodge:"KeyQ",swap:"Space"});
  assert.equal(keys.play("KeyQ"),"Space");
  assert.equal(keys.play("Space"),"KeyQ");
  assert.equal(keys.play("ArrowUp"),"ArrowUp");
  for (const code of ["Escape","F1","F11","mouse0","Tab"]) assert.equal(keys.bind("dodge",code),false,code);
  assert.ok(keys.bind("interact","KeyF"));
  assert.equal(keys.play("KeyE"),null);
  assert.equal(keys.panel("KeyF","dialogue"),"KeyE");
  assert.equal(keys.panel("KeyF","inventory"),"KeyF");
  assert.equal(validBindings({dodge:"KeyW"}),false);
  assert.equal(validBindings({nada:"KeyL"}),false);
  assert.ok(validBindings({dodge:"KeyL"}));
  assert.equal(Object.keys(defaultBindings()).length,15);
  assert.equal(keyName("Semicolon"),"Ç");
  assert.equal(keyName("Digit3"),"3");
});

test("Opções troca a esquiva, guarda a escolha e o jogo obedece à tecla nova",()=>{
  const storage=new MemoryStorage();
  const controls=createGameControls({storage,slot:"laboratorio"});
  const menus=controls.panel.menus,s=controls.session;
  press(controls,"Escape");
  assert.ok(menus.action("settings"));
  assert.ok(menus.action("rebind","dodge"));
  press(controls,"F1");
  assert.equal(menus.rebinding,"dodge");
  assert.match(menus.model().notice.text,/reservada/);
  press(controls,"KeyL");
  assert.equal(menus.rebinding,null);
  assert.deepEqual(menus.prefs.keys,{dodge:"KeyL"});
  const ctx=mockCanvas();
  controls.drawPanel(ctx,960,540);
  assert.ok(ctx.drawn.includes("Esquivar · L"));
  assert.ok(ctx.drawn.includes("Restaurar as teclas originais"));
  // ESC while waiting cancels without leaving Opções.
  assert.ok(menus.action("rebind","run"));
  press(controls,"Escape");
  assert.equal(menus.page,"settings");
  assert.equal(menus.keys.code("run"),"ShiftLeft");
  press(controls,"Escape");press(controls,"Escape");
  assert.equal(menus.page,null);
  // The old key no longer dodges; the new one does.
  s.player.stamina=s.player.maxStamina??100;
  press(controls,"Space");controls.tick(dt);
  assert.equal(s.player.dodge,0);
  press(controls,"KeyL");controls.tick(dt);
  assert.ok(s.player.dodge>0);
  // A new game keeps the choice; restoring brings Espaço back.
  const again=createGameControls({storage,slot:"laboratorio"});
  assert.equal(again.panel.menus.keys.code("dodge"),"KeyL");
  again.panel.menus.page="settings";
  assert.ok(again.panel.menus.action("resetKeys"));
  assert.equal(new Menus(new Session({storage})).keys.code("dodge"),"Space");
});

test("a tecla de interação nova abre a conversa e aparece no HUD e no cinto",()=>{
  const controls=createGameControls({storage:new MemoryStorage()});
  const menus=controls.panel.menus,s=controls.session;
  menus.page="settings";
  assert.ok(menus.action("rebind","interact"));
  press(controls,"KeyF");
  assert.ok(menus.action("rebind","belt1"));
  press(controls,"KeyZ");
  press(controls,"Escape");press(controls,"Escape");
  const npc=s.residents.konrad;
  s.player.x=npc.x;s.player.y=npc.y;
  press(controls,"KeyE");
  assert.equal(menus.page,null);
  press(controls,"KeyF");
  assert.equal(menus.page,"dialogue");
  press(controls,"KeyF");
  const view=controls.worldView();
  assert.equal(view.keys.interact,"F");
  assert.deepEqual(view.keys.belt,["Z","2","3"]);
});

test("J ataca sem o mouse na direção em que o herói olha",()=>{
  const controls=createGameControls({slot:"laboratorio"});
  const s=controls.session;
  s.lab.visit("crypt");
  const target=createEnemy(["dummy","guardian",s.player.x,s.player.y-28]);
  target.recovery=20;
  s.enemies=[target];
  // The mouse rests far to the side; the keyboard blow ignores it and goes up, where the hero looks.
  controls.aimAt({x:s.player.x+300,y:s.player.y},true);
  s.player.facing="up";
  press(controls,"KeyJ");
  for (let i=0;i<21;i++) controls.tick(dt);
  assert.ok(target.hp<target.maxHp);
});

test("Opções desliga clarões e números de dano sem tirar o aparo",()=>{
  const fx=new ImpactFeedback();
  fx.gentle=true;
  fx.take([{type:"strike",id:"e1",x:0,y:0,dx:1,dy:0,amount:9},{type:"hurt",x:0,y:0,dx:1,dy:0,amount:4},
    {type:"parry",x:0,y:0,dx:1,dy:0}],{numbers:false});
  assert.equal(fx.flash("e1"),0);
  assert.equal(fx.flash("player"),0);
  assert.deepEqual(fx.texts.map(t=>t.text),["Aparo!"]);
  let painted=0;
  fx.drawScreen({save(){},restore(){},fillRect(){painted++;}},960,540,{hp:100,maxHp:100});
  assert.equal(painted,0);
  const menus=new Menus(new Session({storage:new MemoryStorage()}));
  menus.page="settings";
  assert.ok(menus.action("set",{key:"flashes",setting:false}));
  assert.ok(menus.action("set",{key:"numbers",setting:false}));
  assert.equal(menus.action("set",{key:"numbers",setting:.5}),false);
  const canvas=new MenuCanvas(menus),ctx=mockCanvas();
  canvas.draw(ctx,960,540);
  assert.ok(ctx.drawn.includes("Clarões de impacto · Desligados"));
  canvas.draw(ctx,640,360);
});

test("depois de um botão do controle, o HUD mostra os botões do controle",()=>{
  const controls=createGameControls({storage:new MemoryStorage()});
  const pad=pressed=>({axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:pressed.includes(i)}))});
  controls.gamepad(pad([]));
  controls.gamepad(pad([4]));controls.gamepad(pad([]));
  assert.deepEqual(controls.worldView().keys,{interact:"B",pulse:"Y",belt:["◀","▲","▶"]});
  press(controls,"KeyW");
  assert.equal(controls.worldView().keys.interact,"E");
});
