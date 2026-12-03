// Motor: canvas, passo fixo de 60 Hz para a logica, desenho a cada quadro.
import { Assets } from "./assets.js";
import { Input } from "./input.js";
import { Camera } from "./camera.js";

export class Engine {
  constructor(canvas, { width = 960, height = 540, step = 1 / 60 } = {}) {
    this.canvas = canvas;
    canvas.width = width; canvas.height = height;
    this.ctx = canvas.getContext("2d");
    this.ctx.imageSmoothingEnabled = false;
    this.assets = new Assets();
    this.input = new Input();
    this.camera = new Camera(width, height);
    this.scene = null;
    this.step = step; this.acc = 0; this.last = 0; this.running = false;
    this.debug = false; this.fps = 0; this._frames = 0; this._fpsT = 0;
    this.onUpdate = null;
  }

  start() {
    this.running = true;
    this.last = performance.now();
    const frame = (now) => {
      if (!this.running) return;
      const elapsed = Math.min((now - this.last) / 1000, 0.1); // evita salto apos aba em segundo plano
      this.last = now; this.acc += elapsed;
      while (this.acc >= this.step) { this._update(this.step); this.acc -= this.step; }
      this._draw();
      this._frames++; this._fpsT += elapsed;
      if (this._fpsT >= 0.5) { this.fps = Math.round(this._frames / this._fpsT); this._frames = 0; this._fpsT = 0; }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  stop() { this.running = false; }

  _update(dt) {
    if (this.input.wasPressed("F1")) this.debug = !this.debug;
    this.onUpdate?.(dt);
    this.scene?.update(dt);
    this.input.endFrame();
  }

  _draw() {
    const { ctx, canvas } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#14201b"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (!this.scene) return;
    ctx.save();
    this.camera.apply(ctx);
    this.scene.draw(ctx, this.assets);
    if (this.debug) this._drawDebug(ctx);
    ctx.restore();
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
