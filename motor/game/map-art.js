import { districts } from "./data/districts.js";
import { crossingSite, regions } from "./regions.js";

const roots=new URL("../assets/new-world/",import.meta.url);
const grass=["#4b6144","#516649","#52684a","#54694a","#596d4b","#607451"];
const stone=["#938d78","#a39b83","#a9a08b","#b4aa91","#bcb19a"];
const water=["#284d51","#305b5c","#366665","#3c6d6a","#457b75"];
const facings={down:0,right:1,up:2,left:3};
const faces={
  konrad:"konrad",nicasia:"nicasia",beatrice:"beatrice",brunna:"brunna",elsbeth:"elsbeth",
  gerda:"gerda",otto:"otto",henning:"worker",eliza:"carrier",signe:"courier",mathilde:"gerda",
  rikard:"carrier",kian:"clerk",henry:"noble",julian:"guard",falkenberg:"guard",
  eichenwald:"noble",silberhain:"clerk"
};
const foes={wolf:"wolf",hound:"hound",husk:"shade",shadow:"shade",rune_wisp:"wisp",rune_shard:"shard",
  archer:"archer",sentry:"sentinel",captain:"colossus",guardian:"guardian",veteran:"outlaw",bandit:"outlaw"};
const largeEnemies={guardian:68,captain:52,sentry:48,hound:31,wolf:30,rune_shard:27,rune_wisp:29};

export function makeRandom(seed) {
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

function shape(ctx,points) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
}

function trail(ctx,points,width,color) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.lineJoin="round";ctx.lineCap="round";
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
}

function texture(ctx,[w,h],palette,seed,kind) {
  const next=makeRandom(seed);
  const tile=kind==="stone"?12:4;
  for (let y=-h/2;y<h/2;y+=tile) {
    const offset=kind==="stone" && Math.round(y/tile)%2?6:0;
    for (let x=-w/2+offset-tile;x<w/2;x+=tile) {
      const base=kind==="grass"?(Math.sin(x/74+y/53)+Math.cos(y/41-x/61)+2)*.65:0;
      ctx.fillStyle=palette[Math.min(palette.length-1,Math.floor(next()*palette.length*.7+base))];
      if (kind!=="grass") ctx.fillRect(x,y,tile-.8,tile-1);
      else if (next()<.3) ctx.fillRect(x,y,next()<.3?5:2,next()<.28?3:2);
    }
  }
}

function clippedTexture(ctx,points,map,palette,seed,kind) {
  ctx.save();
  shape(ctx,points);
  ctx.clip();
  texture(ctx,map.size,palette,seed,kind);
  ctx.restore();
}

export function paintTerrain(ctx,map) {
  const [w,h]=map.size;
  ctx.fillStyle=map.terrain==="city"?"#807768":"#576b4b";
  ctx.fillRect(-w/2,-h/2,w,h);
  if (map.terrain==="city") {
    ctx.fillStyle="#655e55";ctx.fillRect(-490,-274,980,592);
    ctx.fillStyle="#817b69";ctx.fillRect(-486,-269,972,581);
  }
  texture(ctx,map.size,map.terrain==="city"?stone:grass,923,map.terrain==="city"?"stone":"grass");
  for (const {width,points,stone:isStone} of map.paths)
    trail(ctx,points,width+7,isStone?"rgba(56,50,44,.30)":"#847b58");
  for (const {width,points,stone:isStone} of map.paths)
    trail(ctx,points,width,isStone?"rgba(226,205,157,.20)":"#a99168");
  for (const {width,points,stone:isStone} of map.paths)
    if (!isStone) trail(ctx,points,width-7,"rgba(215,182,118,.23)");
  for (const points of map.paving) {
    shape(ctx,points);ctx.fillStyle="#6c6657";ctx.fill();
    ctx.strokeStyle="#cbb38a";ctx.lineWidth=3;ctx.stroke();
    clippedTexture(ctx,points,map,stone,998,"stone");
  }
  for (const [x,y,width,height,style] of map.beds) {
    ctx.fillStyle="#484d3b";ctx.fillRect(x-3,y-3,width+6,height+6);
    ctx.strokeStyle="#b2aa79";ctx.lineWidth=2;ctx.strokeRect(x-2,y-2,width+4,height+4);
    ctx.fillStyle=style==="formal"?"#59654a":"#796349";ctx.fillRect(x,y,width,height);
    const seed=makeRandom(Math.abs(x*y)+77);
    for (let dy=5;dy<height-3;dy+=9) for (let dx=5;dx<width-3;dx+=10) {
      const xx=x+dx+seed()*3,yy=y+dy+seed()*2;
      ctx.fillStyle="#384b33";ctx.fillRect(xx-2,yy,6,4);
      ctx.fillStyle=style==="crops"?["#c8a45f","#9c9c54","#af8052"][Math.floor(seed()*3)]:
        ["#a3a76d","#a59b83","#838d56"][Math.floor(seed()*3)];
      ctx.fillRect(xx,yy-2,3,3);
    }
  }
  for (const points of map.water) {
    shape(ctx,points);
    ctx.fillStyle="#345e60";ctx.fill();
    ctx.strokeStyle="#8e8965";ctx.lineWidth=6;ctx.stroke();
    ctx.strokeStyle="#69816d";ctx.lineWidth=3;ctx.stroke();
    clippedTexture(ctx,points,map,water,341,"water");
  }
  const next=makeRandom(1221);
  for (let i=0;i<3100;i++) {
    const x=(next()-.5)*w,y=(next()-.5)*h;
    ctx.fillStyle=map.terrain==="city"?"rgba(78,65,50,.16)":
      ["rgba(212,190,119,.28)","rgba(30,50,30,.24)","rgba(189,202,126,.27)"][i%3];
    ctx.fillRect(Math.round(x),Math.round(y),i%5===0?5:2,2);
  }
}

function shadow(ctx,x,y,w,h){
  ctx.fillStyle="rgba(23,27,22,.28)";
  ctx.beginPath();ctx.ellipse(x+2,y-1,w,h,0,0,Math.PI*2);ctx.fill();
}

function sprite(ctx,img,x,y,w,h){
  ctx.drawImage(img,Math.round(x-w/2),Math.round(y-h),Math.round(w),Math.round(h));
}

function drawProp(ctx,images,p) {
  const image=images.get("prop/"+p.sprite);
  if (!image) return;
  const h=p.height??p.w*image.height/image.width;
  if (p.sprite!=="pier" && p.sprite!=="bridge")
    shadow(ctx,p.x,p.y,p.base?.[0]?p.base[0]*.53:p.w*.29,Math.min(9,h/7));
  sprite(ctx,image,p.x,p.y,p.w,h);
}

function actor(ctx,images,entity,name,height,mirror=false) {
  const img=images.get("actor/"+name);
  if (!img) return;
  const w=height*img.width/img.height;
  const x=Math.round(entity.x),y=Math.round(entity.y);
  shadow(ctx,x,y,w*.43,Math.max(2,w*.13));
  if (!mirror) {sprite(ctx,img,x,y,w,height);return;}
  ctx.save();ctx.translate(x*2,0);ctx.scale(-1,1);
  sprite(ctx,img,x,y,w,height);
  ctx.restore();
}

export async function loadMapArt(loadImage) {
  const names=new Set(["terrain/village","terrain/city","terrain/hall","terrain/archives","terrain/crypt",
    "prop/chest","prop/stone","prop/brazier","prop/bench","prop/lantern","prop/awning",
    "prop/stall","prop/plants","prop/chestOpen","prop/stoneAltar","prop/dais","prop/ledger"]);
  for (const map of Object.values(districts))
    for (const p of map.props) names.add("prop/"+p.sprite);
  for (const n of [...Object.values(faces),...Object.values(foes)]) names.add("actor/"+n);
  for (let i=0;i<12;i++) names.add("actor/hero-"+i);
  const images=new Map(await Promise.all([...names].map(async name=>[
    name,await loadImage(new URL(name+".png",roots))
  ])));
  return (ctx,view,{camera})=>drawMapArt(ctx,view,camera,images);
}

function insideCamera(camera,x,y,w) {
  return !camera || Math.abs(camera.x-x)<camera.viewW/2+w && Math.abs(camera.y-y)<camera.viewH/2+w;
}

function fixtures(view) {
  const {zone,progress}=view;
  const props=[];
  if (zone==="village") {
    if (progress.bridgeWork==="lanterna") props.push({sprite:"lantern",x:crossingSite.x-6,y:-146,w:24});
    if (progress.bridgeWork==="abrigo") {
      props.push({sprite:"awning",x:-493,y:-132,w:52,height:39});
      props.push({sprite:"bench",x:-495,y:-144,w:28});
    } else if (view.environment.weather==="chuva") {
      props.push({sprite:"awning",x:-495,y:-137,w:34,height:34});
    }
    if (progress.ceremony) {
      props.push({sprite:"plants",x:-29,y:59,w:21});
      props.push({sprite:"plants",x:4,y:58,w:20});
      props.push({sprite:"bench",x:-54,y:58,w:28});
    }
  } else if (zone==="hall") {
    props.push({sprite:"dais",x:0,y:-84,w:41},{sprite:"ledger",x:-143,y:-62,w:36},
      {sprite:"ledger",x:123,y:-71,w:37},{sprite:"ledger",x:-161,y:61,w:30},
      {sprite:"bench",x:-61,y:151,w:31});
  } else if (zone==="archives") {
    props.push({sprite:"ledger",x:17,y:-29,w:41},{sprite:"ledger",x:-133,y:27,w:34},
      {sprite:"bench",x:-60,y:151,w:31});
  } else if (zone==="crypt") {
    for (const [id,[x,y]] of Object.entries(regions.crypt.sites)) {
      const sprite=id==="crypt_inscription"?"stone":id==="crypt_altar"?"stoneAltar":
        progress.opened?.[id]?"chestOpen":"chest";
      props.push({sprite,x,y,w:id==="crypt_reliquary"?40:31});
    }
    props.push({sprite:"brazier",x:-76,y:-278,w:25},{sprite:"brazier",x:79,y:-278,w:25});
  }
  return props;
}

function paintedThreshold(ctx,x,y,w,h,open,accent) {
  ctx.fillStyle="#514953";ctx.fillRect(x,y,w,h);
  ctx.fillStyle="#302c35";ctx.fillRect(x+3,y+3,w-6,h-6);
  if (!open) {
    ctx.fillStyle="#716a77";
    for (let i=x+6;i<x+w-4;i+=7) ctx.fillRect(i,y+3,3,h-6);
  }
  ctx.strokeStyle=accent;ctx.lineWidth=1;
  ctx.strokeRect(x+2,y+2,w-4,h-4);
}

function drawDanger(ctx,enemies) {
  for (const enemy of enemies) {
    const attack=enemy.technique;
    if (!attack || attack.time<=0) continue;
    const progress=1-attack.time/attack.duration;
    const rune=attack.shape==="rune";
    ctx.save();
    ctx.translate(rune?attack.x:enemy.x,rune?attack.y:enemy.y);
    ctx.fillStyle=rune?`rgba(150,104,215,${.16+progress*.26})`:
      `rgba(197,116,91,${.15+progress*.23})`;
    ctx.strokeStyle=rune?"#c2a8ed":"#e3ac79";ctx.lineWidth=2;
    ctx.beginPath();
    if (attack.shape==="lane") {
      ctx.rotate(Math.atan2(attack.dy,attack.dx));
      ctx.rect(0,-attack.halfWidth,attack.range,attack.halfWidth*2);
    } else ctx.arc(0,0,attack.range,0,Math.PI*2);
    ctx.fill();ctx.stroke();
    ctx.restore();
  }
}

function drawMapArt(ctx,view,camera,images) {
  const map=districts[view.zone];
  const ground=images.get("terrain/"+view.zone);
  const [width,height]=map?.size??(view.zone==="crypt"?[700,680]:[600,420]);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(ground,-width/2,-height/2,width,height);
  for (const p of map?.props??[]) if (p.ground) drawProp(ctx,images,p);
  if (view.zone==="crypt") drawDanger(ctx,view.enemies);
  const props=[...(map?.props??[]),...fixtures(view)];
  if (!map) for (const [x,y,w,h] of view.walls??[]) {
    const gate=view.progress.gates?.some(({span})=>span[0]===x && span[1]===y && span[2]===w);
    if (!gate) props.push({wall:true,x:x+w/2,y:y+h,w,h});
  }
  const depth=[];
  for (const p of props) if (!p.ground && !hiddenHarvest(p,view) && insideCamera(camera,p.x,p.y,p.w*1.8))
    depth.push({y:p.y,draw:()=>p.wall?drawWall(ctx,p,view.zone):drawProp(ctx,images,p)});
  for (const {span:[x,y,w,h],open} of view.progress.gates??[]) {
    depth.push({y:y+h,draw:()=>paintedThreshold(ctx,x,y,w,h,open,open?"#978b73":"#b28ace")});
  }
  if (view.zone==="hall")
    depth.push({y:155,draw:()=>paintedThreshold(ctx,275,114,15,43,view.progress.archiveOpen,"#a68c65")});
  if (view.zone==="crypt") {
    depth.push({y:324,draw:()=>paintedThreshold(ctx,-48,311,96,16,true,"#938573")});
    depth.push({y:-292,draw:()=>paintedThreshold(ctx,-49,-326,98,29,view.progress.guardianDefeated,"#b28ace")});
  }
  for (const a of view.residents) if (insideCamera(camera,a.x,a.y,45))
    depth.push({y:a.y,draw:()=>actor(ctx,images,a,faces[a.id]??"worker",38,a.facing==="left")});
  for (const e of view.enemies) if (insideCamera(camera,e.x,e.y,82))
    depth.push({y:e.y,draw:()=>{
      actor(ctx,images,e,foes[e.kind]??"outlaw",largeEnemies[e.kind]??40,e.facing==="left");
      if (e.windup>0 || e.hp<e.maxHp) {
        const y=e.y-(largeEnemies[e.kind]??40)-5;
        ctx.fillStyle="#2e2630";ctx.fillRect(e.x-12,y,24,3);
        ctx.fillStyle=e.windup>0?"#dfb569":"#b76166";ctx.fillRect(e.x-12,y,24*e.hp/e.maxHp,3);
      }
    }});
  const p=view.player;
  const row=["walk","run"].includes(p.animation)?(p.frame%2?1:2):0;
  depth.push({y:p.y,draw:()=>actor(ctx,images,p,"hero-"+(row*4+(facings[p.facing]??0)),41)});
  depth.sort((a,b)=>a.y-b.y);
  for (const node of depth) node.draw();
  for (const shot of view.projectiles) {
    ctx.fillStyle=shot.type==="orb"?"#bf9bea":"#e6c991";
    ctx.fillRect(Math.round(shot.x)-2,Math.round(shot.y)-2,4,4);
  }
  if (p.attack && p.attack.time>-.15) {
    const aim=p.attack.aim??{x:1,y:0};
    const angle=Math.atan2(aim.y??0,aim.x??1);
    ctx.beginPath();ctx.arc(p.x,p.y-13,25,angle-.7,angle+.7);
    ctx.strokeStyle="rgba(247,223,166,.82)";ctx.lineWidth=2;ctx.stroke();
  }
  if (view.environment?.outdoors && view.environment.night) {
    ctx.fillStyle="rgba(15,24,48,.28)";ctx.fillRect(-width/2,-height/2,width,height);
  }
  if (view.zone==="village" && view.progress.bridgeWork==="lanterna" && view.progress.bridgeSurveyed) {
    const glow=ctx.createRadialGradient(-474,-156,0,-474,-156,44);
    glow.addColorStop(0,"rgba(245,197,103,.31)");glow.addColorStop(1,"rgba(245,197,103,0)");
    ctx.fillStyle=glow;ctx.fillRect(-518,-200,88,88);
  }
}

const herbs={"herb-bank":"herb_north","herb-road":"herb_east","herb-field":"herb_south"};
function hiddenHarvest(prop,view) {
  return view.progress.harvested?.includes(herbs[prop.id])??false;
}

function drawWall(ctx,p,zone) {
  const x=p.x-p.w/2,y=p.y-p.h;
  const crypt=zone==="crypt";
  ctx.fillStyle=crypt?"#292633":"#3e3935";ctx.fillRect(x,y,p.w,p.h);
  ctx.save();
  ctx.beginPath();ctx.rect(x+1,y+1,p.w-2,p.h-2);ctx.clip();
  const shades=crypt?["#575064","#626174","#4b4655","#675b6c"]:
    ["#766c61","#83786c","#685d55","#8d7e70"];
  for (let row=0;row<p.h;row+=7) for (let col=-10;col<p.w;col+=17) {
    const left=x+col+(row%2?6:0);
    ctx.fillStyle=shades[Math.abs(Math.round(left*37+row))%shades.length];
    ctx.fillRect(left,y+row+1,16,6);
    ctx.fillStyle=crypt?"rgba(157,137,174,.24)":"rgba(211,189,149,.28)";
    ctx.fillRect(left+1,y+row+1,13,1);
  }
  ctx.fillStyle="rgba(18,18,24,.30)";ctx.fillRect(x,y+p.h-4,p.w,4);
  ctx.restore();
}

export function drawMapHud(ctx,view,w,h) {
  const p=view.player;
  ctx.fillStyle="rgba(22,26,27,.82)";ctx.fillRect(17,17,124,19);
  ctx.fillStyle="#a64f4a";ctx.fillRect(20,20,118*p.hp/p.maxHp,6);
  ctx.fillStyle="#b7a774";ctx.fillRect(20,29,118*Math.min(1,p.stamina/p.maxStamina),3);
  if (view.interaction) {
    const label="E  ·  "+view.interaction;
    ctx.font="15px sans-serif";
    const width=ctx.measureText(label).width+26;
    ctx.fillStyle="rgba(25,31,30,.92)";ctx.fillRect((w-width)/2,h-50,width,28);
    ctx.fillStyle="#f4e9cd";ctx.fillText(label,(w-width)/2+13,h-31);
  }
}
