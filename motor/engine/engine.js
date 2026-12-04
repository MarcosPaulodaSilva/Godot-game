// Motor: canvas, passo fixo de 60 Hz para a logica, desenho a cada quadro.
import { Assets } from "./assets.js";
import { Input } from "./input.js";
import { FrameClock, logicStep } from "./frame-clock.js";
import { Camera } from "./camera.js";

export class Engine {
  // width/height are the logical screen used by the game and the HUD. pixelRatio is
  // how many real canvas pixels back each logical pixel, so text and art stay sharp
  // when the page stretches the canvas over a large window.
  constructor(canvas, {width=960,height=540,pixelRatio=1,zoom=1,step=logicStep,inputTarget,scheduler}={}) {
    this.canvas = canvas;
    this.width = width; this.height = height;
    this.ctx = canvas.getContext("2d");
    this.assets = new Assets();
    this.input = new Input(inputTarget);
    this.camera = new Camera(width, height, {zoom});
    this.setPixelRatio(pixelRatio);
    this.scene = null;
    this.clock=new FrameClock(step);
    this.scheduler=scheduler??{now:()=>performance.now(),
      request:fn=>requestAnimationFrame(fn),cancel:id=>cancelAnimationFrame(id)};
    this.frameId=null;this.generation=0;this.last=0;this.running=false;this.disposed=false;
    this.debug = false; this.fps = 0; this._frames = 0; this._fpsT = 0;
    this.onUpdate=null;
    this.onDraw=null;
  }

  setPixelRatio(ratio) {
    const r = Math.max(.5, Math.min(4, ratio || 1));
    this.pixelRatio = r;
    this.camera.pixelRatio = r;
    const w = Math.round(this.width * r), h = Math.round(this.height * r);
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    this.ctx.imageSmoothingEnabled = false;
  }

  start() {
    if (this.running || this.disposed) return false;
    this.last=this.scheduler.now();
    this.running=true;
    this.clock.reset();
    this._frames=0;this._fpsT=0;
    const generation=++this.generation;
    const frame=now=>{
      if (!this.running || generation!==this.generation) return;
      this.frameId=null;
      try {
        const elapsed=Math.max(0,(now-this.last)/1000);
        this.last=Math.max(this.last,now);
        this.advance(elapsed);
        if (this.running && generation===this.generation) this.frameId=this.scheduler.request(frame);
      } catch (error) {
        if (generation===this.generation) this.stop();
        throw error;
      }
    };
    try {this.frameId=this.scheduler.request(frame);} catch (error) {
      this.stop();
      throw error;
    }
    return true;
  }

  stop() {
    this.running=false;
    this.generation++;
    if (this.frameId!==null) this.scheduler.cancel(this.frameId);
    this.frameId=null;
    this.clock.reset();
    this.input.clear();
  }

  dispose() {
    if (this.disposed) return;
    this.disposed=true;
    this.stop();
    this.input.dispose();
  }

  resetTiming() {
    this.clock.reset();
    if (this.running) this.last=this.scheduler.now();
  }

  advance(elapsed) {
    if (this.disposed) return null;
    const generation=this.generation;
    const result=this.clock.advance(elapsed,dt=>{
      if (generation===this.generation) this._update(dt);
    });
    if (generation!==this.generation) return result;
    this._draw();
    this.onDraw?.(this.ctx,this.width,this.height,result.alpha);
    this._frames++;this._fpsT+=elapsed;
    if (this._fpsT>=.5) {
      this.fps=Math.round(this._frames/this._fpsT);
      this._frames=0;this._fpsT=0;
    }
    return result;
  }

  _update(dt) {
    const generation=this.generation;
    try {
      if (this.input.wasPressed("F1")) this.debug = !this.debug;
      this.onUpdate?.(dt);
      if (generation===this.generation) this.scene?.update(dt);
    } finally {this.input.endFrame();}
  }

  _draw() {
    const { ctx, canvas } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#14201b"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
    if (!this.scene) return;
    ctx.save();
    try {
      this.camera.apply(ctx);
      this.scene.draw(ctx, this.assets);
      if (this.debug) this._drawDebug(ctx);
    } finally {ctx.restore();}
    if (this.debug) { ctx.fillStyle = "#fff"; ctx.font = "12px monospace"; ctx.fillText(`${this.fps} FPS`, 8, 16); }
  }

  _drawDebug(ctx) {
    const col = this.scene.collision;
    if (!col) return;
    ctx.strokeStyle = "rgba(255,80,80,.9)"; ctx.lineWidth = 1;
    for (const r of col.rects) ctx.strokeRect(r.x + .5, r.y + .5, r.w, r.h);
    for (const c of col.circles) { ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2); ctx.stroke(); }
  }
}
