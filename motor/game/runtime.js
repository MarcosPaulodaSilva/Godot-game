// Liga o motor (engine/) ao jogo: entrada do navegador, câmera, tremor de impacto,
// desenho do mundo, HUD, painéis e o painel de depuração (F1).
import { districtProps } from "./data/district-props.js";
import { Engine } from "../engine/engine.js";
import { createGameControls } from "./controls.js";
import { drawMapHud, loadMapArt, portraitIds, residentSprite } from "./map-art.js";
import { loadItemIcons } from "./item-art.js";
import { hurtRadius } from "./combat.js";
import { ImpactFeedback, fallHold } from "./impact.js";
import { placeTitle } from "./regions.js";

const navigationKeys=new Set(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Tab"]);
const debugKey="F1";
const fullscreenKey="F11";
const maximumAutoPixelRatio=3;
// At 960 × 540 each world unit occupies a 2 × 2 block.
export const worldZoom=2;

/**
 * Carrega a arte dos mapas, ícones e retratos e devolve o jogo pronto para `start()`.
 * `loadImage(url)` é fornecido pelo host (navegador ou @napi-rs/canvas).
 */
export async function createMapRuntime(canvas,{loadImage,...options}={}) {
  if (canvas.style) canvas.style.imageRendering="pixelated";
  const images=new Map();
  const load=url=>{
    if (!images.has(url.href)) images.set(url.href,loadImage(url));
    return images.get(url.href);
  };
  const asset=path=>load(new URL("../assets/new-world/"+path,import.meta.url));
  const districtSprites=new Set(Object.values(districtProps).flat().map(p=>"prop/"+p.sprite));
  const extras=[
    ...Array.from(districtSprites,key=>[key,key+".png"]),
    // The pause map shows the outdoor paintings in miniature; the loader cache shares them with the scene.
    ...["village","city"].map(zone=>["terrain:"+zone,`terrain/${zone}.png`]),
    // Conversation portraits: each resident's face, enlarged from the original sheet (tools/arte/ampliar.py).
    ...portraitIds().map(id=>[id,residentSprite(id)]).filter(([,sprite])=>sprite)
      .map(([id,sprite])=>["portrait:"+id,`portrait/${sprite}.png`])
  ];
  // Todas as imagens carregam em paralelo.
  const [drawWorld,itemIcons,loaded]=await Promise.all([
    loadMapArt(load),
    loadItemIcons(load),
    Promise.all(extras.map(async ([key,path])=>[key,await asset(path)]))
  ]);
  for (const [key,image] of loaded) itemIcons.set(key,image);
  const drawHud=(ctx,view,w,h,camera)=>drawMapHud(ctx,view,w,h,itemIcons,camera,runtime.engine.surfaces);
  const drawItems=(ctx,view,frame)=>drawWorld(ctx,view,{...frame,itemIcons});
  // The full game opens with the film before the title (prologue.js); a host can pass prologue:false.
  const runtime=createGameRuntime(canvas,{prologue:true,...options,pixelWorld:true,drawWorld:drawItems,drawHud,itemIcons});
  return runtime;
}

/**
 * Ponto de entrada para um host que já tem um Canvas. Desenhar o mundo é opcional.
 * `drawWorld(ctx, view, {camera, alpha, atmosphere, surfaces, scale})` trabalha
 * em coordenadas do mundo; `drawHud(ctx, view, w, h, camera)` na tela lógica e pode devolver a
 * área clicável da carta.
 */
export function createGameRuntime(canvas,{
  width,height,pixelRatio,zoom=worldZoom,inputTarget=globalThis.window,scheduler,createSurface,
  pixelWorld=false,drawWorld,drawHud,getGamepad,title=true,debug=false,...sessionOptions
}={}) {
  const engine=new Engine(canvas,{width,height,pixelRatio,zoom,scheduler,createSurface});
  const controls=createGameControls({...sessionOptions,title});
  const {camera,surfaces}=engine;
  // One reusable raster for scenery and actors. Keep text and interface at device resolution.
  const pixels=pixelWorld ? surfaces.create?.(Math.ceil(engine.width/2)+1,Math.ceil(engine.height/2)+1) : null;
  const raster=pixels?.getContext("2d");
  // Everything the runtime attaches to the host, undone by dispose().
  const cleanups=[];
  const fx=new ImpactFeedback();
  const departureTime=.1,arrivalTime=.36;
  let arrival=0,lastPlace,lastPlayer,lastTime,previousFrame,canCapture=false;
  // Only copy the displayed frame at a real crossing, before Engine clears it.
  // Never capture menus, a rescue screen or the frame of a different journey.
  function captureDeparture() {
    const source=engine.ctx.canvas;
    if (!canCapture || !source || !surfaces.create || controls.panelOpen) return false;
    if (previousFrame?.width!==source.width || previousFrame?.height!==source.height)
      previousFrame=surfaces.create(source.width,source.height);
    previousFrame.getContext("2d").drawImage(source,0,0);
    return true;
  }
  function drawPassage(ctx,w,h) {
    if (arrival<=0 || controls.panelOpen) return;
    const leaving=arrival>arrivalTime;
    if (leaving) ctx.drawImage(previousFrame,0,0,w,h);
    const k=leaving?1-(arrival-arrivalTime)/departureTime:arrival/arrivalTime;
    ctx.fillStyle=`rgba(9,10,15,${(k*k*(3-2*k)).toFixed(4)})`;
    ctx.fillRect(0,0,w,h);
  }
  let lastCollision,cursor,letterHit,disposed=false,focused=true,stopped=false,showDebug=debug;
  const acceptsInput=()=>focused && !stopped;
  // A arte em pixels só muda nos passos de 60 Hz. Não redesenhe a mesma
  // cena entre passos em monitores rápidos, nem o mundo parado sem foco.
  if (pixelWorld) engine.shouldPresent=({steps})=>focused && steps>0;

  // Full screen (F11 or Opções) when the page can ask for it; the game window of tools/jogar
  // is a Chromium app window, where the Fullscreen API works after a key or a click.
  const page=globalThis.document;
  const fullscreen=page?.fullscreenEnabled && typeof canvas.requestFullscreen==="function" ? {
    get active() {return !!page.fullscreenElement;},
    toggle() {
      const request=page.fullscreenElement?page.exitFullscreen():(canvas.parentElement??canvas).requestFullscreen();
      request?.catch?.(()=>{});
    }
  } : null;
  controls.fullscreen=fullscreen;

  function watch(target,name,listener) {
    if (!target) return;
    const handle=event=>{
      if (focused && !event.repeat && (name!=="pointermove" || controls.panelOpen)) engine.invalidate();
      listener(event);
    };
    target.addEventListener(name,handle);
    cleanups.push(()=>target.removeEventListener(name,handle));
  }

  function syncCamera(dt) {
    const {collision,player,zone}=controls.session;
    const place=zone==="crypt"?"crypt:"+controls.session.cryptHere().chamber:zone;
    // Descansar e esperar atualizam os moradores no mesmo lugar.
    const rebuilt=collision!==lastCollision;
    const changed=rebuilt && (place!==lastPlace || player!==lastPlayer || !!fx.fallen ||
      Math.abs(camera.x-player.x)>camera.viewW || Math.abs(camera.y-player.y)>camera.viewH);
    const waited=rebuilt && !changed && Math.abs(controls.session.seconds-lastTime)>1;
    if (changed || waited) {
      // A fall moves the hero to the village; its black screen must survive the change of place.
      const {fallen,banner,queued}=fx;
      fx.clear();
      Object.assign(fx,{fallen,banner,queued});
      // A new place opens from black instead of cutting: doors, the road and the crypt stairs.
      // Its name comes up over the scene; a fall already says where the hero woke up.
      if (lastCollision) {
        arrival=arrivalTime+(!fallen && player===lastPlayer && dt>0 && captureDeparture()?departureTime:0);
        if (changed && !fallen) fx.announcePlace(...placeTitle(controls.session));
      }
    }
    // A small chamber should fill the viewport without changing the outdoor zoom.
    const b=collision.bounds;
    const base=pixelWorld && controls.session.zone==="crypt" ? zoom*.75 : zoom;
    const fit=b && controls.session.zone!=="oficina"?Math.max(base,camera.screenW/b.w,camera.screenH/b.h):base;
    if (camera.zoom!==fit) camera.setZoom(fit);
    camera.bounds=b;
    let focus=player;
    if (pixelWorld && controls.session.zone==="crypt") {
      // Look just far enough north to include the boss's head and wind-up,
      // without pushing the hero into the belt or following distant enemies.
      const boss=controls.session.enemies.find(e=>e.hp>0 && !e.fading &&
        ["guardian","captain","sentry"].includes(e.kind) && e.y<player.y &&
        Math.abs(e.x-player.x)<camera.viewW*.45);
      if (boss) {
        const gap=player.y-boss.y;
        const reach=Math.max(0,Math.min(1,(camera.viewH*.78-gap)/60));
        const lift=Math.min(camera.viewH*.21,Math.max(0,gap+78-camera.viewH/2))*reach;
        // Atenue a influência na lateral para evitar um salto vertical ao cruzar a borda.
        const side=Math.min(1,(camera.viewW*.45-Math.abs(boss.x-player.x))/(camera.viewW*.1));
        focus={x:player.x,y:player.y-lift*side*side*(3-2*side)};
      }
    }
    camera.follow(focus,dt,changed);
    lastPlace=place;
    lastPlayer=player;
    lastTime=controls.session.seconds;
    lastCollision=collision;
  }

  function impactOffset() {
    if (!controls.shake || controls.panelOpen) return {x:0,y:0};
    return fx.offset();
  }

  function aimPosition(x,y) {
    const offset=impactOffset();
    return camera.screenToWorld(x-offset.x,y-offset.y);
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
    fx.clear();
    controls.clear();
  }

  function insideLetter(x,y) {
    return letterHit?.id && x>=letterHit.x && x<letterHit.x+letterHit.w && y>=letterHit.y && y<letterHit.y+letterHit.h;
  }

  watch(inputTarget,"keydown",event=>{
    if (!acceptsInput()) return;
    if (event.code===fullscreenKey && fullscreen) {
      if (!event.repeat) fullscreen.toggle();
      event.preventDefault();
      return;
    }
    if (event.code===debugKey) {
      if (!event.repeat) showDebug=!showDebug;
      event.preventDefault();
      return;
    }
    if ((!event.repeat && controls.key(event.code,true,event.shiftKey)) || navigationKeys.has(event.code))
      event.preventDefault();
  });
  watch(inputTarget,"keyup",event=>controls.key(event.code,false));
  watch(inputTarget,"blur",()=>{
    focused=false;
    engine.resetTiming();
    clearInput();
    controls.stopAudio();
    // Leaving the window (or closing it) keeps the journey: the game saves where it stopped.
    controls.autosave();
  });
  watch(inputTarget,"pagehide",()=>controls.autosave());
  watch(inputTarget,"focus",()=>{focused=true;engine.resetTiming();});
  watch(canvas,"pointerdown",event=>{
    if (!acceptsInput() || event.button!==0 && event.button!==2) return;
    const point=pointerPosition(event);
    if (!point) return;
    if (!controls.panelOpen && event.button===0 && insideLetter(point.screen.x,point.screen.y)) {
      controls.readLetter(letterHit.id);
      return;
    }
    controls.pointer({...point,button:event.button,down:true});
  });
  watch(canvas,"pointermove",event=>{
    if (!acceptsInput()) return;
    const point=pointerPosition(event);
    if (point) {controls.aimAt(point.world,true);controls.hover(point.screen);}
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
  // page shows, so a full-screen window draws text and art at native resolution. The
  // size is read on resize only, never inside the frame, to avoid a layout per frame.
  const browserCanvas=typeof HTMLCanvasElement!=="undefined" && canvas instanceof HTMLCanvasElement;
  function fitResolution() {
    if (pixelRatio!=null || !browserCanvas) return;
    const rect=canvas.getBoundingClientRect();
    if (!rect.width) return;
    const ratio=Math.min(maximumAutoPixelRatio,rect.width*(globalThis.devicePixelRatio||1)/engine.width);
    if (Math.abs(ratio-engine.pixelRatio)>.01) engine.setPixelRatio(ratio);
  }
  fitResolution();
  if (browserCanvas) {
    watch(globalThis.window,"resize",fitResolution);
    if (typeof ResizeObserver==="function") {
      const observer=new ResizeObserver(fitResolution);
      observer.observe(canvas);
      cleanups.push(()=>observer.disconnect());
    }
  }

  function drawDebug(ctx,view) {
    const {stats}=engine,s=controls.session;
    ctx.save();
    camera.apply(ctx);
    ctx.lineWidth=1/camera.zoom;
    ctx.strokeStyle="rgba(255,80,80,.9)";
    for (const r of s.collision.rects) ctx.strokeRect(r.x,r.y,r.w,r.h);
    ctx.beginPath();
    for (const c of s.collision.circles) {ctx.moveTo(c.x+c.r,c.y);ctx.arc(c.x,c.y,c.r,0,Math.PI*2);}
    ctx.stroke();
    ctx.strokeStyle="rgba(120,220,255,.95)";
    ctx.beginPath();ctx.arc(s.player.x,s.player.y,s.player.r,0,Math.PI*2);ctx.stroke();
    // Hurtboxes: where each foe takes a hit (combat.js hurtRadius).
    ctx.strokeStyle="rgba(255,200,90,.95)";
    ctx.beginPath();
    for (const e of s.enemies) if (e.hp>0) {const r=hurtRadius(e);ctx.moveTo(e.x+r,e.y);ctx.arc(e.x,e.y,r,0,Math.PI*2);}
    ctx.stroke();
    ctx.restore();
    const lines=[
      `${stats.fps} FPS · ${stats.frameMs.toFixed(2)} ms (lógica ${stats.updateMs.toFixed(2)} · desenho ${stats.drawMs.toFixed(2)})`,
      `pior quadro ${stats.worstMs.toFixed(1)} ms · passos ${stats.steps} · ${engine.pixelRatio.toFixed(2)}x · cache ${surfaces.size} (${(surfaces.bytes/1048576).toFixed(1)} MiB)`,
      `${s.zone} (${Math.round(s.player.x)}, ${Math.round(s.player.y)}) · obstáculos ${s.collision.rects.length+s.collision.circles.length}`+
        ` · moradores ${view?.residents.length??0} · inimigos ${view?.enemies.length??0}`
    ];
    ctx.font="12px monospace";
    ctx.fillStyle="rgba(8,12,14,.78)";
    ctx.fillRect(engine.width-488,8,480,10+lines.length*15);
    ctx.fillStyle="#e9f4d6";
    lines.forEach((line,i)=>ctx.fillText(line,engine.width-480,22+i*15));
  }

  syncCamera(0);
  engine.onUpdate=dt=>{
    if (!acceptsInput()) return;
    // Hit stop: the world holds still for a few hundredths of a second after a blow lands,
    // while the shake and the sparks keep moving.
    if (fx.hitstop>0 && !controls.panelOpen) {fx.update(dt);return;}
    // After a fall the world waits behind the black screen before the village comes back.
    if (fx.fallen && fx.fallen.time<fallHold) {arrival=0;fx.update(dt);return;}
    arrival=Math.max(0,arrival-dt);
    if (getGamepad) controls.gamepad(getGamepad());
    if (cursor) controls.aimAt(aimPosition(cursor.x,cursor.y));
    controls.tick(dt);
    fx.take(controls.drainFeedback(),{player:controls.session.player,shake:controls.panelOpen?0:controls.shake,numbers:controls.numbers});
    // A band earned inside a conversation (mission done, new level) waits for the panel to close.
    if (controls.panelOpen && fx.banner) fx.banner.time=0;
    fx.gentle=controls.flashes===false;
    fx.update(dt);
    syncCamera(dt);
    // Clear the title before it obscures the player or an approaching boss.
    if (fx.place && !controls.panelOpen) {
      const {player,zone,enemies}=controls.session;
      const head=(player.y+camera.offset().y-36)*camera.zoom;
      const combat=zone==="crypt" && enemies.some(e=>e.hp>0 && !e.fading &&
        (e.kind==="guardian" || e.kind==="captain" || e.kind==="sentry") &&
        Math.hypot(e.x-player.x,e.y-player.y)<250);
      if (combat || fx.place.band===0 || head<camera.screenH*(fx.place.band??.22)+48) fx.place.time=Math.max(fx.place.time,fx.place.life-.22);
    }
  };
  engine.onDraw=(ctx,w,h,alpha)=>{
    syncCamera(0);
    // O primeiro desenho prepara o destino. Durante o restante da saída a cena
    // anterior cobre a tela inteira. A simulação e o som continuam normalmente.
    if (arrival>arrivalTime && arrival<arrivalTime+departureTime && !controls.panelOpen && !showDebug) {
      letterHit=null;
      canCapture=false;
      drawPassage(ctx,w,h);
      return;
    }
    const view=drawWorld || drawHud || showDebug ? controls.worldView():null;
    if (drawWorld) {
      ctx.save();
      try {
        const offset=impactOffset();
        if (offset.x || offset.y) ctx.translate(offset.x,offset.y);
        const target=raster??ctx;
        let shiftX=0,shiftY=0;
        if (raster) {
          // O terreno continua na grade de 2 px. A coluna e a linha extras permitem
          // deslocar o recorte por um pixel físico sem reamostrar nem expor a borda.
          const origin=camera.offset();
          const x=origin.x*camera.zoom,y=origin.y*camera.zoom;
          shiftX=x-2*Math.ceil(x/2);
          shiftY=y-2*Math.ceil(y/2);
          raster.setTransform(1,0,0,1,0,0);
          raster.clearRect(0,0,pixels.width,pixels.height);
          raster.scale(.5,.5);
          raster.translate(-shiftX,-shiftY);
        }
        // Switch to the device canvas before depth sorting, so actors still pass behind furniture.
        const beginForeground=()=>{
          ctx.imageSmoothingEnabled=false;
          ctx.drawImage(pixels,shiftX,shiftY,pixels.width*2,pixels.height*2);
          camera.apply(ctx);
          return ctx;
        };
        let overlay;
        target.save();
        try {
          camera.apply(target);
          overlay=drawWorld(target,view,{camera,alpha,atmosphere:controls.atmosphere,surfaces,
            beginForeground:raster ? beginForeground : null,
            scale:camera.zoom*(raster ? .5 : engine.pixelRatio),flash:id=>fx.flash(id),alert:id=>fx.alerted(id)});
        } finally {target.restore();}
        if (!raster) camera.apply(ctx);
        if (typeof overlay==="function") overlay(ctx);
        fx.drawWorld(ctx);
      } finally {ctx.restore();}
      if (!controls.panelOpen) fx.drawScreen(ctx,w,h,view.player);
    }
    // Reserve the upper band for the whole entrance, including the fade.
    if (view && !controls.panelOpen) view.announcing=!!(fx.banner || fx.place);
    letterHit=controls.panelOpen?null:drawHud?.(ctx,view,w,h,camera);
    if (!controls.panelOpen) {fx.drawPlace(ctx,w,h,view,camera);fx.drawBanner(ctx,w,h);fx.drawFall(ctx,w,h);}
    if (drawWorld) drawPassage(ctx,w,h);
    canCapture=!!drawWorld && !controls.panelOpen && !fx.fallen && !arrival;
    controls.drawPanel(ctx,w,h);
    if (showDebug) drawDebug(ctx,view);
  };

  const runtime={
    controls,
    engine,
    // Impact effects (hit stop, shake, sparks), read by the visual checks.
    impact:fx,
    // Remaining time for departure and arrival combined.
    get arrival() {return arrival;},
    get debug() {return showDebug;},
    set debug(value) {showDebug=!!value;},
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
      controls.disposeAudio();
      engine.dispose();
      for (const cleanup of cleanups.splice(0)) cleanup();
    }
  };
  return runtime;
}
