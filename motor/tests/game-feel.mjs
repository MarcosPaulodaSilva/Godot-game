import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { Session } from "../game/session.js";
import { createEnemy } from "../game/combat.js";
import { createGameControls } from "../game/controls.js";
import { GameSound, effectSounds, musicTracks, ambienceFor, footstepFor } from "../game/sound.js";
import { villageAt } from "../game/data/districts.js";
import { ImpactFeedback } from "../game/impact.js";
import { createGameRuntime } from "../game/runtime.js";
import { MemoryStorage } from "../engine/save.js";
import { logicStep } from "../engine/frame-clock.js";

function voices() {
  const made=[];
  const createVoice=path=>{
    const voice={path,paused:true,plays:0,volume:1,currentTime:0,
      play(){this.paused=false;this.plays++;},pause(){this.paused=true;}};
    made.push(voice);
    return voice;
  };
  const played=name=>made.filter(v=>v.path.endsWith("/"+name) && v.plays>0);
  return {made,createVoice,played};
}

test("todo efeito e trilha apontam para um arquivo existente em assets/audio",()=>{
  const files=[...Object.values(effectSounds),...Object.values(musicTracks)].map(s=>s.file);
  for (const name of [...files,"amb-rain.wav","amb-night.wav","amb-birds.wav","amb-stream.wav","amb-crypt.wav","combat-drums.wav"])
    assert.ok(existsSync(new URL("../assets/audio/"+name,import.meta.url)),name);
});

test("golpe que acerta soa, empurra o inimigo leve e o abate soa diferente",()=>{
  const {createVoice,played}=voices();
  const game=createGameControls({slot:"laboratorio",createVoice});
  const s=game.session;
  s.lab.visit("crypt");
  const foe=createEnemy(["alvo","bandit",s.player.x+24,s.player.y]);
  foe.hp=foe.maxHp=200;
  s.enemies=[foe];
  const before=foe.x;
  game.pointer({button:0,down:true});game.pointer({button:0,down:false});
  game.aimAt({x:foe.x,y:foe.y});
  const cues=[];
  for (let i=0;i<30;i++) {game.tick(logicStep);cues.push(...game.drainFeedback());}
  const strike=cues.find(c=>c.type==="strike");
  assert.ok(strike,"o acerto gera um sinal");
  assert.equal(strike.amount,200-foe.hp);
  assert.ok(foe.x>before+2,"o bandido recua com o golpe");
  assert.ok(played("swing.wav").length && played("hit.wav").length);
  assert.equal(played("kill.wav").length,0);

  const boss=createEnemy(["chefe","captain",s.player.x+30,s.player.y]);
  s.enemies=[boss];
  const anchored=boss.x;
  s.player.swing=null;s.player.stamina=100;
  game.pointer({button:0,down:true});game.pointer({button:0,down:false});
  game.aimAt({x:boss.x,y:boss.y});
  for (let i=0;i<20;i++) game.tick(logicStep);
  assert.ok(boss.hp<boss.maxHp);
  assert.ok(Math.abs(boss.x-anchored)<1.5,"o Colosso não é empurrado");

  const last=createEnemy(["ultimo","wolf",s.player.x+24,s.player.y]);
  last.hp=1;
  s.enemies=[last];
  s.player.swing=null;s.player.stamina=100;
  game.pointer({button:0,down:true});game.pointer({button:0,down:false});
  game.aimAt({x:last.x,y:last.y});
  for (let i=0;i<20;i++) game.tick(logicStep);
  assert.equal(last.hp,0);
  assert.ok(played("vanish.wav").length,"na cripta o abatido se desfaz");
});

test("ataque apertado no fim do golpe sai assim que o herói fica livre",()=>{
  const game=createGameControls({slot:"laboratorio"});
  const s=game.session;
  s.lab.visit("crypt");s.enemies=[];
  game.pointer({button:0,down:true});game.pointer({button:0,down:false});
  game.tick(logicStep);
  const first=s.player.swing;
  assert.ok(first);
  // Wait until the swing has almost ended, then press again while it still runs.
  while (s.player.swing===first && first.time>-(first.recovery-.08)) game.tick(logicStep);
  assert.equal(s.player.swing,first);
  game.pointer({button:0,down:true});game.pointer({button:0,down:false});
  game.tick(logicStep);
  assert.equal(s.player.swing,first,"o golpe anterior ainda não terminou");
  for (let i=0;i<8;i++) game.tick(logicStep);
  assert.ok(s.player.swing && s.player.swing!==first,"o segundo golpe saiu do buffer");
});

test("a esquiva corta a recuperação de um golpe que já acertou, nunca a preparação",()=>{
  const g=new Session({slot:"laboratorio"});
  g.lab.visit("crypt");g.enemies=[];
  g.step(1/60,{attack:true});
  g.step(1/60,{dash:true,x:1});
  assert.ok(g.player.swing,"durante a preparação a esquiva não sai");
  assert.equal(g.player.dodge,0);
  while (!g.player.swing.struck || g.player.swing.time>-.07) g.step(1/60);
  g.step(1/60,{dash:true,x:1});
  assert.equal(g.player.swing,null);
  assert.ok(g.player.dodge>0);
  assert.ok(g.drainFeedback().some(c=>c.type==="dash"));
});

test("música troca com transição, respeita o volume próprio e o ambiente segue a cena",()=>{
  const {made,createVoice}=voices();
  const sound=new GameSound(createVoice);
  const s=new Session({slot:"laboratorio"});
  const prefs={master:1,music:1,sfx:1};
  s.lab.setHour(10);
  for (let i=0;i<20;i++) sound.apply(s,prefs,[],false,{dt:.1});
  const village=made.find(v=>v.path.endsWith("village.ogg"));
  assert.ok(village && !village.paused);
  s.lab.visit("crypt");s.enemies=[];
  sound.apply(s,prefs,[],false,{dt:.1});
  const crypt=made.find(v=>v.path.endsWith("crypt.ogg"));
  assert.ok(crypt && !crypt.paused);
  assert.equal(village.paused,false,"a faixa anterior sai aos poucos");
  for (let i=0;i<20;i++) sound.apply(s,prefs,[],false,{dt:.1});
  assert.equal(village.paused,true);
  assert.ok(made.some(v=>v.path.endsWith("amb-crypt.wav") && !v.paused));
  sound.apply(s,{...prefs,music:0},[],false,{dt:.1});
  assert.equal(crypt.paused,true,"música em 0% pausa só a música");
  assert.ok(made.some(v=>v.path.endsWith("amb-crypt.wav") && !v.paused));
  sound.stop();
  assert.ok(made.every(v=>v.paused));
});

test("a trilha retoma o ponto em que terminou o fade e faz crossfade gradual entre áreas",()=>{
  const {createVoice,played}=voices();
  const sound=new GameSound(createVoice);
  const scene={zone:"village",player:{x:0,y:0},enemies:[],outdoors:true,environment:{night:false}};
  const advance=(frames,prefs={sfx:0})=>{
    for (let i=0;i<frames;i++) {
      for (const file of ["village.ogg","crypt.ogg"]) {
        for (const voice of played(file)) if (!voice.paused) voice.currentTime+=.1;
      }
      sound.apply(scene,prefs,[],false,{dt:.1});
    }
  };
  advance(40);
  const [village]=played("village.ogg");
  const target=village.volume;
  const leavingAt=village.currentTime;
  scene.zone="crypt";scene.outdoors=false;
  advance(1);
  const [crypt]=played("crypt.ogg");
  assert.ok(village.volume<target && village.volume>target*.98);
  assert.ok(crypt.volume>0 && crypt.volume<target*.12);
  advance(8);
  assert.ok(village.volume>target*.69 && crypt.volume>target*.69);
  advance(10);
  assert.equal(village.paused,true);
  assert.equal(village.volume,0);
  const pausedAt=village.currentTime;
  assert.ok(pausedAt>leavingAt);
  advance(25);
  assert.equal(village.currentTime,pausedAt);
  scene.zone="village";scene.outdoors=true;
  advance(1);
  assert.deepEqual(played("village.ogg"),[village]);
  assert.equal(village.currentTime,pausedAt);
  assert.equal(village.plays,2);
  advance(20);
  assert.ok(village.currentTime>pausedAt);
  assert.equal(crypt.paused,true);
});

test("voltar durante o fade inverte a transição na mesma voz, e o mudo silencia toda a trilha",()=>{
  const {createVoice,played}=voices();
  const sound=new GameSound(createVoice);
  const s=new Session({slot:"laboratorio"});
  const tick=(dt=.1,prefs={})=>sound.apply(s,prefs,[],false,{dt});
  s.lab.setHour(10);
  tick(2);
  const [village]=played("village.ogg");
  village.currentTime=23;
  s.lab.visit("crypt");s.enemies=[];
  tick(.4);
  const [crypt]=played("crypt.ogg");
  const villageFading=village.volume, cryptEntering=crypt.volume;
  village.currentTime+=.4;
  s.lab.visit("village");
  tick();
  assert.deepEqual(played("village.ogg"),[village]);
  assert.equal(village.plays,1);
  assert.equal(village.currentTime,23.4);
  assert.ok(village.volume>villageFading && crypt.volume<cryptEntering);
  tick(.1,{music:0});
  assert.equal(village.paused,true);
  assert.equal(crypt.paused,true);
  assert.equal(village.volume+crypt.volume,0);
  sound.unlock();
  assert.equal(village.plays,1);
  tick();
  assert.equal(village.plays,2);
  assert.equal(village.currentTime,23.4);
  assert.equal(crypt.plays,1);
  assert.equal(crypt.paused,true);
});

test("ambiente: pássaros de dia, chuva, grilos à noite e cripta",()=>{
  const s=new Session({slot:"laboratorio"});
  s.lab.setHour(10);
  const day=ambienceFor(s,false);
  assert.ok(day==="birds" || day==="rain");
  assert.equal(ambienceFor(s,true),null);
  s.lab.setHour(23);
  assert.equal(ambienceFor(s,false),s.localWeather==="chuva"?"rain":"night");
  s.lab.visit("hall");
  assert.equal(ambienceFor(s,false),null);
  s.lab.visit("crypt");
  assert.equal(ambienceFor(s,false),"crypt");
});

test("o córrego se ouve pela posição do herói e some ao sair do local",()=>{
  const {made,createVoice}=voices(),sound=new GameSound(createVoice);
  const s=new Session({slot:"laboratorio"});
  const prefs={master:1,music:0,sfx:1};
  const settle=()=>{for (let i=0;i<20;i++) sound.apply(s,prefs,[],false,{dt:.05});};
  s.lab.setHour(10);
  settle();
  assert.ok(!made.some(v=>v.path.endsWith("amb-stream.wav")),"não toca na praça");
  s.lab.visit("village","crossing");
  settle();
  const water=made.find(v=>v.path.endsWith("amb-stream.wav"));
  assert.ok(!water.paused && water.volume>.04,"sobe perto da travessia");
  const volume=water.volume;
  s.lab.visit("city");
  sound.apply(s,prefs,[],false,{dt:.05});
  assert.ok(water.volume<volume && !water.paused,"a saída tem fade");
  settle();
  assert.ok(water.paused && water.volume===0);
  s.lab.visit("village","crossing");
  settle();
  assert.equal(made.filter(v=>v.path.endsWith("amb-stream.wav")).length,1);
  sound.apply(s,{...prefs,sfx:0});
  assert.ok(water.paused && water.volume===0);
});

test("os passos distinguem a praça, a estrada, a madeira e os tapetes do castelo",()=>{
  const s=new Session({slot:"laboratorio"});
  for (const [zone,position,expected] of [["village",villageAt(727,531),"stepStone"],
    ["village",villageAt(712,860),"stepEarth"],["village",villageAt(800,179),"stepWood"],
    ["archives",[85,155],"stepWood"],["archives",[0,155],"stepRug"],
    ["archives",[43,155],"stepRug"],["archives",[44,155],"stepWood"],
    ["hall",[-51,155],"stepRug"],["hall",[-52,155],"stepStone"],
    ["hall",[0,180],"stepRug"],["hall",[0,181],"stepStone"]]) {
    s.place(zone,position);
    assert.equal(footstepFor(s),expected);
  }
});

test("o título conserva sua mixagem e o Guardião retoma a própria faixa",()=>{
  const {createVoice,played}=voices();
  const sound=new GameSound(createVoice);
  const s=new Session({slot:"laboratorio"});
  const tick=(atTitle,paused=false,dt=.1)=>sound.apply(s,{master:.5,music:.8},[],atTitle,{dt,paused});
  tick(true,false,2);
  const [title]=played("title.ogg");
  const titleLevel=.5*.8*.8*musicTracks.title.gain;
  assert.ok(Math.abs(title.volume-titleLevel)<1e-9);
  title.currentTime=14;
  s.lab.visit("crypt");
  s.player.y=-130;
  s.enemies=[createEnemy(["crypt-guardian","guardian",0,-140])];
  tick(false,false,2);
  const [guardian]=played("guardian.ogg");
  const full=guardian.volume;
  guardian.currentTime=31;
  assert.equal(title.paused,true);
  tick(false,true,.01);
  assert.ok(guardian.volume<full && guardian.volume>full*.55);
  tick(false,true,.3);
  assert.ok(Math.abs(guardian.volume-full*.55)<1e-9);
  assert.equal(guardian.paused,false);
  s.player.y=0;
  tick(false,false,2);
  assert.equal(guardian.paused,true);
  s.player.y=-130;
  tick(false);
  assert.deepEqual(played("guardian.ogg"),[guardian]);
  assert.equal(guardian.currentTime,31);
  tick(true,false,2);
  assert.deepEqual(played("title.ogg"),[title]);
  assert.equal(title.currentTime,14);
  assert.ok(Math.abs(title.volume-titleLevel)<1e-9);
  assert.equal(guardian.paused,true);
});

test("três trocas rápidas mantêm a potência da trilha sem reiniciar a visita",()=>{
  const {played,createVoice}=voices(),sound=new GameSound(createVoice);
  const scene={player:{x:0,y:0},enemies:[]};
  function advance(zone,dt) {
    scene.zone=zone;
    sound.apply(scene,{sfx:0},[],false,{dt});
    let sum=0;
    for (const region of ["village","city","hall"]) {
      const {file,gain}=musicTracks[region];
      const [voice]=played(file);
      if (voice) sum+=(voice.volume/(.8*gain))**2;
    }
    assert.ok(Math.abs(1-sum)<1e-7,zone+" "+sum);
  }
  advance("village",2);
  advance("city",.9);
  advance("hall",.45);
  advance("village",.35);
  advance("city",2);
  assert.equal(played("village.ogg")[0].plays,1);
});

test("a trilha em buffer começa com volume baixo quando o host fica pronto",()=>{
  const {createVoice,played}=voices();
  const sound=new GameSound(path=>Object.assign(createVoice(path),{readyState:2}));
  const s=new Session({slot:"laboratorio"});
  s.lab.setHour(10);
  sound.apply(s,{},[],false,{dt:.1});
  const [track]=played("village.ogg");
  sound.apply(s,{},[],false,{dt:2});
  assert.equal(track.volume,0);
  track.readyState=4;
  sound.apply(s,{},[],false,{dt:.1});
  assert.ok(track.volume>0 && track.volume<.03);
  assert.equal(track.plays,1);
  sound.apply(s,{},[],false,{dt:2});
  const villageLevel=track.volume;
  s.lab.visit("crypt");
  s.enemies=[];
  sound.apply(s,{},[],false,{dt:2});
  const [crypt]=played("crypt.ogg");
  assert.equal(crypt.volume,0);
  assert.equal(track.volume,villageLevel);
  crypt.readyState=4;
  sound.apply(s,{},[],false,{dt:.1});
  assert.ok(crypt.volume>0 && crypt.volume<.03);
  assert.ok(track.volume>0 && track.volume<villageLevel);
});

test("tambores entram quando um inimigo próximo caça o herói e saem depois",()=>{
  const {made,createVoice}=voices();
  const sound=new GameSound(createVoice);
  const s=new Session({slot:"laboratorio"});
  s.lab.visit("crypt");
  const foe=createEnemy(["perto","bandit",s.player.x+60,s.player.y]);
  foe.engaged=true;
  s.enemies=[foe];
  const prefs={master:1,music:1,sfx:1};
  sound.apply(s,prefs,[],false,{dt:.1});
  const drums=made.find(v=>v.path.endsWith("combat-drums.wav"));
  assert.ok(drums && !drums.paused);
  for (let i=0;i<20;i++) sound.apply(s,prefs,[],false,{dt:.1});
  const loud=drums.volume;
  for (let i=0;i<70;i++) sound.apply(s,prefs,[],false,{dt:.1,paused:true});
  assert.ok(drums.volume>0 && drums.volume<loud);
  sound.apply(s,prefs,[],false,{dt:.1});
  assert.equal(drums.plays,1);
  s.enemies=[];
  for (let i=0;i<60;i++) sound.apply(s,prefs,[],false,{dt:.1});
  assert.equal(drums.paused,true);
});

test("o tema acompanha a entrada e a saída dos tambores sem saltar de volume",()=>{
  const {played,createVoice}=voices(),sound=new GameSound(createVoice);
  const scene={zone:"village",player:{x:0,y:0},enemies:[]};
  const tick=dt=>sound.apply(scene,{},[],false,{dt});
  tick(2);
  const [track]=played("village.ogg"),full=track.volume;
  scene.enemies=[{x:10,y:30,engaged:true,hp:10}];
  tick(.1);
  assert.ok(track.volume>full*.92 && track.volume<full);
  tick(1.2);
  assert.ok(Math.abs(track.volume/full-.6)<1e-6);
  scene.enemies=[];
  tick(2.1);tick(.15);
  assert.ok(track.volume<full*.65 && track.volume>full*.6);
  tick(2.5);
  assert.equal(track.volume,full);
});

test("esquiva perfeita, quebra de postura, marca e onda têm sinais distintos",()=>{
  const {played,createVoice}=voices(),game=createGameControls({slot:"laboratorio",createVoice});
  const s=game.session;
  for (const [type,data,file] of [
    ["evade",{},"evade.wav"],["strike",{broke:true},"stance-break.wav"],
    ["telegraph",{technique:"rune"},"rune-mark.wav"],["cryptImpact",{shape:"circle"},"stone-wave.wav"]
  ]) {
    s.cue(type,{x:s.player.x,y:s.player.y,...data});
    game.tick(logicStep);
    assert.equal(played(file).length,1,file);
  }
  assert.equal(played("parry.wav").length,0);
});

test("avisos do HUD, menus e passos têm som; carregar não toca subida de nível",()=>{
  const {createVoice,played}=voices();
  const game=createGameControls({slot:"laboratorio",createVoice});
  const s=game.session;
  s.notify("Missão concluída · teste","quest");
  game.tick(logicStep);
  assert.equal(played("quest.wav").length,1);
  game.tick(logicStep);
  assert.equal(played("quest.wav")[0].plays,1,"cada aviso soa uma vez");
  game.key("KeyI",true);game.key("KeyI",false);
  game.tick(logicStep);
  assert.ok(played("ui-open.wav").length);
  // Escape leads from the inventory to the pause menu, and from there back to play.
  for (let i=0;i<2 && game.panelOpen;i++) {game.key("Escape",true);game.key("Escape",false);game.tick(logicStep);}
  assert.equal(game.panelOpen,false);
  assert.ok(played("ui-close.wav").length);
  game.key("KeyD",true);
  for (let i=0;i<40;i++) game.tick(logicStep);
  game.key("KeyD",false);
  assert.ok(played("step-stone.wav").length,"passos na pedra da praça");
  s.campaign.xp+=100;
  game.tick(logicStep);
  assert.ok(played("levelup.wav").length,`nível ${s.level}`);
});

test("impacto: pausa curta, flash, faíscas, tremor na direção do golpe e nada com tremor 0",()=>{
  const fx=new ImpactFeedback();
  fx.take([{type:"strike",id:"a",x:10,y:10,dx:1,dy:0,amount:12,heavy:false,killed:false}]);
  assert.ok(fx.hitstop>0 && fx.hitstop<=.05);
  assert.ok(fx.flash("a")>0);
  assert.ok(fx.particles.length>0 && fx.texts[0].text==="12");
  assert.ok(fx.offset().x>0 && fx.offset().y===0);
  for (let i=0;i<60;i++) fx.update(logicStep);
  assert.equal(fx.flash("a"),0);
  assert.deepEqual(fx.offset(),{x:0,y:0});
  assert.equal(fx.particles.length,0);
  const calm=new ImpactFeedback();
  calm.take([{type:"hurt",x:0,y:0,dx:0,dy:1,amount:5}],{shake:0});
  assert.deepEqual(calm.offset(),{x:0,y:0});
  assert.ok(calm.hitstop>0,"a pausa no acerto não depende do tremor");
});

test("o runtime segura a simulação durante a pausa do acerto",()=>{
  const canvas=new EventTarget();
  canvas.getContext=()=>new Proxy({},{get:(t,k)=>k in t?t[k]:()=>{},set:(t,k,v)=>{t[k]=v;return true;}});
  canvas.getBoundingClientRect=()=>({left:0,top:0,width:960,height:540});
  const game=createGameRuntime(canvas,{title:false,storage:new MemoryStorage(),slot:"laboratorio",inputTarget:new EventTarget()});
  const s=game.controls.session;
  s.lab.visit("crypt");game.advance(0);
  const foe=createEnemy(["alvo","bandit",s.player.x+24,s.player.y]);
  foe.hp=foe.maxHp=300;
  s.enemies=[foe];
  game.controls.pointer({button:0,down:true});game.controls.pointer({button:0,down:false});
  game.controls.aimAt({x:foe.x,y:foe.y});
  let frozen=0;
  for (let i=0;i<40;i++) {
    const t=s.seconds;
    game.advance(logicStep);
    if (game.impact.hitstop>0 && s.seconds===t) frozen++;
  }
  assert.ok(foe.hp<300);
  assert.ok(frozen>=1 && frozen<=4,String(frozen));
  game.dispose();
});

test("preferências antigas sem volume da música continuam válidas",()=>{
  const storage=new MemoryStorage();
  storage.setItem("projeto-r-js-preferences-v1",JSON.stringify({master:.5,sfx:.25,shake:0,atmosphere:false}));
  const game=createGameControls({storage});
  assert.equal(game.shake,0,"quem desligou o tremor continua sem tremor");
  const fresh=createGameControls({storage:new MemoryStorage()});
  assert.equal(fresh.shake,.5);
});

test("cair mostra a tela de queda com o custo e depois some", () => {
  const fx=new ImpactFeedback();
  fx.take([{type:"fallen",coins:12,xp:8,crypt:false}]);
  assert.equal(fx.fallen.coins,12);
  fx.update(1);
  assert.ok(fx.fallen,"a tela continua durante a queda");
  fx.update(5);
  assert.equal(fx.fallen,null);
});

test("entrar num lugar mostra o nome dele por um instante", async () => {
  const { placeTitle } = await import("../game/regions.js");
  const { createCanvas } = await import("@napi-rs/canvas");
  assert.deepEqual(placeTitle({zone:"city"}),["Vadronia","Capital do reino"]);
  assert.deepEqual(placeTitle({zone:"oficina"}),[null]);
  const fx=new ImpactFeedback();
  fx.announcePlace("Vadronia","Capital do reino");
  const ctx=createCanvas(320,180).getContext("2d");
  fx.update(1);fx.drawPlace(ctx,320,180);
  assert.ok(fx.place,"o nome fica na tela por alguns segundos");
  fx.update(3);
  assert.equal(fx.place,null);
  fx.announcePlace(null);
  assert.equal(fx.place,null);
});

test("missão concluída e nível novo tocam uma faixa depois da outra", () => {
  const fx=new ImpactFeedback();
  fx.take([{type:"levelUp",level:3,x:0,y:0},{type:"questDone",title:"Ferro recuperado"}]);
  assert.equal(fx.banner.title,"Nível 3");
  fx.update(2.5);
  assert.equal(fx.banner.title,"Missão concluída");
  assert.equal(fx.banner.sub,"Ferro recuperado");
  fx.update(2.7);
  assert.equal(fx.banner,null);
});

test("um efeito distante não abafa o mesmo som ao lado do herói",()=>{
  const s=new Session({slot:"laboratorio"});
  const near={sound:"hit",x:s.player.x,y:s.player.y};
  const far={...near,x:s.player.x+380};
  for (const events of [[far,near],[near,far]]) {
    const {createVoice,played}=voices(),sound=new GameSound(createVoice);
    sound.apply(s,{master:1,sfx:1},events);
    const hits=played(effectSounds.hit.file);
    assert.equal(hits.length,1);
    assert.equal(hits[0].volume,effectSounds.hit.volume);
    sound.stop({dispose:true});
  }
});

test("o título de chegada deixa a pessoa no centro do salão visível",async()=>{
  const {createCanvas}=await import("@napi-rs/canvas");
  const ctx=createCanvas(960,540).getContext("2d"),fx=new ImpactFeedback();
  fx.announcePlace("Arquivo","Castelo real");fx.update(1);
  const view={player:{x:240,y:220},residents:[{x:240,y:70}],enemies:[]};
  const camera={offset:()=>({x:0,y:0}),zoom:2};
  fx.drawPlace(ctx,960,540,view,camera);
  const band=fx.place.band;
  assert.ok(band*540-40>140);
  view.residents=[];
  fx.drawPlace(ctx,960,540,view,camera);
  assert.equal(fx.place.band,band);
});

test("esquiva conserva um toque curto no teclado e no analógico, mas aceita redirecionamento",()=>{
  for (const source of ["teclado","controle","redirecionar","limpar"]) {
    const game=createGameControls({slot:"laboratorio"}),s=game.session;
    s.lab.visit("crypt");s.enemies=[];s.player.facing="down";
    if (source==="controle") {
      game.gamepad({axes:[-.7,0],buttons:[{pressed:true}]});
      game.gamepad({axes:[0,0],buttons:[]});
    } else {
      game.key("KeyA",true);game.key("Space",true);
      game.key("KeyA",false);game.key("Space",false);
      if (source==="redirecionar") game.key("KeyD",true);
      if (source==="limpar") game.clear();
    }
    game.tick(logicStep);
    if (source==="limpar") assert.equal(s.player.dodge,0);
    else assert.deepEqual(s.player.dashVector,{x:source==="redirecionar"?1:-1,y:0},source);
  }
});
