// Áudio do jogo: música por região com transição, ambiente (chuva, noite, pássaros, cripta),
// tambores de combate e efeitos curtos com variação de altura e distância.
// As vozes vêm do host (`createVoice(caminho)`, como `new Audio`). Em Node, os testes passam
// vozes silenciosas em memória. Os efeitos sintetizados são gerados por
// art-tools/sound-effects.mjs (`npm --prefix motor run audio:prepare`).

import { paintedAmbient } from "./data/ambient.js";
import { castleRugs } from "./data/castle-interiors.js";
import { toPainting, villageAt } from "./data/districts.js";
import { groundGrid } from "./scenes.js";

// volume: mixagem relativa do efeito; pitch: variação aleatória da velocidade (±);
// voices: quantas cópias podem soar juntas; gap: intervalo mínimo entre dois disparos.
export const effectSounds={
  attack:{file:"swing.wav",volume:.5,pitch:.07,voices:3},
  bow:{file:"arrow.wav",volume:.55,pitch:.05,voices:2},
  spell:{file:"spell.wav",volume:.5,pitch:.04},
  guard:{file:"guard.wav",volume:.65,pitch:.05},
  evade:{file:"evade.wav",volume:.61,pitch:.025,gap:.12},
  breakStance:{file:"stance-break.wav",volume:.62,pitch:.045,gap:.14},
  runeMark:{file:"rune-mark.wav",volume:.63,gap:.18},
  stoneWave:{file:"stone-wave.wav",volume:.64,pitch:.04},
  parry:{file:"parry.wav",volume:.85},
  hurt:{file:"hurt.wav",volume:.75,pitch:.05},
  treasure:{file:"chest.wav",volume:.75},
  hit:{file:"hit.wav",volume:.6,pitch:.1,voices:4},
  heavyHit:{file:"hit-heavy.wav",volume:.7,pitch:.06,voices:2},
  kill:{file:"kill.wav",volume:.65,pitch:.06,voices:2},
  vanish:{file:"vanish.wav",volume:.5,pitch:.08,voices:2},
  dash:{file:"dash.wav",volume:.4,pitch:.08},
  stepEarth:{file:"step-earth.wav",volume:.2,pitch:.14,voices:2,gap:.12},
  stepRug:{file:"step-rug.wav",volume:.18,pitch:.09,voices:2,gap:.12},
  stepStone:{file:"step-stone.wav",volume:.18,pitch:.14,voices:2,gap:.12},
  stepWood:{file:"step-wood.wav",volume:.2,pitch:.12,voices:2,gap:.12},
  telegraph:{file:"telegraph.wav",volume:.55,pitch:.04,voices:2,gap:.2},
  shot:{file:"arrow.wav",volume:.3,pitch:.1,voices:2,gap:.08},
  orb:{file:"orb.wav",volume:.35,pitch:.08,voices:2,gap:.08},
  coins:{file:"coins.wav",volume:.45,pitch:.03,gap:.1},
  pickup:{file:"pickup.wav",volume:.45,pitch:.03,gap:.1},
  drink:{file:"drink.wav",volume:.5,pitch:.05},
  levelUp:{file:"levelup.wav",volume:.6},
  quest:{file:"quest.wav",volume:.55,gap:.3},
  uiMove:{file:"ui-move.wav",volume:.3,pitch:.02,voices:2,gap:.035},
  uiOpen:{file:"ui-open.wav",volume:.4},
  uiClose:{file:"ui-close.wav",volume:.35},
  uiConfirm:{file:"ui-confirm.wav",volume:.38,gap:.05},
  uiDeny:{file:"ui-deny.wav",volume:.4,gap:.15}
};

// Faixas por cena. gain iguala o volume percebido: castle.ogg e city.ogg foram mixadas
// uns 10 dB abaixo das outras (volume médio medido com ffmpeg volumedetect).
export const musicTracks={
  title:{file:"title.ogg",gain:.33},
  village:{file:"village.ogg",gain:.31},
  oficina:{file:"village.ogg",gain:.31},
  city:{file:"city.ogg",gain:.95},
  hall:{file:"castle.ogg",gain:1},
  archives:{file:"castle.ogg",gain:1},
  crypt:{file:"crypt.ogg",gain:.31},
  guardian:{file:"guardian.ogg",gain:.33}
};
const ambienceBeds={
  rain:{file:"amb-rain.wav",gain:.24},
  night:{file:"amb-night.wav",gain:.4},
  birds:{file:"amb-birds.wav",gain:.3},
  crypt:{file:"amb-crypt.wav",gain:.5}
};
const drums={file:"combat-drums.wav",gain:.40};
const stream={file:"amb-stream.wav",gain:.33,near:26,far:132};
const streamPoints=paintedAmbient.village.creek.map(([x,y])=>villageAt(x,y));
const musicLevel=.8;
const musicFade=1.8;
const mixRamp=.25;
// Hearing range in world units: full volume up to near, silent past far.
const near=90,far=420;
const combatRange=230,combatHold=2.2;

const paintedPlaza=[[598,383],[795,374],[899,455],[958,520],[958,574],[849,617],
  [748,690],[683,688],[623,627],[514,569],[596,537],[617,457]];
const stoneGround=new Set(["calcada","lajes","musgo","cripta","cripta-umida"]);
const stoneZones=new Set(["hall","crypt","city"]);
function onPlaza(x,y) {
  let inside=false;
  for (let i=0,j=paintedPlaza.length-1;i<paintedPlaza.length;j=i++) {
    const [ax,ay]=paintedPlaza[i],[bx,by]=paintedPlaza[j];
    if ((ay>y)!==(by>y) && x<ax+(bx-ax)*(y-ay)/(by-ay)) inside=!inside;
  }
  return inside;
}

export function footstepFor(session) {
  const {zone,player:{x,y}}=session;
  const scene=session.sceneHere();
  if (scene) {
    const {at,cell,left,top}=groundGrid(scene);
    const ground=at(Math.floor((x-left)/cell),Math.floor((y-top)/cell));
    if (ground) return ground==="assoalho"?"stepWood":stoneGround.has(ground)?"stepStone":"stepEarth";
  }
  if (zone==="village") {
    const [px,py]=toPainting(zone,[x,y]);
    if (px>=750 && px<=843 && py>=166 && py<=190) return "stepWood";
    if (onPlaza(px,py)) return "stepStone";
  }
  if (castleRugs[zone]?.some(([left,top,w,h])=>x>=left && x<left+w && y>=top && y<top+h)) return "stepRug";
  return zone==="archives"?"stepWood":stoneZones.has(zone)?"stepStone":"stepEarth";
}

export function guardianBattle(session) {
  return session.zone==="crypt" && session.player.y< -120 && session.enemies.some(e=>e.kind==="guardian"&&e.hp>0);
}
// A fight is on when a foe close to the hero is hunting it or winding up a blow.
export function inCombat(session) {
  const p=session.player;
  return session.enemies.some(e=>e.hp>0 && !e.fading && (e.engaged || e.windup>0 || e.lastSeen) &&
    Math.hypot(e.x-p.x,e.y-p.y)<=combatRange);
}
export function ambienceFor(session,atTitle) {
  if (atTitle) return null;
  if (session.zone==="crypt") return "crypt";
  if (!session.outdoors) return null;
  if (session.localWeather==="chuva") return "rain";
  const {night,period}=session.environment;
  if (night || period==="madrugada") return "night";
  return "birds";
}

function streamProximity(session,atTitle) {
  if (atTitle || !session.outdoors || session.zone!=="village") return 0;
  const {x,y}=session.player;
  let nearestSq=stream.far*stream.far;
  for (const [px,py] of streamPoints) {
    const dx=px-x,dy=py-y;
    const distanceSq=dx*dx+dy*dy;
    if (distanceSq<=stream.near*stream.near) return 1;
    if (distanceSq<nearestSq) nearestSq=distanceSq;
  }
  if (nearestSq>=stream.far*stream.far) return 0;
  const t=(stream.far-Math.sqrt(nearestSq))/(stream.far-stream.near);
  return t*t*(3-2*t);
}

// A paused voice keeps its playhead. Keep one per file so a returning track
// can reverse a fade in progress or resume at the point where it paused.
class Layer {
  constructor(sound,fade) {
    this.sound=sound;
    this.fade=fade;
    this.file=null;
    this.enabled=false;
    this.voices=new Map();
  }
  update(file,gain,dt,{volume=1,fadeIn=this.fade,fadeOut=this.fade}={}) {
    this.file=file;
    if (volume<=0) {
      if (this.enabled) this.stop();
      return;
    }
    this.enabled=true;
    if (file && !this.voices.has(file)) {
      const voice=this.sound.createVoice(this.sound.base+file);
      voice.loop=true;
      voice.volume=0;
      this.voices.set(file,{voice,gain,phase:0,attempted:false});
    }
    const selected=this.voices.get(file);
    if (selected) {
      const change=gain-selected.gain;
      selected.gain+=Math.sign(change)*Math.min(Math.abs(change),dt/mixRamp);
      this.start(selected);
    }
    const playing=selected && !selected.voice.paused;
    const ready=playing && (selected.voice.readyState??3)>=3;
    const buffering=selected && !ready && !selected.voice.error;
    // Se uma terceira música chegar no meio da troca, conserve a proporção
    // das duas anteriores. Descer as duas fases em paralelo abre um buraco.
    const phase=selected?.phase??0;
    const next=ready?Math.min(1,phase+dt/fadeIn):phase;
    const taper=ready && fadeIn===fadeOut && phase<1 ?
      Math.cos(next*Math.PI/2)/Math.cos(phase*Math.PI/2) : null;
    for (const entry of this.voices.values()) {
      const {voice}=entry;
      if (entry===selected) {
        // A browser may accept play() while still buffering the first samples.
        entry.phase=next;
      } else {
        if (!entry.phase && !entry.attempted) continue;
        if (!buffering) entry.phase=taper==null?Math.max(0,entry.phase-dt/fadeOut):
          Math.asin(Math.sin(entry.phase*Math.PI/2)*taper)*2/Math.PI;
        if (entry.phase<=1e-9) {
          this.silence(entry);
          continue;
        }
      }
      // Complementary sine/cosine envelopes avoid the dip of a linear crossfade.
      voice.volume=Math.min(1,volume*entry.gain*Math.sin(entry.phase*Math.PI/2));
    }
  }
  start(entry) {
    if (!entry.voice.paused || entry.attempted) return;
    entry.attempted=true;
    this.sound.play(entry.voice);
  }
  unlock() {
    const entry=this.voices.get(this.file);
    if (!this.enabled || !entry?.voice.paused) return;
    entry.attempted=false;
    this.start(entry);
  }
  silence(entry) {
    entry.voice.volume=0;
    entry.voice.pause();
    entry.phase=0;
    entry.attempted=false;
  }
  stop(dispose=false) {
    this.enabled=false;
    for (const entry of this.voices.values()) this.silence(entry);
    if (dispose) this.voices.clear();
  }
}

export class GameSound {
  constructor(createVoice,base="assets/audio/") {
    this.createVoice=createVoice;
    this.base=base;
    this.music=new Layer(this,musicFade);
    this.ambience=new Layer(this,1.4);
    this.water=new Layer(this,.65);
    this.drums=new Layer(this,1.2);
    this.combatHold=0;
    this.pools=new Map();
    this.effectGains=new WeakMap();
    this.effectVolume=1;
    this.lastPlayed=new Map();
    this.clock=0;
    this.seed=0x2f6e2b1;
    this.disposed=false;
  }
  // The current music voice, read by hosts and tests.
  get track() {return this.music.file;}
  play(voice) {
    try {voice.play()?.catch(()=>{});} catch { /* A host may require a user gesture. */ }
  }
  random() {
    this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;
    return this.seed/4294967296;
  }
  // events: names from effectSounds, or {sound, x, y} for sounds placed in the world.
  apply(session,prefs,events=[],atTitle=false,{dt=1/60,paused=false}={}) {
    if (this.disposed) return;
    this.clock+=dt;
    // After the first track, load one copy of each effect so the first blow is not late.
    if (!this.warmed) {
      this.warmed=true;
      queueMicrotask?.(()=>this.warm());
    }
    const master=prefs.master??1,music=(prefs.music??1)*master,sfx=(prefs.sfx??1)*master;
    const battle=!atTitle && guardianBattle(session);
    const track=musicTracks[atTitle?"title":battle?"guardian":session.zone];
    const fighting=!atTitle && !battle && !paused && inCombat(session);
    const chamber=session.zone==="crypt"?session.cryptHere?.().chamber:null;
    const moved=this.zone!==session.zone || chamber!==this.chamber;
    this.zone=session.zone;
    this.chamber=chamber;
    if (moved || battle || atTitle) this.leavingCombat=true;
    if (fighting) this.leavingCombat=false;
    this.combatHold=atTitle || battle?0:fighting?combatHold:moved?0:paused?this.combatHold:Math.max(0,this.combatHold-dt);
    const combat=this.combatHold>0;
    const night=!atTitle && session.outdoors && session.environment.night;
    // The regional theme steps back for the pause menu, the night and the war drums.
    // Tambores e tema se equilibram pelo mesmo envelope, inclusive no fim da luta.
    this.drums.update(combat?drums.file:null,drums.gain*(paused?.35:1),dt,{volume:music,fadeOut:this.leavingCombat?.6:2.5});
    const beat=this.drums.voices.get(drums.file)?.phase??0;
    const duck=(paused?.55:1)*(night?.75:1)*(1-.4*Math.sin(beat*Math.PI/2));
    this.music.update(track?.file??null,musicLevel*(track?.gain??0)*duck,dt,{volume:music});
    const bed=ambienceBeds[ambienceFor(session,atTitle)];
    const weatherFade=!moved && (bed===ambienceBeds.rain || this.ambience.file===ambienceBeds.rain.file);
    if (this.ambience.file!==(bed?.file??null)) this.bedFade=weatherFade?4:1.4;
    this.ambience.update(bed?.file??null,(bed?.gain??0)*(session.zone==="city" && bed===ambienceBeds.birds?.6:1)*(paused?.5:1),dt,{volume:sfx,fadeIn:this.bedFade,fadeOut:this.bedFade});
    const water=streamProximity(session,atTitle);
    const waterGain=water*stream.gain*(session.localWeather==="chuva"?.55:1)*(paused?.5:1);
    this.water.update(water?stream.file:null,waterGain,dt,{volume:sfx});
    if (sfx!==this.effectVolume) {
      this.effectVolume=sfx;
      for (const pool of this.pools.values()) for (const voice of pool.voices) {
        if (voice.paused || voice.ended) continue;
        voice.volume=Math.min(1,sfx*this.effectGains.get(voice));
        if (!sfx) voice.pause();
      }
    }
    if (!sfx) return;
    if (!events.length) return;
    const heard=new Map();
    for (const event of events) {
      const name=typeof event==="string"?event:event?.sound;
      const spec=effectSounds[name];
      if (!spec) continue;
      const placed=typeof event==="object" && Number.isFinite(event.x) && Number.isFinite(event.y);
      const distance=placed?Math.hypot(event.x-session.player.x,event.y-session.player.y):0;
      const reach=distance<=near?1:Math.max(0,1-(distance-near)/(far-near));
      // Keep the loudest instance after distance attenuation, regardless of event order.
      const gain=reach*(event.volume??1);
      if (gain>(heard.get(name)??0)) heard.set(name,gain);
    }
    for (const [name,gain] of heard) {
      const spec=effectSounds[name];
      if (spec.gap && this.clock-(this.lastPlayed.get(name)??-Infinity)<spec.gap) continue;
      this.lastPlayed.set(name,this.clock);
      const voice=this.voiceFor(name,spec);
      const effectGain=spec.volume*gain;
      this.effectGains.set(voice,effectGain);
      voice.volume=Math.min(1,sfx*effectGain);
      if (spec.pitch) {
        voice.preservesPitch=false;
        voice.playbackRate=1+(this.random()*2-1)*spec.pitch;
      }
      voice.currentTime=0;
      this.play(voice);
    }
  }
  warm() {
    if (this.disposed) return;
    for (const [name,spec] of Object.entries(effectSounds)) {
      if (this.pools.has(name)) continue;
      const voice=this.createVoice(this.base+spec.file);
      try {voice.preload="auto";} catch { /* Optional on hosts without media loading. */ }
      this.pools.set(name,{voices:[voice],next:0});
    }
  }
  voiceFor(name,spec) {
    let pool=this.pools.get(name);
    if (!pool) {pool={voices:[],next:0};this.pools.set(name,pool);}
    const idle=pool.voices.find(v=>v.paused || v.ended);
    if (idle) return idle;
    if (pool.voices.length<(spec.voices??1)) {
      const voice=this.createVoice(this.base+spec.file);
      pool.voices.push(voice);
      return voice;
    }
    const voice=pool.voices[pool.next%pool.voices.length];
    pool.next++;
    return voice;
  }
  unlock() {
    this.music.unlock();
    this.ambience.unlock();
    this.water.unlock();
    this.drums.unlock();
  }
  stop({dispose=false}={}) {
    this.music.stop(dispose);
    this.ambience.stop(dispose);
    this.water.stop(dispose);
    this.drums.stop(dispose);
    for (const pool of this.pools.values()) for (const v of pool.voices) v.pause();
    if (dispose) {
      this.pools.clear();
      this.disposed=true;
    }
  }
}
