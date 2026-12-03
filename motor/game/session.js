import { SaveSlots, MemoryStorage } from "../engine/save.js";
import { createCampaign, getChapterJournal, interactCampaign, recordCampaignEvent } from "./campaign.js";
import { hourAt, secondsAt } from "./clock.js";
import { catalog, equip, bonuses } from "./equipment.js";
import { buildCollision, detectExit, regions, travelOffer } from "./regions.js";
import { createEnemy, createFighter, stepCombat } from "./combat.js";
import { residentGoal, stepResident } from "./residents.js";
import { Laboratory } from "./laboratory.js";

const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const point = ([x,y]) => ({x,y});
const mapFor = zone => Object.hasOwn(regions,zone) ? regions[zone] : null;

function validate(s) {
  if (!s || !mapFor(s.zone) || !Number.isFinite(s.seconds) || s.seconds<0 || !s.player || !s.campaign)
    throw new Error("Jornada inválida");
  for (const key of ["x","y","hp","maxHp","stamina","elapsed","guard","dodge","invulnerable"])
    if (!Number.isFinite(s.player[key])) throw new Error("Estado do personagem inválido");
  if (s.player.hp<0 || s.player.hp>s.player.maxHp || s.player.stamina<0 || !["down","left","up","right"].includes(s.player.facing) || !["sword","bow"].includes(s.player.weapon))
    throw new Error("Atributos inválidos");
  for (const id of ["coins","xp"])
    if (!Number.isSafeInteger(s.campaign[id]) || s.campaign[id]<0) throw new Error("Progresso inválido");
  for (const key of ["quests","flags","talked","kills","bag"])
    if (!s.campaign[key] || typeof s.campaign[key]!=="object" || Array.isArray(s.campaign[key])) throw new Error("Campanha inválida");
  for (const value of Object.values(s.campaign.bag))
    if (!Number.isSafeInteger(value) || value<0) throw new Error("Quantidade inválida");
  if (!s.equipped || !s.cleared || !Array.isArray(s.enemies) || !s.residents) throw new Error("Conteúdo do save inválido");
  // A closed door or revised wall may occupy the exact coordinates of an older save.
  const [width,height]=regions[s.zone].size;
  if (Math.abs(s.player.x)>width/2 || Math.abs(s.player.y)>height/2)
    throw new Error("Posição do save fora da região");
}

export class Session {
  constructor({ slot="jornada-1", storage=new MemoryStorage() }={}) {
    this.saves=new SaveSlots(storage,validate);
    this.saves.key(slot);
    if (slot==="laboratorio-marco") throw new Error("O marco não é uma jornada");
    this.slot=slot;
    this.lab=new Laboratory(this);
    this.seconds=secondsAt(8);
    this.campaign=createCampaign();
    this.equipped={main:"rusty_sword",secondary:"round_shield"};
    this.cleared={};
    this.harvested={};
    this.player=createFighter(...regions.village.spawn);
    this.place("village");
  }
  get hour() { return hourAt(this.seconds); }
  stats() { return bonuses(this.equipped); }
  journal(number) { return getChapterJournal(this.campaign,number); }

  place(zone, arrival=regions[zone]?.spawn) {
    const collision=buildCollision(zone,this.cleared);
    const p=point(arrival);
    if (collision.blocked(p.x,p.y,this.player.r)) throw new Error("Chegada bloqueada em "+zone);
    this.zone=zone;
    this.collision=collision;
    Object.assign(this.player,p,{swing:null,dodge:0,guard:0,invulnerable:0});
    this.pendingTravel=null;
    this.enemies=regions[zone].enemies.filter(([id])=>!this.cleared[id]).map(createEnemy);
    const hour=this.hour;
    this.residents=Object.fromEntries(Object.entries(regions[zone].residents).map(([id,def])=>{
      const inside=hour>=20 || hour<6;
      return [id,{...point(residentGoal(def,hour,this.seconds)),r:6,frame:0,inside,activity:inside?"recolhido":def.job??"em serviço"}];
    }));
  }

  step(dt=1/60,input={}) {
    if (!Number.isFinite(input.x ?? 0) || !Number.isFinite(input.y ?? 0)) throw new RangeError("Movimento inválido");
    if (!Number.isFinite(dt) || dt<=0 || dt>0.05) throw new RangeError("Passo de simulação inválido");
    if (this.pendingTravel?.allowed) return;
    const before={ x:this.player.x,y:this.player.y };
    const day=Math.floor(this.seconds/420);
    this.seconds+=dt;
    if (Math.floor(this.seconds/420)!==day) {
      this.resetVillageEncounters();
      if (this.zone==="village") {
        for (const def of regions.village.enemies)
          if (!this.enemies.some(e=>e.id===def[0] && e.hp>0)) this.enemies.push(createEnemy(def));
        this.enemies=this.enemies.filter(e=>e.hp>0 && e.kind!=="shadow");
      }
    }
    if (this.zone==="village" && (this.hour>=20 || this.hour<6)) {
      for (const def of [["shade-east","shadow",255,35],["shade-south","shadow",16,260]]) {
        const id=def[0];
        if (!this.cleared[id] && !this.enemies.some(e=>e.id===id)) this.enemies.push(createEnemy(def));
      }
    }
    stepCombat(this,dt,input);
    if (!this.player.hp) { this.rescue(); return; }
    for (const [id,actor] of Object.entries(this.residents)) {
      const def=regions[this.zone].residents[id];
      if (id==="konrad" && this.campaign.flags.konradDuty==="wait") {
        actor.inside=false;
        actor.activity="de vigia";
        actor.frame=0;
        continue;
      }
      if (id==="konrad" && this.campaign.flags.konradDuty==="follow") {
        const offset=this.player.x>=actor.x?-25:25;
        const x=Math.round((this.player.x+offset)/16)*16;
        const y=Math.round((this.player.y+12)/16)*16;
        const goal=this.collision.blocked(x,y,7)?def.work:[x,y];
        stepResident(actor,{work:goal,home:goal,job:"acompanhando"},this.collision,this.seconds,12,dt);
        continue;
      }
      stepResident(actor,def,this.collision,this.seconds,this.hour,dt);
    }
    const exit=detectExit(this.zone,before,this.player);
    if (exit) {
      const offer=travelOffer(exit,this.campaign);
      this.pendingTravel=offer;
      // A declined or locked crossing leaves the player on the approach.
      this.player[exit.axis]=exit.at-14*exit.direction;
    }
  }

  respondToTravel(accept) {
    const offer=this.pendingTravel;
    this.pendingTravel=null;
    if (!accept || !offer?.allowed) return false;
    if (offer.hours) {
      const sunriseHours=(this.hour+18)%24+offer.hours;
      const elapsedDays=Math.floor(sunriseHours/24);
      this.seconds=(Math.floor(this.seconds/420)+elapsedDays)*420 + secondsAt((sunriseHours+6)%24);
      if (elapsedDays) this.resetVillageEncounters();
    }
    this.place(offer.to,offer.arrival);
    return true;
  }

  interact(id,choice) {
    if (!Object.hasOwn(regions[this.zone].sites,id) && !Object.hasOwn(this.residents,id)) return null;
    const actor=this.residents[id];
    const where=actor ?? point(regions[this.zone].sites[id]);
    if (actor?.inside || distance(this.player,where)>35) return null;
    if (id==="wait_morning") return this.waitForMorning(choice);
    if (id.startsWith("herb_")) {
      if (this.harvested[id]) return {text:"O canteiro já foi colhido.",choices:[]};
      this.harvested[id]=true;
      recordCampaignEvent(this.campaign,"silverleaf");
      return {text:"Folha-prata recolhida.",choices:[]};
    }
    const result=interactCampaign(this.campaign,id,choice);
    this.updateStats();
    return result;
  }

  waitForMorning(choice) {
    if (this.hour>=7 && this.hour<20)
      return {text:"Os moradores já estão em atividade.",choices:[]};
    if (choice!=="wait")
      return {text:"Você pode se abrigar aqui e esperar os moradores começarem o trabalho.",choices:[{id:"wait",label:"Aguardar até as 7h"}]};
    const day=Math.floor(this.seconds/420);
    const dawn=this.hour<7 && this.hour>=6 ? day : day+1;
    this.seconds=dawn*420+secondsAt(7);
    if (dawn!==day) this.resetVillageEncounters();
    this.place(this.zone,[this.player.x,this.player.y]);
    return {text:"Agora são sete da manhã.",choices:[]};
  }

  resetVillageEncounters() {
    this.harvested={};
    for (const [id] of regions.village.enemies) delete this.cleared[id];
    for (const id of ["shade-east","shade-south"]) delete this.cleared[id];

  }

  defeated(enemy) {
    if (this.cleared[enemy.id]) return;
    this.cleared[enemy.id]=true;
    if (regions[this.zone].gates?.some(([id])=>id===enemy.id))
      this.collision=buildCollision(this.zone,this.cleared);
    if (enemy.kind==="captain" || enemy.kind==="sentry") {
      this.campaign.coins+=enemy.kind==="captain"?20:9;
      this.campaign.xp+=enemy.kind==="captain"?35:16;
    } else recordCampaignEvent(this.campaign,enemy.kind);
    this.updateStats();
  }

  rescue() {
    const coins=this.campaign.coins;
    const crypt=this.zone==="crypt";
    this.campaign.coins=Math.max(0,coins-(crypt?Math.floor(coins*.2):4));
    this.campaign.xp=Math.max(0,this.campaign.xp-(crypt?14:8));
    this.updateStats();
    this.player.hp=this.player.maxHp; this.player.stamina=100;
    this.place("village");
  }

  equip(id) {
    const ok=equip(this.campaign.bag,this.equipped,id);
    if (ok) this.updateStats();
    return ok;
  }

  updateStats() {
    const stats=this.stats();
    this.player.maxHp=110+(stats.hp??0)+6*Math.floor(this.campaign.xp/100);
    this.player.hp=Math.min(this.player.hp,this.player.maxHp);
  }

  buy(id, shop) {
    const seller=this.residents[shop];
    if (!seller || seller.inside || distance(this.player,seller)>35) return false;
    const special=shop==="brunna" && id==="warden_blade" && this.campaign.flags.guardian;
    if (!special && !catalog.shops[shop]?.includes(id)) return false;
    const item=catalog.items[id], cost=item.price;
    if (this.campaign.coins<cost || (item.unique && this.campaign.bag[id])) return false;
    this.campaign.coins-=cost;
    this.campaign.bag[id]=(this.campaign.bag[id]??0)+1;
    return true;
  }

  use(id) {
    const heal=catalog.items[id]?.effect?.heal;
    if (!heal || !this.campaign.bag[id] || this.player.hp>=this.player.maxHp) return false;
    this.campaign.bag[id]--;
    this.player.hp=Math.min(this.player.maxHp,this.player.hp+heal);
    return true;
  }

  snapshot() {
    return structuredClone({
      zone:this.zone,seconds:this.seconds,player:this.player,campaign:this.campaign,
      equipped:this.equipped,cleared:this.cleared,harvested:this.harvested,enemies:this.enemies,residents:this.residents
    });
  }
  restore(state) {
    const copy=structuredClone(state);
    validate(copy);
    const collision=buildCollision(copy.zone,copy.cleared);
    if (collision.blocked(copy.player.x,copy.player.y,7)) {
      Object.assign(copy.player,point(regions[copy.zone].spawn),{swing:null,dodge:0,guard:0});
    }
    this.collision=collision;
    this.pendingTravel=null;
    Object.assign(this,copy);
  }
  save() { this.saves.save(this.slot,this.snapshot()); }
  load() {
    const state=this.saves.load(this.slot);
    if (!state) return false;
    this.restore(state);
    return true;
  }
}
