// Entidades do jogo: tudo e desenhado com os PES em (x, y).
export const SCALE = 2; // personagens: 24x32 px de arte -> 48x64 na tela

export class Ground {
  constructor(sprite, w, h) { this.sprite = sprite; this.w = w; this.h = h; }
  draw(ctx, assets) { ctx.drawImage(assets.img(this.sprite), -this.w / 2, -this.h / 2, this.w, this.h); }
}

/** Objeto estatico (casa, arvore, banco...). `w` e a largura final na tela. */
export class Prop {
  constructor({ sprite, x, y, w }) { this.sprite = sprite; this.x = x; this.y = y; this.w = w; }
  draw(ctx, assets) {
    const img = assets.img(this.sprite);
    const h = Math.round(img.height * this.w / img.width);
    ctx.drawImage(img, Math.round(this.x - this.w / 2), Math.round(this.y - h), this.w, h);
  }
}

export const FACING_FRAME = { down: 0, right: 1, up: 2, left: 3 }; // ordem das 4 vistas na folha

/** Personagem de folha 96x32 (4 vistas de 24x32). `row` escolhe a pose em folhas multi-linha. */
export class Actor {
  constructor({ sheet, x, y, facing = "down" }) { this.sheet = sheet; this.x = x; this.y = y; this.facing = facing; this.row = 0; }
  draw(ctx, assets) {
    const img = assets.img(this.sheet);
    const f = FACING_FRAME[this.facing];
    ctx.drawImage(img, f * 24, this.row * 32, 24, 32,
      Math.round(this.x - 12 * SCALE), Math.round(this.y - 32 * SCALE), 24 * SCALE, 32 * SCALE);
  }
}
