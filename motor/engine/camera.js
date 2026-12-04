// Camera 2D que segue um alvo com suavizacao e fica dentro dos limites do mapa.
// `zoom` amplia o mundo sobre a tela logica (960 x 540): com zoom 1.5 a camera
// mostra 640 x 360 unidades do mundo. `pixelRatio` e a densidade real do canvas
// (pixels do aparelho por pixel logico); serve so para arredondar sem tremer.
export class Camera {
  constructor(screenW, screenH, {zoom=1,pixelRatio=1}={}) {
    this.x = 0; this.y = 0; this.screenW = screenW; this.screenH = screenH;
    this.bounds = null; this.smooth = 10; this.pixelRatio = pixelRatio;
    this.setZoom(zoom);
  }

  setZoom(zoom) {
    this.zoom = zoom;
    this.viewW = this.screenW / zoom;
    this.viewH = this.screenH / zoom;
  }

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

  // Deslocamento do mundo em unidades do mundo, arredondado a pixels reais do aparelho.
  offset() {
    const unit = this.zoom * this.pixelRatio;
    return {
      x: Math.round((this.viewW / 2 - this.x) * unit) / unit,
      y: Math.round((this.viewH / 2 - this.y) * unit) / unit
    };
  }

  /** Aplica a transformacao de mundo -> tela (sem tremer). */
  apply(ctx) {
    const {x, y} = this.offset();
    if (this.zoom !== 1) ctx.scale(this.zoom, this.zoom);
    ctx.translate(x, y);
  }

  screenToWorld(x,y) {
    const o = this.offset();
    return {x: x / this.zoom - o.x, y: y / this.zoom - o.y};
  }
}
