import test from "node:test";
import assert from "node:assert/strict";
import { GameSound, effectSounds } from "../game/sound.js";

function setup() {
  const hits=[];
  const sound=new GameSound(path=>{
    const voice={paused:true,currentTime:0,play(){this.paused=false;},pause(){this.paused=true;}};
    if (path.endsWith("/hit.wav")) hits.push(voice);
    return voice;
  });
  const session={zone:"hall",player:{x:0,y:0},enemies:[]};
  const apply=(prefs={},events=[])=>sound.apply(session,{music:0,...prefs},events);
  return {apply,hits};
}

test("volume geral e de efeitos ajustam impactos sobrepostos sem perder distância ou posição",()=>{
  const {apply,hits}=setup();
  apply({},["hit"]);
  apply({},[{sound:"hit",x:255,y:0,volume:.5}]);
  assert.equal(hits.length,2);
  hits[0].currentTime=.08;
  apply({master:.5,sfx:.5});
  assert.equal(hits[0].volume,effectSounds.hit.volume/4);
  assert.equal(hits[1].volume,effectSounds.hit.volume/16);
  assert.equal(hits[0].currentTime,.08);
  apply();
  assert.equal(hits[1].volume,effectSounds.hit.volume/4);
});

test("o mudo corta efeitos em curso e só novos disparos voltam a soar",()=>{
  for (const prefs of [{master:0},{sfx:0}]) {
    const {apply,hits}=setup();
    apply({},["hit"]);
    apply(prefs,["hit"]);
    apply();
    assert.ok(hits[0].paused);
    apply({sfx:.5},["hit"]);
    assert.equal(hits.length,1);
    assert.equal(hits[0].paused,false);
    assert.equal(hits[0].currentTime,0);
    assert.equal(hits[0].volume,effectSounds.hit.volume/2);
  }
});
