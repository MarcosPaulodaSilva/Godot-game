// Each day starts at sunrise. The outdoor sky is shared by both towns.
export const dayLength=420;
const daylightLength=300;
export const dayAt=seconds=>1+Math.floor(seconds/dayLength);

export function hourAt(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) throw new RangeError("Tempo inválido");
  const cycle = seconds % dayLength;
  return cycle < daylightLength ? 6 + cycle * 14 / daylightLength : (20 + (cycle - daylightLength) * 10 / (dayLength-daylightLength)) % 24;
}
export function clockLabel(hour) {
  const minutes=Math.floor(hour*60+1e-7)%1440;
  return String(Math.floor(minutes/60)).padStart(2,"0")+":"+String(minutes%60).padStart(2,"0");
}

export function secondsAt(hour) {
  if (!Number.isFinite(hour) || hour < 0 || hour >= 24) throw new RangeError("Hora inválida");
  return hour >= 6 && hour < 20 ? (hour - 6) * daylightLength / 14 : daylightLength + ((hour + 4) % 24) * 12;
}


export const isNight=hour=>hour>=20 || hour<6;
// Residents end the evening meeting half an hour before dark and hurry home,
// so they reach their doors before the night shadows enter the village.
export const curfewHour=19.5;
export const residentsAway=hour=>hour>=curfewHour || hour<6;

export function periodAt(hour) {
  if (hour<6) return "madrugada";
  if (hour<7) return "amanhecer";
  if (hour<18) return "dia";
  return hour<20?"entardecer":"noite";
}

export const weatherInterval=dayLength/4;
export function skyAt(seconds) {
  const part=Math.floor((seconds%dayLength)/weatherInterval);
  const pattern=(dayAt(seconds)*11+part*7)%17;
  return pattern<3?"chuva":pattern<6?"névoa":"limpo";
}

export function hoursLater(seconds,hours) {
  const hoursSinceSunrise=(hourAt(seconds)+18)%24+hours;
  const day=dayAt(seconds)-1+Math.floor(hoursSinceSunrise/24);
  return day*dayLength+secondsAt((hoursSinceSunrise+6)%24);
}

export const nearSunrise=seconds=>seconds%dayLength>=dayLength-5;
