// Camera 2D que segue um alvo com suavizacao e fica dentro dos limites do mapa.
export class Camera {
  constructor(viewW, viewH) { this.x = 0; this.y = 0; this.viewW = viewW; this.viewH = viewH; this.bounds = null; this.smooth = 10; }

  follow(target, dt, snap = false) {
    const k = snap ? 1 : 1 - Math.exp(-this.smooth * dt);
    this.x += (target.x - this.x) * k;
    this.y += (target.y - this.y) * k;
    const b = this.bounds;
    if (b) {
      const hw = this.viewW / 2, hh = this.viewH / 2;
      this.x = b.w <= this.viewW ? b.x + b.w / 2 : Math.max(b.x + hw, Math.min(this.x, b.x + b.w - hw));
      this.y = b.h <= this.viewH ? b.y + b.h / 2 : Math.max(b.y + hh, Math.min(this.y, b.y + b.h - hh));
    }
  }

  /** Aplica a transformacao de mundo -> tela (com pixels inteiros, sem tremer). */
  apply(ctx) {
    ctx.translate(Math.round(this.viewW / 2 - this.x), Math.round(this.viewH / 2 - this.y));
  }

  screenToWorld(x,y) {
    return {
      x:x-Math.round(this.viewW/2-this.x),
      y:y-Math.round(this.viewH/2-this.y)
    };
  }
}
