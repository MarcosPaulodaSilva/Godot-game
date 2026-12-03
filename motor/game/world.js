// Monta a cena de Gruenwald a partir de data/grunwald.json (+ npcs.json).
import { Scene, CollisionWorld } from "../engine/index.js";
import { Ground, Prop, Actor } from "./entities.js";
import { Player } from "./player.js";

export const ACTOR_SHEETS = ["player_motion", "bran", "konrad", "otto", "helga", "lukas", "gerda", "henning", "eliza", "marta"];

export function spriteList(layout) {
  const names = new Set([layout.ground]);
  for (const g of ["structures", "trees", "decor", "props"]) for (const o of layout[g]) names.add(o.sprite);
  return [...names];
}

export function buildGrunwald(layout, npcData, input) {
  const [W, H] = layout.size;
  const scene = new Scene();
  const col = scene.collision = new CollisionWorld();
  col.bounds = { x: -W / 2 + 6, y: -H / 2 + 6, w: W - 12, h: H - 12 };
  scene.background.push(new Ground(layout.ground, W, H));

  for (const s of layout.structures) {
    scene.add(new Prop(s));
    if (s.foot) col.addRect(s.x - s.foot[0] / 2, s.y - s.foot[1], s.foot[0], s.foot[1]);
  }
  for (const t of layout.trees) { scene.add(new Prop(t)); col.addCircle(t.x, t.y, 7); }
  for (const o of [...layout.decor, ...layout.props]) scene.add(new Prop(o));
  for (const n of npcData.npcs) { scene.add(new Actor(n)); col.addCircle(n.x, n.y, 8); }

  const player = scene.add(new Player(0, 90, input));
  return { scene, player, bounds: { x: -W / 2, y: -H / 2, w: W, h: H } };
}
