// The opening film (0.10.112): an animation drawn from scratch before the title. Nothing is
// taken from the map paintings; every shot is built here, pixel by pixel, on a 320 × 180 grid
// scaled to the screen, in the palette of docs/arte/GUIA-DE-ESTILO.md:
//   1. night over the mountains, with stars, the moon, drifting mist and a flight of birds;
//   2. the Morigan castle at dusk, banners in the wind, torches and lit windows;
//   3. an old ruin in the woods, its violet rune breathing and motes rising;
//   4. the road at night: a cloaked traveller with a lantern, eyes in the trees, the lights
//      of Grünwald ahead;
//   5. dawn over Grünwald's roofs, chimney smoke, and the title forming letter by letter.
// Every moving part is a function of time (no state), so a frame can be drawn at any moment
// and the tests can check it. Any key, click or gamepad button skips it (menus.js), and Opções
// turns it off ("Abertura ao abrir o jogo"). The words come only from the canon (docs/world/).

const W=320, H=180;
const serif="Georgia, 'Times New Roman', serif";
// Black between two shots: a quick dip that reads as a cut.
const dip=.45, lead=.5;
// Share of the screen height under the top and the bottom bar (the picture shows y 14 to 144).
const barTop=.075, barLow=.2;

export const prologueShots=[
  {id:"mountains",length:7.5,lines:["Três reinos dividem estas terras: Vadronia, Migriard e Vitehria.",
    "Nenhum governa os outros, e as estradas ligam os três."]},
  {id:"castle",length:8,lines:["Em Vadronia, o rei Heinrich Morigan morreu há dois anos.",
    "Beatrice governa como regente, e a Coroa ainda espera um herdeiro."]},
  {id:"ruin",length:7.5,lines:["Ruínas mais antigas que os reinos guardam um passado",
    "que ninguém em Vadronia consegue compreender."]},
  {id:"road",length:9,lines:["Quando a noite cai, a estrada fica perigosa,",
    "e a luz das casas é o único abrigo."]},
  {id:"dawn",length:10,lines:["Grünwald vive da estrada e do trabalho de cada morador.",
    "Ninguém ali conhece o seu nome. Ainda."],title:true}
];
const starts=[];
{let t=lead;for (const shot of prologueShots) {starts.push(t);t+=shot.length;}}
export const prologueLength=lead+prologueShots.reduce((sum,shot)=>sum+shot.length,0);

const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
const ease=t=>t*t*(3-2*t);
// A small seeded generator, so the hills and the trees are the same on every run.
function random(seed) {
  let a=seed>>>0;
  return ()=>{a=(a+0x6d2b79f5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};
}
// Repeatable noise for an integer.
const hash=i=>{let x=Math.imul(i|0,0x27d4eb2d)^0x9e3779b9;x=Math.imul(x^x>>>15,0x85ebca6b);return ((x^x>>>13)>>>0)/4294967296;};

/**
 * Where the film is at `time`: the current shot, its progress, how legible its words are,
 * and the black of the cuts. Pure, for the tests and the drawing.
 */
export function prologueFrame(time) {
  const t=clamp(time,0,prologueLength);
  let index=prologueShots.length-1;
  for (let i=0;i<prologueShots.length;i++) if (t<starts[i]+prologueShots[i].length) {index=i;break;}
  const shot=prologueShots[index],local=Math.max(0,t-starts[index]);
  const last=index===prologueShots.length-1;
  // Each shot opens and closes through black; the last one closes more slowly into the title.
  const out=last?1.1:dip;
  const black=t<lead?1:Math.max(1-clamp(local/dip),clamp((local-(shot.length-out))/out));
  // The words of the last shot leave before the title forms.
  const textEnd=last?shot.length*.46:shot.length-dip-.5;
  const text=clamp((local-.7)/.8)*clamp((textEnd-local)/.6);
  return {time:t,index,shot,local,progress:local/shot.length,text,black:clamp(black),done:time>=prologueLength};
}

// --- Pixel drawing on the 320 × 180 grid --------------------------------------------------

function grid(ctx,width,height) {
  const s=Math.min(width/W,height/H),ox=(width-W*s)/2,oy=(height-H*s)/2;
  const px=(x,y,w=1,h=1)=>{
    const x0=Math.round(ox+x*s),y0=Math.round(oy+y*s);
    ctx.fillRect(x0,y0,Math.round(ox+(x+w)*s)-x0,Math.round(oy+(y+h)*s)-y0);
  };
  const color=c=>{ctx.fillStyle=c;};
  return {px,color,s,ox,oy};
}

// Sky in flat bands with a checkered row between two bands, as a pixel artist would dither it.
function sky(g,keys,top=0,bottom=H) {
  const bands=blend(keys,Math.max(keys.length,Math.round((bottom-top)/6)));
  const step=(bottom-top)/bands.length;
  bands.forEach((c,i)=>{g.color(c);g.px(0,Math.round(top+i*step),W,Math.ceil(step)+1);});
  for (let i=1;i<bands.length;i++) {
    const y=Math.round(top+i*step);
    g.color(bands[i-1]);
    for (let x=i%2;x<W;x+=2) g.px(x,y);
  }
}

// Key colours spread over `count` flat bands (linear mix in RGB).
function blend(keys,count) {
  const rgb=keys.map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)));
  return Array.from({length:count},(_,i)=>{
    const f=i/(count-1)*(keys.length-1),a=Math.floor(f),b=Math.min(keys.length-1,a+1),k=f-a;
    return "#"+rgb[a].map((v,j)=>Math.round(v+(rgb[b][j]-v)*k).toString(16).padStart(2,"0")).join("");
  });
}

function stars(g,time,count,seed,limit) {
  const r=random(seed);
  for (let i=0;i<count;i++) {
    const x=Math.floor(r()*W),y=Math.floor(r()*limit),phase=r()*6.28,bright=r();
    const tw=.5+.5*Math.sin(time*(1.3+bright*2)+phase);
    if (tw<.25) continue;
    g.color(bright>.85?`rgba(255,240,205,${tw.toFixed(2)})`:`rgba(200,210,215,${(tw*.7).toFixed(2)})`);
    g.px(x,y);
    if (bright>.93 && tw>.8) {g.px(x-1,y);g.px(x+1,y);g.px(x,y-1);g.px(x,y+1);}
  }
}

function disc(g,cx,cy,r,color) {
  g.color(color);
  for (let y=-r;y<=r;y++) {const w=Math.round(Math.sqrt(r*r-y*y));g.px(cx-w,cy+y,w*2+1,1);}
}
// A halo in three stepped rings, not a smooth gradient.
function glow(g,cx,cy,r,rgb,alpha) {
  for (let k=3;k>=1;k--) disc(g,Math.round(cx),Math.round(cy),Math.round(r*k/3),`rgba(${rgb},${(alpha/3).toFixed(3)})`);
}

// A ridge line that wraps every `length` columns: a sum of slow waves and some grain.
function ridge(seed,length,base,amp,grain) {
  const r=random(seed),waves=[1,2,3,5,8].map(f=>({f,a:r()/f**.7,p:r()*6.28}));
  const sum=waves.reduce((s,w)=>s+w.a,0);
  return Array.from({length},(_,x)=>{
    const v=waves.reduce((s,w)=>s+w.a*Math.sin(x/length*6.283*w.f+w.p),0)/sum;
    return Math.round(base-amp*v+(r()-.5)*grain);
  });
}
const ridges={
  far:ridge(11,960,92,34,1.5),mid:ridge(23,960,112,24,2),near:ridge(37,960,134,14,2.5),
  forestBack:ridge(41,960,118,8,1),hill:ridge(53,960,128,10,1)
};
function mountains(g,line,offset,fill,rim,snow) {
  for (let x=0;x<W;x++) {
    const i=((Math.floor(x+offset)%line.length)+line.length)%line.length;
    const h=line[i],prev=line[(i+line.length-1)%line.length];
    g.color(fill);g.px(x,h,1,H-h);
    // Moonlight catches the slopes that face the left.
    if (rim && h<prev) {g.color(rim);g.px(x,h,1,Math.min(3,prev-h+1));}
    if (snow && h<snow) {g.color("rgba(214,218,210,.5)");g.px(x,h,1,Math.max(1,Math.round((snow-h)*.35)));}
  }
}

function pine(g,x,base,height,fill,light) {
  const tiers=Math.max(2,Math.round(height/7)),tier=Math.ceil(height/tiers);
  for (let y=0;y<height;y++) {
    const w=Math.max(0,Math.round(y*.3*(.5+.5*((y%tier)/tier))));
    g.color(fill);g.px(Math.round(x-w),base-height+y,w*2+1,1);
    if (light && w>1) {g.color(light);g.px(Math.round(x-w),base-height+y,1,1);}
  }
  g.color("#20180f");g.px(Math.round(x),base,1,2);
}
function forest(g,seed,count,offset,spread,base,minH,maxH,fill,light) {
  const r=random(seed);
  for (let i=0;i<count;i++) {
    const wx=r()*spread,h=minH+r()*(maxH-minH),b=base+Math.round(r()*4);
    const x=((wx-offset)%spread+spread)%spread-20;
    if (x<-20 || x>W+20) continue;
    pine(g,x,b,Math.round(h),fill,light);
  }
}

function mist(g,time,y,alpha,speed,seed) {
  const r=random(seed);
  for (let i=0;i<7;i++) {
    const len=40+r()*70,base=r()*W*1.6,row=y+Math.round(r()*10),drift=(base+time*speed*(.6+r()*.6))%(W+len*2)-len;
    g.color(`rgba(170,180,175,${(alpha*(.5+.5*r())).toFixed(3)})`);
    g.px(Math.round(drift),row,Math.round(len),2);
    g.px(Math.round(drift+len*.2),row-1,Math.round(len*.6),1);
  }
}

function bird(g,x,y,up,color) {
  g.color(color);g.px(Math.round(x),Math.round(y));
  g.px(Math.round(x)-2,Math.round(y)+(up?-1:1),2,1);g.px(Math.round(x)+1,Math.round(y)+(up?-1:1),2,1);
}

// --- Shots -------------------------------------------------------------------------------

function drawMountains(g,time,p) {
  const cam=ease(p)*90;
  sky(g,["#0b1116","#0f161c","#131c23","#18232b","#1d2a32","#24323a","#2e3c42"],0,120);
  stars(g,time,120,7,100);
  // The moon low on the right, with its halo.
  const mx=Math.round(250-cam*.05);
  glow(g,mx,38,26,"225,220,190",.16);
  disc(g,mx,38,9,"#e6dcc0");
  g.color("#cfc3a4");g.px(mx-4,35,3,2);g.px(mx+2,41,2,2);g.px(mx+3,33,1,1);
  mountains(g,ridges.far,cam*.25,"#26343c","#3c4c52",78);
  mist(g,time,96,.08,3,5);
  mountains(g,ridges.mid,cam*.5,"#1c2827","#2c3a36");
  mist(g,time,118,.1,5,9);
  mountains(g,ridges.near,cam,"#141c18","#22302a");
  forest(g,13,46,cam*1.4,560,142,10,22,"#0f1612","#1c2822");
  // Birds cross the moon in a loose V, wings beating.
  for (let i=0;i<6;i++) {
    const bx=-30+(time-1.5)*26+i*7-(i%2)*3,by=58+Math.abs(i-2.5)*3+Math.sin(time*2+i)*1.5;
    if (bx>-5 && bx<W+5) bird(g,bx,by,Math.sin(time*11+i*1.3)>0,"#0b1013");
  }
}

function drawCastle(g,time,p) {
  const rise=ease(p)*10;
  // Dusk: warm low sky under the night.
  sky(g,["#17202a","#1d2731","#273038","#3a3a3c","#544838","#6c4e36","#8a5f3a","#a8703f"],0,124);
  stars(g,time,40,19,50);
  glow(g,160,116,70,"232,170,96",.18);
  mountains(g,ridges.far,40,"#2f3236","#43454a");
  mountains(g,ridges.hill,10+p*8,"#1d221e","#2a312a");
  const base=Math.round(140-rise),cx=160;
  // The hill under the castle.
  for (let y=0;y<40;y++) {const w=60+y*3;g.color(y<2?"#2f3a30":"#1a201b");g.px(cx-w,base+y,w*2,1);}
  const stone="#5c5048",light="#7a6a58",dark="#3b342f",roof="#3d2f2a",roofLight="#5a4232";
  const wall=(x,y,w,h)=>{
    g.color(stone);g.px(x,y,w,h);g.color(light);g.px(x,y,1,h);g.color(dark);g.px(x+w-1,y,1,h);
    // Courses of stone.
    g.color("rgba(40,34,30,.35)");for (let r=y+4;r<y+h;r+=4) g.px(x+1,r,w-2,1);
  };
  const battlements=(x,y,w)=>{g.color(stone);for (let i=0;i<w;i+=4) g.px(x+i,y-3,2,3);};
  const cone=(x,y,w,h)=>{for (let i=0;i<h;i++){const half=Math.round((i/h)*w/2);g.color(roof);g.px(x-half,y-h+i,half*2+1,1);g.color(roofLight);g.px(x-half,y-h+i,1,1);}};
  // Curtain wall, two towers, the keep.
  wall(cx-58,base-26,116,26);battlements(cx-58,base-26,116);
  wall(cx-70,base-48,18,48);cone(cx-61,base-48,22,20);
  wall(cx+52,base-48,18,48);cone(cx+61,base-48,22,20);
  wall(cx-24,base-62,48,36);battlements(cx-24,base-62,48);
  wall(cx-8,base-84,16,24);cone(cx,base-84,20,22);
  // Gate with a warm light inside.
  g.color("#20180f");g.px(cx-6,base-14,12,14);g.px(cx-5,base-16,10,2);
  g.color("rgba(240,170,80,.35)");g.px(cx-5,base-10,10,10);
  // Lit windows, each flickering on its own.
  const windows=[[cx-65,base-38],[cx-60,base-30],[cx+57,base-38],[cx+62,base-30],[cx-16,base-52],[cx-4,base-52],[cx+8,base-52],[cx-16,base-40],[cx+8,base-40],[cx-2,base-74],[cx-40,base-18],[cx+34,base-18]];
  windows.forEach(([x,y],i)=>{
    const f=.75+.25*Math.sin(time*(3+hash(i)*4)+i);
    g.color(`rgba(255,${190+Math.round(30*f)},110,${f.toFixed(2)})`);g.px(x,y,2,3);
    g.color(`rgba(255,200,120,${(.12*f).toFixed(3)})`);g.px(x-2,y-2,6,7);
  });
  // Banners on the towers and the keep: Morigan blue with a gold band, rippling in the wind.
  const banner=(x,y,len)=>{
    g.color("#2a2620");g.px(x,y-10,1,12);
    for (let i=0;i<len;i++) {
      const wave=Math.round(Math.sin(time*5-i*.7)*1.3*(i/len));
      g.color(i===Math.floor(len*.55)?"#d9b062":"#2d4f7a");g.px(x+1+i,y-9+wave,1,5);
      g.color("#203a5c");g.px(x+1+i,y-5+wave,1,1);
    }
  };
  banner(cx-61,base-68,9);banner(cx+61,base-68,9);banner(cx,base-106,12);
  // Torches by the gate: a flame of three tones and its halo.
  for (const tx of [cx-12,cx+11]) {
    const f=hash(Math.floor(time*12)+tx);
    glow(g,tx,base-20,10+f*2,"255,170,80",.32);
    g.color("#3a2a1c");g.px(tx,base-18,1,4);
    g.color("#e8823a");g.px(tx-1,base-21,3,3);
    g.color("#ffd27a");g.px(tx,base-22-Math.round(f*2),1,2+Math.round(f));
  }
  // Embers rising from the torches.
  for (let i=0;i<14;i++) {
    const life=(time*.6+hash(i*7))%1,tx=i%2?cx+11:cx-12;
    const x=tx+Math.sin(life*8+i)*3,y=base-22-life*26;
    g.color(`rgba(255,${180-Math.round(life*80)},90,${(1-life).toFixed(2)})`);g.px(Math.round(x),Math.round(y));
  }
  // Guards walking the wall, small dark figures with a spear.
  for (let i=0;i<2;i++) {
    const gx=cx-50+((time*4+i*50)%100),gy=base-29;
    g.color("#15110e");g.px(Math.round(gx),gy-5,2,5);g.px(Math.round(gx),gy-7,2,2);
    g.color("#2a2218");g.px(Math.round(gx)+2,gy-10,1,8);
  }
  mist(g,time,base+6,.12,6,31);
  forest(g,61,30,p*30,520,160,14,26,"#0d130f","#18211a");
}

function drawRuin(g,time,p) {
  const cam=ease(p)*26;
  sky(g,["#0b0f14","#0e1319","#11171d","#151b21","#191f25"],0,110);
  stars(g,time,70,29,80);
  mountains(g,ridges.forestBack,cam*.4,"#121915","#1b241e");
  forest(g,71,40,cam*.6,620,114,22,40,"#101712","#19231b");
  const pulse=.55+.45*Math.sin(time*1.8);
  // Ground with grass tufts.
  g.color("#151c16");g.px(0,116,W,64);
  const r=random(83);
  for (let i=0;i<70;i++) {const x=Math.round(((r()*W*1.3-cam*1.1)%W+W)%W),y=118+Math.round(r()*40);g.color(r()>.5?"#24301f":"#1d2719");g.px(x,y,1,2);}
  const cx=Math.round(166-cam),base=126;
  const stone="#4c4b4f",light="#6a676a",dark="#2f2e33",moss="#3e4a2c";
  // Broken arch: two pillars, the lintel half fallen, blocks on the ground.
  const block=(x,y,w,h)=>{g.color(stone);g.px(x,y,w,h);g.color(light);g.px(x,y,w,1);g.px(x,y,1,h);g.color(dark);g.px(x+w-1,y+1,1,h-1);};
  for (let i=0;i<6;i++) block(cx-30,base-8-i*8,12,8);
  for (let i=0;i<4;i++) block(cx+18,base-8-i*8,12,8);
  block(cx-30,base-56,40,7);block(cx+2,base-50,10,6);
  block(cx+34,base-6,10,6);block(cx-46,base-5,9,5);block(cx+44,base-4,6,4);
  g.color(moss);g.px(cx-30,base-49,5,2);g.px(cx-19,base-30,1,6);g.px(cx+18,base-28,2,2);g.px(cx-28,base-56,8,1);
  // The rune at the heart of the arch, breathing, and its light on the stones.
  glow(g,cx-6,base-26,30,"150,100,220",.22+.18*pulse);
  g.color(`rgba(200,160,255,${(.6+.4*pulse).toFixed(2)})`);
  const rune=[[-1,-6],[-2,-5],[-3,-4],[1,-6],[2,-5],[3,-4],[-1,2],[-2,3],[-3,4],[1,2],[2,3],[3,4],[-4,-1],[-5,-1],[4,-1],[5,-1]];
  g.px(cx-6,base-35,1,16);
  for (const [dx,dy] of rune) g.px(cx-6+dx,base-26+dy);
  g.color(`rgba(255,240,255,${(.4*pulse).toFixed(2)})`);g.px(cx-6,base-30,1,8);
  // Motes of violet light drifting up out of the stone.
  for (let i=0;i<26;i++) {
    const life=(time*.22+hash(i*13))%1,sx=cx-6+(hash(i*5)-.5)*40+Math.sin(life*6+i)*4;
    const y=base-4-life*80;
    g.color(`rgba(${190+Math.round(hash(i)*60)},150,255,${((1-life)*.9).toFixed(2)})`);g.px(Math.round(sx),Math.round(y));
  }
  mist(g,time,base-6,.1,4,47);mist(g,time,base+10,.14,7,53);
  // Dark trunks in front slide faster than the ruin.
  const r2=random(97),span=W*1.8;
  for (let i=0;i<5;i++) {
    const x=Math.round(((r2()*span-cam*2.2)%span+span)%span-W*.4),w=6+Math.round(r2()*6);
    g.color("#080b09");g.px(x,0,w,H);g.color("#121812");g.px(x,0,1,H);
  }
}

// The traveller, seen from the side and drawn at `k` screen-grid pixels per pixel: hood and
// cloak, a staff, legs in a four-step walk, a lantern swinging ahead.
function traveller(g,x,y,time,k=2) {
  const P=(dx,dy,w=1,h=1)=>g.px(x+dx*k,y+dy*k,w*k,h*k);
  const phase=time*6.4,frame=Math.floor((phase/Math.PI*2)%4+4)%4;
  const bob=frame%2?0:-1;
  const cloak="#241c18",shade="#16110f",edge="#3a2c24";
  // The lantern's halo goes under the body, so the walker stays a dark shape against it.
  const lx=x+(4+Math.round(Math.sin(phase)*.6))*k,ly=y+(-9+bob)*k;
  glow(g,lx,ly,24,"255,190,110",.22);
  // Legs, apart and together in turn, with boots.
  const stride=[[-2,2],[0,0],[2,-2],[0,0]][frame];
  g.color("#120d0b");P(-1+stride[0],-5,2,5);P(1+stride[1],-5,2,5);
  g.color("#2a1d14");P(-1+stride[0],-1,3,1);P(1+stride[1],-1,3,1);
  // Cloak, wider at the hem, the back edge trailing in the wind.
  for (let i=0;i<9;i++) {const w=2+Math.round(i*.45);g.color(i>6?shade:cloak);P(-w,-14+i+bob,w*2+1,1);}
  const flap=Math.round(Math.sin(time*3.2)*1.2);
  g.color(edge);P(-4-Math.max(0,flap),-8+bob,1,3);P(-3,-13+bob,1,7);
  // Arm and hood, a glint of face under it.
  g.color(shade);P(1,-12+bob,2,4);
  g.color(cloak);P(-1,-18+bob,4,4);P(0,-19+bob,3,1);P(-2,-17+bob,1,3);
  g.color("#8a6a52");P(2,-16+bob,1,1);
  // Lantern light catches the front edge of the cloak.
  g.color("#6a4a30");P(2,-11+bob,1,6);P(3,-6+bob,1,2);
  // Staff over the shoulder.
  g.color("#4a3624");P(-3,-21+bob,1,17);
  // Lantern held ahead, its light swinging.
  g.color("#2a2018");g.px(lx-k,ly-2*k,3*k,k);
  g.color("#ffcf7a");g.px(lx-k,ly-k,3*k,2*k);g.color("#fff0c0");g.px(lx,ly-k,k,k);
}

function drawRoad(g,time,p) {
  const travel=time*16,k=ease(p);
  // From deep night towards the first grey of morning at the end of the shot.
  sky(g,["#0a0f14","#0e141a","#131a21","#1a2229",k>.6?"#2e3135":"#20282d"],0,112);
  stars(g,time,90,41,90);
  mountains(g,ridges.far,travel*.06,"#1a2329","#28343a");
  mountains(g,ridges.mid,travel*.14,"#121a17","#1c2622");
  // Grünwald's lights down the valley, brighter as the road nears it.
  const near=.4+k*.6;
  for (let i=0;i<9;i++) {
    const vx=Math.round(250+i*7-k*30),vy=98+(i*5%4);
    const f=.6+.4*Math.sin(time*2.4+i*2);
    g.color(`rgba(255,180,90,${(.14*f*near).toFixed(3)})`);g.px(vx-2,vy-2,5,5);
    g.color(`rgba(255,196,110,${(f*near).toFixed(2)})`);g.px(vx,vy);
  }
  forest(g,103,54,travel*.4,700,114,14,32,"#0d140f","#172019");
  // Eyes in the trees: a pair opens, looks, blinks and closes.
  for (let i=0;i<3;i++) {
    const cycle=(time*.35+i*.33)%1,open=cycle>.2 && cycle<.55 && !(cycle>.37 && cycle<.4);
    if (!open) continue;
    const ex=Math.round(((40+i*90-travel*.4)%320+320)%320),ey=104+i*3;
    g.color("rgba(240,210,120,.85)");g.px(ex,ey);g.px(ex+3,ey);
  }
  // Ground and the road running across it, pebbles sliding under the walker.
  g.color("#131a14");g.px(0,114,W,66);
  g.color("#1b2418");g.px(0,114,W,2);
  g.color("#3a3426");g.px(0,124,W,12);
  g.color("#4a4230");g.px(0,124,W,1);
  g.color("#2c271d");g.px(0,135,W,1);
  for (let i=0;i<40;i++) {
    const x=Math.round(((hash(i*7)*W*1.5-travel)%(W*1.5)+W*1.5)%(W*1.5)-W*.25),y=125+Math.round(hash(i*11)*9);
    g.color(hash(i)>.5?"#4f4632":"#2f2a1f");g.px(x,y,hash(i*3)>.6?2:1,1);
  }
  // The lantern lights the road around the traveller.
  g.color("rgba(255,190,110,.08)");g.px(150,124,40,12);
  traveller(g,160,134,time,2);
  // Fireflies.
  for (let i=0;i<18;i++) {
    const life=(time*.15+hash(i*17))%1,x=((hash(i*3)*W*1.4-travel*.7)%W+W)%W,y=118-hash(i*9)*24+Math.sin(time*2+i)*4;
    const a=Math.max(0,Math.sin(life*Math.PI*4));
    g.color(`rgba(210,240,140,${(a*.8).toFixed(2)})`);g.px(Math.round(x),Math.round(y));
  }
  // Grass tufts and trunks close to the camera rush by.
  const r=random(131),span=W*2;
  for (let i=0;i<28;i++) {
    const x=Math.round(((r()*span-travel*1.8)%span+span)%span-W*.5),h=3+Math.round(r()*6);
    g.color("#0a0f0b");g.px(x,140-h,2,h+40);g.px(x+2,142-h,1,h+38);g.px(x-1,143-h,1,h+37);
  }
  for (let i=0;i<3;i++) {
    const x=Math.round(((r()*span*1.5-travel*2.6)%(span*1.5)+span*1.5)%(span*1.5)-W*.5),w=8+Math.round(r()*6);
    g.color("#070a08");g.px(x,0,w,H);g.color("#111611");g.px(x,0,1,H);
  }
}

function house(g,x,base,w,h,roofH,roof,roofLight,wallC,time,seed) {
  // Stone footing, plaster wall and half-timbering.
  g.color(wallC);g.px(x,base-h,w,h);
  g.color("#6c5a48");g.px(x,base-3,w,3);
  g.color("#4a3626");
  g.px(x,base-h,1,h);g.px(x+w-1,base-h,1,h);g.px(x,base-h,w,1);g.px(x,base-Math.round(h/2),w,1);
  for (let bx=x+Math.round(w/4);bx<x+w-2;bx+=Math.round(w/4)) g.px(bx,base-h,1,h-3);
  // Gabled roof: a triangle that overhangs the wall, lit on its left slope.
  const peak=x+w/2;
  for (let i=0;i<roofH;i++) {
    const half=Math.round(2+(i+1)/roofH*(w/2+1));
    g.color(roof);g.px(Math.round(peak-half),base-h-roofH+i,half*2,1);
    g.color(roofLight);g.px(Math.round(peak-half),base-h-roofH+i,Math.max(1,Math.round(half*.6)),1);
  }
  g.color("#3e2a1c");g.px(Math.round(peak-w/2-3),base-h-1,w+6,1);
  // Warm windows and the door.
  const f=.8+.2*Math.sin(time*3+seed);
  g.color(`rgba(255,200,110,${f.toFixed(2)})`);
  g.px(x+3,base-Math.round(h/2)-5,3,3);g.px(x+w-6,base-Math.round(h/2)-5,3,3);
  g.color("#2a1e14");g.px(x+Math.floor(w/2)-2,base-8,4,8);
  // Chimney and its smoke.
  const cxp=Math.round(x+w*.7);
  g.color("#5a4a3c");g.px(cxp,base-h-roofH+2,3,Math.round(roofH*.6));
  for (let i=0;i<10;i++) {
    const life=(time*.3+i/10+hash(seed+i)*.1)%1;
    const sx=cxp+1+life*14+Math.sin(life*6+seed)*2,sy=base-h-roofH-life*30;
    g.color(`rgba(190,180,170,${((1-life)*.45).toFixed(2)})`);g.px(Math.round(sx),Math.round(sy),1+Math.round(life*3),1+Math.round(life*2));
  }
}

function drawDawn(g,time,p) {
  const k=ease(clamp(p*1.4));
  // Dawn climbs: the warm band rises behind the village.
  sky(g,["#25303a","#33393f","#4a4440","#6c5440","#94693f","#b88349","#d6a35c","#e8bf78"],0,128);
  const sun=Math.round(126-k*26);
  glow(g,160,sun+4,60,"255,214,150",.25+.2*k);
  disc(g,160,sun,10,"#f3d9a0");
  mountains(g,ridges.far,20,"#5a5048","#7a6a58");
  mountains(g,ridges.mid,30,"#3e3e2e","#56553a");
  // Grünwald's houses in a row, smoke rising.
  g.color("#2c3022");g.px(0,124,W,56);
  forest(g,151,26,0,W+40,128,16,32,"#283022","#3a4430");
  const roofs=[["#a67445","#c08a55"],["#6b5a4a","#857060"],["#c8955e","#dcae78"]];
  const row=[[14,34,18,12],[60,28,15,10],[100,40,20,14],[176,32,17,11],[220,38,19,13],[268,30,16,10]];
  row.forEach(([x,w,h,rh],i)=>{const [a,b]=roofs[i%3];house(g,x,142,w,h,rh,a,b,i%2?"#b39273":"#a08361",time,i*17);});
  g.color("#4e462d");g.px(0,142,W,38);
  for (let i=0;i<50;i++) {g.color(hash(i)>.5?"#6a6e31":"#8b883f");g.px(Math.round(hash(i*3)*W),143+Math.round(hash(i*7)*20),2,1);}
  // Birds wake.
  for (let i=0;i<4;i++) bird(g,W+10-(time-1)*20-i*9,70+i*4+Math.sin(time*3+i)*2,Math.sin(time*10+i)>0,"#3a3330");
}

// The title forms in the second half of the last shot: each letter rises out of the dawn and
// flashes as it lands, a gold rule draws itself, sparks fall, and "Vadronia" appears last.
function drawTitle(ctx,g,local,length) {
  const t=local-length*.5;
  if (t<=0) return;
  const word="Projeto R",size=Math.round(54*g.s/3),cx=g.ox+W*g.s/2,y=g.oy+64*g.s;
  ctx.save();
  ctx.font=`bold ${size}px ${serif}`;ctx.textBaseline="alphabetic";ctx.textAlign="left";
  const total=ctx.measureText(word).width;
  let x=cx-total/2;
  [...word].forEach((ch,i)=>{
    const a=clamp((t-i*.12)/.5),w=ctx.measureText(ch).width;
    if (a>0) {
      const lift=(1-ease(a))*size*.35;
      ctx.globalAlpha=a;
      ctx.fillStyle="rgba(0,0,0,.6)";ctx.fillText(ch,x+3,y+3+lift);
      ctx.fillStyle="#e8bf78";ctx.fillText(ch,x,y+lift);
      const flash=clamp(1-(t-i*.12-.5)/.35);
      if (flash>0 && a>=1) {ctx.globalAlpha=flash*.8;ctx.fillStyle="#fff6dc";ctx.fillText(ch,x,y);}
    }
    x+=w;
  });
  ctx.globalAlpha=1;
  const rule=ease(clamp((t-1.1)/.7))*total*.5;
  if (rule>0) {ctx.fillStyle="#e8bf78";ctx.fillRect(cx-rule,y+size*.28,rule*2,Math.max(2,g.s*.7));}
  const sub=clamp((t-1.6)/.7);
  if (sub>0) {
    ctx.globalAlpha=sub;ctx.textAlign="center";
    ctx.font=`italic ${Math.round(size*.45)}px ${serif}`;
    ctx.fillStyle="#efe6cf";ctx.fillText("Vadronia",cx,y+size*.85);
  }
  ctx.restore();
  for (let i=0;i<40;i++) {
    const born=(i%9)*.12+.3,life=(t-born-hash(i)*.4)/1.4;
    if (life<0 || life>1) continue;
    const sx=W/2-total/g.s/2+((i%9)+.5)*(total/g.s/9)+(hash(i*3)-.5)*8,sy=58+life*life*40;
    g.color(`rgba(255,${200+Math.round(hash(i)*40)},120,${(1-life).toFixed(2)})`);g.px(Math.round(sx),Math.round(sy));
  }
}

const painters={mountains:drawMountains,castle:drawCastle,ruin:drawRuin,road:drawRoad,dawn:drawDawn};

/**
 * Paints the opening at `time` on the logical screen. `images` is part of the menu host's
 * call and unused: the film draws everything itself.
 */
export function drawPrologue(ctx,time,images,width,height) {
  const frame=prologueFrame(time);
  const g=grid(ctx,width,height);
  ctx.save();
  ctx.fillStyle="#050709";ctx.fillRect(0,0,width,height);
  if (time>=lead) painters[frame.shot.id](g,frame.time,frame.progress);
  if (frame.shot.title) drawTitle(ctx,g,frame.local,frame.shot.length);
  // Cinema bars: a thin one above and a taller one below that holds the words, so the
  // picture is never covered by text.
  const bar=Math.round(height*barTop),low=Math.round(height*barLow);
  ctx.fillStyle="#050709";ctx.fillRect(0,0,width,bar);ctx.fillRect(0,height-low,width,low);
  ctx.fillStyle="rgba(232,191,120,.18)";ctx.fillRect(0,height-low,width,1);
  if (frame.text>0) {
    const small=height<420,size=small?15:20,lineH=Math.round(size*1.45);
    ctx.textAlign="center";ctx.font=`italic ${size}px ${serif}`;
    let y=height-low+Math.round((low-lineH*frame.shot.lines.length)/2)+size-2;
    ctx.globalAlpha=frame.text;
    for (const line of frame.shot.lines) {
      ctx.fillStyle="rgba(0,0,0,.7)";ctx.fillText(line,width/2+1.5,y+1.5);
      ctx.fillStyle="#efe6cf";ctx.fillText(line,width/2,y);
      y+=lineH;
    }
    ctx.globalAlpha=1;
  }
  if (frame.black>0) {ctx.fillStyle=`rgba(5,7,9,${frame.black.toFixed(3)})`;ctx.fillRect(0,0,width,height);}
  ctx.textAlign="right";ctx.font="13px system-ui, sans-serif";
  ctx.globalAlpha=clamp((time-.4)/.8)*.85;ctx.fillStyle="#9aa8a4";
  ctx.fillText("Qualquer tecla ou clique · pular",width-16,Math.max(bar-4,14));
  ctx.restore();
  return frame;
}
