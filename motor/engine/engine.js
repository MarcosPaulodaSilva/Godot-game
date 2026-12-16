// Ciclo do motor: Canvas, câmera e passo fixo de 60 Hz para a lógica, com um desenho
// por quadro de tela. O jogo se pluga por dois ganchos:
//   onUpdate(dt)                  — um passo de simulação (dt = 1/60 s)
//   onDraw(ctx, w, h, alpha)      — desenho do quadro na tela lógica (w x h)
// O motor não conhece regras do jogo: entrada, cenas e HUD ficam em game/runtime.js.
import { Camera } from "./camera.js";
import { FrameClock, logicStep } from "./frame-clock.js";
import { FrameStats } from "./frame-stats.js";
import { SurfaceCache, browserSurfaceFactory } from "./surface-cache.js";

const background="#14201b";

export function browserScheduler() {
  return {
    now:()=>performance.now(),
    request:fn=>requestAnimationFrame(fn),
    cancel:id=>cancelAnimationFrame(id)
  };
}

export class Engine {
  /**
   * @param {HTMLCanvasElement|OffscreenCanvas|{getContext:Function}} canvas
   * @param {object} options
   * @param {number} [options.width=960]  largura lógica usada pelo jogo e pelo HUD
   * @param {number} [options.height=540] altura lógica
   * @param {number} [options.pixelRatio=1] pixels reais do Canvas por pixel lógico
   * @param {number} [options.zoom=1] ampliação do mundo pela câmera
   * @param {number} [options.step] duração de um passo de lógica, em segundos
   * @param {{now():number,request(fn):any,cancel(id):void}} [options.scheduler]
   * @param {(w:number,h:number)=>any} [options.createSurface] telas auxiliares do cache
   */
  constructor(canvas,{width=960,height=540,pixelRatio=1,zoom=1,step=logicStep,scheduler,createSurface}={}) {
    this.canvas=canvas;
    this.ctx=canvas.getContext("2d");
    this.width=width;
    this.height=height;
    this.camera=new Camera(width,height,{zoom});
    this.clock=new FrameClock(step);
    this.stats=new FrameStats();
    this.surfaces=new SurfaceCache(createSurface??browserSurfaceFactory());
    this.scheduler=scheduler??browserScheduler();
    this.onUpdate=null;
    this.onDraw=null;
    this.shouldPresent=null;
    this.running=false;
    this.disposed=false;
    this.frameId=null;
    this.generation=0;
    this.last=0;
    this.setPixelRatio(pixelRatio);
  }

  /** Quadros por segundo medidos (atalho para stats.fps). */
  get fps() {return this.stats.fps;}

  setPixelRatio(ratio) {
    const r=Math.max(.5,Math.min(4,ratio||1));
    this.invalidate();
    this.pixelRatio=r;
    this.camera.pixelRatio=r;
    const w=Math.round(this.width*r),h=Math.round(this.height*r);
    if (this.canvas.width!==w) this.canvas.width=w;
    if (this.canvas.height!==h) this.canvas.height=h;
    this.ctx.imageSmoothingEnabled=false;
  }

  // O próximo quadro agendado precisa redesenhar, mesmo sem passo de lógica.
  invalidate() {this.pendingDraw=true;}

  start() {
    if (this.running || this.disposed) return false;
    this.running=true;
    this.last=this.scheduler.now();
    this.clock.reset();
    this.stats.reset();
    this.invalidate();
    this.skippedTime=0;
    // Cada início ganha uma geração: um quadro agendado por um ciclo anterior se descarta.
    const generation=++this.generation;
    const frame=now=>{
      if (!this.running || generation!==this.generation) return;
      this.frameId=null;
      try {
        const elapsed=Math.max(0,(now-this.last)/1000);
        this.last=Math.max(this.last,now);
        this.advance(elapsed,true);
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
  }

  dispose() {
    if (this.disposed) return;
    this.disposed=true;
    this.stop();
    this.surfaces.clear();
  }

  /** Descarta o tempo acumulado (por exemplo ao voltar o foco), sem pular passos. */
  resetTiming() {
    this.clock.reset();
    this.skippedTime=0;
    this.invalidate();
    if (this.running) this.last=this.scheduler.now();
  }

  /**
   * Avança `elapsed` segundos: até seis passos de lógica e um desenho.
   * Usado pelo agendador e, sem ele, por testes e ferramentas.
   */
  advance(elapsed,scheduled=false) {
    if (this.disposed) return null;
    const generation=this.generation;
    const started=this.scheduler.now();
    const result=this.clock.advance(elapsed,dt=>{
      if (generation===this.generation) this.onUpdate?.(dt);
    });
    if (generation!==this.generation) return result;
    // O avanço manual e os renderizadores interpolados continuam desenhando sempre.
    if (scheduled && !this.pendingDraw && this.shouldPresent && !this.shouldPresent(result)) {
      this.skippedTime+=elapsed;
      return result;
    }
    this.pendingDraw=false;
    const drawing=this.scheduler.now();
    this.#draw(result.alpha);
    this.stats.record(elapsed+(this.skippedTime??0),drawing-started,this.scheduler.now()-drawing,result.steps);
    this.skippedTime=0;
    return result;
  }

  #draw(alpha) {
    const {ctx,canvas}=this;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.fillStyle=background;
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(this.pixelRatio,0,0,this.pixelRatio,0,0);
    if (!this.onDraw) return;
    ctx.save();
    try {this.onDraw(ctx,this.width,this.height,alpha);}
    finally {ctx.restore();}
  }
}
