import test from "node:test";
import assert from "node:assert/strict";
import { createNodeGame } from "../art-tools/node-host.mjs";
import { skyAt, weatherInterval } from "../game/clock.js";
import { weatherBlend } from "../game/atmosphere.js";

test("passagem guarda o quadro anterior e termina no novo mapa sem apagar o combate ao abrir grades",async()=>{
  const {game,session:s,png}=await createNodeGame({width:480,height:270});
  try {
    game.advance(0);
    const before=png();
    s.beginExpedition();
    s.lab.visit("crypt");
    game.advance(1/60);
    assert.ok(png().equals(before));
    const view=game.controls.worldView;
    let reads=0;
    game.controls.worldView=()=>{reads++;return view.call(game.controls);};
    game.advance(1/60);
    assert.equal(reads,0,"a imagem anterior ainda cobre o destino por inteiro");
    assert.ok(!png().equals(before),"a saída continua escurecendo");
    for (let i=0;i<30;i++) game.engine.onUpdate(1/60);
    game.advance(0);
    assert.equal(game.arrival,0);
    assert.ok(!png().equals(before));
    s.place("crypt",[0,-440]);
    game.advance(1/60);
    assert.ok(game.arrival>0);
    for (let i=0;i<30;i++) game.engine.onUpdate(1/60);
    const old=s.collision;
    const sentry=s.enemies.find(e=>e.id==="crypt-sentry");
    sentry.hp=0;
    s.defeated(sentry);
    assert.equal(s.collision,old);
    game.advance(1/60);
    assert.equal(game.arrival,0);
    s.lab.visit("village");
    game.advance(1/60);
    s.lab.setHour(18);
    s.place(s.zone,[s.player.x,s.player.y]);
    game.advance(1/60);
    assert.ok(game.arrival>0);
    assert.ok(!game.impact.place);
  } finally {game.dispose();}
});

test("chuva e névoa mudam aos poucos, inclusive na virada do dia",()=>{
  const at=seconds=>weatherBlend({seconds,weather:skyAt(seconds)});
  for (let i=1;i<40;i++) {
    const t=i*weatherInterval;
    for (const kind of ["rain","mist"]) {
      const a=at(t-.01)[kind],b=at(t+5)[kind];
      assert.equal(at(t)[kind],a);
      assert.equal(at(t+2.5)[kind],(a+b)/2);
      assert.equal(at(t+10)[kind],b);
    }
  }
});
