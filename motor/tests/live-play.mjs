import test from "node:test";
import assert from "node:assert/strict";
import { Session } from "../game/session.js";
import { GameSound } from "../game/sound.js";
import { MotionTracker } from "../game/actor-motion.js";

test("trocar de ritmo conserva a passada e a chegada não herda a pose anterior",()=>{
  const s=new Session({slot:"laboratorio"});
  s.lab.visit("hall");
  for (let i=0;i<17;i++) s.step(1/60,{y:-1});
  const phase=s.player.elapsed*9;
  s.step(1/60,{run:true,y:-1});
  assert.ok(Math.abs(s.player.elapsed*13-phase-13/60)<1e-6);
  s.step(1/60,{y:-1});
  assert.ok(Math.abs(s.player.elapsed*9-phase-22/60)<1e-6);
  s.lab.visit("archives");
  assert.deepEqual([s.player.animation,s.player.frame,s.player.elapsed],["idle",0,0]);
});

test("a previsão é local e os outros avisos acompanham o viajante",()=>{
  const s=new Session({slot:"laboratorio"});
  s.lab.setHour(12);
  s.step(1/60);
  s.notify("Equipamento recebido","item");
  assert.ok(s.notices.some(n=>n.tone==="weather"));
  s.lab.visit("city");
  assert.ok(!s.notices.some(n=>n.tone==="weather"));
  assert.ok(s.notices.some(n=>n.tone==="item"));
});

test("uma nova câmara limpa o recuo e deixa os tambores da luta anterior se apagarem",()=>{
  const motion=new MotionTracker();
  motion.frame("crypt",0,0);
  motion.track("hero",{x:10,y:12,kind:"hero",hit:1});
  motion.frame("crypt",.02,1);
  assert.equal(motion.bodies.size,0);
  const s=new Session({slot:"laboratorio"});
  s.beginExpedition();s.lab.visit("crypt");
  s.enemies=[{x:0,y:240,hp:40,engaged:true}];
  const sound=new GameSound(()=>({paused:true,play(){this.paused=false;},pause(){this.paused=true;}}));
  const tick=dt=>sound.apply(s,{},[],false,{dt});
  tick(2);
  const drum=sound.drums.voices.get("combat-drums.wav").voice;
  const loud=drum.volume;
  assert.ok(loud>0);
  s.enemies=[];
  s.lab.visit("crypt","crypt_chest");
  tick(.25);
  assert.ok(drum.volume>0 && drum.volume<loud);
  tick(.4);
  assert.ok(drum.paused);
  assert.ok(!sound.music.voices.get("crypt.ogg").voice.paused);
});

test("a chuva continua entrando no mesmo ritmo entre duas praças e o tema retoma de onde parou",()=>{
  const s=new Session({slot:"laboratorio"});
  const sound=new GameSound(()=>({paused:true,play(){this.paused=false;},pause(){this.paused=true;}}));
  const tick=dt=>sound.apply(s,{},[],false,{dt});
  tick(2);
  const theme=sound.music.voices.get("village.ogg").voice;
  theme.currentTime=18;
  s.lab.setHour(12);
  tick(1);
  const rain=sound.ambience.voices.get("amb-rain.wav").voice;
  const first=rain.volume;
  s.lab.visit("city");
  tick(1);
  assert.ok(rain.volume>first && rain.volume<first*2);
  tick(2);
  assert.ok(theme.paused);
  s.lab.visit("village");
  tick(2);
  assert.ok(!theme.paused);
  assert.equal(theme.currentTime,18);
});
