// Cache de superfícies: desenhos procedurais que não mudam de um quadro para o outro
// (alvenaria, brilhos de luz, painéis estáticos) são pintados uma vez numa tela fora da
// tela principal e depois copiados com um único drawImage. Cada entrada guarda a escala
// em que foi pintada, para continuar nítida quando o Canvas usa mais pixels reais.

const maximumScale=4;

// Superfície padrão do navegador. Em Node não há nenhuma; o chamador injeta uma
// (por exemplo `createCanvas` de @napi-rs/canvas) ou o cache desenha direto na tela.
export function browserSurfaceFactory() {
  if (typeof OffscreenCanvas==="function") return (w,h)=>new OffscreenCanvas(w,h);
  if (typeof document!=="undefined" && document.createElement)
    return (w,h)=>Object.assign(document.createElement("canvas"),{width:w,height:h});
  return null;
}

export class SurfaceCache {
  #entries=new Map();

  /**
   * @param {((w:number,h:number)=>{getContext(type:string):CanvasRenderingContext2D})|null} create
   * @param {{limit?:number}} options limite de entradas antes de descartar as menos usadas
   */
  constructor(create=browserSurfaceFactory(),{limit=192}={}) {
    this.create=create;
    this.limit=limit;
  }

  get size() {return this.#entries.size;}
  clear() {this.#entries.clear();}

  /**
   * Desenha `paint` em (x, y, w, h) do contexto atual, reaproveitando a pintura anterior
   * com a mesma chave e escala. `paint(ctx)` trabalha nas coordenadas locais 0..w, 0..h.
   * Sem fábrica de superfícies, pinta direto no contexto (mesmo resultado, sem cache).
   */
  draw(ctx,key,x,y,w,h,paint,scale=1) {
    const k=Math.min(maximumScale,Math.max(1,Math.ceil(scale*2)/2));
    const surface=this.#surface(key,w,h,k,paint);
    if (!surface) {
      ctx.save();
      ctx.translate(x,y);
      paint(ctx);
      ctx.restore();
      return false;
    }
    ctx.drawImage(surface,x,y,w,h);
    return true;
  }

  #surface(key,w,h,scale,paint) {
    if (!this.create || w<=0 || h<=0) return null;
    const id=key+"@"+scale;
    const cached=this.#entries.get(id);
    if (cached) {
      // Map mantém a ordem de inserção: reinserir marca a entrada como usada agora.
      this.#entries.delete(id);
      this.#entries.set(id,cached);
      return cached;
    }
    const surface=this.create(Math.ceil(w*scale),Math.ceil(h*scale));
    const ctx=surface.getContext("2d");
    ctx.scale(scale,scale);
    paint(ctx);
    this.#entries.set(id,surface);
    if (this.#entries.size>this.limit) this.#entries.delete(this.#entries.keys().next().value);
    return surface;
  }
}
