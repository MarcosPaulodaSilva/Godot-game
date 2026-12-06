import { itemFor, bonuses, isDagger, shieldAvailable } from "./equipment.js";

// Levels 1 to 12 cost 100 XP each, as since the first versions, so saves keep their level.
// From there each level asks 25 XP more, so later chapters do not inflate the build.
export const xpToNext=level=>level<12?100:100+25*(level-11);
export function levelInfo(xp=0) {
  let level=1,floor=0;
  while (xp>=floor+xpToNext(level)) {floor+=xpToNext(level);level++;}
  return {level,into:xp-floor,next:xpToNext(level)};
}

// Armour turns a share of each blow aside instead of subtracting a flat amount, so a full
// set never makes the hero untouchable: 2 points stop 14%, 7 stop 37%, 14 stop 54%, 70% at most.
// Ancient things (the crypt, its glyphs and the shades) pass through iron: armour counts half
// against them and arcane protection (ward) covers the rest.
export const armorReduction=armor=>Math.min(.7,Math.max(0,armor)/(Math.max(0,armor)+12));
export const wardCap=.5;
export function mitigate(kit,amount,{arcane=false,blocked=false,warded=false}={}) {
  let damage=amount*(1-armorReduction(arcane?kit.defense/2:kit.defense));
  if (arcane) damage*=1-kit.ward;
  if (blocked) damage*=kit.blockFactor;
  if (warded) damage*=.55;
  return Math.max(1,Math.ceil(damage));
}

export const attributeInfo={
  vit:{name:"Vitalidade",desc:"+4 PV por ponto e mais cura com tônicos."},
  str:{name:"Força",desc:"+4% de dano com espada e +5% com espadão por ponto, e mais carga na mochila."},
  dex:{name:"Destreza",desc:"+4% de dano com adagas e arco por ponto, golpes e esquivas mais baratos e aparo mais tolerante."},
  int:{name:"Inteligência",desc:"Pulso Arcano mais forte, mais cura e proteção arcana contra a cripta e as sombras."},
  vig:{name:"Vigor",desc:"Aumenta fôlego, recuperação e eficiência do bloqueio."}
};

const attacks={
  sword:{base:17,reach:55,windup:.12,recovery:.18,cost:10,cone:.32},
  greatsword:{base:30,reach:74,windup:.31,recovery:.35,cost:20,cone:.20,stagger:.1},
  daggers:{base:9,reach:39,windup:.07,recovery:.15,cost:7,cone:.37},
  bow:{base:19,reach:225,windup:.23,recovery:.18,cost:14,cone:.94}
};
const heavyAttacks={
  sword:{bonus:11,reach:60,windup:.28,recovery:.30,cost:18,cone:.27,stagger:.12},
  greatsword:{bonus:20,reach:80,windup:.58,recovery:.46,cost:32,cone:.23,stagger:.28}
};
// Which attribute feeds each family, and how much per point above 5.
export const scaling={sword:["str",.04],greatsword:["str",.05],daggers:["dex",.04],bow:["dex",.04]};
export const bowDrawTime=.9;
export const secondaryLabels={
  shield:"Erguer escudo",heavy:"Ataque forte",greatHeavy:"Ataque pesado",
  offhand:"Atacar com a segunda adaga",draw:"Segurar e soltar para disparar",none:"Sem ação secundária"
};

export function weaponProfile(equipped,mode) {
  const family=mode==="bow"?"bow":itemFor(equipped.main)?.family??"sword";
  const attack=equipped.main||mode==="bow"?attacks[family]:{...attacks.sword,base:7,reach:29,cost:6};
  return {family,...attack};
}

export const skills={
  pulse:{name:"Pulso Arcano",desc:"Atinge em volta de você e interrompe ataques.",level:1,max:3,cost:26,cooldown:4.5},
  rupture:{name:"Ruptura",desc:"Golpe concentrado à frente, com mais dano e alcance.",level:2,max:3,attr:"str",need:7,cost:23,cooldown:5},
  ward:{name:"Amparo",desc:"Ergue uma proteção temporária contra ataques e projéteis.",level:2,max:3,attr:"vig",need:7,cost:19,cooldown:8},
  step:{name:"Passo ligeiro",desc:"Esquiva curta na direção da mira e fortalece o próximo ataque.",level:2,max:3,attr:"dex",need:7,cost:18,cooldown:6},
  recovery:{name:"Segundo fôlego",desc:"Passiva. Aumenta a recuperação de fôlego por segundo.",level:2,max:2,attr:"vig",need:6},
  discipline:{name:"Disciplina",desc:"Passiva. Amplia a janela de aparo e recupera fôlego ao aparar.",level:2,max:2,attr:"dex",need:6}
};
export function rank(campaign,id) {
  return campaign.skills?.ranks?.[id]??(id==="pulse"?1:0);
}
export function canTrain(s,id) {
  if (!Object.hasOwn(skills,id)) return false;
  const d=skills[id];
  return rank(s.campaign,id)<d.max && s.level>=d.level && (!d.attr || s.attributes[d.attr]>=d.need) && s.skillPoints>0;
}
export function activeSkill(s) {
  const id=s.campaign.skills?.active??"pulse";
  const chosen=Object.hasOwn(skills,id) && skills[id].cost && rank(s.campaign,id)>0?id:"pulse";
  const data=skills[chosen],n=rank(s.campaign,chosen);
  return {id:chosen,rank:n,...data,cooldown:Math.max(2,data.cooldown-(n-1)*.5)};
}
export function combatStats(s,mode=s.player.weapon,equipped=s.equipped) {
  const attr=s.attributes;
  const upgrades=s.campaign.upgrades;
  const gear=bonuses(equipped,mode,"main",upgrades);
  const attack=weaponProfile(equipped,mode);
  const heavy=s.carriedWeight>s.capacity;
  const hasShield=shieldAvailable(equipped,mode);
  const [stat,rate]=scaling[attack.family];
  const multiplier=1+rate*(attr[stat]-5);
  const scaled=n=>Math.round(n*multiplier);
  const damage=scaled(attack.base+(gear.damage??0));
  const stagger=(gear.stagger??0)+(attack.stagger??0);
  const cost=base=>Math.max(5,base-(attr.dex-5)*.12);
  let secondaryAction="none",secondaryAttack=null;
  if (hasShield) secondaryAction="shield";
  else if (attack.family==="bow") {
    secondaryAction="draw";
    secondaryAttack={...attack,damage:damage+3,maxDamage:damage+3+Math.round(damage*.8),
      reach:270,cost:cost(22),windup:.06,recovery:.29,stagger:gear.stagger??0};
  } else if (attack.family==="daggers" && isDagger(itemFor(equipped.secondary))) {
    secondaryAction="offhand";
    const offhand=bonuses(equipped,mode,"secondary",upgrades);
    secondaryAttack={...attack,damage:scaled(attack.base+(offhand.damage??0)),cost:cost(attack.cost),stagger:offhand.stagger??0};
  } else if (equipped.main && heavyAttacks[attack.family]) {
    secondaryAction=attack.family==="greatsword"?"greatHeavy":"heavy";
    const heavy=heavyAttacks[attack.family];
    secondaryAttack={...heavy,damage:damage+heavy.bonus,cost:cost(heavy.cost),stagger:heavy.stagger+(gear.stagger??0)};
  }
  return {
    damage,secondaryAction,secondaryAttack,scaling:{stat,multiplier},
    defense:gear.armor??0,
    reduction:armorReduction(gear.armor??0),
    ward:Math.min(wardCap,(gear.ward??0)+(attr.int-5)*.012),
    blockCost:hasShield?Math.max(6,18-(gear.block??0)-(attr.vig-5)*.3):0,
    blockFactor:.25,
    attackCost:cost(attack.cost),
    dodgeCost:Math.max(8,22-(gear.dodge??0)-(attr.dex-5)*.4+(heavy?5:0)),
    recovery:Math.max(10,27+(gear.staminaRegen??0)+(attr.vig-5)*.55+rank(s.campaign,"recovery")*3-(heavy?9:0)),
    parry:hasShield?Math.min(.32,.17+(gear.parry??0)+(attr.dex-5)*.004+rank(s.campaign,"discipline")*.016):0,
    parryStamina:rank(s.campaign,"discipline")*5,
    tonicBonus:2*(attr.int-5)+Math.floor((attr.vit-5)/2),
    stagger,
    heavy,hasShield,attack
  };
}
