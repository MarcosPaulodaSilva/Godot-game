// Colisão 2D: o corpo de quem se move é um círculo (os pés); o mundo é feito de
// retângulos e círculos estáticos. Caminho direto onde cabe, deslize por eixo no contato.
//
// Mapas com muitos obstáculos usam uma grade espacial (células de 64 unidades): cada
// consulta testa só as formas das células que o círculo toca. Formas que cobririam
// centenas de células ficam numa lista própria, testada sempre. A filtragem por
// vizinhança antes do teste exato segue a "broad phase" do Box2D.
// https://box2d.org/documentation/md_collision.html
//
// As máscaras traçadas sobre as pinturas são faixas horizontais de ~1 unidade de altura,
// então uma célula guarda dezenas delas empilhadas. Cada célula mantém as formas
// ordenadas pelo topo; a consulta pula por busca binária direto para as faixas que
// cruzam a altura do círculo, em vez de testar a célula inteira.

export function circleHitsRect(cx,cy,r,rect) {
  const nx=Math.max(rect.x,Math.min(cx,rect.x+rect.w));
  const ny=Math.max(rect.y,Math.min(cy,rect.y+rect.h));
  const dx=cx-nx,dy=cy-ny;
  return dx*dx+dy*dy<r*r;
}

export function circleHitsCircle(cx,cy,r,c) {
  const dx=cx-c.x,dy=cy-c.y,rr=r+c.r;
  return dx*dx+dy*dy<rr*rr;
}

const cellSize=64;
// Abaixo deste número de formas, percorrer a lista inteira é tão rápido quanto a grade.
const gridThreshold=32;
// Uma forma que ocuparia mais células que isto vai para a lista de formas largas.
const maximumCells=256;
// Corpos maiores que isto consultam a lista inteira (a grade não compensa).
const maximumGridRadius=cellSize*4;
// Chave numérica de célula: evita Map dentro de Map e a criação de strings.
// Comporta coordenadas de célula entre -32768 e 32767 (mapas de até ~2 milhões de unidades).
const cellKey=(cx,cy)=>(cx+32768)*65536+(cy+32768);

const hits=(x,y,r,shape)=>shape.w===undefined?circleHitsCircle(x,y,r,shape):circleHitsRect(x,y,r,shape);
const topOf=shape=>shape.w===undefined?shape.y-shape.r:shape.y;
const heightOf=shape=>shape.w===undefined?shape.r*2:shape.h;

// Formas de uma célula, ordenadas pelo topo quando consultadas.
class Bucket {
  constructor() {this.shapes=[];this.tops=null;this.tallest=0;}

  add(shape) {
    this.shapes.push(shape);
    this.tops=null;
    this.tallest=Math.max(this.tallest,heightOf(shape));
  }

  #sort() {
    this.shapes.sort((a,b)=>topOf(a)-topOf(b));
    this.tops=Float64Array.from(this.shapes,topOf);
  }

  hits(x,y,r) {
    if (!this.tops) this.#sort();
    const {shapes,tops}=this;
    // Primeira forma cujo topo pode alcançar o círculo: topo >= y - r - altura máxima.
    const from=y-r-this.tallest,to=y+r;
    let lo=0,hi=tops.length;
    while (lo<hi) {
      const mid=(lo+hi)>>1;
      if (tops[mid]<from) lo=mid+1;
      else hi=mid;
    }
    for (let i=lo;i<tops.length && tops[i]<=to;i++) if (hits(x,y,r,shapes[i])) return true;
    return false;
  }
}

export class CollisionWorld {
  #cells=null;
  #wide=[];
  #revision=0;

  constructor() {
    /** @type {{x:number,y:number,w:number,h:number}[]} */
    this.rects=[];
    /** @type {{x:number,y:number,r:number}[]} */
    this.circles=[];
    /** Limite externo do mapa, ou null. Sair dele conta como colisão. */
    this.bounds=null;
  }

  /** Muda sempre que um obstáculo entra; rotas em cache usam isso para se invalidar. */
  get revision() {return this.#revision;}

  addRect(x,y,w,h) {
    const shape={x,y,w,h};
    this.rects.push(shape);
    this.#register(shape);
    return shape;
  }

  addCircle(x,y,r) {
    const shape={x,y,r};
    this.circles.push(shape);
    this.#register(shape);
    return shape;
  }

  #register(shape) {
    this.#revision++;
    if (this.#cells) this.#index(shape);
    else if (this.rects.length+this.circles.length>=gridThreshold) {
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
    if (!Number.isFinite(cells) || cells>maximumCells) {
      this.#wide.push(shape);
      return;
    }
    for (let x=left;x<=right;x++) for (let y=top;y<=bottom;y++) {
      const key=cellKey(x,y);
      let bucket=this.#cells.get(key);
      if (!bucket) this.#cells.set(key,bucket=new Bucket());
      bucket.add(shape);
    }
  }

  /** O círculo (cx, cy, r) encosta em algum obstáculo ou sai dos limites? */
  blocked(cx,cy,r) {
    const b=this.bounds;
    if (b && (cx-r<b.x || cy-r<b.y || cx+r>b.x+b.w || cy+r>b.y+b.h)) return true;
    if (!this.#cells || !(Number.isFinite(cx) && Number.isFinite(cy) && Number.isFinite(r)) || r>maximumGridRadius) {
      for (const rect of this.rects) if (circleHitsRect(cx,cy,r,rect)) return true;
      for (const circle of this.circles) if (circleHitsCircle(cx,cy,r,circle)) return true;
      return false;
    }
    for (const shape of this.#wide) if (hits(cx,cy,r,shape)) return true;
    const left=Math.floor((cx-r)/cellSize),right=Math.floor((cx+r)/cellSize);
    const top=Math.floor((cy-r)/cellSize),bottom=Math.floor((cy+r)/cellSize);
    for (let x=left;x<=right;x++) for (let y=top;y<=bottom;y++) {
      if (this.#cells.get(cellKey(x,y))?.hits(cx,cy,r)) return true;
    }
    return false;
  }

  // Desliza o corpo de lado, até 60% do raio, quando um passo reto raspa a ponta de um
  // obstáculo. Assim um degrau de um pixel num contorno traçado não trava o personagem.
  #nudge(body,xStep,yStep) {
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

  /** Move `body` ({x, y, r}) por (dx, dy) em subpassos menores que o raio. */
  move(body,dx,dy) {
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) throw new RangeError("Deslocamento inválido");
    if (!dx && !dy) return;
    const limit=Math.max(1,Math.min(7,body.r));
    const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/limit));
    const xStep=dx/steps,yStep=dy/steps;
    for (let step=0;step<steps;step++) {
      const x=body.x,y=body.y;
      // Uma diagonal pode passar por um canto que o componente horizontal ou vertical,
      // sozinho, tocaria. O caminho reto tem prioridade.
      if (xStep && yStep &&
          !this.blocked(x+xStep,y+yStep,body.r) &&
          !this.blocked(x+xStep/2,y+yStep/2,body.r)) {
        body.x+=xStep;
        body.y+=yStep;
        continue;
      }
      if (xStep && !this.blocked(x+xStep,y,body.r)) body.x+=xStep;
      if (yStep && !this.blocked(body.x,y+yStep,body.r)) body.y+=yStep;
      if (body.x===x && body.y===y && !(xStep && yStep)) this.#nudge(body,xStep,yStep);
      if (body.x===x && body.y===y) break;
    }
  }
}
