// Teste sem navegador: monta a cena, anda por toda parte e confere que ninguem entra em colisao.
import fs from "node:fs";
import { buildGrunwald, spriteList } from "../game/world.js";
import { circleHitsRect, circleHitsCircle } from "../engine/collision.js";

import layout from "../game/data/grunwald.json" with {type:"json"};
import npcs from "../game/data/npcs.json" with {type:"json"};

for (const name of spriteList(layout)) {
  const image=new URL(`../assets/world/${name}.png`,import.meta.url);
  if (!fs.existsSync(image)) throw new Error("falta sprite " + name);
}

let keys = new Set();
const input = { axis() {
  const x = (keys.has("R") ? 1 : 0) - (keys.has("L") ? 1 : 0), y = (keys.has("D") ? 1 : 0) - (keys.has("U") ? 1 : 0);
  const l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l };
} };
const { scene, player } = buildGrunwald(layout, npcs, input);
const col = scene.collision;
if (col.blocked(player.x, player.y, player.r)) throw new Error("jogador nasce dentro de colisao");

let bad = 0, steps = 0;
const dirs = ["R", "L", "U", "D", "RU", "LD", "RD", "LU"];
let seed=42031;
function random() {
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  return seed/4294967296;
}
for (let run = 0; run < 400; run++) {
  keys = new Set(dirs[run % 8].split(""));
  for (let i = 0; i < 90; i++) {
    scene.update(1 / 60); steps++;
    if (col.blocked(player.x, player.y, player.r)) bad++;
  }
  if (run % 25 === 24) { player.x = (random() - .5) * 1100; player.y = (random() - .5) * 600; if (col.blocked(player.x, player.y, player.r)) { player.x = 0; player.y = 90; } }
}
if (Math.abs(player.x) > 640 || Math.abs(player.y) > 360) throw new Error("jogador saiu do mapa");
console.log(`ok: ${steps} passos, ${scene.entities.length} entidades, ${col.rects.length} retangulos, ${col.circles.length} circulos, violacoes=${bad}`);
if (bad) process.exit(1);
