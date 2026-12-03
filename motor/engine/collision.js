// Colisao 2D: o corpo de quem se move e um circulo (os pes); o mundo e feito de
// retangulos e circulos estaticos. Movimento por eixo, o que da deslize nas paredes.
export function circleHitsRect(cx, cy, r, rect) {
  const nx = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const ny = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - nx, dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}

export function circleHitsCircle(cx, cy, r, c) {
  const dx = cx - c.x, dy = cy - c.y, rr = r + c.r;
  return dx * dx + dy * dy < rr * rr;
}

export class CollisionWorld {
  constructor() { this.rects = []; this.circles = []; this.bounds = null; }

  addRect(x, y, w, h) { this.rects.push({ x, y, w, h }); }
  addCircle(x, y, r) { this.circles.push({ x, y, r }); }

  blocked(cx, cy, r) {
    const b = this.bounds;
    if (b && (cx - r < b.x || cy - r < b.y || cx + r > b.x + b.w || cy + r > b.y + b.h)) return true;
    for (const rect of this.rects) if (circleHitsRect(cx, cy, r, rect)) return true;
    for (const c of this.circles) if (circleHitsCircle(cx, cy, r, c)) return true;
    return false;
  }

  /** Move `body` ({x, y, r}) por (dx, dy), um eixo por vez. */
  move(body, dx, dy) {
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) throw new RangeError("Deslocamento inválido");
    const limit=Math.max(1,Math.min(7,body.r));
    const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/limit));
    const xStep=dx/steps,yStep=dy/steps;
    for (let step=0;step<steps;step++) {
      if (!this.blocked(body.x+xStep,body.y,body.r)) body.x+=xStep;
      if (!this.blocked(body.x,body.y+yStep,body.r)) body.y+=yStep;
    }
  }
}
