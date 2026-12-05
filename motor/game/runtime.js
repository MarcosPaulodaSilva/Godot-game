import { Engine } from "../engine/engine.js";
import { createGameControls } from "./controls.js";
import { drawMapHud, loadMapArt, portraitIds, residentSprite } from "./map-art.js";
import { loadItemIcons } from "./item-art.js";

const navigationKeys=new Set(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Tab"]);
const impactDuration=.13;
// The camera shows 640 x 360 world units on the 960 x 540 logical screen, so the
// characters read at about twice the old height and the window holds one district block.
export const worldZoom=1.5;

export async function createMapRuntime(canvas,{loadImage,...options}={}) {
  const images=new Map();
  const load=url=>{
    if (!images.has(url.href)) images.set(url.href,loadImage(url));
    return images.get(url.href);
  };
  const [drawWorld,itemIcons]=await Promise.all([loadMapArt(load),loadItemIcons(load)]);
  // The pause map shows the outdoor paintings in miniature; the loader cache shares them with the scene.
  for (const zone of ["village","city"])
    itemIcons.set("terrain:"+zone,await load(new URL(`../assets/new-world/terrain/${zone}.png`,import.meta.url)));
  // Conversation portraits: each resident's face, enlarged from the original sheet (tools/arte/ampliar.py).
  for (const id of portraitIds()) {
    const sprite=residentSprite(id);
    if (sprite) itemIcons.set("portrait:"+id,await load(new URL(`../assets/new-world/portrait/${sprite}.png`,import.meta.url)));
  }
  const drawHud=(ctx,view,w,h)=>drawMapHud(ctx,view,w,h,itemIcons);
  const drawItems=(ctx,view,options)=>drawWorld(ctx,view,{...options,itemIcons});
  return createGameRuntime(canvas,{...options,drawWorld:drawItems,drawHud,itemIcons});
}

// Entry point for a host that already owns a canvas. Drawing the world is optional.
export function createGameRuntime(canvas,{
  width,height,pixelRatio,zoom=worldZoom,inputTarget=globalThis.window,scheduler,drawWorld,drawHud,getGamepad,title=true,...sessionOptions
}={}) {
  const engine=new Engine(canvas,{width,height,pixelRatio,zoom,scheduler,inputTarget:null});
  const controls=createGameControls({...sessionOptions,title});
  const {camera,assets}=engine;
  const listeners=[];
  let lastCollision,cursor,letterHit,impact=0,disposed=false,focused=true,stopped=false;
  const acceptsInput=()=>focused && !stopped;

  function watch(target,name,listener) {
    if (!target) return;
    target.addEventListener(name,listener);
    listeners.push([target,name,listener]);
  }

  function syncCamera(dt) {
    const {collision,player}=controls.session;
    if (collision!==lastCollision) impact=0;
    camera.bounds=collision.bounds;
    camera.follow(player,dt,collision!==lastCollision);
    lastCollision=collision;
  }

  function impactOffset() {
    if (!impact || !controls.shake || controls.panelOpen) return 0;
    const level=impact/impactDuration;
    const phase=Math.floor((impactDuration-impact)*42);
    return Math.round((phase%2===0?1:-1)*3*level*controls.shake);
  }

  function aimPosition(x,y) {
    return camera.screenToWorld(x-impactOffset(),y);
  }

  function pointerPosition(event) {
    const rect=canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const x=(event.clientX-rect.left)*engine.width/rect.width;
    const y=(event.clientY-rect.top)*engine.height/rect.height;
    cursor={x,y};
    return {screen:cursor,world:aimPosition(x,y)};
  }

  function clearInput() {
    cursor=undefined;
    impact=0;
    controls.clear();
  }

  watch(inputTarget,"keydown",event=>{
    if (!acceptsInput()) return;
    if ((!event.repeat && controls.key(event.code,true)) || navigationKeys.has(event.code))
      event.preventDefault();
  });
  watch(inputTarget,"keyup",event=>controls.key(event.code,false));
  watch(inputTarget,"blur",()=>{
    focused=false;
    engine.resetTiming();
    clearInput();
    controls.stopAudio();
  });
  watch(inputTarget,"focus",()=>{focused=true;engine.resetTiming();});
  watch(canvas,"pointerdown",event=>{
    if (!acceptsInput() || event.button!==0 && event.button!==2) return;
    const point=pointerPosition(event);
    if (!point) return;
    const {x,y}=point.screen;
    if (!controls.panelOpen && event.button===0 && letterHit?.id &&
        x>=letterHit.x && x<letterHit.x+letterHit.w && y>=letterHit.y && y<letterHit.y+letterHit.h) {
      controls.readLetter(letterHit.id);
      return;
    }
    controls.pointer({...point,button:event.button,down:true});
  });
  watch(canvas,"pointermove",event=>{
    if (!acceptsInput()) return;
    const point=pointerPosition(event);
    if (point) {controls.aimAt(point.world);controls.hover(point.screen);}
  });
  watch(inputTarget??canvas,"pointerup",event=>{
    if (!acceptsInput() || event.button!==0 && event.button!==2) return;
    const point=pointerPosition(event);
    const over=!!point && event.target===canvas && point.screen.x>=0 && point.screen.y>=0 &&
      point.screen.x<=engine.width && point.screen.y<=engine.height;
    controls.pointer({...point,button:event.button,down:false,over});
  });
  watch(canvas,"wheel",event=>{
    if (!acceptsInput() || !controls.panelOpen) return;
    const point=pointerPosition(event);
    if (point && controls.wheel(point.screen,event.deltaY)) event.preventDefault();
  });
  watch(canvas,"pointercancel",clearInput);
  watch(canvas,"contextmenu",event=>{if (acceptsInput()) event.preventDefault();});

  // In a browser the canvas backs each logical pixel with as many real pixels as the
  // page shows, so a full-screen window draws text and art at native resolution.
  const browserCanvas=typeof HTMLCanvasElement!=="undefined" && canvas instanceof HTMLCanvasElement;
  function fitResolution() {
    if (pixelRatio!=null || !browserCanvas) return;
    const rect=canvas.getBoundingClientRect();
    if (!rect.width) return;
    const ratio=Math.min(3,rect.width*(globalThis.devicePixelRatio||1)/engine.width);
    if (Math.abs(ratio-engine.pixelRatio)>.01) engine.setPixelRatio(ratio);
  }
  fitResolution();
  if (browserCanvas) watch(globalThis.window,"resize",fitResolution);

  syncCamera(0);
  engine.onUpdate=dt=>{
    if (!acceptsInput()) return;
    if (getGamepad) controls.gamepad(getGamepad());
    if (cursor) controls.aimAt(aimPosition(cursor.x,cursor.y));
    const hp=controls.session.player.hp;
    controls.tick(dt);
    if (!controls.shake || controls.panelOpen) impact=0;
    else if (controls.session.player.hp<hp) impact=impactDuration;
    else impact=Math.max(0,impact-dt);
    syncCamera(dt);
  };
  engine.onDraw=(ctx,w,h,alpha)=>{
    fitResolution();
    syncCamera(0);
    const view=drawWorld || drawHud ? controls.worldView():null;
    if (drawWorld) {
      ctx.save();
      try {
        const offset=impactOffset();
        if (offset) ctx.translate(offset,0);
        camera.apply(ctx);
        drawWorld(ctx,view,{assets,camera,alpha,atmosphere:controls.atmosphere});
      } finally {ctx.restore();}
    }
    letterHit=controls.panelOpen?null:drawHud?.(ctx,view,w,h);
    controls.drawPanel(ctx,w,h);
  };

  const runtime={
    controls,
    engine,
    // The host calls this when the window changes size (real pixels per logical pixel).
    setPixelRatio:ratio=>engine.setPixelRatio(ratio),
    start() {
      if (disposed || !engine.start()) return false;
      stopped=false;
      return true;
    },
    stop() {
      stopped=true;
      engine.stop();
      clearInput();
      controls.stopAudio();
    },
    advance:elapsed=>disposed?null:engine.advance(elapsed),
    dispose() {
      if (disposed) return;
      disposed=true;
      runtime.stop();
      engine.dispose();
      for (const [target,name,listener] of listeners) target.removeEventListener(name,listener);
      listeners.length=0;
    }
  };
  return runtime;
}
