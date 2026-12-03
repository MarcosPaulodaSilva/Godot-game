import { Engine } from "../engine/engine.js";
import { createGameControls } from "./controls.js";

const navigationKeys=new Set(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Tab"]);

// Entry point for a host that already owns a canvas. Drawing the world is optional.
export function createGameRuntime(canvas,{
  width,height,inputTarget=globalThis.window,scheduler,drawWorld,getGamepad,title=true,...sessionOptions
}={}) {
  const engine=new Engine(canvas,{width,height,scheduler,inputTarget:null});
  const controls=createGameControls({...sessionOptions,title});
  const {camera,assets}=engine;
  const listeners=[];
  let lastCollision,cursor,disposed=false;

  function watch(target,name,listener) {
    if (!target) return;
    target.addEventListener(name,listener);
    listeners.push([target,name,listener]);
  }

  function syncCamera(dt) {
    const {collision,player}=controls.session;
    camera.bounds=collision.bounds;
    camera.follow(player,dt,collision!==lastCollision);
    lastCollision=collision;
  }

  function pointerPosition(event) {
    const rect=canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const x=(event.clientX-rect.left)*canvas.width/rect.width;
    const y=(event.clientY-rect.top)*canvas.height/rect.height;
    cursor={x,y};
    return {screen:cursor,world:camera.screenToWorld(x,y)};
  }

  function clearInput() {
    cursor=undefined;
    controls.clear();
  }

  watch(inputTarget,"keydown",event=>{
    if ((!event.repeat && controls.key(event.code,true)) || navigationKeys.has(event.code))
      event.preventDefault();
  });
  watch(inputTarget,"keyup",event=>controls.key(event.code,false));
  watch(inputTarget,"blur",clearInput);
  watch(canvas,"pointerdown",event=>{
    if (event.button!==0 && event.button!==2) return;
    const point=pointerPosition(event);
    if (point) controls.pointer({...point,button:event.button,down:true});
  });
  watch(canvas,"pointermove",event=>{
    const point=pointerPosition(event);
    if (point) controls.aimAt(point.world);
  });
  watch(inputTarget??canvas,"pointerup",event=>{
    if (event.button!==0 && event.button!==2) return;
    controls.pointer({...pointerPosition(event),button:event.button,down:false});
  });
  watch(canvas,"pointercancel",clearInput);
  watch(canvas,"contextmenu",event=>event.preventDefault());

  syncCamera(0);
  engine.onUpdate=dt=>{
    if (getGamepad) controls.gamepad(getGamepad());
    if (cursor) controls.aimAt(camera.screenToWorld(cursor.x,cursor.y));
    controls.tick(dt);
    syncCamera(dt);
  };
  engine.onDraw=(ctx,w,h,alpha)=>{
    syncCamera(0);
    if (drawWorld) {
      ctx.save();
      try {
        camera.apply(ctx);
        drawWorld(ctx,controls.worldView(),{assets,camera,alpha});
      } finally {ctx.restore();}
    }
    controls.drawPanel(ctx,w,h);
  };

  const runtime={
    controls,
    start:()=>!disposed && engine.start(),
    stop() {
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
