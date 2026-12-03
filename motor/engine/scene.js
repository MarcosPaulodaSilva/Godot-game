// Cena: lista de entidades desenhadas em ordem de profundidade (y dos pes).
// Entidade = qualquer objeto com { x, y } e opcionalmente update(dt, scene) / draw(ctx, assets).
export class Scene {
  constructor() { this.entities = []; this.background = []; this.collision = null; }

  add(entity) { this.entities.push(entity); return entity; }
  remove(entity) { const i = this.entities.indexOf(entity); if (i >= 0) this.entities.splice(i, 1); }

  update(dt) { for (const e of this.entities) e.update?.(dt, this); }

  draw(ctx, assets) {
    for (const b of this.background) b.draw(ctx, assets);
    const sorted = [...this.entities].sort((a, b) => (a.sortY ?? a.y) - (b.sortY ?? b.y));
    for (const e of sorted) e.draw?.(ctx, assets);
  }
}
