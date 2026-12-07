import { regions } from "./regions.js";
import { dayAt, dayLength, secondsAt } from "./clock.js";

// Test controls operate on the same snapshots and simulation ticks as a normal journey.
export class Laboratory {
  constructor(session) {
    this.session = session;
  }

  requireLab() {
    if (this.session.slot !== "laboratorio") throw new Error("Escolha o Laboratório");
  }

  inspect() {
    this.requireLab();
    const s=this.session;
    return {zone:s.zone,hour:s.hour,blocked:s.collision.blocked(s.player.x,s.player.y,s.player.r),
      enemies:s.enemies.filter(enemy=>enemy.hp>0).map(enemy=>({id:enemy.id,kind:enemy.kind,hp:enemy.hp})),
      chapter:s.journal(),resources:{hp:s.player.hp,coins:s.campaign.coins},view:s.view()};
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
    // The Laboratory's workshop plays the scene marked in the editor, not one reached by a passage.
    if (zone==="oficina") delete this.session.campaign.flags.workshop;
    this.session.place(zone, site === undefined ? undefined : regions[zone].sites[site]);
  }

  setHour(hour) {
    this.requireLab();
    const day=dayAt(this.session.seconds)-1;
    this.session.seconds=day*dayLength+secondsAt(hour);
  }

  advance(seconds) {
    this.requireLab();
    if (!Number.isFinite(seconds) || seconds < 0 || seconds > dayLength)
      throw new RangeError("Teste de tempo entre zero e sete minutos");
    const frames = Math.round(seconds * 60);
    for (let i = 0; i < frames; i++) this.session.step(1 / 60);
    return frames;
  }
}
