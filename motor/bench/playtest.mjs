// Partida simulada com um jogador "humano": reação atrasada, mira imprecisa,
// esquiva/bloqueio falíveis, compra de equipamento e distribuição de pontos.
// Uso: npm --prefix motor run playtest -- <perfil> <semente> [noshop] [cripta] [sempontos]
// Perfis: habil, medio, iniciante, ruim. Joga os capítulos 1 a 5; SEM_CAP4=1 para no fim do 3.
// TRACE=1 mostra a luta quadro a quadro; DBG=1 mostra lutas abandonadas.
import { Session } from "../game/session.js";
import { clearSegment, route } from "../game/routes.js";
import { cryptChamberOf, cryptEnemies, cryptWay, regions } from "../game/regions.js";
import { outdoorPassages } from "../game/data/districts.js";
import { catalog, itemFor } from "../game/equipment.js";
import { combatStats } from "../game/progression.js";
import { nicasiaVisitsVillage } from "../game/campaign.js";
import { residentsAway } from "../game/clock.js";

const PROFILES = {
  habil:     { reaction:.20, react:.80, jitter:5,  tonicAt:.35, aggression:.95, pulse:.6 },
  medio:     { reaction:.30, react:.50, jitter:10, tonicAt:.40, aggression:.85, pulse:.35 },
  ruim:      { reaction:.50, react:.05, jitter:22, tonicAt:.30, aggression:.65, pulse:0 },
  iniciante: { reaction:.42, react:.22, jitter:16, tonicAt:.45, aggression:.75, pulse:.1 },
};
const profileName = process.argv[2] ?? "medio";
const P = PROFILES[profileName];
let seed = Number(process.argv[3] ?? 1);
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const shop = process.argv[4] !== "noshop";
const cryptFirst = process.argv[5] === "cripta";
const noPoints = process.argv[6] === "sempontos";
const skipChapterFour = process.env.SEM_CAP4 === "1";

const STEP = 1/60;
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const g = new Session({ slot:"laboratorio" });
const log = [];
const stats = { rescues:0, rescueLog:[], tonics:0, tonicsBought:0, fights:[], buys:[], restsPaid:0, treatments:0, frames:0, fightFrames:0, chapterAt:{}, roadCrossings:0, coinsLow:Infinity };
const mark = label => {
  const s = { label, t:Math.round(g.seconds), day:1+Math.floor(g.seconds/420), hour:+g.hour.toFixed(1), lvl:g.level, xp:g.campaign.xp,
    hp:g.player.hp, maxHp:g.player.maxHp, coins:g.campaign.coins, tonics:g.campaign.bag.red_tonic??0, rescues:stats.rescues,
    dmg:combatStats(g).damage, frames:stats.frames, fightFrames:stats.fightFrames, roadCrossings:stats.roadCrossings, armor:combatStats(g).defense, main:g.equipped.main };
  log.push(s);
};

class Rescued extends Error {}
const rescue = g.rescue.bind(g);
g.rescue = () => {
  stats.rescues++;
  stats.rescueLog.push({ zone:g.zone, enemy:currentFight, coinsBefore:g.campaign.coins });
  rescue();
  throw new Rescued();
};

function tick(intent) {
  stats.frames++;
  if (g.pendingTravel && currentFight) { stats.travelPrompts=(stats.travelPrompts??0)+1; g.respondToTravel(false); }
  g.step(STEP, intent);
  stats.coinsLow = Math.min(stats.coinsLow, g.campaign.coins);
}

function drink(force=false) {
  const p = g.player;
  if ((g.campaign.bag.red_tonic??0) <= 0) return false;
  if (!force && p.hp > p.maxHp*P.tonicAt) return false;
  if (g.use("red_tonic")) { stats.tonics++; return true; }
  return false;
}

function walk(dest, { maxFrames=2400, tolerance=1.6 }={}) {
  const zone = g.zone;
  let path = clearSegment(g.collision,g.player,dest,7) ? [dest] : route(g.collision,g.player,dest,7);
  // A busca de rota soma 0,75 de folga ao corpo do herói (raio 7), e o deslize do movimento
  // não: depois de uma luta ele pode parar num recanto a oeste de Grünwald que a rota com
  // folga não liga ao resto do mapa. Uma pessoa sai andando; aqui a rota tenta com raio 6.
  if (!path.length) path = route(g.collision,g.player,dest,g.player.r-1);
  if (!path.length) throw new Error(`Sem caminho em ${zone} até ${Math.round(dest.x)},${Math.round(dest.y)}`);
  let frames = 0;
  for (const point of path) {
    while (distance(g.player,point) > tolerance && frames++ < maxFrames) {
      // Something attacked us on the way: fight back like a person would.
      const threat = g.enemies.find(e => e.hp>0 && !e.fading && e.engaged && !gaveUp.has(e.id) && distance(e,g.player) < 90 && clearSegment(g.collision,g.player,e,1));
      if (threat) { fight(threat.id, true); return walk(dest, { maxFrames, tolerance }); }
      drink();
      tick({ x:point.x-g.player.x, y:point.y-g.player.y, run: g.player.stamina>60 });
      if (g.zone !== zone) return frames;
      if (g.pendingTravel?.allowed) return frames;
    }
  }
  return frames;
}

// Waiting for someone (indoors or at night): a person still turns to face whatever attacks.
function idle(count) {
  for (let k=0;k<count;k++) {
    const threat = g.enemies.find(e => e.hp>0 && !e.fading && e.engaged && !gaveUp.has(e.id) && distance(e,g.player) < 90);
    if (threat) fight(threat.id, true);
    tick({});
  }
}
function nearby(id) {
  for (let attempt=0, guard=0; attempt<30 && guard++<120; attempt++) {
    const site = regions[g.zone].sites[id];
    const actor = g.residents[id];
    if (!actor && !site) { idle(600); continue; }
    const target = actor ?? { x:site[0], y:site[1] };
    if (actor && residentsAway(g.hour)) {
      const [x,y] = regions[g.zone].sites.wait_morning;
      walk({x,y}); g.interact("wait_morning","wait");
      continue;
    }
    if (!target.inside && distance(g.player,target) < 30 && g.canReach(target)) return;
    const hurt = g.campaign.civic?.injuries?.[id];
    if (hurt && id!=="elsbeth" && g.zone==="village" && hurt.cared!==1+Math.floor(g.seconds/420) && g.campaign.coins>=8+hurt.severity*4) {
      stats.injuredBlock = [...(stats.injuredBlock??[]), {id, day:1+Math.floor(g.seconds/420), hour:+g.hour.toFixed(1), cost:8+hurt.severity*4}];
      nearby("elsbeth"); g.interact("elsbeth", `clinic:${id}:gold`); continue;
    }
    if (target.inside) { const h0=g.seconds; idle(900); stats.waitedInside=(stats.waitedInside??0)+(g.seconds-h0); attempt--; continue; }
    const spots = [17,13,22].flatMap(d => Array.from({length:8},(_,i)=>({x:target.x+Math.cos(i*Math.PI/4)*d,y:target.y+Math.sin(i*Math.PI/4)*d})));
    const open = spots.filter(p => !g.collision.blocked(p.x,p.y,9) && clearSegment(g.collision,p,target,1) &&
      (clearSegment(g.collision,g.player,p,7) || route(g.collision,g.player,p,7).length)).sort((a,b)=>distance(g.player,a)-distance(g.player,b));
    if (!open.length) throw new Error(id+" inacessível");
    walk(open[0]);
  }
  throw new Error("não achou "+id+" em "+g.zone+" (alvo atual: "+g.nearestInteraction()+")");
}
function talk(id, choice) { nearby(id); const r = g.interact(id, choice); if (!r) throw new Error("sem conversa "+id); return r; }

function walkAcross(axis, at, other, dir, accepted=true) {
  walk({ [axis]:at-dir*15, [axis==="x"?"y":"x"]:other });
  const start = g.collision;
  for (let i=0;i<32 && !g.pendingTravel && g.collision===start;i++) tick({ [axis]:dir });
  // Neighbouring rooms (palace, crypt chambers) open without the travel panel.
  if (g.collision!==start) return true;
  if (!g.pendingTravel) throw new Error("sem travessia "+g.zone);
  return g.respondToTravel(accepted);
}
function walkOutdoor(key, accepted=true) {
  const [x,y] = outdoorPassages[key].position;
  const crossed=key==="west" ? walkAcross("x",x,y,-1,accepted) : walkAcross("y",y,x,key==="city"?1:-1,accepted);
  if (crossed && (key==="west" || key==="city")) stats.roadCrossings++;
  return crossed;
}

// Crypt chambers: walk door by door to the chamber of an enemy, a site or the way out.
function cryptGoal(target) {
  if (target==="village") return "village";
  const site = regions.crypt.sites[target];
  const def = cryptEnemies(g.campaign.expedition).find(([id]) => id===target);
  const [x,y] = site ?? def.slice(2);
  return cryptChamberOf(x,y);
}
function cryptGo(target) {
  for (let hops=0; hops<8 && g.zone==="crypt"; hops++) {
    const {chamber, variant} = g.cryptHere();
    const goal = cryptGoal(target);
    if (goal===chamber) return;
    const door = cryptWay(chamber, goal, variant);
    if (!door) throw new Error("sem porta na cripta para "+target);
    walkAcross("y", door.at, (door.span[0]+door.span[1])/2, door.direction);
  }
}

let currentFight = null;
const gaveUp = new Set();
function toward(t){ const p=g.player; if (clearSegment(g.collision,p,t,7)) return {x:t.x-p.x,y:t.y-p.y}; const r=route(g.collision,p,t,7); const n=r[0]&&distance(r[0],p)<3?r[1]:r[0]; return n?{x:n.x-p.x,y:n.y-p.y}:{x:t.x-p.x,y:t.y-p.y}; }
// A human-ish fighter. Decisions are made every `reaction` seconds and held in between.
function fight(id, ambush=false) {
  const enemy = g.enemies.find(e => e.id===id);
  if (!enemy || !enemy.hp) return;
  currentFight = id;
  const hp0 = g.player.hp, t0 = stats.frames, tonic0 = stats.tonics;
  if (!ambush) {
    const spots = [70,60,80,50,40,30].flatMap(d => Array.from({length:16},(_,i)=>({x:enemy.x+Math.cos(i*Math.PI/8)*d,y:enemy.y+Math.sin(i*Math.PI/8)*d})));
    const open = spots.filter(p => !g.collision.blocked(p.x,p.y,9) && clearSegment(g.collision,p,enemy,2)).sort((a,b)=>distance(g.player,a)-distance(g.player,b));
    if (open.length) walk(open[0]);
    // On the way, walk() may already have fought this enemy (it attacks while we approach):
    // that fight was recorded there, so recording it again here would count it twice.
    if (!enemy.hp) { currentFight = null; return; }
  }
  let hold = {}, wait = 0, guardFor = 0;
  for (let ticks=0; ticks<60*120 && enemy.hp>0; ticks++) {
    stats.fightFrames++;
    const p = g.player;
    const foes = g.enemies.filter(e => e.hp>0 && !e.fading && (e.engaged || e.id===id) && distance(e,p) < 220);
    const target = foes.sort((a,b)=>distance(p,a)-distance(p,b))[0] ?? enemy;
    wait -= STEP;
    let intent = { ...hold, attack:false, dash:false, pulse:false, secondary:false };
    if (guardFor > 0) { guardFor -= STEP; intent = { aim:target, secondaryHeld:true, block:true }; }
    if (wait <= 0) {
      wait = P.reaction * (0.7 + rnd()*0.6);
      hold = {};
      const range = distance(p, target);
      const kit = combatStats(g);
      const reach = kit.attack.reach;
      const aim = { x:target.x + (rnd()-.5)*2*P.jitter, y:target.y + (rnd()-.5)*2*P.jitter };
      const danger = foes.find(e => (e.windup>0 || e.technique) && distance(e,p) < (e.technique ? 130 : 60))
        || g.projectiles.find(s => !s.friendly && distance(s,p) < 45 && (s.vx*(p.x-s.x)+s.vy*(p.y-s.y))>0);
      if (p.hp < p.maxHp*P.tonicAt && (g.campaign.bag.red_tonic??0)>0 && !p.swing && !p.dodge) {
        const before = g.campaign.bag.red_tonic;
        tick({ belt: g.beltSlots().indexOf("red_tonic") });
        if ((g.campaign.bag.red_tonic??0) < before) stats.tonics++;
        continue;
      }
      if (danger && p.stamina > 35 && rnd() < P.react) {
        if (kit.hasShield && !danger.technique && rnd() < .5) { guardFor = .5; intent = { aim:danger.x!==undefined?danger:target, block:true, secondaryHeld:true }; }
        else {
          const from = danger.technique?.shape==="rune" ? { x:danger.technique.x, y:danger.technique.y } : danger;
          let dx = p.x-from.x, dy = p.y-from.y;
          if (danger.vx!==undefined) { const sp=Math.hypot(danger.vx,danger.vy)||1; dx = -danger.vy/sp; dy = danger.vx/sp; if (rnd()<.5) { dx=-dx; dy=-dy; } const tt=Math.hypot(target.x-p.x,target.y-p.y)||1; dx+=(target.x-p.x)/tt; dy+=(target.y-p.y)/tt; } // de lado para o projétil
          if (danger.technique?.shape==="lane") { dx = -danger.technique.dy; dy = danger.technique.dx; } // sair da linha
          intent = { x:dx, y:dy, dash:true, aim };
        }
      } else if (range > reach - 6) {
        hold = { ...toward(target), aim };
        intent = { ...hold };
      } else if (foes.filter(e=>distance(e,p)<65).length>=2 && p.skillCooldown===0 && rnd()<P.pulse && p.stamina>30) {
        intent = { pulse:true, aim };
      } else if (!p.swing && p.stamina >= kit.attackCost && rnd() < P.aggression) {
        intent = { attack:true, aim };
      } else if (p.stamina < kit.attackCost) {
        // backpedal to recover stamina
        hold = { x:p.x-target.x, y:p.y-target.y, aim };
        intent = { ...hold };
      }
    }
    if (process.env.TRACE && ticks%30===0) console.error(ticks, Math.round(p.x),Math.round(p.y), JSON.stringify(intent,(k,v)=>typeof v==='number'?Math.round(v):v).slice(0,90), 'tgt',target.id, Math.round(distance(p,target)), 'st',p.stamina|0, 'hp', p.hp);
    tick(intent);
  }
  if (enemy.hp>0 && process.env.DBG) console.error('FAIL',id,Math.round(g.player.x),Math.round(g.player.y),'vs',Math.round(enemy.x),Math.round(enemy.y),enemy.engaged,g.player.stamina|0,g.player.swing?.mode,g.player.dodge);
  const f = { id, kind:enemy.kind, zone:g.zone, hpLost:hp0-g.player.hp+ (stats.tonics-tonic0)*40, tonics:stats.tonics-tonic0, secs:+((stats.frames-t0)/60).toFixed(1), won:enemy.hp===0, lvl:g.level, endHp:g.player.hp };
  stats.fights.push(f);
  if (!f.won) gaveUp.add(id);
  currentFight = null;
}

// Retry wrapper: a defeat sends us to the village; a person walks back and tries again.
function attempt(fn, back) {
  for (let i=0;i<8;i++) {
    try { return fn(); } catch (e) { if (!(e instanceof Rescued)) throw e; mark("resgate"); prepare(); if (back) back(); }
  }
  throw new Error("desistiu após 8 resgates");
}

function spendPoints() {
  if (noPoints) return;
  const order = ["vit","str","vig","str","vit","dex"];
  let i = 0;
  while (g.points > 0 && i < 50) g.improveAttribute(order[i++ % order.length]);
  for (const id of ["pulse","rupture","ward","recovery"]) while (g.trainSkill(id));
}

function upgrade(shopId) {
  if (!shop) return;
  const slots = ["main","torso","head","boots","legs","hands","secondary","ring","amulet"];
  const score = (id) => { const s = itemFor(id).stats??itemFor(id).bonus??{}; return (s.damage??0)*3 + (s.armor??0)*4 + (s.hp??0)*.5 + (s.block??0)*.6 + (s.stamina??0)*.3; };
  for (const slot of slots) {
    const current = g.equipped[slot];
    const options = g.stock(shopId).filter(id => { const it = itemFor(id); return it.slot===slot && score(id) > (current?score(current):0) && it.family!=="greatsword"; })
      .sort((a,b)=>score(b)-score(a));
    for (const id of options) {
      if (g.campaign.coins - g.price(id,shopId) < 20) continue; // guarda um troco
      if (g.buy(id, shopId)) { g.equip(id); stats.buys.push({ id, price:g.price(id,shopId), day:1+Math.floor(g.seconds/420) }); break; }
    }
  }
  if (shopId==="brunna") refineWorn();
  // vende o que sobrou de equipamento
  if (shopId==="brunna") for (const [id,n] of Object.entries(g.campaign.bag)) {
    const it = itemFor(id); if (!it?.slot || id==="round_shield") continue;
    for (let k=0;k<n;k++) g.sell(id, "brunna");
  }
}

// Com o troco, Brunna aprimora as peças vestidas (arma primeiro), guardando 60 coroas.
function refineWorn() {
  if (!shop) return;
  for (const id of Object.values(g.equipped))
    while (g.campaign.coins-g.refineOptions().find(o=>o.id===id)?.cost>=60 && g.refine(id)) stats.refines=(stats.refines??0)+1;
}
function stockTonics(min=3) {
  if (!shop) return;
  nearby("otto");
  while ((g.campaign.bag.red_tonic??0) < min && g.campaign.coins >= g.price("red_tonic","otto")+5) { if (!g.buy("red_tonic","otto")) break; stats.tonicsBought++; }
}

// Between fights in the village, a person heals: tonic if many, else Otto's rest / Elsbeth.
function prepare() {
  spendPoints();
  const p = g.player;
  if (g.zone !== "village") return;
  if (p.hp < p.maxHp*.6) {
    if (g.campaign.coins >= 12) { talk("elsbeth","treatment"); stats.treatments++; }
    else if (g.campaign.coins >= 8) { talk("otto","rest"); stats.restsPaid++; }
    else while (p.hp < p.maxHp*.6 && drink(true));
  }
}

const village = () => {
  mark("início");
  for (const id of ["konrad","elsbeth","brunna","gerda","otto"]) talk(id,"accept");
  talk("old_stone");
  for (const id of ["herb_north","herb_east","herb_south"]) talk(id);
  for (const [id] of regions.village.enemies) attempt(() => { prepare(); fight(id); });
  mark("estrada limpa");
  for (const id of ["konrad","elsbeth","gerda","otto","brunna"]) talk(id,"turn_in");
  for (const id of ["iron_sword","leather_torso"]) g.equip(id);
  spendPoints();
  talk("otto","pelts");
  nearby("brunna"); upgrade("brunna");
  stockTonics(3);
  prepare();
  mark("missões da vila entregues");
};

const crypt = () => {
  const enter = () => { if (g.zone!=="crypt") { prepare(); walkOutdoor("portal"); } };
  enter(); mark("entrada da cripta");
  const order = ["crypt-sentry","crypt-branch","crypt-captain","crypt-guardian"];
  for (const id of order) {
    attempt(() => {
      enter();
      cryptGo(id);
      fight(id);
      // also clear anything still awake nearby
      for (const e of g.enemies.filter(e=>e.hp>0 && e.engaged)) fight(e.id, true);
      if (id==="crypt-sentry") { talk("crypt_chest","claim"); }
      if (id==="crypt-branch") { talk("crypt_branch","claim"); }
      if (id==="crypt-captain") { talk("crypt_altar","claim"); }
    });
    mark("cripta: "+id);
  }
  talk("crypt_reliquary","claim");
  cryptGo("village");
  mark("saiu da cripta");
};

// Capítulo 4, na ordem da campanha a pé de tests/session.mjs: tratado, escolta com
// emboscada de verdade, nova expedição à cripta com o Fragmento e o Conselho.
const chapterFour = () => {
  stats.chapterAt[4] = g.seconds; mark("capítulo 4");
  walkAcross("y",179,0,1); talk("beatrice");
  walkAcross("x",272,133,1); talk("nicasia");
  walkAcross("y",179,0,1); walkAcross("y",179,0,1);
  talk("leif"); talk("elara");
  walkOutdoor("hall"); talk("henry"); talk("julian","proteger");
  walkAcross("y",179,0,1); talk("rikard");
  if (shop) upgrade("mathilde");
  walkOutdoor("city");
  for (const id of ["ambush-1","ambush-2","ambush-3"]) attempt(() => { prepare(); fight(id); });
  mark("emboscada");
  talk("otto"); talk("julian"); nearby("old_stone");
  const [x,y]=regions.village.sites.old_stone;
  for (let i=0;i<1200 && !residentsAway(g.hour) && distance(g.residents.elara,{x,y})>55;i++) idle(1);
  talk("elara");
  spendPoints(); stockTonics(3); prepare();
  const enter = () => { if (g.zone!=="crypt") { prepare(); walkOutdoor("portal"); } };
  for (const id of ["crypt-sentry","crypt-captain","crypt-guardian"]) attempt(() => {
    enter();
    cryptGo(id);
    fight(id);
    for (const e of g.enemies.filter(e=>e.hp>0 && e.engaged)) fight(e.id, true);
  });
  mark("cripta: segunda expedição");
  talk("crypt_reliquary","shard");
  cryptGo("village");
  walkOutdoor("west"); walkOutdoor("hall"); talk("henry","comprovado");
  walkAcross("x",272,133,1); talk("nicasia","arquivo");
  walkAcross("y",179,0,1); talk("kian"); talk("beatrice","ambos");
  if (nicasiaVisitsVillage(g.campaign)) { walkAcross("y",179,0,1); walkOutdoor("city"); } else walkAcross("x",272,133,1);
  talk("nicasia");
  if (g.campaign.quests.after_council!=="done") throw new Error("Capítulo 4 não terminou");
  mark("capítulo 4 concluído");
};

// Capítulo 5: vozes do reino, prova com Henry (duas peles de lobo para Otto), Kian, Nicasia,
// o Conselho final com o relato "os dois" e a cena dos irmãos.
const chapterFive = () => {
  stats.chapterAt[5] = g.seconds; mark("capítulo 5");
  walkAcross("y",179,0,1); talk("beatrice"); talk("beatrice","henry"); talk("kian");
  walkAcross("x",272,133,1); talk("nicasia");
  walkAcross("y",179,0,1); walkAcross("y",179,0,1);
  talk("signe"); talk("rikard");
  walkOutdoor("city");
  talk("konrad"); talk("otto"); talk("elsbeth");
  // Os lobos voltam a cada dia; quem não tem duas peles caça até ter.
  for (let day=0; (g.campaign.bag.wolf_pelt??0)<2 && day<4; day++) {
    for (const [id] of regions.village.enemies.filter(([,kind])=>kind==="wolf"))
      if (g.enemies.some(e=>e.id===id && e.hp>0)) attempt(() => { prepare(); fight(id); });
    if ((g.campaign.bag.wolf_pelt??0)>=2) break;
    const d0=Math.floor(g.seconds/420);
    while (Math.floor(g.seconds/420)===d0) idle(600);
    walkOutdoor("west"); walkOutdoor("city");
  }
  talk("otto");
  if (!g.campaign.flags.trialPelts) throw new Error("Otto não recebeu as peles");
  mark("prova dos irmãos");
  walkOutdoor("west"); walkOutdoor("hall");
  talk("beatrice"); talk("beatrice"); talk("beatrice","ambos"); talk("henry");
  if (g.campaign.quests.after_crown!=="done") throw new Error("Capítulo 5 não terminou");
  stats.heir = g.campaign.flags.heir;
  mark("capítulo 5 concluído");
};

const t0 = Date.now();
try {
  if (!P || !Number.isInteger(seed)) throw new Error("Perfil ou semente inválidos");
  if (cryptFirst) { mark("início"); crypt(); village(); } else { village(); crypt(); }
  spendPoints();
  talk("otto","pelts"); nearby("brunna"); upgrade("brunna"); stockTonics(3);
  talk("brunna","invite");
  stats.chapterAt[2] = g.seconds; mark("capítulo 2");
  walkOutdoor("west");
  talk("signe"); talk("mathilde");
  if (shop) { upgrade("mathilde"); }
  talk("rikard");
  walkOutdoor("hall"); talk("beatrice","ensaio");
  walkAcross("x",272,133,1); talk("nicasia");
  walkAcross("y",179,0,1); walkAcross("y",179,0,1);
  talk("rikard"); walkOutdoor("city"); talk("brunna"); refineWorn();
  stats.chapterAt[3] = g.seconds; mark("capítulo 3");
  talk("gerda"); talk("elsbeth"); talk("nicasia"); talk("brunna","lanterna"); refineWorn(); talk("crossing");
  walkOutdoor("west"); walkOutdoor("hall"); walkAcross("x",272,133,1); talk("nicasia","anonimo");
  walkAcross("y",179,0,1); talk("beatrice");
  for (const id of ["falkenberg","eichenwald","silberhain"]) talk(id,"hear_house");
  talk("beatrice","eichenwald");
  walkAcross("x",272,133,1); talk("nicasia");
  mark("final");
  if (!skipChapterFour) { chapterFour(); chapterFive(); }
  if (skipChapterFour ? g.campaign.quests.ending!=="done" : g.campaign.quests.after_crown!=="done")
    throw new Error("Campanha incompleta");
} catch (e) {
  mark("ERRO: "+e.message);
  process.exitCode=1;
}

const ending = g.journal().ending;
stats.injuriesEnd = g.campaign.civic?.injuries; stats.civic = g.campaign.civic?.metrics;
console.log(JSON.stringify({ profile:profileName, seed:process.argv[3], shop, ending, ms:Date.now()-t0, log, stats:{...stats, fights:undefined}, fights:stats.fights, simMinutes:+(stats.frames/3600).toFixed(1) }));
