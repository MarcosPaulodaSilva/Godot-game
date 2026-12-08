// The opening film (0.10.104): before the title, a short sequence of slow pans over the
// paintings of Grünwald and Vadronia, with a few lines from the canon (docs/world/), fades
// between the shots and cinema bars. Any key, click or gamepad button skips it, and Opções
// can turn it off for the next launches ("Abertura ao abrir o jogo").
//
// Each shot names a painting, where the camera starts and ends (centre of the view as a
// fraction of the painting and the visible width as a fraction of it), a tint and its text.
// Nothing here touches the journey: the opening is drawn over the title's world and never saves.
import { paintedLights } from "./data/lights.js";
import { wrapText } from "../engine/text-layout.js";

const serif="Georgia, 'Times New Roman', serif";
// Seconds: black before the first shot, length of a shot, overlap of two shots, fade at the end.
const lead=1, shotLength=7.5, blend=1.4, tail=1.2;
// The lights of the paintings are marked at half their pixel size (lights.js).
const lightScale=2;

export const prologueShots=[
  {image:"terrain:village",from:{x:.16,y:.2,w:.42},to:{x:.34,y:.24,w:.36},tint:"dawn",
    lines:["Três reinos dividem estas terras: Vadronia, Migriard e Vitehria.",
      "Nenhum governa os outros, e as estradas ligam os três."]},
  {image:"terrain:city",from:{x:.5,y:.86,w:.64},to:{x:.5,y:.2,w:.56},tint:"day",
    lines:["Em Vadronia, o rei Heinrich Morigan morreu há dois anos.",
      "Beatrice governa como regente, e a Coroa ainda espera um herdeiro."]},
  {image:"terrain:village",from:{x:.8,y:.2,w:.36},to:{x:.87,y:.14,w:.2},tint:"ruin",
    lines:["Ruínas mais antigas que os reinos guardam um passado",
      "que ninguém em Vadronia consegue compreender."]},
  {image:"terrain:village",from:{x:.6,y:.32,w:.34},to:{x:.42,y:.34,w:.36},tint:"night",lights:"village",
    lines:["Quando a noite cai, a estrada fica perigosa,",
      "e a luz das casas é o único abrigo."]},
  {image:"terrain:village",from:{x:.42,y:.86,w:.3},to:{x:.43,y:.52,w:.46},tint:"day",
    lines:["Grünwald vive da estrada e do trabalho de cada morador.",
      "Ninguém ali conhece o seu nome. Ainda."]}
];
// The last shot fades to black over its final `tail` seconds, then the title takes over.
export const prologueLength=lead+prologueShots.length*shotLength-(prologueShots.length-1)*blend;

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
// Slow in and out, so the camera never starts or stops with a jolt.
const ease=t=>t*t*(3-2*t);
const startOf=i=>lead+i*(shotLength-blend);

/**
 * What the screen shows at `time` seconds: each visible shot with its progress and opacity,
 * the opacity of its text, and the black that opens and closes the film. Pure, for the tests.
 */
export function prologueFrame(time) {
  const t=clamp(time,0,prologueLength);
  const shots=[];
  prologueShots.forEach((shot,i)=>{
    const local=t-startOf(i);
    if (local<0 || local>shotLength) return;
    const last=i===prologueShots.length-1;
    // A shot comes in over the one before it and stays under the next one until that is opaque.
    const alpha=i===0?1:clamp(local/blend,0,1);
    const words=clamp((local-.7)/.9,0,1)*clamp((shotLength-(last?tail:blend)-.3-local)/.7,0,1);
    shots.push({index:i,shot,progress:local/shotLength,alpha,text:words});
  });
  const end=prologueLength-tail;
  const black=t<lead?1:t<lead+1.2?1-ease((t-lead)/1.2):t>end?ease((t-end)/tail):0;
  return {time:t,shots,black:clamp(black,0,1),done:time>=prologueLength};
}

// The part of the painting on screen: centre and width eased between the two framings,
// height from the screen's shape, kept inside the painting.
export function shotView(shot,progress,image,width,height) {
  const k=ease(clamp(progress,0,1)),iw=image.width,ih=image.height;
  const lerp=(a,b)=>a+(b-a)*k;
  let w=lerp(shot.from.w,shot.to.w)*iw,h=w*height/width;
  if (h>ih) {h=ih;w=h*width/height;}
  const x=clamp(lerp(shot.from.x,shot.to.x)*iw-w/2,0,iw-w);
  const y=clamp(lerp(shot.from.y,shot.to.y)*ih-h/2,0,ih-h);
  return {x,y,w,h};
}

function drawTint(ctx,tint,width,height,progress) {
  ctx.save();
  if (tint==="dawn") {
    // Early light: cool shadows with a warm edge rising on the right.
    ctx.fillStyle="rgba(30,40,70,.34)";ctx.fillRect(0,0,width,height);
    const sun=ctx.createLinearGradient?.(width,0,0,height);
    sun?.addColorStop(0,`rgba(255,190,120,${(.16+.12*progress).toFixed(3)})`);sun?.addColorStop(1,"rgba(255,190,120,0)");
    if (sun) {ctx.fillStyle=sun;ctx.fillRect(0,0,width,height);}
  } else if (tint==="ruin") {
    ctx.fillStyle="rgba(24,14,44,.42)";ctx.fillRect(0,0,width,height);
  } else if (tint==="night") {
    ctx.globalCompositeOperation="multiply";
    ctx.fillStyle="#3d4d82";ctx.fillRect(0,0,width,height);
    ctx.globalCompositeOperation="source-over";
    ctx.fillStyle="rgba(6,10,24,.38)";ctx.fillRect(0,0,width,height);
  }
  ctx.restore();
}

// Warm halos over the painted fires and windows, flickering a little, for the night shot.
function drawLights(ctx,zone,view,scale,time) {
  const marks=paintedLights[zone];
  if (!marks || !ctx.createRadialGradient) return;
  ctx.save();
  ctx.globalCompositeOperation="lighter";
  for (const [kind,points] of Object.entries(marks)) for (const [i,[px,py]] of points.entries()) {
    const sx=(px*lightScale-view.x)*scale,sy=(py*lightScale-view.y)*scale;
    const r=(kind==="fire"?70:34)*scale*lightScale*(1+.06*Math.sin(time*5.3+i*1.7));
    const glow=ctx.createRadialGradient(sx,sy,0,sx,sy,r);
    glow.addColorStop(0,kind==="fire"?"rgba(255,170,80,.55)":"rgba(255,200,120,.42)");
    glow.addColorStop(1,"rgba(255,170,80,0)");
    ctx.fillStyle=glow;ctx.fillRect(sx-r,sy-r,r*2,r*2);
  }
  ctx.restore();
}

/**
 * Paints the opening at `time` on the logical screen. `images` maps the painting keys
 * ("terrain:village", "terrain:city") to loaded images; a missing painting leaves its shot dark
 * with the text, so the film still reads in a host without art.
 */
export function drawPrologue(ctx,time,images,width,height) {
  const frame=prologueFrame(time);
  ctx.save();
  ctx.fillStyle="#050709";ctx.fillRect(0,0,width,height);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  for (const {shot,progress,alpha} of frame.shots) {
    const image=images?.get?.(shot.image);
    if (!image?.width) continue;
    const view=shotView(shot,progress,image,width,height),scale=width/view.w;
    ctx.save();
    // The tint and the lights fade in with their painting.
    ctx.globalAlpha=alpha;
    ctx.drawImage(image,view.x,view.y,view.w,view.h,0,0,width,height);
    drawTint(ctx,shot.tint,width,height,progress);
    if (shot.lights) drawLights(ctx,shot.lights,view,scale,frame.time);
    ctx.restore();
  }
  // A soft vignette and the cinema bars of the arrival scene (menu-canvas drawIntro).
  if (ctx.createRadialGradient) {
    const v=ctx.createRadialGradient(width/2,height/2,height*.35,width/2,height/2,width*.62);
    v.addColorStop(0,"rgba(5,7,9,0)");v.addColorStop(1,"rgba(5,7,9,.55)");
    ctx.fillStyle=v;ctx.fillRect(0,0,width,height);
  }
  const bar=Math.round(Math.min(56,height*.1));
  const shade=ctx.createLinearGradient?.(0,height*.5,0,height-bar);
  shade?.addColorStop(0,"rgba(5,7,9,0)");shade?.addColorStop(1,"rgba(5,7,9,.78)");
  ctx.fillStyle=shade??"rgba(5,7,9,.3)";ctx.fillRect(0,height*.5,width,height*.5-bar);
  ctx.fillStyle="#050709";ctx.fillRect(0,0,width,bar);ctx.fillRect(0,height-bar,width,bar);
  // The lines of each shot, large and centred above the lower bar.
  const small=height<420,size=small?16:21,lineH=Math.round(size*1.5),textW=Math.min(820,width-60);
  ctx.textAlign="center";
  for (const {shot,text} of frame.shots) {
    if (text<=0) continue;
    ctx.font=`italic ${size}px ${serif}`;
    const lines=shot.lines.flatMap(line=>wrapText(ctx,line,textW));
    let y=height-bar-18-(lines.length-1)*lineH;
    ctx.globalAlpha=text;
    for (const line of lines) {
      ctx.fillStyle="rgba(0,0,0,.65)";ctx.fillText(line,width/2+1.5,y+1.5);
      ctx.fillStyle="#efe6cf";ctx.fillText(line,width/2,y);
      y+=lineH;
    }
    ctx.globalAlpha=1;
  }
  if (frame.black>0) {ctx.fillStyle=`rgba(5,7,9,${frame.black.toFixed(3)})`;ctx.fillRect(0,0,width,height);}
  // How to leave, quiet in the corner of the lower bar from the first second.
  ctx.textAlign="right";
  ctx.font="13px system-ui, sans-serif";
  ctx.globalAlpha=clamp((time-.4)/.8,0,1)*.85;
  ctx.fillStyle="#9aa8a4";
  ctx.fillText("Qualquer tecla ou clique · pular",width-24,height-bar/2+5);
  ctx.restore();
  return frame;
}
