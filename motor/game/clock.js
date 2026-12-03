// One in-game day lasts seven real minutes, starting at sunrise.
export function hourAt(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) throw new RangeError("Tempo inválido");
  const cycle = seconds % 420;
  return cycle < 300 ? 6 + cycle * 14 / 300 : (20 + (cycle - 300) * 10 / 120) % 24;
}
export function secondsAt(hour) {
  if (!Number.isFinite(hour) || hour < 0 || hour >= 24) throw new RangeError("Hora inválida");
  return hour >= 6 && hour < 20 ? (hour - 6) * 300 / 14 : 300 + ((hour + 4) % 24) * 12;
}
