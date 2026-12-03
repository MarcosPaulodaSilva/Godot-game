// Teclado: estado continuo (down) e eventos de um quadro (pressed).
export class Input {
  constructor(target=globalThis.window) {
    this.target=target;
    this.down=new Set();
    this._pressed=new Set();
    this.listeners={
      keydown:e=>{
        if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key)) e.preventDefault();
        if (!this.down.has(e.code) && !e.repeat) this._pressed.add(e.code);
        this.down.add(e.code);
      },
      keyup:e=>this.down.delete(e.code),
      blur:()=>this.clear()
    };
    for (const [name,fn] of Object.entries(this.listeners)) target?.addEventListener(name,fn);
  }

  clear() {this.down.clear();this._pressed.clear();}

  dispose() {
    for (const [name,fn] of Object.entries(this.listeners)) this.target?.removeEventListener(name,fn);
    this.clear();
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
