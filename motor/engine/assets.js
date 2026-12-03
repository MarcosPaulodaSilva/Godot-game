// Carregador de assets: imagens e JSON, tudo por nome.
export class Assets {
  constructor(base = "") { this.base = base; this.images = new Map(); this.data = new Map(); }

  async image(name, url) {
    const img = new Image();
    img.src = this.base + url;
    await img.decode().catch(() => { throw new Error(`Falha ao carregar imagem: ${url}`); });
    this.images.set(name, img);
    return img;
  }

  async json(name, url) {
    const res = await fetch(this.base + url);
    if (!res.ok) throw new Error(`Falha ao carregar JSON: ${url}`);
    const value = await res.json();
    this.data.set(name, value);
    return value;
  }

  img(name) {
    const img = this.images.get(name);
    if (!img) throw new Error(`Imagem nao carregada: ${name}`);
    return img;
  }

  get(name) {
    if (!this.data.has(name)) throw new Error(`Dado nao carregado: ${name}`);
    return this.data.get(name);
  }
}
