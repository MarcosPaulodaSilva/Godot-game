// Serviços do motor, sem regras de jogo. O jogo fica em game/; os dados em game/data/.
export { Engine, browserScheduler } from "./engine.js";
export { Camera } from "./camera.js";
export { FrameClock, logicStep } from "./frame-clock.js";
export { FrameStats } from "./frame-stats.js";
export { CollisionWorld, circleHitsCircle, circleHitsRect } from "./collision.js";
export { SurfaceCache, browserSurfaceFactory } from "./surface-cache.js";
export { wrapText, clearTextLayouts } from "./text-layout.js";
export { SaveSlots, MemoryStorage } from "./save.js";
