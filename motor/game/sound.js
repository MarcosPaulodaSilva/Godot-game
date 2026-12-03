const effectFile={attack:"swing.wav",bow:"arrow.wav",guard:"guard.wav",parry:"parry.wav",hurt:"hurt.wav",treasure:"chest.wav"};
const musicFile={village:"village.ogg",city:"city.ogg",hall:"castle.ogg",archives:"castle.ogg",crypt:"crypt.ogg",guardian:"guardian.ogg"};

// Audio instances are supplied by the host. Node fixtures use silent in-memory voices.
export class GameSound {
  constructor(createVoice,base="assets/audio/") {
    this.createVoice=createVoice;
    this.base=base;
    this.track=null;
    this.music=null;
    this.effects=new Map();
  }
  play(voice) {
    try {voice.play()?.catch(()=>{});} catch { /* A host may require a user gesture. */ }
  }
  apply(session,prefs,events=[]) {
    const battle=session.zone==="crypt" && session.player.y< -120 && session.enemies.some(e=>e.kind==="guardian"&&e.hp>0);
    const track=musicFile[battle?"guardian":session.zone];
    if (track!==this.track) {
      this.music?.pause();
      this.track=track;
      this.music=track?this.createVoice(this.base+track):null;
      if (this.music) this.music.loop=true;
    }
    if (this.music) {
      this.music.volume=prefs.master*.65;
      if (this.music.paused && prefs.master>0) this.play(this.music);
    }
    for (const event of new Set(events)) {
      if (!Object.hasOwn(effectFile,event) || prefs.master*prefs.sfx===0) continue;
      let voice=this.effects.get(event);
      if (!voice) {voice=this.createVoice(this.base+effectFile[event]);this.effects.set(event,voice);}
      voice.volume=prefs.master*prefs.sfx*.7;
      voice.currentTime=0;
      this.play(voice);
    }
  }
  stop() {
    this.music?.pause();
    for (const v of this.effects.values()) v.pause();
  }
}
