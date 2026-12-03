// Teclado: estado continuo (down) e eventos de um quadro (pressed).
export class Input {
  constructor(target = window) {
    this.down = new Set();
    this._pressed = new Set();
    target.addEventListener("keydown", (e) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) e.preventDefault();
      if (!e.repeat) this._pressed.add(e.code);
      this.down.add(e.code);
    });
    target.addEventListener("keyup", (e) => this.down.delete(e.code));
    target.addEventListener("blur", () => this.down.clear());
  }

  isDown(...codes) { return codes.some((c) => this.down.has(c)); }
  wasPressed(...codes) { return codes.some((c) => this._pressed.has(c)); }

  /** Eixo normalizado (-1..1) a partir de WASD/setas. */
  axis() {
    const x = (this.isDown("KeyD", "ArrowRight") ? 1 : 0) - (this.isDown("KeyA", "ArrowLeft") ? 1 : 0);
    const y = (this.isDown("KeyS", "ArrowDown") ? 1 : 0) - (this.isDown("KeyW", "ArrowUp") ? 1 : 0);
    const len = Math.hypot(x, y) || 1;
    return { x: x / len, y: y / len };
  }

  endFrame() { this._pressed.clear(); }
}
