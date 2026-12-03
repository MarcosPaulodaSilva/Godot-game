import { regions } from "./regions.js";
import { secondsAt } from "./clock.js";

// Test controls operate on the same snapshots and simulation ticks as a normal journey.
export class Laboratory {
  constructor(session) {
    this.session = session;
  }

  requireLab() {
    if (this.session.slot !== "laboratorio") throw new Error("Escolha o Laboratório");
  }

  mark() {
    this.requireLab();
    this.session.saves.save("laboratorio-marco", this.session.snapshot());
  }

  repeat() {
    this.requireLab();
    const state = this.session.saves.load("laboratorio-marco");
    if (!state) throw new Error("Marque um ponto de teste");
    this.session.restore(state);
  }

  visit(zone, site) {
    this.requireLab();
    if (!Object.hasOwn(regions,zone)) throw new RangeError("Região inválida");
    if (site !== undefined && !Object.hasOwn(regions[zone].sites,site)) throw new RangeError("Ponto inválido");
    this.session.place(zone, site === undefined ? regions[zone].spawn : regions[zone].sites[site]);
  }

  setHour(hour) {
    this.requireLab();
    const day=Math.floor(this.session.seconds/420);
    this.session.seconds=day*420+secondsAt(hour);
  }

  advance(seconds) {
    this.requireLab();
    if (!Number.isFinite(seconds) || seconds < 0 || seconds > 420)
      throw new RangeError("Teste de tempo entre zero e sete minutos");
    const frames = Math.round(seconds * 60);
    for (let i = 0; i < frames; i++) this.session.step(1 / 60);
    return frames;
  }
}
