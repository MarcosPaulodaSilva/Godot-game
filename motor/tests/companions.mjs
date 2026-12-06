import test from "node:test";
import assert from "node:assert/strict";
import { Session } from "../game/session.js";
import { createEnemy } from "../game/combat.js";
import { woundKonrad } from "../game/night-watch.js";
import { route } from "../game/routes.js";

const dock=(s,id)=>{const a=s.residents[id];s.player.x=a.x;s.player.y=a.y;};

test("Konrad não inicia uma briga à distância e inimigos podem revidar",()=>{
  const s=new Session({slot:"laboratorio"});
  Object.assign(s.campaign.quests,{road:"done",herbs:"done",forge:"done"});
  dock(s,"konrad");
  s.interact("konrad","follow");
  s.lab.visit("crypt");
  const guard=s.residents.konrad;
  const foe=createEnemy(["guard-test","bandit",guard.x-52,guard.y]);
  foe.recovery=.4;
  s.enemies=[foe];
  const before=guard.x;
  s.step();
  assert.equal(guard.x,before);
  assert.equal(foe.hp,42);
  foe.engaged=true;
  for (let i=0;i<85;i++) s.step();
  assert.ok(foe.hp<42);
  const hp=s.view().companion.hp;
  assert.ok(hp<60,"O bandido precisa poder atingir Konrad");
  dock(s,"konrad");
  const potions=s.campaign.bag.red_tonic;
  s.interact("konrad","treat_guard");
  assert.equal(s.campaign.bag.red_tonic,potions-1);
  assert.ok(s.view().companion.hp>hp);
  woundKonrad(s,guard,90);
  assert.equal(s.view().companion.present,false);
  assert.equal(s.view().companion.region,"crypt");
  s.save();
  s.lab.visit("village");
  assert.equal(s.view().companion.hp,0);
  s.load();
  assert.equal(s.view().companion.hp,0);
  assert.equal(s.view().companion.activity,"ferido");
});
test("Konrad ainda ensina o sinal de recuo depois de receber um tônico",()=>{
  const s=new Session({slot:"laboratorio"});
  s.campaign.quests.road="done";
  woundKonrad(s,s.residents.konrad,15);
  dock(s,"konrad");
  const tonic=s.interact("konrad","topics").choices.find(option=>option.id==="treat_guard");
  assert.ok(tonic);
  s.interact("konrad",tonic.id);
  const watch=s.interact("konrad","bond:watch");
  assert.match(watch.text,/corte aberto/);
  const signal=watch.choices.find(option=>option.id==="bond:signal");
  assert.ok(signal);
  assert.match(s.interact("konrad",signal.id).text,/Dois toques/);
  s.save();
  assert.ok(s.load());
  dock(s,"konrad");
  const reply=s.interact("konrad","bond:watch");
  assert.match(reply.text,/dois toques/);
  assert.ok(!reply.choices.some(option=>option.id==="bond:signal"));
});

test("Nicasia não libera a decisão da obra antes da inspeção de campo",()=>{
  const s=new Session({slot:"laboratorio"});
  Object.assign(s.campaign.quests,{invitation:"done",delivery:"done",survey:"done",plans:"done",flood:"done",relief:"done"});
  s.lab.visit("village");
  for(const point of [s.residentDefinitions("village").nicasia.work,s.residentDefinitions("village").nicasia.shelter]) {
    assert.ok(route(s.collision,s.player,{x:point[0],y:point[1]},7).length);
  }
  dock(s,"brunna");s.interact("brunna","abrigo");
  assert.equal(s.campaign.quests.work,undefined);
  dock(s,"nicasia");s.interact("nicasia");
  assert.equal(s.campaign.quests.field_review,"done");
  dock(s,"brunna");s.interact("brunna","lanterna");
  assert.equal(s.campaign.flags.work,"lanterna");
});
