import test from "node:test";
import assert from "node:assert/strict";
import { Session } from "../game/session.js";
import { brokenDamage, comboWindow, counterBonus, createEnemy, poiseOf } from "../game/combat.js";
import { combatStats } from "../game/progression.js";

const dt=1/60;
const frames=(s,count,input)=>{for (let i=0;i<count;i++) s.step(dt,input);};
function arena(kind,offset=30) {
  const s=new Session({slot:"laboratorio"});
  s.lab.visit("crypt");
  const {x,y}=s.player;
  const e=createEnemy(["alvo",kind,x,y-offset]);
  s.enemies=[e];
  s.player.stamina=s.maxStamina();
  return {s,e,p:s.player};
}
const cues=s=>s.drainFeedback?.()??[];

test("postura: o veterano mantém o golpe sob golpes leves e cambaleia quando ela quebra",()=>{
  const {s,e,p}=arena("veteran");
  e.windup=.5;e.engaged=true;
  s.step(dt,{attack:true,aim:e});
  frames(s,12);
  assert.ok(e.hp<e.maxHp,"o golpe acerta");
  assert.ok(e.windup>0,"um golpe leve não interrompe o veterano");
  assert.ok(e.poiseHit>0 && !e.broken);
  // A second blow before the poise recovers breaks the stance.
  e.windup=0;e.recovery=5;p.swing=null;p.stamina=s.maxStamina();
  s.step(dt,{attack:true,aim:e});
  frames(s,12);
  assert.ok(e.broken>0,"a postura quebra");
  assert.equal(e.windup,0);
  const feedback=cues(s).filter(c=>c.type==="strike");
  assert.ok(feedback.some(c=>c.broke),"o quebrar da postura gera um sinal próprio");
  // Reeling, the foe takes more damage and does not attack.
  const before=e.hp;p.swing=null;p.stamina=s.maxStamina();p.comboTimer=0;
  s.step(dt,{attack:true,aim:e});
  frames(s,12);
  assert.equal(before-e.hp,Math.round(combatStats(s).damage*brokenDamage));
  frames(s,80);
  assert.equal(e.broken,0,"o atordoamento passa");
});

test("inimigos leves continuam interrompidos por qualquer golpe",()=>{
  const {s,e}=arena("bandit");
  assert.equal(poiseOf(e),0);
  e.windup=.4;e.engaged=true;
  s.step(dt,{attack:true,aim:e});
  frames(s,12);
  assert.equal(e.windup,0);
  assert.ok(e.recovery>0);
});

test("três golpes seguidos formam um combo e o terceiro é um golpe final",()=>{
  const {s,e,p}=arena("guardian");
  e.recovery=60;e.hp=e.maxHp=5000;
  const damage=combatStats(s).damage;
  const hits=[];
  for (let i=0;i<3;i++) {
    const before=e.hp;
    s.step(dt,{attack:true,aim:e});
    assert.equal(p.swing.combo,i);
    while (p.swing) s.step(dt,{});
    hits.push(before-e.hp);
    e.broken=0;e.poiseHit=0;
    if (i<2) assert.ok(p.comboTimer>0 && p.comboTimer<=comboWindow);
    else assert.equal(p.comboTimer,0,"o golpe final fecha o combo");
  }
  assert.deepEqual(hits.slice(0,2),[damage,damage]);
  assert.equal(hits[2],Math.round(damage*1.5),"o golpe final bate mais forte");
  // Waiting past the window starts over.
  frames(s,Math.ceil(comboWindow/dt)+2);
  s.step(dt,{attack:true,aim:e});
  assert.equal(p.swing.combo,0);
});

test("esquiva perfeita: o golpe passa, o fôlego volta e o contra-ataque bate mais forte",()=>{
  const {s,e,p}=arena("bandit",24);
  e.windup=.05;e.engaged=true;
  p.stamina=50;
  s.step(dt,{dash:true,x:1});
  frames(s,4);
  assert.equal(p.hp,p.maxHp,"a esquiva atravessa o golpe");
  assert.ok(p.counter>0,"abre a janela de contra-ataque");
  assert.ok(cues(s).some(c=>c.type==="evade"));
  assert.ok(p.stamina>50-combatStats(s).dodgeCost,"devolve parte do fôlego");
  while (p.dodge) s.step(dt,{});
  e.recovery=5;e.hp=e.maxHp=500;e.x=p.x;e.y=p.y-24;
  const before=e.hp;
  s.step(dt,{attack:true,aim:e});
  while (p.swing) s.step(dt,{});
  assert.equal(before-e.hp,Math.round(combatStats(s).damage*counterBonus));
  assert.equal(p.counter,0,"o bônus vale para um golpe");
});

test("lobos saltam o último trecho e o veterano emenda um segundo corte",()=>{
  const wolf=arena("wolf",44);
  wolf.e.engaged=true;
  let start=wolf.p.hp;
  for (let i=0;i<40 && wolf.p.hp===start;i++) wolf.s.step(dt,{});
  assert.ok(wolf.p.hp<start,"o lobo alcança quem está um pouco além da mordida");

  const vet=arena("veteran",30);
  vet.e.engaged=true;
  start=vet.p.hp;
  let blows=0,last=start;
  for (let i=0;i<90;i++) {
    vet.s.step(dt,{});
    if (vet.p.hp<last) {blows++;last=vet.p.hp;vet.p.invulnerable=0;}
  }
  assert.equal(blows,2,"dois cortes em sequência antes de recuar");
});
