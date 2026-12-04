// Colisao 2D: o corpo de quem se move e um circulo (os pes); o mundo e feito de
// retangulos e circulos estaticos. Caminho direto onde cabe, deslize por eixo no contato.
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

const cellSize=64;
const crowdedMap=32;

function hits(x,y,r,shape) {
  return "r" in shape?circleHitsCircle(x,y,r,shape):circleHitsRect(x,y,r,shape);
}

export class CollisionWorld {
  #cells=null;
  #wide=[];
  #revision=0;

  constructor() { this.rects = []; this.circles = []; this.bounds = null; }

  get revision() { return this.#revision; }

  addRect(x, y, w, h) {
    const shape={x,y,w,h};
    this.rects.push(shape);
    this.#register(shape);
  }

  addCircle(x, y, r) {
    const shape={x,y,r};
    this.circles.push(shape);
    this.#register(shape);
  }

  #register(shape) {
    this.#revision++;
    if (this.#cells) {
      this.#index(shape);
    } else if (this.rects.length+this.circles.length>=crowdedMap) {
      this.#cells=new Map();
      for (const obstacle of this.rects) this.#index(obstacle);
      for (const obstacle of this.circles) this.#index(obstacle);
    }
  }

  #index(shape) {
    const radius=shape.r??0;
    const left=Math.floor((shape.x-radius)/cellSize);
    const top=Math.floor((shape.y-radius)/cellSize);
    const right=Math.floor((shape.x+(shape.w??radius))/cellSize);
    const bottom=Math.floor((shape.y+(shape.h??radius))/cellSize);
    const cells=(right-left+1)*(bottom-top+1);
    if (!Number.isFinite(cells) || cells>256) {
      this.#wide.push(shape);
      return;
    }
    for (let x=left;x<=right;x++) {
      let column=this.#cells.get(x);
      if (!column) this.#cells.set(x,column=new Map());
      for (let y=top;y<=bottom;y++) {
        let bucket=column.get(y);
        if (!bucket) column.set(y,bucket=[]);
        bucket.push(shape);
      }
    }
  }

  blocked(cx, cy, r) {
    const b = this.bounds;
    if (b && (cx - r < b.x || cy - r < b.y || cx + r > b.x + b.w || cy + r > b.y + b.h)) return true;
    if (!this.#cells || (!Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(r)) || r>cellSize*4) {
      for (const rect of this.rects) if (circleHitsRect(cx, cy, r, rect)) return true;
      for (const c of this.circles) if (circleHitsCircle(cx, cy, r, c)) return true;
      return false;
    }
    for (const shape of this.#wide) if (hits(cx,cy,r,shape)) return true;
    const left=Math.floor((cx-r)/cellSize), right=Math.floor((cx+r)/cellSize);
    const top=Math.floor((cy-r)/cellSize), bottom=Math.floor((cy+r)/cellSize);
    for (let x=left;x<=right;x++) {
      const column=this.#cells.get(x);
      if (!column) continue;
      for (let y=top;y<=bottom;y++) {
        const bucket=column.get(y);
        if (!bucket) continue;
        for (const shape of bucket) if (hits(cx,cy,r,shape)) return true;
      }
    }
    return false;
  }

  /** Move `body` ({x, y, r}) por (dx, dy), um eixo por vez. */
  nudge(body,xStep,yStep) {
    const reach=body.r*.6,stride=Math.abs(xStep||yStep),grain=Math.min(.5,reach/4);
    for (let offset=grain;offset<=reach;offset+=grain) for (const side of [-1,1]) {
      const sx=xStep?0:side*offset,sy=xStep?side*offset:0;
      if (this.blocked(body.x+sx,body.y+sy,body.r) || this.blocked(body.x+sx+xStep,body.y+sy+yStep,body.r)) continue;
      const k=Math.min(1,stride/offset);
      body.x+=sx*k;body.y+=sy*k;
      if (!this.blocked(body.x+xStep,body.y+yStep,body.r)) {body.x+=xStep;body.y+=yStep;}
      return;
    }
  }

  move(body, dx, dy) {
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) throw new RangeError("Deslocamento inválido");
    if (!dx && !dy) return;
    const limit=Math.max(1,Math.min(7,body.r));
    const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/limit));
    const xStep=dx/steps,yStep=dy/steps;
    for (let step=0;step<steps;step++) {
      const x=body.x,y=body.y;
      // A diagonal can clear a corner even when its horizontal or vertical
      // component would touch it in isolation. Keep the straight path first.
      if (xStep && yStep &&
          !this.blocked(x+xStep,y+yStep,body.r) &&
          !this.blocked(x+xStep/2,y+yStep/2,body.r)) {
        body.x+=xStep;
        body.y+=yStep;
        continue;
      }
      if (xStep && !this.blocked(x+xStep,y,body.r)) body.x+=xStep;
      if (yStep && !this.blocked(body.x,y+yStep,body.r)) body.y+=yStep;
      // Corner correction: a straight move that grazes the tip of an obstacle slides
      // around it, so a one-pixel step in a traced outline never stops the body.
      if (body.x===x && body.y===y && !(xStep && yStep)) this.nudge(body,xStep,yStep);
      if (body.x===x && body.y===y) break;
    }
  }
}
