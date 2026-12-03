import { Actor } from "./entities.js";

const SPEED = 170;        // px/s
const WALK_ROWS = [1, 2, 3, 4]; // walk_a..walk_d em player_motion.png
const WALK_FPS = 9;

export class Player extends Actor {
  constructor(x, y, input) {
    super({ sheet: "player_motion", x, y });
    this.input = input;
    this.r = 7;          // raio do corpo (os pes) usado na colisao
    this.clock = 0;
  }

  update(dt, scene) {
    const a = this.input.axis();
    const moving = a.x !== 0 || a.y !== 0;
    if (moving) {
      if (Math.abs(a.x) > Math.abs(a.y)) this.facing = a.x > 0 ? "right" : "left";
      else this.facing = a.y > 0 ? "down" : "up";
      scene.collision.move(this, a.x * SPEED * dt, a.y * SPEED * dt);
      this.clock += dt;
      this.row = WALK_ROWS[Math.floor(this.clock * WALK_FPS) % WALK_ROWS.length];
    } else {
      this.clock = 0; this.row = 0;
    }
  }
}
