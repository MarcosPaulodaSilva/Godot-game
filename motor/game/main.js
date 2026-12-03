import { Engine } from "../engine/index.js";
import { buildGrunwald, spriteList, ACTOR_SHEETS } from "./world.js";

const status = document.getElementById("status");
const engine = new Engine(document.getElementById("game"));

async function boot() {
  const layout = await engine.assets.json("grunwald", "game/data/grunwald.json");
  const npcs = await engine.assets.json("npcs", "game/data/npcs.json");
  await Promise.all([
    ...spriteList(layout).map((n) => engine.assets.image(n, `assets/world/${n}.png`)),
    ...ACTOR_SHEETS.map((n) => engine.assets.image(n, `assets/actors/${n}.png`)),
  ]);
  const { scene, player, bounds } = buildGrunwald(layout, npcs, engine.input);
  engine.scene = scene;
  engine.camera.bounds = bounds;
  engine.camera.follow(player, 0, true);
  engine.onUpdate = (dt) => engine.camera.follow(player, dt);
  engine.start();
  status.textContent = "WASD/setas: andar  |  F1: ver colisoes";
}

boot().catch((e) => { status.textContent = "Erro: " + e.message; console.error(e); });
