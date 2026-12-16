// Gera os efeitos sonoros e os ambientes do jogo por síntese, sem amostras externas.
// Determinístico: cada som usa a própria semente, então rodar de novo produz os mesmos bytes.
//   npm --prefix motor run audio:prepare
// Os sons gravados antes desta ferramenta (swing, arrow, guard, parry, hurt, chest) não são
// tocados aqui; os originais estão em docs/arte/originais/audio/.
import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const rate=22050;
const out=fileURLToPath(new URL("../assets/audio/",import.meta.url));

function random(seed) {
  let s=seed>>>0||1;
  return ()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296*2-1;};
}
const buffer=seconds=>new Float32Array(Math.ceil(seconds*rate));
const exp=(t,decay)=>Math.exp(-t/decay);
const env=(t,attack,decay)=>t<attack?t/attack:exp(t-attack,decay);

// One-pole filters and a state-variable band pass, enough for thumps, dust and wind.
function lowpass(cutoff) {
  let y=0;
  return (x,c=cutoff)=>{const a=1-Math.exp(-2*Math.PI*c/rate);y+=a*(x-y);return y;};
}
// Two poles roll off the hiss that a single pole leaves above the cutoff.
function lowpass2(cutoff) {
  const a=lowpass(cutoff),b=lowpass(cutoff);
  return (x,c)=>b(a(x,c),c);
}
function highpass(cutoff) {
  const low=lowpass(cutoff);
  return (x,c)=>x-low(x,c);
}
function bandpass(q=1.2) {
  let low=0,band=0;
  return (x,center)=>{
    const f=2*Math.sin(Math.PI*Math.min(center,rate/4)/rate);
    low+=f*band;const high=x-low-band/q;band+=f*high;
    return band;
  };
}

// Sine with a frequency curve, integrated so sweeps stay smooth.
function tone(out,{at=0,length,from,to=from,curve=.08,decay=.1,attack=.002,gain=1,shape="sine",vibrato=0,rate:vr=6}) {
  let phase=0;
  const start=Math.round(at*rate),end=Math.min(out.length,start+Math.round(length*rate));
  for (let i=start;i<end;i++) {
    const t=(i-start)/rate;
    const f=to+(from-to)*Math.exp(-t/curve)+vibrato*Math.sin(2*Math.PI*vr*t);
    phase+=2*Math.PI*f/rate;
    let v=Math.sin(phase);
    if (shape==="triangle") v=2/Math.PI*Math.asin(v);
    if (shape==="soft-square") v=Math.tanh(v*3);
    out[i]+=v*env(t,attack,decay)*gain;
  }
}
// A struck bell or coin: inharmonic partials that fade at different speeds.
function bell(out,{at=0,freq,length=.6,decay=.25,gain=1,partials=[[1,1,1],[2.76,.45,.5],[5.4,.25,.3]]}) {
  for (const [ratio,amp,dk] of partials)
    tone(out,{at,length,from:freq*ratio,decay:decay*dk,gain:gain*amp,attack:.001});
}
function noise(out,seed,{at=0,length,decay=.05,attack=.001,gain=1,filter,sweep}) {
  const rnd=random(seed);
  const start=Math.round(at*rate),end=Math.min(out.length,start+Math.round(length*rate));
  for (let i=start;i<end;i++) {
    const t=(i-start)/rate;
    const x=rnd();
    const v=filter?filter(x,sweep?sweep(t):undefined):x;
    out[i]+=v*env(t,attack,decay)*gain;
  }
}

function finish(samples,peak=.7,fade=Math.round(.003*rate)) {
  for (let i=0;i<fade;i++) samples[samples.length-1-i]*=i/fade;
  let max=0;
  for (const v of samples) max=Math.max(max,Math.abs(v));
  const k=max?peak/max:0;
  return samples.map(v=>v*k);
}
// Loops fade their tail into their head, so the seam is not heard when the audio repeats.
function loop(samples,overlap=.4) {
  const n=Math.round(overlap*rate),body=samples.slice(0,samples.length-n);
  for (let i=0;i<n;i++) {
    const k=i/n;
    body[i]=body[i]*k+samples[samples.length-n+i]*(1-k);
  }
  return body;
}

function wav(name,samples) {
  const data=Buffer.alloc(samples.length*2);
  samples.forEach((v,i)=>data.writeInt16LE(Math.round(Math.max(-1,Math.min(1,v))*32767),i*2));
  const head=Buffer.alloc(44);
  head.write("RIFF",0);head.writeUInt32LE(36+data.length,4);head.write("WAVE",8);
  head.write("fmt ",12);head.writeUInt32LE(16,16);head.writeUInt16LE(1,20);head.writeUInt16LE(1,22);
  head.writeUInt32LE(rate,24);head.writeUInt32LE(rate*2,28);head.writeUInt16LE(2,32);head.writeUInt16LE(16,34);
  head.write("data",36);head.writeUInt32LE(data.length,40);
  writeFileSync(out+name,Buffer.concat([head,data]));
  return name;
}

const sounds={
  // O ar passa perto do rosto e um harmônico marca a janela de contra-ataque.
  "evade.wav"() {
    const s=buffer(.42);
    noise(s,303,{length:.3,attack:.035,decay:.055,gain:.72,filter:bandpass(1.6),sweep:t=>420+2600*exp(t,.066)});
    tone(s,{at:.04,length:.38,from:570,to:1175,curve:.057,attack:.02,decay:.08,gain:.25});
    return finish(s,.72);
  },
  "stance-break.wav"() {
    const s=buffer(.53);
    for (const [i,at] of [0,.023,.067,.115].entries()) {
      noise(s,310+i,{at,length:.14,decay:.024,gain:.8-i*.13,filter:lowpass2(3200-i*450)});
      tone(s,{at,length:.35,from:810-i*155,to:310-i*67,curve:.018,decay:.06,gain:.55-i*.09});
    }
    return finish(s,.78);
  },
  "rune-mark.wav"() {
    const s=buffer(.75);
    for (const [i,freq] of [392,587.33,784].entries())
      bell(s,{at:i*.097,freq,length:.55,decay:.14,gain:.7-i*.1});
    return finish(s,.68);
  },
  "stone-wave.wav"() {
    const s=buffer(.84);
    tone(s,{length:.84,from:144,to:51,curve:.095,decay:.18,attack:.009});
    noise(s,330,{length:.84,attack:.025,decay:.14,gain:1.4,filter:lowpass2(),sweep:t=>350+1400*exp(t,.16)});
    for (let i=0;i<7;i++) noise(s,340+i,{at:.058+i*i*.011,length:.18,decay:.027,gain:.28/(1+i*.39),filter:highpass(1400)});
    return finish(s,.78);
  },
  // A blade or arrow landing on a body: low thump, short dust of noise and a click.
  "hit.wav"() {
    const s=buffer(.18);
    tone(s,{length:.18,from:170,to:58,curve:.03,decay:.07,gain:1});
    noise(s,11,{length:.12,decay:.035,gain:.55,filter:lowpass(1900)});
    noise(s,12,{length:.01,decay:.003,gain:.35,filter:highpass(3000)});
    return finish(s,.78);
  },
  "hit-heavy.wav"() {
    const s=buffer(.3);
    tone(s,{length:.3,from:130,to:42,curve:.05,decay:.13,gain:1});
    noise(s,21,{length:.2,decay:.07,gain:.6,filter:lowpass(1200)});
    noise(s,22,{length:.12,decay:.04,gain:.35,filter:bandpass(2),sweep:t=>700-t*2000});
    return finish(s,.82);
  },
  // The last blow: a thump that lets out a falling breath of dust.
  "kill.wav"() {
    const s=buffer(.5);
    tone(s,{length:.3,from:150,to:45,curve:.05,decay:.12,gain:.9});
    noise(s,31,{at:.02,length:.46,attack:.02,decay:.16,gain:.7,filter:lowpass(3000),sweep:t=>3000*Math.exp(-t*6)+250});
    return finish(s,.8);
  },
  // Shadows and runic creatures dissolve instead of falling.
  "vanish.wav"() {
    const s=buffer(.7);
    noise(s,41,{length:.7,attack:.05,decay:.22,gain:.8,filter:bandpass(3),sweep:t=>2400*Math.exp(-t*3)+300});
    tone(s,{length:.6,from:880,to:520,curve:.3,decay:.2,attack:.02,gain:.25,vibrato:18,rate:11});
    tone(s,{length:.6,from:1320,to:780,curve:.3,decay:.15,attack:.02,gain:.15,vibrato:24,rate:13});
    return finish(s,.7);
  },
  "dash.wav"() {
    const s=buffer(.24);
    noise(s,51,{length:.24,attack:.05,decay:.07,gain:1,filter:bandpass(1.5),sweep:t=>600+2600*Math.sin(Math.PI*Math.min(1,t/.22))});
    return finish(s,.55);
  },
  "step-earth.wav"() {
    const s=buffer(.08);
    noise(s,61,{length:.08,decay:.02,gain:1,filter:lowpass(650)});
    tone(s,{length:.05,from:110,to:70,curve:.02,decay:.015,gain:.35});
    return finish(s,.5);
  },
  "step-rug.wav"() {
    // O tecido amortece o calcanhar. A sola roça as fibras um pouco depois.
    const s=buffer(.12);
    noise(s,62,{length:.095,attack:.006,decay:.023,gain:.93,filter:lowpass2(390)});
    tone(s,{length:.095,attack:.007,from:123,to:74,curve:.017,decay:.018,gain:.17});
    noise(s,63,{at:.025,length:.095,attack:.013,decay:.022,gain:.18,filter:lowpass2(950)});
    return finish(s,.4);
  },
  "step-stone.wav"() {
    const s=buffer(.07);
    noise(s,71,{length:.03,decay:.008,gain:.7,filter:bandpass(2.5),sweep:()=>2300});
    noise(s,72,{length:.07,decay:.02,gain:.8,filter:lowpass(420)});
    return finish(s,.5);
  },
  "step-wood.wav"() {
    const s=buffer(.105);
    tone(s,{length:.075,from:166,to:106,curve:.02,decay:.022,gain:.67});
    tone(s,{length:.05,from:440,to:385,curve:.018,decay:.012,gain:.14});
    noise(s,73,{length:.05,attack:.002,decay:.013,gain:.44,filter:lowpass(1300)});
    return finish(s,.5);
  },
  "ui-move.wav"() {
    const s=buffer(.05);
    tone(s,{length:.05,from:1480,decay:.012,gain:1,shape:"triangle"});
    return finish(s,.35);
  },
  "ui-open.wav"() {
    const s=buffer(.2);
    tone(s,{length:.12,from:523,decay:.05,shape:"triangle"});
    tone(s,{at:.05,length:.15,from:784,decay:.06,shape:"triangle"});
    noise(s,81,{length:.08,attack:.01,decay:.03,gain:.15,filter:bandpass(1),sweep:t=>800+t*12000});
    return finish(s,.42);
  },
  "ui-close.wav"() {
    const s=buffer(.2);
    tone(s,{length:.12,from:784,decay:.05,shape:"triangle"});
    tone(s,{at:.05,length:.15,from:523,decay:.06,shape:"triangle"});
    return finish(s,.38);
  },
  "ui-confirm.wav"() {
    const s=buffer(.14);
    tone(s,{length:.1,from:988,decay:.03,shape:"triangle"});
    tone(s,{at:.03,length:.1,from:1318,decay:.04,shape:"triangle",gain:.8});
    return finish(s,.42);
  },
  "ui-deny.wav"() {
    const s=buffer(.18);
    tone(s,{length:.07,from:196,decay:.03,shape:"soft-square",gain:1});
    tone(s,{at:.08,length:.09,from:165,decay:.04,shape:"soft-square",gain:1});
    const low=lowpass(1400);
    for (let i=0;i<s.length;i++) s[i]=low(s[i]);
    return finish(s,.4);
  },
  "coins.wav"() {
    const s=buffer(.42);
    bell(s,{freq:1760,decay:.12,gain:.8});
    bell(s,{at:.06,freq:2093,decay:.14,gain:.7});
    bell(s,{at:.13,freq:1976,decay:.18,gain:.5});
    return finish(s,.5);
  },
  "pickup.wav"() {
    const s=buffer(.2);
    tone(s,{length:.2,from:620,to:990,curve:.05,decay:.07,shape:"triangle"});
    noise(s,91,{length:.04,decay:.01,gain:.2,filter:highpass(2500)});
    return finish(s,.45);
  },
  "drink.wav"() {
    const s=buffer(.42);
    for (const [i,at] of [0,.12,.25].entries())
      tone(s,{at,length:.1,from:260+i*30,to:620+i*40,curve:.03,decay:.04,attack:.01,gain:1});
    for (let i=0;i<s.length;i++) {const t=i/rate;s[i]*=Math.min(1,t*40);}
    const low=lowpass(1800);
    for (let i=0;i<s.length;i++) s[i]=low(s[i]);
    return finish(s,.5);
  },
  "levelup.wav"() {
    const s=buffer(1.2);
    for (const [i,f] of [523.25,659.25,783.99,1046.5].entries())
      bell(s,{at:i*.09,freq:f,length:1.2-i*.09,decay:.45,gain:.6,partials:[[1,1,1],[2,.35,.6],[3,.18,.4]]});
    noise(s,101,{at:.3,length:.9,attack:.2,decay:.3,gain:.12,filter:highpass(5000)});
    return finish(s,.6);
  },
  "quest.wav"() {
    const s=buffer(.9);
    bell(s,{freq:783.99,length:.9,decay:.35,gain:.8,partials:[[1,1,1],[2,.4,.6],[3.01,.2,.4]]});
    bell(s,{at:.14,freq:1174.66,length:.75,decay:.4,gain:.8,partials:[[1,1,1],[2,.4,.6],[3.01,.2,.4]]});
    return finish(s,.55);
  },
  // Spells (pulse, rupture, ward): a shimmering chord that rises with a breath of air.
  "spell.wav"() {
    const s=buffer(.4);
    for (const [i,f] of [440,554.37,659.25].entries())
      tone(s,{at:i*.015,length:.38,from:f*.8,to:f,curve:.05,decay:.14,attack:.01,gain:.4,vibrato:f*.012,rate:16});
    noise(s,111,{length:.35,attack:.05,decay:.1,gain:.35,filter:bandpass(2),sweep:t=>900+t*7000});
    return finish(s,.55);
  },
  // Big foes gather themselves: a low swell that warns before the blow.
  "telegraph.wav"() {
    const s=buffer(.5);
    tone(s,{length:.5,from:48,to:62,curve:.3,attack:.22,decay:.12,gain:1,shape:"soft-square"});
    noise(s,121,{length:.5,attack:.25,decay:.1,gain:.5,filter:lowpass(260)});
    const low=lowpass(700);
    for (let i=0;i<s.length;i++) s[i]=low(s[i]);
    return finish(s,.7);
  },
  "orb.wav"() {
    const s=buffer(.3);
    tone(s,{length:.3,from:620,to:300,curve:.12,decay:.11,attack:.01,gain:.8,vibrato:40,rate:22});
    noise(s,131,{length:.2,attack:.02,decay:.06,gain:.25,filter:bandpass(3),sweep:()=>1500});
    return finish(s,.45);
  },
  // Ambient beds, looped by the host while the scene fits them.
  "amb-rain.wav"() {
    const s=buffer(6.4),rnd=random(141),hiss=bandpass(.7),body=lowpass(900);
    for (let i=0;i<s.length;i++) {const x=rnd();s[i]=hiss(x,2600)*.55+body(x)*.5;}
    const drops=random(142);
    for (let k=0;k<180;k++) {
      const at=(drops()+1)/2*6.2,f=1800+((drops()+1)/2)*2600;
      tone(s,{at,length:.03,from:f,to:f*.6,curve:.01,decay:.006,gain:.18+(drops()+1)*.06});
    }
    return finish(loop(s),.45);
  },
  "amb-night.wav"() {
    const s=buffer(6.4),rnd=random(151),wind=lowpass2(260);
    for (let i=0;i<s.length;i++) s[i]=wind(rnd())*1.4*(0.6+.4*Math.sin(2*Math.PI*i/rate/6));
    // Crickets: short trains of chirps at about 4.4 kHz, two singers out of step.
    for (const [singer,f,period,offset] of [[0,4400,.9,.1],[1,4100,1.3,.55]])
      for (let at=offset;at<6;at+=period+(singer?.05:0))
        for (let n=0;n<3;n++) tone(s,{at:at+n*.045,length:.035,from:f,decay:.012,attack:.004,gain:.12});
    return finish(loop(s),.32);
  },
  "amb-birds.wav"() {
    const s=buffer(8.4),rnd=random(161),air=lowpass2(300);
    for (let i=0;i<s.length;i++) s[i]=air(rnd())*.9;
    const r=random(162);
    for (let k=0;k<11;k++) {
      const at=(r()+1)/2*7.4,base=2300+((r()+1)/2)*1500,notes=2+Math.floor((r()+1)*1.5);
      for (let n=0;n<notes;n++)
        tone(s,{at:at+n*.09,length:.08,from:base*(1+.25*(n%2)),to:base*(n%2?1.05:1.3),curve:.03,decay:.03,attack:.006,gain:.16});
    }
    return finish(loop(s),.3);
  },
  "amb-stream.wav"() {
    const s=buffer(4.8),rnd=random(163),body=lowpass2(850),ripple=bandpass(1.4);
    for (let i=0;i<s.length;i++) {
      const t=i/rate,x=rnd();
      const current=.76+.14*Math.sin(2*Math.PI*t/1.9)+.1*Math.sin(2*Math.PI*t/.67);
      s[i]=(body(x)*1.4+ripple(x,1450+Math.sin(t*3)*260)*.45)*current;
    }
    return finish(loop(s,.55),.47);
  },
  "amb-crypt.wav"() {
    const s=buffer(8.4),rnd=random(171),draft=lowpass2(140);
    for (let i=0;i<s.length;i++) {
      const t=i/rate;
      s[i]=draft(rnd())*2.2*(0.7+.3*Math.sin(2*Math.PI*t/8.4))+Math.sin(2*Math.PI*55*t)*.04;
    }
    const r=random(172);
    for (let k=0;k<9;k++) {
      const at=(r()+1)/2*8,f=900+((r()+1)/2)*900;
      tone(s,{at,length:.25,from:f*1.6,to:f,curve:.012,decay:.05,gain:.35});
      tone(s,{at:at+.18,length:.2,from:f*1.4,to:f*.9,curve:.012,decay:.04,gain:.12});
    }
    return finish(loop(s),.42);
  },
  // War drums under the regional music while a fight is on (about 96 beats per minute).
  "combat-drums.wav"() {
    const beat=60/96,s=buffer(beat*32+.4);
    const pattern=[[0,1],[1,.45],[1.5,.5],[2,.85],[3,.45],[3.5,.6],[4,1],[5,.45],[5.5,.5],[6,.9],[6.5,.5],[7,.55],[7.5,.65]];
    // Oito compassos. O segundo par responde com golpes abafados, o último
    // abre espaço antes da virada. A cauda atravessa o início do próximo ciclo.
    for (let pair=0;pair<4;pair++) pattern.forEach(([b,v],i)=>{
      if (pair===1 && b%1 || pair===3 && b>=4 && b<6) return;
      if (pair===2 && b%1) v*=.65;
      if (pair===3 && b>=6) v=.32+.36*(b-6);
      b+=8*pair;
      const low=b%2===0;
      // Soft attack: a drum skin, not a click.
      tone(s,{at:b*beat,length:.5,from:low?120:180,to:low?52:88,curve:.04,decay:low?.22:.12,attack:.006,gain:v});
      noise(s,181+i+pair*16,{at:b*beat,length:.12,decay:.03,gain:v*.35,filter:lowpass2(low?600:1200)});
    });
    for (const b of [11.75,15.25,20.75,21.75,23.25,30.75,31.25])
      tone(s,{at:b*beat,length:.28,from:211,to:114,curve:.037,decay:.085,attack:.005,gain:.26});
    // Preserve a batida forte no primeiro tempo. Some a cauda da virada
    // ao início e mantenha as amostras contíguas na fronteira do ciclo.
    const cycle=Math.round(beat*32*rate);
    for (let i=cycle;i<s.length;i++) s[i-cycle]+=s[i];
    return finish(s.subarray(0,cycle),.6,0);
  }
};

mkdirSync(out,{recursive:true});
for (const [name,make] of Object.entries(sounds)) wav(name,make());
console.log(`${Object.keys(sounds).length} sons gerados em motor/assets/audio/`);
