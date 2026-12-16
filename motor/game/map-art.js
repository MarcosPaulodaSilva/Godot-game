import { drawCaseContents, wallLamp } from "./interior-detail.js";
import { actorArt, pixelArt } from "./pixel-art.js";
import { drawDistrict } from "./data/district-props.js";
import { drawArchiveThreshold, drawCastleFloor } from "./castle-floor.js";
import { drawSceneGround, drawSceneObject, loadSceneArt, sceneProps } from "./scene-art.js";
import { sceneFolk } from "./data/scene-pieces.js";
import { sceneSize } from "./scenes.js";
import { itemFor } from "./equipment.js";
import { itemIcon } from "./item-art.js";
import { cityAt, cryptArch, districts, markedStone, outdoorPassages, villageAt } from "./data/districts.js";
import { archiveDoor, castleFurniture, palaceFurnishings } from "./data/castle-interiors.js";
import { cryptSconces, drawCryptDecor, drawCryptFloorMarks, drawCryptGate, drawCryptObstacle, drawSconce } from "./crypt-art.js";
import { bowDrawTime } from "./progression.js";
import { heroCarry, heroHands } from "./data/hero-hands.js";
import { bowLooks } from "./data/bow-looks.js";
import { clockLabel } from "./clock.js";
import { drawGauge, drawHudPlate as paintPlate } from "./panel-art.js";
import { crossingArt, cryptBraziers, cryptChamberRect, cryptScenery, paintedFixtures, regions, waitingPlaces } from "./regions.js";
import { cryptChambers } from "./data/crypt-chambers.js";
import { drawGlow, drawOutdoorAtmosphere, nightLevel, weatherBlend, drawRainSplashes } from "./atmosphere.js";
import { cryptLights, drawCryptDarkness } from "./crypt-light.js";
import { ambientFolk } from "./ambient-folk.js";
import { drawTechnique, drawAim, drawOrb, cryptWarning } from "./crypt-effects.js";
import { blowReach } from "./combat.js";
import { drawAmbientBack, drawAmbientFront, drawAmbientSky } from "./ambient-life.js";
import { drawSkillIcon } from "./skill-icons.js";
import { EffectTrail, drawDodgeGhosts, drawDust, drawShotTrail, drawSlash } from "./effects-art.js";
import { wrapText } from "../engine/text-layout.js";
import { paintedLights } from "./data/lights.js";
import { MotionTracker, actorPose, heroPose, deathTime, gaitOf } from "./actor-motion.js";

const roots=new URL("../assets/new-world/",import.meta.url);
const assetsRoot=new URL("../",roots);
const facings={down:0,right:1,up:2,left:3};
const facingAngles={right:0,left:Math.PI,up:-Math.PI/2,down:Math.PI/2};
export const heroMotionSprites=["run-a","run-b","dash"].flatMap(pose=>
  Object.keys(facings).map(facing=>`hero-${pose}-${facing}`));
const walkRows=[1,0,2,0];
const combatSprites=["arrow","bow","dagger","greatsword","shield","sword"];
const weaponSprites={sword:["sword",24],greatsword:["greatsword",34],daggers:["dagger",15],bow:["bow",19]};
export const residentAtlases={
  "city-residents":["signe","mathilde","rikard"],
  "story-residents":["konrad","nicasia","beatrice"]
};
const directionalResidents=new Set(Object.values(residentAtlases).flat());
const faces={
  brunna:"brunna",elsbeth:"elsbeth",gerda:"gerda",otto:"otto",henning:"worker",eliza:"carrier",
  kian:"clerk",henry:"noble",julian:"guard",falkenberg:"maren",
  eichenwald:"tobias",silberhain:"adela",leif:"leif",elara:"elara"
};
const foes={wolf:"wolf",hound:"hound",husk:"husk",shadow:"shade",rune_wisp:"wisp",rune_shard:"shard",
  archer:"archer",sentry:"sentinel",captain:"colossus",guardian:"guardian",veteran:"veteran",bandit:"outlaw"};
export const portraitIds=()=>[...directionalResidents,...Object.keys(faces)];
// Sprite used for a resident's face in conversations: the front view of their own art.
export function residentSprite(id) {
  if (directionalResidents.has(id)) return id+"-down";
  return faces[id]??null;
}

// Outside, the district scale brings adult sprites to 26–29 units at the doorways.
const heroHeight=36,residentHeight=34,enemyHeight=36;
const largeEnemies={guardian:60,captain:46,sentry:42,hound:27,wolf:26,rune_shard:24,rune_wisp:26};
// Four-legged foes turned left or right show their side view (SpriteCook, 0.10.94) at a lower
// height, so the long body reads as an animal running across the screen instead of a front
// view sliding sideways.
const sideFoes={wolf:["wolf-side",17],hound:["hound-side",18]};
// Small differences in build, so the cast is not all one height.
const residentBuild={konrad:1.05,julian:1.03,falkenberg:.98,silberhain:.97,leif:1.04,elara:.97,otto:1.02,henning:1.02,rikard:1.02,
  gerda:.96,mathilde:.96,signe:.97,eliza:.97,elsbeth:.95,nicasia:.98,brunna:.99};
// The run and dodge sheet was painted larger than the standing sheet; this factor makes the
// heads match (measured on the front views: 48 px against 55 px across the head).
const heroMotionScale=.88;

export function makeRandom(seed) {
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

function shadow(ctx,x,y,w,h){
  ctx.fillStyle="rgba(23,27,22,.28)";
  ctx.beginPath();ctx.ellipse(x+2,y-1,w,h,0,0,Math.PI*2);ctx.fill();
}

function sprite(ctx,img,x,y,w,h){
  ctx.drawImage(img,Math.round(x-w/2),Math.round(y-h),Math.round(w),Math.round(h));
}

// The flat 48 px stand-ins drawn by prepare-maps were replaced by painted props of the
// same family. The opened chest has its own cut of the painted chest (prepare-maps).
const paintedStandIns={stoneAltar:"stone",ledger:"archiveLectern"};

function drawProp(ctx,images,p,surfaces) {
  if (p.sprite==="palaceSconce") return wallLamp(ctx,p.x,p.y+p.lightOffset);
  if (p.sprite==="awning") {
    const roof=images.get("prop/awning");
    if (!roof) return;
    shadow(ctx,p.x,p.y,19,4);
    for (const side of [-16,14]) {
      ctx.fillStyle="#453121";ctx.fillRect(p.x+side,p.y-30,3,30);
      ctx.fillStyle="#b78148";ctx.fillRect(p.x+side+1,p.y-30,1,29);
    }
    sprite(ctx,roof,p.x,p.y-22,p.w,15);
    // Fit the same clay tiles as the town shop under a timber ridge.
    const tiles=images.get("prop/marketHouse");
    if (tiles) ctx.drawImage(tiles,56,24,124,20,p.x-p.w/2,p.y-36,p.w,10);
    ctx.fillStyle="#4d3020";ctx.fillRect(p.x-21,p.y-27,42,2);
    ctx.fillStyle="#97633d";ctx.fillRect(p.x-19,p.y-38,38,2);
    return;
  }
  const standIn=paintedStandIns[p.sprite];
  const image=images.get(p.key??"prop/"+(standIn??p.sprite));
  if (!image) return;
  // Quest herbs: a pulsing glow and a marker make the small leaves readable on painted grass.
  if (p.herb!=null) {
    ctx.save();
    const glow=ctx.createRadialGradient(p.x,p.y-6,1,p.x,p.y-6,17);
    glow.addColorStop(0,`rgba(255,252,214,${.55+.3*p.herb})`);
    glow.addColorStop(1,"rgba(255,252,214,0)");
    ctx.fillStyle=glow;
    ctx.beginPath();ctx.ellipse(p.x,p.y-6,17,11,0,0,Math.PI*2);ctx.fill();
    const x=p.x,y=Math.round(p.y-30-2*p.herb);
    ctx.beginPath();ctx.moveTo(x,y-4);ctx.lineTo(x+4,y);ctx.lineTo(x,y+4);ctx.lineTo(x-4,y);ctx.closePath();
    ctx.fillStyle="#bfe6a0";ctx.fill();ctx.strokeStyle="#2f3a2a";ctx.lineWidth=1;ctx.stroke();
    ctx.restore();
  }
  const h=(!standIn && p.height)||p.w*image.height/image.width;
  if (p.sprite==="archiveCase" || p.sprite==="bench" || p.sprite==="councilTable") {
    ctx.fillStyle="rgba(36,20,15,.34)";
    ctx.fillRect(Math.round(p.x-p.w*.45),p.y-2,Math.round(p.w*.94),4);
  } else if (p.depth!==0 && p.sprite!=="pier" && p.sprite!=="bridge")
    shadow(ctx,p.x,p.y,p.base?.[0]?p.base[0]*.53:p.w*.29,Math.min(9,h/7));
  sprite(ctx,pixelArt(image,p.w,h,surfaces),p.x,p.y,p.w,h);
  if (p.sprite==="archiveCase") drawCaseContents(ctx,p,surfaces);
  if (p.clue) {
    const x=p.x,y=Math.round(p.y-h)-9;
    ctx.beginPath();ctx.moveTo(x,y-4);ctx.lineTo(x+4,y);ctx.lineTo(x,y+4);ctx.lineTo(x-4,y);ctx.closePath();
    ctx.fillStyle="#efd899";ctx.fill();ctx.strokeStyle="#3d4034";ctx.lineWidth=1;ctx.stroke();
  }
}

// glow (0 to 1): a body that was just struck flashes bright for a moment (impact.js).
// pose: procedural motion from actor-motion.js (step, breath, wind-up, recoil, fall).
// Uma máscara pequena por pose já preparada. A projeção parte dos pés e
// acompanha o sol sem ler pixels do quadro em movimento.
const silhouettes=new WeakMap();
function castShadow(ctx,img,x,y,w,h,mirror,paint) {
  if (!paint?.sun || !paint.surfaces?.create) return;
  let mask=silhouettes.get(img);
  if (!mask) {
    mask=paint.surfaces.create(img.width,img.height);
    const g=mask.getContext("2d");
    g.drawImage(img,0,0);
    g.globalCompositeOperation="source-in";
    g.fillStyle="#201a2b";
    g.fillRect(0,0,img.width,img.height);
    silhouettes.set(img,mask);
  }
  ctx.save();
  ctx.globalAlpha*=paint.sun.strength;
  ctx.translate(x,y);
  ctx.transform(mirror?-1:1,0,paint.sun.shear,-.29,0,0);
  ctx.drawImage(mask,-w/2,-h,w,h);
  ctx.restore();
}

// Recorte de um pixel no interior da silhueta, voltado à luz mais próxima.
// A máscara nasce só quando o sprite aparece à noite e acompanha sua pose.
const rims=new WeakMap();
function nightRim(ctx,img,w,h,paint,entity,mirror,alpha) {
  if (!(paint?.moon>.01) || !paint.surfaces?.create) return;
  const point=paint.hero??entity;
  let distance=84*84,side=0;
  for(const lamp of paint.lights) {
    const dx=lamp.x-point.x,dy=lamp.y-point.y+h*.55,d2=dx*dx+dy*dy;
    if (d2<distance) {distance=d2;side=dx<0?-1:1;}
  }
  if (mirror) side=-side;
  let masks=rims.get(img);
  if (!masks) {masks=new Map();rims.set(img,masks);}
  if (!masks.has(side)) {
    const mask=paint.surfaces.create(img.width,img.height),g=mask.getContext("2d");
    g.drawImage(img,0,0);
    g.globalCompositeOperation="destination-out";
    g.drawImage(img,-side,1);
    g.globalCompositeOperation="source-in";
    g.fillStyle=side?"#ffca73":"#b6dafa";
    g.fillRect(0,0,img.width,img.height);
    masks.set(side,mask);
  }
  ctx.save();
  ctx.globalAlpha=alpha*paint.moon*(side?.76-.44*distance/(84*84):.42);
  ctx.globalCompositeOperation="lighter";
  ctx.drawImage(masks.get(side),-w/2,-h,w,h);
  ctx.restore();
}

function actor(ctx,images,entity,name,height,mirror=false,glow=0,pose=null,paint=null) {
  const source=images.get("actor/"+name);
  if (!source) return;
  const w=height*source.width/source.height;
  const img=actorArt(source,w,height,paint);
  const x=Math.round(entity.x),y=Math.round(entity.y);
  if (!pose) {
    castShadow(ctx,img,x,y,w,height,mirror,paint);
    shadow(ctx,x,y,w*.43,Math.max(2,w*.13));
    ctx.save();
    if (mirror) {ctx.translate(x*2,0);ctx.scale(-1,1);}
    sprite(ctx,img,x,y,w,height);
    if (paint?.moon) {
      ctx.save();ctx.translate(Math.round(x-w/2)+w/2,Math.round(y-height)+height);
      nightRim(ctx,img,w,height,paint,entity,mirror,1);ctx.restore();
    }
    if (glow>0 || paint?.moon>0) {
      ctx.globalCompositeOperation="lighter";
      ctx.globalAlpha=Math.max(Math.min(1,glow)*.85,(paint?.moon??0)*.38);
      sprite(ctx,img,x,y,w,height);
    }
    ctx.restore();
    return;
  }
  if (pose.alpha<=0) return;
  const gx=x+pose.dx,gy=y+pose.dy;
  ctx.save();
  ctx.globalAlpha=pose.alpha;
  if (pose.shadow>0 && !pose.lift) castShadow(ctx,img,gx,gy,w,height,mirror,paint);
  if (pose.shadow>0) shadow(ctx,gx,gy,w*.43*(.6+.4*pose.shadow),Math.max(2,w*.13)*(.6+.4*pose.shadow));
  ctx.translate(gx,gy-pose.lift);
  ctx.rotate(pose.tilt);
  ctx.scale(pose.sx*(mirror?-1:1),pose.sy);
  ctx.drawImage(img,-w/2,-height,w,height);
  nightRim(ctx,img,w,height,paint,entity,mirror,pose.alpha);
  // Danger wash: the body reddens and pulses while it gathers a blow.
  if (pose.warn>0 && paint?.surfaces?.create) {
    const key=`warn:${name}:${Math.round(w)}x${Math.round(height)}`;
    ctx.globalAlpha=pose.alpha*pose.warn*(.32+.18*Math.sin((paint.time??0)*24));
    paint.surfaces.draw(ctx,key,-w/2,-height,w,height,g=>{
      g.drawImage(img,0,0,w,height);
      g.globalCompositeOperation="source-atop";
      g.fillStyle="#ff5a3c";g.fillRect(0,0,w,height);
    },paint.detail);
  }
  if (glow>0 || paint?.moon>0) {
    ctx.globalCompositeOperation="lighter";
    ctx.globalAlpha=pose.alpha*Math.max(Math.min(1,glow)*.85,(paint?.moon??0)*.22);
    ctx.drawImage(img,-w/2,-height,w,height);
  }
  ctx.restore();
}

function gearSprite(ctx,images,name,x,y,w,angle=0) {
  const img=images.get("combat/"+name);
  const h=w*img.height/img.width;
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.rotate(angle);
  ctx.drawImage(img,-Math.round(w*.2),-Math.round(h/2),Math.round(w),Math.round(h));
  ctx.restore();
}

// The hero holds the same painted art the inventory shows. Inventory icons are drawn on
// a diagonal: blades point up and to the right with the grip at the lower left, knives
// point up and to the left, and bows bulge toward the upper left. Blade icons share one
// scale on a 48 px square (a claymore fills it, a sword covers 85%, knives 60%), so one
// held size keeps their real proportions. Grips are given as fractions of the square.
const bladeIcon=18,iconPose={sword:[-Math.PI/4,.19,.81],greatsword:[-Math.PI/4,.11,.89],
  daggers:[-3*Math.PI/4,.73,.73],bow:[-3*Math.PI/4,.5,.5]};
function heldIcon(ctx,icon,family,x,y,scale,angle) {
  const [base,gx,gy]=iconPose[family];
  const size=(family==="bow"?24:bladeIcon)*scale;
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.rotate(angle-base);
  ctx.drawImage(icon,-gx*size,-gy*size,size,size);
  ctx.restore();
}

// Arredonde a posição projetada uma vez, sem separar corpo, mãos e equipamento.
export function heroAnchor(p,camera) {
  if (!camera) return p;
  const origin=camera.offset(),unit=camera.zoom*camera.pixelRatio;
  return {
    x:Math.round((p.x-camera.x+camera.viewW/2)*unit)/unit-origin.x,
    y:Math.round((p.y-camera.y+camera.viewH/2)*unit)/unit-origin.y
  };
}
function drawHero(ctx,images,p,height,scale,icons,glow=0,time=0,recoil=0,paint,camera) {
  const pose=heroPose(p,time,recoil,Math.min(1,(p.bowCharge??0)/bowDrawTime));
  ctx.save();
  const anchor=heroAnchor(p,camera);
  ctx.translate(anchor.x+pose.dx,anchor.y+pose.dy);ctx.rotate(pose.tilt);ctx.scale(pose.sx,pose.sy);
  drawHeroBody(ctx,images,{...p,x:0,y:0},height,scale,icons,glow,paint.moon?{...paint,hero:p}:paint);
  ctx.restore();
}

// Drawing the bow (or the instant after the shot): in profile the hero shows the frame with
// the arm stretched toward the target.
const aimingBow=p=>p.bowCharge!=null || p.attack?.mode==="bow" && p.attack.time<=0 && p.attack.time>-.11;

// A drawn bow: the limbs bend, the string goes back to the nock and the arrow lies on the
// grip. Local frame: +x toward the target, the grip in the fist at (0, 0).
function drawDrawnBow(ctx,look,x,y,angle,scale,drawn,arrow) {
  const len=19*look.size*scale,half=len/2,belly=(3.2+1.4*drawn)*scale;
  const tipX=-(1+1.4*drawn)*scale-look.recurve*.12*scale,tipY=half*(1-.06*drawn);
  const nock=tipX-(1.2+7*drawn)*scale;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.lineCap="round";ctx.lineJoin="round";
  ctx.strokeStyle=look.string;ctx.lineWidth=Math.max(.6,.45*scale);
  ctx.beginPath();ctx.moveTo(tipX,-tipY);ctx.lineTo(nock,0);ctx.lineTo(tipX,tipY);ctx.stroke();
  if (arrow) {
    const head=Math.max(nock+15*scale,belly+5*scale);
    ctx.strokeStyle=look.arrow??"#a07c52";ctx.lineWidth=Math.max(.9,.9*scale);
    ctx.beginPath();ctx.moveTo(nock,0);ctx.lineTo(head-2.4*scale,0);ctx.stroke();
    ctx.fillStyle="#b9c0c4";
    ctx.beginPath();ctx.moveTo(head,0);ctx.lineTo(head-3*scale,-1.3*scale);ctx.lineTo(head-3*scale,1.3*scale);ctx.closePath();ctx.fill();
    ctx.strokeStyle="#c8473c";ctx.lineWidth=Math.max(.6,.5*scale);
    ctx.beginPath();ctx.moveTo(nock+.6*scale,0);ctx.lineTo(nock-1.2*scale,-1.4*scale);
    ctx.moveTo(nock+.6*scale,0);ctx.lineTo(nock-1.2*scale,1.4*scale);ctx.stroke();
  }
  const limb=()=>{
    ctx.beginPath();ctx.moveTo(tipX,-tipY);
    if (ctx.quadraticCurveTo) {ctx.quadraticCurveTo(belly*1.9,-half*.55,belly,0);ctx.quadraticCurveTo(belly*1.9,half*.55,tipX,tipY);}
    else {ctx.lineTo(belly,0);ctx.lineTo(tipX,tipY);}
  };
  limb();ctx.strokeStyle="rgba(24,17,14,1)";ctx.lineWidth=2.3*scale;ctx.stroke();
  limb();ctx.strokeStyle=look.dark;ctx.lineWidth=1.4*scale;ctx.stroke();
  ctx.save();ctx.translate(-.35*scale,0);limb();ctx.strokeStyle=look.light;ctx.lineWidth=.6*scale;ctx.stroke();ctx.restore();
  ctx.fillStyle=look.tips;
  for (const ty of [-tipY,tipY]) ctx.fillRect(tipX-.9*scale,ty-.9*scale,1.8*scale,1.8*scale);
  ctx.fillStyle=look.grip;ctx.fillRect(belly-1.3*scale,-2.2*scale,2.6*scale,4.4*scale);
  ctx.restore();
}

// The painted frame the hero shows now and its drawn height.
function heroFrame(images,p,height) {
  const direction=Object.hasOwn(facings,p.facing)?p.facing:"down";
  const row=p.animation==="walk"?(walkRows[p.frame-1]??0):0;
  // A blow has its own two frames: the arm drawn back (a) and swung through (b).
  const blow=p.attack && p.attack.mode!=="bow"?(p.attack.time>0?"attack-a":"attack-b")
    :aimingBow(p) && (direction==="left" || direction==="right")?"attack-b":null;
  const movement=blow??(p.animation==="dodge"?"dash":p.animation==="run"?(p.frame<=2?"run-a":"run-b"):null);
  const sprite=movement?`hero-${movement}-${direction}`:`hero-${row*4+facings[direction]}`;
  // Frames keep the sheet's scale: a crouched dodge is shorter, the head stays the same size.
  const frame=images.get("actor/"+sprite);
  const motionScale=movement && !blow?heroMotionScale:1;
  return {sprite,direction,height:height*(frame?frame.height/168:1)*motionScale};
}

function drawHeroBody(ctx,images,p,height,scale,icons,glow=0,paint) {
  const {sprite:spriteKey,direction,height:bodyHeight}=heroFrame(images,p,height);
  const aim=p.attack?.aim;
  const angle=aim?Math.atan2(aim.y,aim.x):facingAngles[direction];
  const forwardX=Math.cos(angle),forwardY=Math.sin(angle);
  const originY=p.y-bodyHeight*.48;
  const charging=p.bowCharge!=null;
  const released=p.attack?.mode==="bow" && p.attack.time<=0 && p.attack.time>-.11;
  const armedAttack=p.attack?.mode===p.main;
  const active=p.attack && p.attack.time<=0 && p.attack.time>-.13;
  // Each weapon sits in the fist painted on this frame (data/hero-hands.js). The hand in
  // front of the body is drawn again over the grip, so the fingers close around it.
  const frame=images.get("actor/"+spriteKey);
  const fists=heroHands[spriteKey];
  const k=frame?bodyHeight/frame.height:1,fw=frame?frame.width*k:0;
  const left=Math.round(p.x-fw/2),top=Math.round(p.y-bodyHeight);
  const fist=off=>{
    const at=fists?.[off?"off":"main"];
    return at?{x:left+at[0]*k,y:top+at[1]*k}:{x:p.x+(off?-5:5)*scale,y:originY+4*scale};
  };
  // The shield arm is the left one: in front when the hero faces down or left.
  const front=off=>direction==="down" || (!off && direction!=="up") || (off && p.off==="shield" && direction==="left");
  const regrip=at=>{
    if (!frame) return;
    ctx.save();ctx.beginPath();ctx.arc(at.x,at.y,2.1*scale,0,Math.PI*2);ctx.clip();
    ctx.drawImage(actorArt(frame,fw,bodyHeight,paint),left,top,Math.round(fw),Math.round(bodyHeight));
    ctx.restore();
  };
  const hand=(held,off)=>{
    if (!held) return;
    const shield=held==="shield";
    const attacking=armedAttack && ((p.attack.hand==="secondary")===off);
    const blocking=shield && p.animation==="block";
    const at=fist(off);
    const icon=icons?.get(off?p.offIcon:p.mainIcon);
    if (shield) {
      // The shield is strapped to the forearm, so it stays by the chest instead of swinging
      // with the painted fist. In profile it is seen edge-on, narrow; from behind it sits on the
      // left side of the back. Raised to block it comes in front, toward the blow, face on.
      const size=(blocking?16:12.5)*scale;
      let x,y=originY+2.5*scale,squash=1;
      if (blocking) {x=p.x+forwardX*7*scale;y=originY+forwardY*4*scale;}
      else if (direction==="down") x=p.x+5.5*scale;
      else if (direction==="up") x=p.x-5*scale;
      else {x=p.x+forwardX*(direction==="right"?-7.5:1.5)*scale;squash=.42;}
      const sw=size*squash;
      if (icon) ctx.drawImage(icon,Math.round(x-sw/2),Math.round(y-size/2),Math.round(sw),Math.round(size));
      else gearSprite(ctx,images,"shield",x,y,(blocking?14:11)*scale);
      return;
    }
    const [name,w]=weaponSprites[held];
    if (name==="bow" && (charging || released)) {
      // In profile the fist is at the end of the stretched arm; facing or turned away the bow
      // is held up at the chest, in front of the body or behind it.
      const grip=direction==="left" || direction==="right"?at
        :{x:p.x+forwardX*3*scale,y:originY+(direction==="down"?-1:-4)*scale};
      const drawn=charging?Math.min(1,p.bowCharge/bowDrawTime):0;
      drawDrawnBow(ctx,bowLooks[p.mainIcon]??bowLooks.yew_bow,grip.x,grip.y,angle,scale,drawn,charging);
      if (released) {
        const distance=(14-p.attack.time*86)*scale;
        gearSprite(ctx,images,"arrow",grip.x+forwardX*distance,grip.y+forwardY*distance,16*scale,angle);
      }
      if (front(off) && grip===at) regrip(at);
      return;
    }
    const side=off?-1:1;
    // The second blow of a combo swings back the other way.
    const sweep=attacking && p.attack.combo===1?-1:1;
    const carry=heroCarry[direction]?.[off?"off":"main"]??angle;
    // At rest the bow hangs low and forward of the body.
    const bowAngle={down:-.45,up:-2.7,right:1.05,left:Math.PI-1.05}[direction];
    // In a blow the blade follows the painted arm; the second blow of a combo turns it over.
    const swung=attacking && fists?.angle!=null && !off?fists.angle+(sweep<0?.35:0):null;
    const rotation=name==="bow"?bowAngle
      :swung??(attacking?angle+(active ? .36 : -.82)*side*sweep:carry);
    if (icon && iconPose[held]) heldIcon(ctx,icon,held,at.x,at.y,scale,rotation);
    else gearSprite(ctx,images,name,at.x,at.y,w*scale,rotation);
    if (front(off)) regrip(at);
  };
  const blocking=p.animation==="block";
  const layers=[[p.main,false],[p.off,true]].filter(([held])=>held);
  for (const [held,off] of layers) if (!front(off) && !(blocking && held==="shield")) hand(held,off);
  actor(ctx,images,p,spriteKey,bodyHeight,false,glow,null,paint);
  for (const [held,off] of layers) if (front(off) || (blocking && held==="shield")) hand(held,off);
}

export async function loadMapArt(loadImage) {
  const names=new Set(["terrain/village","terrain/city","terrain/hall","terrain/archives","terrain/crypt-wall",
    ...cryptChambers.map((c,i)=>"terrain/crypt-"+i),
    "prop/chest","prop/chestOpen","prop/stone","prop/brazier","prop/bench","prop/lantern",
    "prop/crate","prop/awning","prop/tent","prop/flowers","prop/archiveLectern","icon/silverleaf"]);
  for (const name of palaceFurnishings) names.add("prop/"+name);
  for (const n of [...Object.values(faces),...Object.values(foes),...Object.values(sideFoes).map(s=>s[0])]) names.add("actor/"+n);
  for (const f of sceneFolk) names.add("actor/"+f.id);
  for (const id of directionalResidents) for (const direction of Object.keys(facings)) names.add(`actor/${id}-${direction}`);
  for (let i=0;i<12;i++) names.add("actor/hero-"+i);
  for (const name of heroMotionSprites) names.add("actor/"+name);
  for (const pose of ["a","b"]) for (const direction of Object.keys(facings)) names.add(`actor/hero-attack-${pose}-${direction}`);
  for (const sprite of combatSprites) names.add("combat/"+sprite);
  const [loaded,sceneArt]=await Promise.all([
    Promise.all([...names].map(async name=>[name,await loadImage(new URL(name+".png",name.startsWith("combat/")?assetsRoot:roots))])),
    loadSceneArt(loadImage)
  ]);
  // Scenery from the editor (scene-art.js): ground textures and every palette sprite.
  const images=new Map([...sceneArt,...loaded]);
  // frame: {camera, atmosphere, itemIcons, surfaces, scale}; see createGameRuntime.
  // The tracker remembers each body between frames (steps, wind-ups, the fallen).
  const motion=new MotionTracker();
  return (ctx,view,frame={})=>drawMapArt(ctx,view,images,frame,motion);
}

function insideCamera(camera,x,y,w) {
  return !camera || Math.abs(camera.x-x)<camera.viewW/2+w && Math.abs(camera.y-y)<camera.viewH/2+w;
}

function drawPortalLight(ctx,camera,phase) {
  const [x,y]=cryptArch.rune;
  if (!insideCamera(camera,x,y,55)) return;
  const [sillX,sillY]=outdoorPassages.portal.position;
  const pulse=(1-Math.cos(phase*Math.PI*2))/2;
  ctx.save();ctx.beginPath();
  for (const [i,[vx,vy]] of cryptArch.outline.entries()) {
    if (i===0) ctx.moveTo(vx,vy);
    else ctx.lineTo(vx,vy);
  }
  ctx.closePath();ctx.clip();
  const glow=ctx.createRadialGradient(x,y,1,x,y,23);
  glow.addColorStop(0,`rgba(199,150,255,${.16+pulse*.2})`);
  glow.addColorStop(1,"rgba(119,74,182,0)");
  ctx.fillStyle=glow;ctx.fillRect(x-24,y-24,48,48);
  ctx.restore();

  ctx.save();ctx.translate(sillX,sillY+3);ctx.scale(1,.32);
  const reflection=ctx.createRadialGradient(0,0,1,0,0,21);
  reflection.addColorStop(0,`rgba(176,126,239,${.20+pulse*.16})`);
  reflection.addColorStop(1,"rgba(119,74,182,0)");
  ctx.fillStyle=reflection;ctx.fillRect(-21,-21,42,42);
  ctx.restore();
}

function fixtures(view,atmosphere=true) {
  const {zone,progress}=view;
  const props=[];
  const anchored=(sprite,point,w,height)=>{
    props.push({sprite,x:point[0],y:point[1],w,height});
  };
  if (zone==="village" || zone==="city") anchored("bench",waitingPlaces[zone].seats[0].base,34);
  if (zone==="village") {
    const [x,y]=markedStone.base;
    props.push({sprite:"stone",x,y,w:markedStone.width,clue:progress.markedStone && view.objective?.id==="oldstone"});
    for (const [sprite,point,w] of paintedFixtures.village) anchored(sprite,villageAt(...point),w);
    if (progress.bridgeWork==="lanterna") anchored("lantern",crossingArt.lamp,16);
    if (progress.bridgeWork==="abrigo") {
      const [x,y]=crossingArt.shelter;
      anchored("awning",[x,y],40);
      anchored("bench",[x,y+3],27);
    }
    const pulse=.5+.5*Math.sin((view.environment?.seconds??0)*3.2);
    const trackingHerbs=view.objective?.id==="herbs" && view.objective.status==="em andamento";
    for (const id of ["herb_north","herb_east","herb_south"]) if (!progress.harvested.includes(id)) {
      const [x,y]=regions.village.sites[id];
      props.push({sprite:"silverleaf",key:"icon/silverleaf",x,y:y-3,w:trackingHerbs?20:12,herb:trackingHerbs?(atmosphere?pulse:.5):null,depth:0});
    }
  } else if (zone==="city") {
    for (const [sprite,point,w] of paintedFixtures.city) anchored(sprite,cityAt(...point),w);
  } else if (castleFurniture[zone]) {
    props.push(...castleFurniture[zone]);
  } else if (zone==="crypt") {
    for (const {id,...placement} of cryptScenery) {
      const sprite=id==="crypt_inscription"?"stone":id==="crypt_altar"?"stoneAltar":
        progress.opened?.[id]?"chestOpen":"chest";
      props.push({sprite,...placement,light:id==="crypt_altar" && !progress.opened?.[id]?26:0});
    }
    for (const placement of cryptBraziers) props.push({sprite:"brazier",...placement,light:39});
  }
  return props;
}

const warmStops=[[0,.24,"246,176,94"],[1,0,"235,143,70"]];
function drawWarmLights(ctx,camera,props,paint,atmosphere) {
  const warm={...paint,stops:warmStops};
  for (const {x,y,light,lightOffset=-7,lightX=0} of props) {
    if (!light || !insideCamera(camera,x,y,light)) continue;
    const phase=x*.73+y*.31;
    const flame=atmosphere?.89+.07*Math.sin(paint.time*5+phase)+.04*Math.sin(paint.time*9+2*phase):1;
    drawGlow(ctx,x+lightX,y+lightOffset,light,"246,176,94",flame,warm);
    if (lightOffset<=-16)
      drawGlow(ctx,x+lightX,y,light*1.6,"246,176,94",flame*.65,warm);
  }
}


// An item left on the ground: a shadow, its icon at a readable size and a ring when it can be picked up.
const pileGlow={uncommon:"140,214,140",rare:"120,172,245",epic:"196,150,240",legendary:"245,198,112"};
function drawPile(ctx,pile,icons,scale,phase) {
  const item=itemFor(pile.id), icon=item && icons?.get(itemIcon(item));
  const size=Math.round(16*scale), x=Math.round(pile.x), y=Math.round(pile.y);
  ctx.save();
  ctx.fillStyle="rgba(12,14,12,.38)";
  ctx.beginPath();ctx.ellipse(x,y,size*.62,size*.24,0,0,Math.PI*2);ctx.fill();
  if (pile.near) {
    ctx.strokeStyle=`rgba(244,223,173,${.55+.3*phase})`;ctx.lineWidth=1;
    ctx.beginPath();ctx.ellipse(x,y,size*.78,size*.32,0,0,Math.PI*2);ctx.stroke();
  }
  // Peças raras ou melhores brilham na cor da raridade, como no inventário.
  const tint=pileGlow[item?.rarity];
  if (tint) {
    ctx.fillStyle=`rgba(${tint},${((item.rarity==="epic"||item.rarity==="legendary"?.28:.18)+.14*phase).toFixed(3)})`;
    ctx.beginPath();ctx.ellipse(x,y-size*.35,size*.62,size*.5,0,0,Math.PI*2);ctx.fill();
  }
  if (icon) {
    const k=size/Math.max(icon.width,icon.height),lift=Math.round(phase*1.5);
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(icon,x-icon.width*k/2,y-icon.height*k-1-lift,icon.width*k,icon.height*k);
    // Um brilho em cruz passa pelo canto do item de tempos em tempos.
    if (phase>.8) {
      const a=(phase-.8)/.2,gx=x+size*.28,gy=y-size*.8-lift,r=1+a*2.2*scale;
      ctx.fillStyle=`rgba(255,250,228,${(.9*a).toFixed(3)})`;
      ctx.fillRect(gx-r,gy-.4,r*2,.8);ctx.fillRect(gx-.4,gy-r,.8,r*2);
    }
  } else {
    ctx.fillStyle="#c9b48a";ctx.fillRect(x-size/3,y-size*.7,size*.66,size*.6);
  }
  ctx.restore();
}

const lightCache={};
function sceneLights(zone) {
  if (lightCache[zone]) return lightCache[zone];
  const at=zone==="village"?villageAt:zone==="city"?cityAt:null;
  return lightCache[zone]=!at?[]:Object.entries(paintedLights[zone]??{}).flatMap(([kind,points])=>
    points.map(([x,y])=>{const [wx,wy]=at(x,y);return {x:wx,y:wy,kind};}));
}

// Lamps and fires placed in the editor light up at night like the painted ones.
const sceneryLightKinds={lantern:["lamp",18],brazier:["fire",20],stoneHearth:["fire",12],campfire:["fire",7],floorCandles:["lamp",14],candles:["lamp",8]};
function sceneryLights(scene) {
  if (!scene) return [];
  return scene.objetos.filter(o=>sceneryLightKinds[o.peca]).map(o=>{
    const [kind,rise]=sceneryLightKinds[o.peca];
    return {x:o.x,y:o.y-rise*(o.escala??1),kind};
  });
}

// The south arch is baked into the city painting. Reveal the passage under
// the raised grille as the player steps between the two towers.
function drawGatePassage(ctx,ground,player) {
  const [cx,cy]=outdoorPassages.city.position;
  const distance=Math.hypot(player.x-cx,Math.min(0,player.y-cy));
  if (distance>=117) return;
  ctx.save();
  ctx.globalAlpha=Math.min(1,(117-distance)/44);
  ctx.translate(cx,cy);
  const shade=ctx.createLinearGradient(0,-69,0,22);
  shade.addColorStop(0,"rgba(19,13,8,0)");
  shade.addColorStop(.38,"rgba(19,13,8,.56)");
  shade.addColorStop(.68,"rgba(19,13,8,.68)");
  shade.addColorStop(1,"rgba(19,13,8,.1)");
  ctx.drawImage(ground,918,721,88,146,-26,-68,52,88);
  ctx.fillStyle=shade;ctx.fillRect(-26,-68,52,88);
  for (const edge of [-26,23]) {
    ctx.fillStyle="rgba(24,17,12,.63)";ctx.fillRect(edge,-63,3,82);
    ctx.fillStyle="rgba(237,190,115,.7)";ctx.fillRect(edge+1,-63,1,82);
  }
  ctx.restore();
}

// Só suavize o morador quando a ordenação por profundidade o coloca sobre o herói.
export function residentVisibility(hero,person,height) {
  const dy=person.y-hero.y;
  if (dy<=0 || dy>=height) return 1;
  const overlap=Math.max(0,1-Math.abs(person.x-hero.x)/(height*.55));
  return 1-.72*Math.min(1,overlap*1.45)*Math.min(1,(height-dy)/(height*.55));
}

function residentPose(state,time,hero,person,height) {
  const pose=actorPose(state,time,gaitOf("resident"));
  pose.alpha*=residentVisibility(hero,person,height);
  return pose;
}

function drawMapArt(ctx,view,images,{camera,beginForeground,atmosphere=true,itemIcons,surfaces,scale=1,flash=()=>0,alert=()=>0},motion=new MotionTracker()) {
  const time=view.environment?.seconds??0;
  const paint={surfaces,scale,time,detail:camera?.zoom??1};
  const air=view.environment.outdoors && atmosphere
    ? {...view,environment:{...view.environment,...weatherBlend(view.environment)}} : view;
  if (air.environment.outdoors) {
    const {hour,rain=0,mist=0}=air.environment;
    const night=nightLevel(hour);
    const strength=.26*(1-night)*(1-.85*rain-.7*mist);
    if (atmosphere && strength>.02) paint.sun={strength,shear:Math.max(-.64,Math.min(.64,(13-hour)*.105))};
    paint.moon=atmosphere?night:0;
  }
  // Bodies always move: the wind-up and the fall are combat signals, not decoration.
  const animate=true;
  motion.frame(view.zone,time,view.zone==="crypt"?view.progress?.chamber:null);
  const map=districts[view.zone];
  const scene=view.scenery??null;
  const crypt=view.zone==="crypt"?cryptChamberRect(view.progress?.chamber??0):null;
  const placedLights=sceneryLights(scene);
  paint.lights=placedLights.length?[...sceneLights(view.zone),...placedLights]:sceneLights(view.zone);
  const ground=images.get(crypt?"terrain/crypt-"+(view.progress?.chamber??0):"terrain/"+view.zone);
  const [width,height]=map?.size??(scene?.base==="vazio"?sceneSize(scene):[600,420]);
  const actorScale=map?.actorScale??1;
  ctx.imageSmoothingEnabled=false;
  // The crypt draws only the chamber where the hero stands: each one is its own small map.
  const [gx,gy,gw,gh]=crypt?[crypt.x,crypt.y,crypt.w,crypt.h]:[-width/2,-height/2,width,height];
  // O piso pintado no editor precisa ficar entre o terreno e os detalhes da sala.
  const bakedCrypt=crypt && ground && surfaces?.create && !scene?.chao?.linhas?.length;
  if (bakedCrypt) {
    const {chamber=0,style=0}=view.progress;
    surfaces.draw(ctx,"crypt:ground:"+chamber+":"+style,gx,gy,gw,gh,target=>{
      target.save();
      try {
        target.imageSmoothingEnabled=false;
        target.translate(-gx,-gy);
        target.drawImage(pixelArt(ground,gw,gh,surfaces),gx,gy,gw,gh);
        drawCryptDecor(target,{},crypt,chamber,style);
        drawCryptFloorMarks(target,{},cryptChambers[chamber].center,style,chamber);
      } finally {target.restore();}
    });
  } else if (ground && castleFurniture[view.zone]) drawCastleFloor(ctx,ground,view.zone,width,height,surfaces,scale);
  else {
    const paintGround=(ctx,camera)=>{
      if (ground) ctx.drawImage(pixelArt(ground,gw,gh,surfaces),gx,gy,gw,gh);
      else {ctx.fillStyle=crypt?"#2a2630":"#2f3d2a";ctx.fillRect(gx,gy,gw,gh);}
      if (map) drawDistrict(ctx,view.zone,images,images.get("terrain/village"),ground,camera,(img,w,h)=>pixelArt(img,w,h,surfaces));
    };
    // Desenhe as fachadas em coordenadas fixas para que os recortes não
    // oscilem durante a caminhada. O portão e os atores continuam dinâmicos.
    if (map && ground && beginForeground && scale===1 && surfaces?.create) {
      surfaces.draw(ctx,"district/"+view.zone,gx,gy,gw,gh,target=>{
        target.save();
        try {
          target.translate(-gx,-gy);
          target.imageSmoothingEnabled=false;
          paintGround(target,null);
        } finally {target.restore();}
      });
    } else paintGround(ctx,camera);
  }
  if (view.zone==="city" && ground) drawGatePassage(ctx,ground,view.player);
  if (scene) drawSceneGround(ctx,scene,images,{surfaces,scale,
    view:camera?{x:camera.x-camera.viewW/2,y:camera.y-camera.viewH/2,w:camera.viewW,h:camera.viewH}:null});
  if (view.zone==="village") drawPortalLight(ctx,camera,atmosphere?view.environment.seconds%4/4:0);
  const props=[...fixtures(view,atmosphere),...sceneProps(scene)];
  if (view.zone==="crypt") {
    const chamber=view.progress.chamber??0,style=view.progress.style??0;
    if (!bakedCrypt) {
      drawCryptDecor(ctx,paint,crypt,chamber,style);
      drawCryptFloorMarks(ctx,paint,cryptChambers[chamber].center,style,chamber);
    }
    for (const [i,[x,y,w,h]] of view.progress.masonry.entries())
      props.push({wall:true,seed:i+chamber,x:x+w/2,y:y+h,w,h,style,origin:crypt.x+crypt.w/2});
    for (const [x,y] of cryptSconces(crypt,(view.progress.gates??[]).filter(g=>g.side==="north").map(g=>[g.span[0],g.span[2]])))
      props.push({sconce:true,x,y,w:10,light:0});
  }
  if (castleFurniture[view.zone]) {
    const dark=nightLevel(view.environment.hour);
    ctx.fillStyle=`rgba(26,25,52,${.045+.26*dark})`;
    ctx.fillRect(gx,gy,gw,gh);
  }
  if (view.zone==="crypt" || castleFurniture[view.zone]) drawWarmLights(ctx,camera,props,paint,atmosphere);
  if (beginForeground) ctx=beginForeground();
  if (atmosphere && air.environment.outdoors) drawRainSplashes(ctx,camera,air.environment);
  const charging=[];
  if (view.zone==="crypt") for (const e of view.enemies)
    if (e.technique && !e.fading) drawTechnique(ctx,e);
  const depth=[];
  for (const {outline,y,left,top,w,h} of map?.roofs??[]) {
    if (!insideCamera(camera,left+w/2,top+h/2,Math.max(w,h))) continue;
    depth.push({y,draw:()=>{
      const roof=pixelArt(ground,width,height,surfaces);
      ctx.save();ctx.beginPath();
      for (const [i,[x,y]] of outline.entries()) {
        if (i===0) ctx.moveTo(x,y);
        else ctx.lineTo(x,y);
      }
      ctx.closePath();ctx.clip();
      ctx.drawImage(roof,-width/2,-height/2,width,height);
      ctx.restore();
    }});
  }
  for (const p of props) if (insideCamera(camera,p.x,p.y,p.w*1.8))
    depth.push({y:p.y,draw:()=>p.sconce?drawSconce(ctx,p.x,p.y,time,atmosphere):p.wall?drawCryptObstacle(ctx,paint,p,images.get("terrain/crypt-wall")):p.scene?drawSceneObject(ctx,images.get(p.key),p,paint):drawProp(ctx,images,p,surfaces)});
  for (const {span,open} of view.progress.gates??[]) {
    depth.push({y:span[1]+span[3],draw:()=>drawCryptGate(ctx,span,open,view.progress.style??0,paint)});
  }
  if (view.zone==="hall" && ground) {
    depth.push({y:archiveDoor.span[1],draw:()=>drawArchiveThreshold(ctx,ground,view.progress.archiveOpen)});
  }
  const hero=view.player;
  let residentMarker=null;
  for (const a of view.residents) {
    const directional=directionalResidents.has(a.id);
    const selected=view.interactionPoint?.person && view.interactionPoint.x===a.x && view.interactionPoint.y===a.y;
    let facing=Object.hasOwn(facings,a.facing)?a.facing:"down";
    if (selected && !a.frame && !hero.attack && !view.panel) {
      const dx=hero.x-a.x,dy=hero.y-a.y;
      if (Math.hypot(dx,dy)>3) facing=Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up");
    }
    const key=directional?`${a.id}-${facing}`:faces[a.id]??"worker";
    const state=motion.track("r:"+a.id,{x:a.x,y:a.y,facing,kind:"resident",selected:selected && !hero.attack && !view.panel});
    if (!insideCamera(camera,a.x,a.y,45)) continue;
    depth.push({y:a.y,draw:()=>{
      const height=residentHeight*(residentBuild[a.id]??1)*actorScale;
      const pose=residentPose(state,time,hero,a,height);
      actor(ctx,images,a,key,height,!directional && facing==="left",0,pose,paint);
      if (view.panel || selected || view.objective?.resident!==a.id) return;
      residentMarker={x:Math.round(a.x),y:Math.round(a.y-height-9)};
    }});
  }
  // Moradores postos no editor: parados, viram para o herói quando ele chega perto e dizem
  // a fala num balão. Não bloqueiam o corpo (scenes.js).
  const bubbles=[];
  for (const [i,m] of (scene?.moradores??[]).entries()) {
    const close=Math.hypot(hero.x-m.x,hero.y-m.y);
    const mirror=close<70?hero.x<m.x-4:!!m.espelhar;
    const state=motion.track("m:"+i,{x:m.x,y:m.y,facing:mirror?"left":"right",kind:"resident"});
    if (!insideCamera(camera,m.x,m.y,45)) continue;
    const height=residentHeight*actorScale;
    depth.push({y:m.y,draw:()=>actor(ctx,images,m,m.figura,height,mirror,0,residentPose(state,time,hero,m,height),paint)});
    if (m.fala && close<46 && !view.panel) bubbles.push({x:m.x,y:m.y-height-4,text:m.fala});
  }
  // Townsfolk walking the streets of Vadronia (ambient-folk.js): no collision, no save.
  for (const f of ambientFolk(view.zone,time,view.environment?.hour??12,view.environment?.weather)) {
    const state=motion.track("f:"+f.id,{x:f.x,y:f.y,facing:f.facing,kind:"resident"});
    if (!insideCamera(camera,f.x,f.y,45)) continue;
    const height=residentHeight*actorScale;
    depth.push({y:f.y,draw:()=>actor(ctx,images,f,f.sprite,height,f.facing==="left",0,residentPose(state,time,hero,f,height),paint)});
  }
  // Foes close enough to matter show their life and a red mark under the feet, so a
  // wolf on painted grass or a glyph creature on the crypt floor reads as hostile at once.
  const near=e=>Math.hypot(e.x-hero.x,e.y-hero.y)<foeSight;
  for (const e of view.enemies) {
    const side=(e.facing==="left" || e.facing==="right") && images.get("actor/"+sideFoes[e.kind]?.[0])?sideFoes[e.kind]:null;
    const height=(side?.[1]??largeEnemies[e.kind]??enemyHeight)*actorScale;
    const name=side?.[0]??foes[e.kind]??"outlaw",mirror=e.facing==="left",hit=flash(e.id);
    const target=e.windupGuard?view.residents.find(a=>a.id==="konrad")??hero:hero;
    const state=motion.track("e:"+e.id,{technique:e.technique,broken:e.broken,x:e.x,y:e.y,windup:e.windup,facing:e.facing,hit,kind:e.kind,
      toward:target,look:{sprite:name,height,mirror}});
    if (!insideCamera(camera,e.x,e.y,82)) continue;
    if (e.windup>0 && !e.fading) {
      if (view.zone==="crypt" && (e.kind==="sentry" || e.kind==="rune_wisp")) {
        drawAim(ctx,e,target,state.charge);
        charging.push({x:e.x,y:e.y-height*.48*Math.min(1,(1-state.charge)*4),charge:state.charge});
      } else drawBlowWarning(ctx,e,state,target,time);
    }
    depth.push({y:e.y,draw:()=>{
      const pose=animate?actorPose({...state,fading:e.fading},time,gaitOf(e.kind)):null;
      if (!e.fading) foeRing(ctx,e,height,near);
      actor(ctx,images,e,name,height,mirror,hit,pose,paint);
      const bar=e.fading?null:foeBar(ctx,e,height+(pose?.lift??0),near,time,hero,heroHeight*actorScale);
      const y=bar?.y??e.y-height-7-(pose?.lift??0);
      const spotted=e.fading?0:alert(e.id);
      if (spotted>0) drawSpotted(ctx,bar?.center??e.x,y,spotted);
      // Poise under the life bar for foes that keep their swing through light blows; once the
      // stance breaks, three sparks circle the head while the foe reels.
      if (e.broken>0) {
        const turn=view.environment.seconds*7;
        ctx.fillStyle="#ffd27a";
        for (let i=0;i<3;i++) {
          const a=turn+i*Math.PI*2/3;
          ctx.fillRect(Math.round((bar?.center??e.x)+Math.cos(a)*10)-1.5,Math.round(y-5+Math.sin(a)*3.5)-1.5,3,3);
        }
      } else if (e.poise>0 && bar) {
        ctx.fillStyle="#2e2630";ctx.fillRect(bar.x,y+5,bar.w,2);
        ctx.fillStyle="#e9e2c8";ctx.fillRect(bar.x,y+5,bar.w*e.poise,2);
      }
    }});
  }
  motion.settle(id=>id.startsWith("e:"));
  // Fallen foes topple or come apart for a moment instead of vanishing on the killing blow.
  if (animate) for (const body of motion.fallen) if (insideCamera(camera,body.x,body.y,82))
    depth.push({y:body.y-.25,draw:()=>{
      const pose=actorPose({seed:body.seed,side:body.side,death:body.age/deathTime,dissolve:body.dissolve},time,gaitOf(body.kind));
      actor(ctx,images,body,body.sprite,body.height,body.mirror,0,pose,paint);
    }});
  const pulse=atmosphere?(1-Math.cos((view.environment.seconds%1.6)/1.6*Math.PI*2))/2:.5;
  for (const pile of view.ground??[]) if (insideCamera(camera,pile.x,pile.y,20))
    depth.push({y:pile.y-.5,draw:()=>drawPile(ctx,pile,itemIcons,actorScale,pulse)});
  const p=view.player;
  const trail=motion.effects??=new EffectTrail();
  trail.frame(view.zone,time,p,heroFrame(images,p,heroHeight*actorScale));
  if (atmosphere) drawDust(ctx,trail,actorScale);
  if (trail.ghosts.length) depth.push({y:p.y-.1,draw:()=>drawDodgeGhosts(ctx,trail,images,paint)});
  const heroGlow=flash("player"),heroState=motion.track("hero",{x:p.x,y:p.y,hit:heroGlow,kind:"hero"});
  depth.push({y:p.y,draw:()=>drawHero(ctx,images,p,heroHeight*actorScale,actorScale,itemIcons,heroGlow,
    animate?time:0,animate?heroState.recoil:0,paint,camera)});
  depth.sort((a,b)=>a.y-b.y);
  for (const node of depth) node.draw();
  for (const shot of view.projectiles) {
    if (shot.type==="orb" && view.zone==="crypt") continue;
    drawShotTrail(ctx,shot,time,actorScale);
    if (shot.type!=="orb") {
      gearSprite(ctx,images,"arrow",shot.x-5*actorScale,shot.y-5*actorScale,15*actorScale,Math.atan2(shot.vy,shot.vx));
    } else {
      ctx.fillStyle="#7754a7";ctx.beginPath();ctx.arc(shot.x,shot.y,4,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#dec3ff";ctx.beginPath();ctx.arc(shot.x,shot.y,2,0,Math.PI*2);ctx.fill();
    }
  }
  drawSlash(ctx,p,time);
  if (view.zone==="crypt") drawCryptDarkness(ctx,camera,
    cryptLights(view,props,placedLights,{seconds:time,flicker:atmosphere}),
    {style:view.progress.style??0,surfaces,seconds:time,effects:atmosphere});
  if (view.zone==="crypt") {
    for (const core of charging) drawOrb(ctx,core,time,core.charge);
    for (const shot of view.projectiles) if (shot.type==="orb") drawOrb(ctx,shot,time);
  }
  drawAmbientBack(ctx,air,camera,atmosphere);
  drawAmbientSky(ctx,air,camera,atmosphere);
  drawOutdoorAtmosphere(ctx,air.environment,camera,width,height,atmosphere,paint.lights,paint);
  if (paint.moon>.01) {
    ctx.save();
    ctx.globalCompositeOperation="screen";
    drawGlow(ctx,hero.x,hero.y-10,36,"255,172,93",paint.moon*.07,paint);
    ctx.restore();
  }
  drawAmbientFront(ctx,air,camera,atmosphere);
  if (view.zone==="village" && view.progress.bridgeWork==="lanterna" && view.progress.bridgeSurveyed) {
    const [x,y]=crossingArt.lamp;
    const intensity=nightLevel(view.environment.hour);
    if (intensity) {
      drawGlow(ctx,x+5,y-14,44,"245,197,103",.38*intensity,paint);
      drawGlow(ctx,x+5,y-14,7,"255,207,110",.84*intensity,paint);
    }
  }
  if (!view.panel) return overlay=>{
    for (const b of bubbles) drawSpeech(overlay,b);
    if (residentMarker) {
      overlay.save();
      overlay.translate(residentMarker.x,residentMarker.y);
      overlay.scale(1/paint.detail,1/paint.detail);
      diamond(overlay,8,surfaces);
      overlay.restore();
    }
    drawGuide(overlay,view,camera,atmosphere,surfaces);
    drawInteractionKey(overlay,view,camera);
  };
}

// Balão de fala de um morador do editor, acima da cabeça, em unidades do mundo.
function drawSpeech(ctx,{x,y,text}) {
  ctx.save();
  ctx.font="7px system-ui, sans-serif";
  const lines=wrapText(ctx,text,96).slice(0,4);
  const w=Math.max(...lines.map(l=>ctx.measureText(l).width))+10,h=lines.length*9+6;
  const left=Math.round(x-w/2),top=Math.round(y-h-5);
  ctx.fillStyle="rgba(250,244,226,.95)";ctx.fillRect(left,top,w,h);
  ctx.fillRect(Math.round(x)-2,top+h,4,2);ctx.fillRect(Math.round(x)-1,top+h+2,2,2);
  ctx.strokeStyle="rgba(60,44,28,.9)";ctx.lineWidth=.8;ctx.strokeRect(left+.4,top+.4,w-.8,h-.8);
  ctx.fillStyle="#2a2018";
  lines.forEach((line,i)=>ctx.fillText(line,left+5,top+10+i*9));
  ctx.restore();
}

// Distance at which a foe's life bar and mark appear (about two thirds of the screen at 1.5 zoom).
const foeSight=230;
function foeRing(ctx,e,height,near) {
  const rx=Math.max(9,height*.32),ry=rx*.42;
  ctx.save();
  ctx.globalAlpha=near(e)?.85:.45;
  ctx.fillStyle="rgba(170,38,34,.22)";ctx.strokeStyle=e.windup>0?"#ffcf6e":"#d9493f";ctx.lineWidth=1.2;
  ctx.beginPath();ctx.ellipse(e.x,e.y+1,rx,ry,0,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.restore();
}
// A blow being wound up marks the ground it will reach. A melee foe strikes everything within
// its reach (the hit test is a circle), so the warning is a circle that fills from the foe
// outward as the swing charges and flares pale just before it lands: step out or dodge.
// An archer or a sentry draws a thin aim line toward the hero instead.
function drawBlowWarning(ctx,e,state,hero,time) {
  const blow=blowReach(e.kind);
  if (!blow) return;
  const charge=Math.max(0,Math.min(1,state.charge??0)),ready=charge>.8;
  ctx.save();
  if (blow.ranged) {
    const dx=hero.x-e.x,dy=hero.y-e.y,d=Math.hypot(dx,dy)||1,len=Math.min(d,blow.reach);
    ctx.setLineDash?.([5,4]);ctx.lineDashOffset=-time*30;
    ctx.strokeStyle=`rgba(255,${ready?220:120},90,${.25+.5*charge})`;ctx.lineWidth=1.2;
    ctx.beginPath();ctx.moveTo(e.x,e.y-6);ctx.lineTo(e.x+dx/d*len,e.y-6+dy/d*len);ctx.stroke();
    ctx.restore();
    return;
  }
  const rx=blow.reach,ry=rx,y=e.y;
  ctx.fillStyle="rgba(200,40,30,.10)";
  ctx.beginPath();ctx.ellipse(e.x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
  if (charge>0) {
    ctx.fillStyle=`rgba(225,70,40,${.16+.14*charge})`;
    ctx.beginPath();ctx.ellipse(e.x,y,rx*charge,ry*charge,0,0,Math.PI*2);ctx.fill();
  }
  ctx.strokeStyle=ready?`rgba(255,236,190,${.6+.3*Math.sin(time*40)})`:"rgba(230,80,52,.6)";
  ctx.lineWidth=ready?1.6:1;
  ctx.beginPath();ctx.ellipse(e.x,y,rx,ry,0,0,Math.PI*2);ctx.stroke();
  ctx.restore();
}
// The foe has just seen the hero: a red mark jumps out over its head, holds and fades, so a
// pack waking up across the field reads at once. k runs 0..1 over the mark's life.
function drawSpotted(ctx,x,y,k) {
  const pop=k<.18?k/.18:1,scale=k<.18?.6+.6*pop:1.2-.2*Math.min(1,(k-.18)/.2);
  const alpha=k>.7?Math.max(0,1-(k-.7)/.3):1;
  ctx.save();
  ctx.globalAlpha=alpha;ctx.translate(x,y-8-2*pop);ctx.scale(scale*.7,scale*.7);
  ctx.fillStyle="rgba(20,8,8,.9)";
  ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(7,-1);ctx.lineTo(0,9);ctx.lineTo(-7,-1);ctx.closePath();ctx.fill();
  ctx.fillStyle="#e2483a";
  ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(5.5,-1);ctx.lineTo(0,7);ctx.lineTo(-5.5,-1);ctx.closePath();ctx.fill();
  ctx.fillStyle="#fff2df";ctx.fillRect(-1,-6,2,6);ctx.fillRect(-1,2,2,2);
  ctx.restore();
}
// Recent damage stays on the bar as a pale chip that drains after a moment, so every blow
// shows how much it took. Presentation only: keyed by the foe's id, forgotten when it falls.
const barChips=new Map();
function chipOf(e,time) {
  const chip=barChips.get(e.id);
  if (!chip || e.hp>chip.shown || time<chip.time) {barChips.set(e.id,{shown:e.hp,last:e.hp,time,since:time});return e.hp;}
  if (e.hp<chip.last) {chip.last=e.hp;chip.since=time;}
  const dt=time-chip.time;chip.time=time;
  if (time-chip.since>.35) chip.shown=Math.max(e.hp,chip.shown-e.maxHp*.9*dt);
  if (barChips.size>64) barChips.delete(barChips.keys().next().value);
  return chip.shown;
}
function foeBar(ctx,e,height,near,time,hero,bodyHeight) {
  const hurt=e.hp<e.maxHp;
  const chip=chipOf(e,time);
  if (!near(e) && !hurt && !(e.windup>0)) return null;
  const w=height>=44?38:28;
  let center=e.x,y=Math.round(e.y-height-8);
  // Na frente do herói, ancore a barra ao lado do inimigo, abaixo dos números.
  if (Math.abs(hero.x-e.x)<w/2+10 && y<=hero.y+4 && y+8>=hero.y-bodyHeight) {
    center+=(e.x>=hero.x?1:-1)*(w/2+15);
    y=Math.round(e.y-height*.44);
  }
  const x=Math.round(center-w/2);
  const life=Math.max(0,e.hp)/e.maxHp,trail=Math.max(0,chip)/e.maxHp;
  ctx.fillStyle="rgba(14,10,12,.92)";ctx.fillRect(x-1.5,y-1.5,w+3,7);
  ctx.fillStyle="#3a1d20";ctx.fillRect(x,y,w,4);
  if (trail>life) {ctx.fillStyle="#f4e3c0";ctx.fillRect(x+w*life,y,w*(trail-life),4);}
  ctx.fillStyle=life<=.3?"#ff6d52":"#d8463d";ctx.fillRect(x,y,w*life,4);
  ctx.fillStyle="rgba(255,255,255,.28)";ctx.fillRect(x,y,w*life,1.2);
  // Ticks every quarter, so a big foe's bar reads at a glance.
  ctx.fillStyle="rgba(14,10,12,.6)";
  for (let i=1;i<4;i++) ctx.fillRect(Math.round(x+w*i/4),y,.8,4);
  // The blow being wound up: an amber mark above the bar, the cue to dodge or raise the shield.
  if (e.windup>0) {
    ctx.save();
    ctx.font="bold 11px system-ui, sans-serif";ctx.textAlign="center";
    ctx.lineWidth=3;ctx.strokeStyle="rgba(20,12,8,.9)";ctx.strokeText("!",center,y-3);
    ctx.fillStyle="#ffcf6e";ctx.fillText("!",center,y-3);
    ctx.restore();
  }
  return {x,y,w,center};
}
const guideMargin=26;
function trackedPoint(view) {
  const p=view.player;
  return view.guide?.reduce((best,q)=>!best ||
    Math.hypot(q.x-p.x,q.y-p.y)<Math.hypot(best.x-p.x,best.y-p.y)?q:best,null);
}
function guideOnScreen(point,w,h) {
  return point.x>guideMargin && point.x<w-guideMargin && point.y>guideMargin && point.y<h-guideMargin;
}
function projectGuide(point,camera) {
  const {x,y}=camera.offset();
  return {x:(point.x+x)*camera.zoom,y:(point.y+y)*camera.zoom};
}

// The objective over a location stays in the world. Named residents carry a marker already.
function drawGuide(ctx,view,camera,atmosphere,surfaces) {
  const target=trackedPoint(view);
  if (!target || !camera || !guideOnScreen(projectGuide(target,camera),camera.screenW,camera.screenH)) return;
  const p=view.player;
  const person=view.objective?.resident && view.residents.some(r=>r.id===view.objective.resident &&
    Math.abs(r.x-target.x)<2 && Math.abs(r.y-target.y)<2);
  if (person || Math.hypot(target.x-p.x,target.y-p.y)<=28 ||
      view.interactionPoint && Math.hypot(target.x-view.interactionPoint.x,target.y-view.interactionPoint.y)<2) return;
  const bob=atmosphere?Math.sin(view.environment.seconds*3.2)*2:0;
  ctx.save();
  // Mark a hunted creature next to its feet, clear of the face and attack cues.
  const enemy=view.enemies.find(e=>!e.fading && Math.hypot(e.x-target.x,e.y-target.y)<2);
  if (enemy) {
    const side=target.x>camera.x?-1:1;
    ctx.translate(target.x+side*(largeEnemies[enemy.kind]??enemyHeight)*.65,target.y-9+bob);
  } else ctx.translate(target.x,target.y-30+bob);
  ctx.scale(1/camera.zoom,1/camera.zoom);
  diamond(ctx,7,surfaces);
  ctx.restore();
}

/** Walk inward along the bearing until the whole marker fits clear of the visible HUD. */
export function edgeGuidePoint(target,w,h,occupied) {
  if (guideOnScreen(target,w,h)) return null;
  const cx=w/2,cy=h/2,dx=target.x-cx,dy=target.y-cy;
  const length=Math.hypot(dx,dy);
  if (length===0) return null;
  const edge=Math.min((cx-guideMargin)/(Math.abs(dx)||1e-6),(cy-guideMargin)/(Math.abs(dy)||1e-6));
  const clearance=18;
  for (let distance=edge*length;distance>0;distance-=4) {
    const x=Math.round(cx+dx*distance/length),y=Math.round(cy+dy*distance/length);
    if (occupied.some(box=>x+clearance>=box.x && x-clearance<=box.x+box.w &&
      y+clearance>=box.y && y-clearance<=box.y+box.h)) continue;
    return {x,y,angle:Math.atan2(target.y-y,target.x-x)};
  }
  return null;
}
function drawEdgeGuide(ctx,view,camera,w,h,occupied) {
  const target=trackedPoint(view);
  if (!target || !camera) return;
  const pin=edgeGuidePoint(projectGuide(target,camera),w,h,occupied);
  if (!pin) return;
  ctx.save();
  ctx.translate(pin.x,pin.y);ctx.rotate(pin.angle);
  ctx.fillStyle="#122326";ctx.strokeStyle="#251d18";ctx.lineWidth=3;
  ctx.beginPath();ctx.arc(0,0,14,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.strokeStyle="#deb66d";ctx.lineWidth=1.5;ctx.stroke();
  ctx.fillStyle="#9c7746";ctx.fillRect(-13,-1,3,2);
  ctx.fillRect(-1,-13,2,3);ctx.fillRect(-1,10,2,3);
  ctx.fillStyle="#fff0ae";
  ctx.beginPath();ctx.moveTo(11,0);ctx.lineTo(-7,-7);ctx.lineTo(-3,0);ctx.closePath();ctx.fill();
  ctx.fillStyle="#cf9445";
  ctx.beginPath();ctx.moveTo(11,0);ctx.lineTo(-7,7);ctx.lineTo(-3,0);ctx.closePath();ctx.fill();
  ctx.restore();
}
// A great foe engaged in a fight gets its name and a wide life bar above the prompt line.
function drawFoeBanner(ctx,view,w,h) {
  const p=view.player;
  const boss=view.enemies?.filter(e=>e.name && largeEnemies[e.kind]>=42 && !e.fading &&
    Math.hypot(e.x-p.x,e.y-p.y)<foeSight).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
  if (!boss) return;
  // In the crypt the gauges sit above the belt. Keep the central approach clear.
  const crypt=view.zone==="crypt" && h>=320;
  const x=crypt?25:Math.max(380,Math.round((w-360)/2));
  const width=crypt?Math.min(275,w-50):Math.min(360,w-x-17);
  if (width<150) return;
  const y=!crypt && view.letter?92:41;
  ctx.fillStyle="rgba(16,14,16,.86)";ctx.fillRect(x-8,y-20,width+16,36);
  ctx.font="600 13px system-ui, sans-serif";ctx.fillStyle="#f0d7b0";
  const hp=`${Math.ceil(boss.hp)}/${boss.maxHp}`;
  ctx.fillText(boss.name,x,y-5,width-ctx.measureText(hp).width-8);
  ctx.font="11px system-ui, sans-serif";ctx.fillStyle="#cdbf98";ctx.fillText(hp,x+width-ctx.measureText(hp).width,y-5);
  ctx.fillStyle="#3a2023";ctx.fillRect(x,y+1,width,8);
  ctx.fillStyle=boss.windup>0 || boss.technique?"#e9a25a":"#c9433b";ctx.fillRect(x,y+1,width*Math.max(0,boss.hp)/boss.maxHp,8);
  return {x:x-8,y:y-20,w:width+16,h:36};
}
// The E key floats over what it would use, so with a crate, a chest and a person side by
// side the hero knows which one answers.
function drawInteractionKey(ctx,view,camera) {
  const at=view.interactionPoint;
  if (!at) return;
  const z=camera?.zoom||1, body=residentHeight*(districts[view.zone]?.actorScale??1);
  const lift=at.person?body+16:at.lift??22;
  ctx.save();
  // Keep the key above the hero's head when standing directly in front of a small prop.
  const aligned=Math.abs(at.x-view.player.x)<10+10/z;
  const y=aligned?Math.min(at.y-lift,view.player.y-heroHeight*(districts[view.zone]?.actorScale??1)-20/z):at.y-lift;
  // Marque a base do alvo, mesmo quando a tecla precisa subir para liberar o rosto.
  if (!aligned || at.y>view.player.y || at.y<view.player.y-body) {
    const rx=at.person?8:10;
    ctx.lineWidth=3/z;ctx.strokeStyle="rgba(31,22,16,.8)";
    ctx.beginPath();ctx.ellipse(at.x,at.y+1,rx,rx*.38,0,.08*Math.PI,.92*Math.PI);ctx.stroke();
    ctx.lineWidth=1.5/z;ctx.strokeStyle="#ffda87";ctx.stroke();
  }
  ctx.scale(1/z,1/z);
  ctx.fillStyle="rgba(20,24,26,.88)";ctx.strokeStyle="#f2d198";ctx.lineWidth=1.5;
  const key=view.keys?.interact??"E";
  ctx.font="bold 12px system-ui, sans-serif";
  const half=Math.max(9,ctx.measureText(key).width/2+5);
  const offset=camera?.offset?.()??{x:0,y:0};
  const sx=Math.round((at.x+offset.x)*z),sy=Math.round((y+offset.y)*z);
  const cx=Math.max(half+3,Math.min((camera?.screenW??Infinity)-half-3,sx));
  const cy=Math.max(12,Math.min((camera?.screenH??Infinity)-17,sy));
  ctx.translate(cx-offset.x*z,cy-offset.y*z);
  ctx.beginPath();if (ctx.roundRect) ctx.roundRect(-half,-9,half*2,18,4);else ctx.rect(-half,-9,half*2,18);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.moveTo(-4,9);ctx.lineTo(0,14);ctx.lineTo(4,9);
  ctx.fill();ctx.stroke();
  ctx.textAlign="center";ctx.fillStyle="#f4e9cd";ctx.fillText(key,0,4.5);
  ctx.restore();
}
function diamond(ctx,r,surfaces) {
  if (!surfaces?.create) return paintDiamond(ctx,0,0,r);
  surfaces.draw(ctx,"guide:gem",-r-1,-r,2*r+3,2*r+4,g=>paintDiamond(g,r+1,r,r));
}
function paintDiamond(ctx,x,y,r) {
  for (let i=-r;i<=r;i++) {
    const half=r-Math.abs(i);
    ctx.fillStyle="#1c2027";ctx.fillRect(x-half-1,y+i,half*2+3,2);
    ctx.fillStyle=i<0?"#fff1aa":"#dba14b";ctx.fillRect(x-half,y+i,half*2+1,1);
    if (half>=3) {
      ctx.fillStyle="#173042";ctx.fillRect(x-half+3,y+i,half*2-5,1);
    }
  }
  ctx.fillStyle="#fff4bd";ctx.fillRect(x-2,y,5,1);ctx.fillRect(x,y-3,1,7);
  ctx.fillStyle="#f6cf78";ctx.fillRect(x,y+r+2,1,2);
}

export function drawMapHud(ctx,view,w,h,icons,camera,surfaces) {
  // Reaproveite só a moldura. O texto e os valores continuam na tela de destino.
  function drawHudPlate(target,x,y,width,height) {
    if (!surfaces?.create || !Number.isInteger(width) || !Number.isInteger(height))
      return paintPlate(target,x,y,width,height);
    surfaces.draw(target,"hud:slate",x,y,width,height,g=>paintPlate(g,0,0,width,height),camera?.pixelRatio??1);
  }
  const p=view.player;
  // Level, life with its numbers, breath and the experience toward the next level. The old
  // 6-point bar had no number, so a hit of 12 out of 110 was hard to read in a fight.
  const bar=150,bx=64;
  const hp=`${Math.ceil(p.hp)}/${p.maxHp}`,stamina=String(Math.floor(p.stamina));
  ctx.font="11px system-ui, sans-serif";
  const statsWidth=bx-17+bar+Math.max(46,Math.ceil(Math.max(ctx.measureText(hp).width,ctx.measureText(stamina).width))+14);
  // Keep the north gates visible and the gauges stationary throughout a fight.
  const statsOffset=view.zone==="crypt" && h>=320?h-116:0;
  const occupied=[{x:16,y:14+statsOffset,w:statsWidth+2,h:38}];
  if (statsOffset) {ctx.save();ctx.translate(0,statsOffset);}
  drawHudPlate(ctx,17,17,statsWidth,34);
  ctx.fillStyle="rgba(232,191,120,.14)";ctx.fillRect(21,21,36,26);
  ctx.strokeStyle="rgba(217,184,108,.6)";ctx.strokeRect(21.5,21.5,35,25);
  ctx.font="600 12px system-ui, sans-serif";ctx.fillStyle="#f4dfad";
  const level=`Nv ${p.level??1}`;ctx.fillText(level,39-ctx.measureText(level).width/2,38);
  // Points waiting in the character sheet: a gold badge on the level, until they are spent.
  // The level-up notice fades in seconds; a hero who missed it fought on without them.
  if (p.unspent>0) {
    const label=`+${p.unspent}`;
    ctx.font="bold 10px system-ui, sans-serif";
    const bw=Math.max(14,ctx.measureText(label).width+6);
    ctx.fillStyle="#e6b04f";ctx.fillRect(58-bw+4,14,bw,13);
    ctx.fillStyle="#20262c";ctx.fillText(label,58-bw+7,24);
  }
  const low=p.hp<=p.maxHp*.3;
  drawGauge(ctx,bx,21,bar,10,p.hp/p.maxHp,{fill:low?"#d0574c":"#a64f4a",light:low?"#e8796a":"#bb6458",trough:"#3a2426",ticks:10});
  // Breath turns amber when it can no longer pay for a dodge or a run, the moment to back off.
  const winded=p.stamina<p.maxStamina*.25;
  drawGauge(ctx,bx,35,bar,5,p.stamina/p.maxStamina,{fill:winded?"#d9894a":"#b7a774",light:winded?"#f2b27a":"#ddd0a0",trough:"#2f2d24"});
  // A dodge refused for lack of breath outlines the bar in red for half a second.
  if (p.winded) {ctx.strokeStyle="#e2543f";ctx.lineWidth=1.5;ctx.strokeRect(bx-1,34,bar+2,7);ctx.lineWidth=1;}
  ctx.fillStyle="#26302e";ctx.fillRect(bx,44,bar,2);
  ctx.fillStyle="#8fb7a0";ctx.fillRect(bx,44,bar*Math.min(1,p.xp??0),2);
  ctx.font="11px system-ui, sans-serif";ctx.fillStyle="#f1ead7";
  ctx.fillText(hp,bx+bar+6,30);
  ctx.fillStyle=winded?"#efb27c":"#cdbf98";ctx.fillText(stamina,bx+bar+6,42);
  // Low life: the frame of the panel pulses red, readable without looking at the number.
  if (p.hp>0 && p.hp<=p.maxHp*.3) {
    const pulse=.55+.45*Math.sin((view.environment?.seconds??0)*6);
    ctx.strokeStyle=`rgba(226,84,70,${pulse.toFixed(2)})`;ctx.lineWidth=2;
    ctx.strokeRect(16,16,statsWidth+2,36);ctx.lineWidth=1;
  }
  if (p.counterFraction>0 && !view.panel) {
    // A janela do contra-ataque acompanha a barra de vida.
    const x=statsWidth+23,label="Contra-ataque";
    ctx.font="bold 12px system-ui, sans-serif";
    const width=Math.ceil(ctx.measureText(label).width)+20;
    if (x+width<=w-(statsOffset?17:180)) {
      drawHudPlate(ctx,x,17,width,34);
      ctx.fillStyle="#ffe39a";ctx.fillText(label,x+10,35);
      ctx.fillRect(x+7,41,Math.ceil((width-14)*p.counterFraction),3);
      occupied.push({x,y:17+statsOffset,w:width,h:34});
    } else {
      ctx.fillStyle="#ffe39a";ctx.fillRect(bx,44,bar*p.counterFraction,3);
    }
  }
  if (statsOffset) ctx.restore();
  const heroScreen=camera?projectGuide(p,camera):null;
  const bossInCorner=camera && statsOffset && view.enemies?.some(e=>{
    if (e.fading || !(largeEnemies[e.kind]>=42)) return false;
    const at=projectGuide(e,camera);
    return at.x>0 && at.x<380 && at.y>0 && at.y<Math.min(240,h*.54);
  });
  const nearCorner=bossInCorner || heroScreen && heroScreen.x<390 && heroScreen.y<Math.min(220,h*.47);
  let noticeY=statsOffset?65:58,letterHit=null;
  const fighting=view.zone==="crypt" && (view.projectiles?.length || view.enemies?.some(e=>
    e.name && !e.fading && Math.hypot(e.x-p.x,e.y-p.y)<175));
  const objective=(view.zone==="crypt" && cryptWarning(view)) || (!fighting && view.objective);
  if (objective && !view.announcing) {
    const {title,instruction,progress}=objective;
    ctx.font="13px system-ui, sans-serif";
    const wide=Math.min(345,w-34);
    const lines=[instruction,progress?.map(q=>`${q.label} ${q.have}/${q.need}`).join(" · ")]
      .filter(Boolean).flatMap(paragraph=>wrapText(ctx,paragraph,wide-20));
    // The plate hugs its text, so a short order no longer sits in a box half empty.
    const longest=Math.max(...lines.map(line=>ctx.measureText(line).width),
      (ctx.font="600 14px system-ui, sans-serif",ctx.measureText(title).width));
    ctx.font="13px system-ui, sans-serif";
    const width=Math.min(wide,Math.max(180,Math.ceil(longest)+26));
    const height=30+17*lines.length;
    if (nearCorner) noticeY=Math.max(58,h-height-(statsOffset?171:119));
    drawHudPlate(ctx,17,noticeY,width,height);
    occupied.push({x:17,y:noticeY,w:width,h:height});
    ctx.fillStyle="#dcb77c";ctx.fillRect(17,noticeY,2,height);
    ctx.font="600 14px system-ui, sans-serif";ctx.fillText(title,28,noticeY+19,width-20);
    ctx.font="13px system-ui, sans-serif";ctx.fillStyle="#f1ead7";
    lines.forEach((line,i)=>ctx.fillText(line,28,noticeY+37+i*17));
    noticeY+=height+7;
  }
  if (view.letter && !fighting) {
    const label="✉  Carta de "+view.letter.from.split(" ")[0];
    ctx.font="600 14px system-ui, sans-serif";
    const width=ctx.measureText(label).width+24,height=32;
    const inline=w>=535,x=w-width-17,y=inline?17:noticeY;
    ctx.fillStyle="rgba(30,40,50,.96)";ctx.fillRect(x,y,width,height);
    ctx.strokeStyle="#dcb77c";ctx.strokeRect(x+.5,y+.5,width-1,height-1);
    ctx.fillStyle="#f4dfad";ctx.fillText(label,x+12,y+21);
    letterHit={id:view.letter.id,x,y,w:width,h:height};
    occupied.push(letterHit);
    if (!inline) noticeY+=height+7;
  }
  // An empty belt space is hidden, but each space keeps its place (1 left, 2 middle, 3 right,
  // like the d-pad), so running out of one tonic never slides another under the wrong key.
  const size=34,y0=h-17-size;
  for (const slot of view.belt??[]) {
    if (!(slot.count>0)) continue;
    const x0=17+(slot.key-1)*(size+6);
    drawHudPlate(ctx,x0,y0,size,size);
    occupied.push({x:x0,y:y0,w:size,h:size});
    const icon=icons?.get?.(slot.id);
    if (icon) {
      const scale=(size-8)/Math.max(icon.width,icon.height);
      ctx.drawImage(icon,x0+(size-icon.width*scale)/2,y0+(size-icon.height*scale)/2,icon.width*scale,icon.height*scale);
    }
    if (slot.ready<1) {ctx.fillStyle="rgba(9,12,13,.6)";ctx.fillRect(x0+1,y0+1,size-2,(size-2)*(1-slot.ready));}
    ctx.font="11px sans-serif";
    ctx.fillStyle="#d9cfae";ctx.fillText(view.keys?.belt?.[slot.key-1]??String(slot.key),x0+3,y0+11,size-6);
    const count=String(slot.count);
    ctx.fillStyle="#f4e9cd";ctx.fillText(count,x0+size-3-ctx.measureText(count).width,y0+size-3);
  }
  let interaction=null;
  if (view.interaction) {
    const key=view.keys?.interact??"E",label=view.interactionAction??view.interaction;
    ctx.font="bold 13px sans-serif";
    const cap=Math.max(20,ctx.measureText(key).width+12);
    ctx.font="15px sans-serif";
    const left=w>=400?17+3*(size+6)+(p.skill?8+size:0)+8:17;
    const width=Math.min(w-left-17,cap+ctx.measureText(label).width+34);
    interaction={key,label,cap,width,x:Math.max(left,Math.round((w-width)/2)),y:h-52};
  }
  // The skill on R sits after the belt, darkened while its interval runs, like the tonics.
  if (p.skill) {
    const x0=17+3*(size+6)+8;
    occupied.push({x:x0,y:y0,w:size,h:size});
    drawHudPlate(ctx,x0,y0,size,size);
    ctx.strokeStyle=p.skill.ready>=1?"#c4a0e6":"#5c5370";ctx.strokeRect(x0+2.5,y0+2.5,size-5,size-5);
    drawSkillIcon(ctx,p.skill.id,x0+4,y0+5,size-8,p.skill.ready<1);
    if (p.skill.ready<1) {ctx.fillStyle="rgba(9,12,13,.6)";ctx.fillRect(x0+1,y0+1,size-2,(size-2)*(1-p.skill.ready));}
    ctx.font="11px sans-serif";ctx.fillStyle="#d9cfae";ctx.fillText(view.keys?.pulse??"R",x0+3,y0+11,size-6);
    // The icon alone does not say the name; the full name sits beside the box.
    const prompt=interaction?.x??w;
    ctx.font="12px system-ui, sans-serif";
    const waiting=p.skill.remaining>0;
    const tired=!waiting && p.stamina<p.skill.cost;
    const label=waiting?p.skill.name+" · "+Math.ceil(p.skill.remaining)+" s":
      tired?"Fôlego necessário · "+p.skill.cost:p.skill.name;
    if (waiting) {
      ctx.font="bold 13px system-ui, sans-serif";
      const n=String(Math.ceil(p.skill.remaining));
      const digits=ctx.measureText(n).width,tx=x0+(size-digits)/2;
      ctx.fillStyle="#100e1a";ctx.fillRect(tx-3,y0+12,digits+6,17);
      ctx.fillStyle="#f1eaff";ctx.fillText(n,tx,y0+25);
      ctx.font="12px system-ui, sans-serif";
    }
    const lw=ctx.measureText(label).width+10;
    if (x0+size+4+lw+8<=prompt) {
      occupied.push({x:x0+size+4,y:y0+size/2-10,w:lw,h:19});
      ctx.fillStyle="rgba(22,26,27,.7)";ctx.fillRect(x0+size+4,y0+size/2-10,lw,19);
      ctx.fillStyle=tired?"#ffd19a":waiting?"#d8cce9":"#e6d6f6";ctx.fillText(label,x0+size+9,y0+size/2+4);
    }
  }
  const foeBanner=drawFoeBanner(ctx,view,w,h);
  if (foeBanner) occupied.push(foeBanner);
  // Leave the corner to urgent information during a boss fight or when mail arrives.
  if (!foeBanner && !view.letter && !view.panel && view.environment && w>=480) {
    const {day,hour,night}=view.environment;
    const label="Dia "+day+"  ·  "+clockLabel(hour);
    ctx.font="600 13px system-ui, sans-serif";
    const width=Math.ceil(ctx.measureText(label).width)+40,x=w-width-17;
    if (x>statsWidth+29) {
      drawHudPlate(ctx,x,17,width,30);
      occupied.push({x,y:17,w:width,h:30});
      ctx.fillStyle=night?"#c5def4":"#f5ce83";
      ctx.fillText(label,x+28,37);
      // Pixel sun and crescent, drawn at HUD scale.
      ctx.fillRect(x+11,27,8,10);ctx.fillRect(x+10,28,10,8);
      if (night) {
        ctx.fillStyle="#171d21";ctx.fillRect(x+14,26,7,8);ctx.fillRect(x+13,27,6,6);
      } else {
        ctx.fillRect(x+14,24,2,2);ctx.fillRect(x+14,38,2,2);
        ctx.fillRect(x+7,31,2,2);ctx.fillRect(x+21,31,2,2);
      }
    }
  }
  // Keep one short notification in view, giving priority to quest changes.
  // Named places (crypt chambers included) are announced by the place card (impact.js drawPlace);
  // their "title" notices stay out of the notice line.
  ctx.font="14px sans-serif";
  const notice=view.notices?.filter(n=>n.tone!=="title").findLast(n=>["quest","use","warn"].includes(n.tone))??view.notices?.filter(n=>n.tone!=="title").at(-1);
  if (notice) {
    const fade=Math.max(0,Math.min(1,(notice.life-notice.age)/.6));
    const lines=wrapText(ctx,notice.text,Math.min(w-56,view.zone==="crypt"?Math.max(200,Math.min(310,w*.38)):490));
    const width=Math.min(w-34,Math.max(...lines.map(line=>ctx.measureText(line).width))+22);
    const height=23+16*(lines.length-1);
    if (view.announcing || nearCorner) noticeY=Math.max(58,h-(statsOffset?109:61)-height);
    const tone={warn:"#efaa8b",use:"#9fd49a",coins:"#e8bf78",quest:"#e8bf78",item:"#cfe0b4"}[notice.tone]??"#f4e9cd";
    // Slides in from the left as it appears, on the same gold-cornered plate as the rest of the HUD.
    const slide=Math.round(Math.max(0,1-(notice.age??1)/.18)*-14);
    ctx.globalAlpha=fade;
    drawHudPlate(ctx,17+slide,noticeY,width,height);
    if (fade>.1) occupied.push({x:17+slide,y:noticeY,w:width,h:height});
    ctx.fillStyle=tone;ctx.fillRect(17+slide,noticeY+3,2,height-6);
    lines.forEach((line,i)=>ctx.fillText(line,28+slide,noticeY+16+i*16,width-20));
    ctx.globalAlpha=1;
  }
  if (interaction) {
    const {key,label,cap,width,x,y}=interaction;
    occupied.push({x,y,w:width,h:30});
    drawHudPlate(ctx,x,y,width,30);
    ctx.fillStyle="#2b2a24";ctx.fillRect(x+8,y+5,cap,20);
    ctx.fillStyle="#d9b86c";ctx.fillRect(x+8,y+5,cap,1);ctx.fillRect(x+8,y+24,cap,1);ctx.fillRect(x+8,y+5,1,20);ctx.fillRect(x+7+cap,y+5,1,20);
    ctx.fillStyle="rgba(0,0,0,.35)";ctx.fillRect(x+9,y+22,cap-2,2);
    ctx.textAlign="center";ctx.font="bold 13px sans-serif";ctx.fillStyle="#ffe7b0";ctx.fillText(key,x+8+cap/2,y+19.5);
    ctx.textAlign="left";ctx.font="15px sans-serif";ctx.fillStyle="#f4e9cd";ctx.fillText(label,x+cap+20,y+20,width-cap-31);
  }
  drawEdgeGuide(ctx,view,camera,w,h,occupied);
  return letterHit;
}
