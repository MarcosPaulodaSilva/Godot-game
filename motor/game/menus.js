import { questMarkers } from "./objectives.js";
import { catalog, compare, equippedCopies, isDagger, itemFor, rarityOrder, slots, targetSlot, withEquipped } from "./equipment.js";
import { mapPassages, regionNames, regions } from "./regions.js";
import { districts, villageArrival } from "./data/districts.js";
import { combatStats } from "./progression.js";

const tabs=["resume","inventory","character","journal","map","community","slots","settings"];
const settingsKey="projeto-r-js-preferences-v1";
const slotsList=["jornada-1","jornada-2","jornada-3","laboratorio"];
const introduction=[
  "A estrada se abre, e os primeiros telhados aparecem entre as árvores. Há fumaça nas chaminés e som de martelo perto da praça. Uma carroça volta vazia pela estrada.",
  "Você cruza a entrada da vila, sacode a poeira das botas e segue em direção às vozes."
];
const defaults={master:1,sfx:1,shake:1,atmosphere:true};
const categories=["all","weapon","armor","consumable","materials"];
const controls={
  movement:"WASD ou setas",run:"Shift",attack:"Botão esquerdo · ataque básico",secondary:"Botão direito · ação da arma equipada",dodge:"Espaço",
  swap:"Q",pulse:"R · habilidade escolhida",interact:"E",inventory:"I",pause:"ESC"
};

export class Menus {
  constructor(session,storage=session.saves.storage) {
    this.session=session;
    this.storage=storage;
    this.page=null;
    this.selected=null;
    this.category="all";
    this.sortOrder="type";
    this.equipSlot=null;
    this.chapter=session.journal().currentChapter;
    this.shop=null;
    this.dialogue=null;
    this.speaker=null;
    this.prefs={...defaults};
    this.returnSettings="pause";
    this.returnSlots="pause";
    this.slotError=null;
    this.recoveryToConfirm=null;
    try {
      const stored=JSON.parse(this.storage.getItem(settingsKey));
      for (const key of Object.keys(defaults)) if (this.validPreference(key,stored?.[key])) this.prefs[key]=stored[key];
    } catch { /* A damaged preference file does not prevent opening a journey. */ }
  }
  atTitle() {
    return this.page==="title" || this.page==="intro" ||
      this.page==="slots" && this.returnSlots==="title" ||
      this.page==="settings" && this.returnSettings==="title";
  }

  validPreference(key,value) {
    if (!Object.hasOwn(defaults,key)) return false;
    return key==="atmosphere" ? typeof value==="boolean" : Number.isFinite(value) && value>=0 && value<=1;
  }

  key(code) {
    if (this.page==="intro") {
      if (code==="Escape" || code==="Enter") return this.action("begin");
      return code==="KeyI";
    }
    if (code==="KeyI" && (this.page==="title" || this.page==="slots" && this.returnSlots==="title" ||
        this.page==="settings" && this.returnSettings==="title")) return true;
    if (this.page==="travel" && code==="Escape") return this.action("travel",false);
    if (this.page==="travel" && code==="KeyI") return true;
    if (code==="Escape" && this.page==="title") return true;
    if (code==="Escape" && this.page==="slots") {this.page=this.returnSlots;return true;}
    if (code==="Escape" && this.page==="settings") {this.page=this.returnSettings;return true;}
    if (code==="Escape") {this.page=this.page===null?"pause":this.page==="pause"?null:"pause";return true;}
    if (code==="KeyI") {this.page=this.page==="inventory"?null:"inventory";return true;}
    if (code==="KeyE" && !this.page) {
      if (this.session.pendingTravel) {this.page="travel";return true;}
      const id=this.session.nearestInteraction();
      return id ? this.talk(id) : false;
    }
    return false;
  }

  talk(id,choice) {
    const dialogue=this.session.interact(id,choice);
    if (!dialogue) return false;
    this.dialogue=dialogue;
    this.speaker=id;
    this.page="dialogue";
    if (dialogue.shop) this.openShop(dialogue.shop);
    if (dialogue.stash) this.page="stash";
    return true;
  }

  openShop(id) {
    if (!this.session.stock(id).length) return false;
    this.shop=id;this.page="shop";return true;
  }

  action(name,value) {
    const s=this.session;
    if (this.page==="title" && name==="play") {
      this.returnSlots="title";this.slotError=null;this.recoveryToConfirm=null;this.page="slots";return true;
    }
    if (this.page==="intro" && name==="begin") {
      s.place("village",villageArrival);
      this.page=null;
      return true;
    }
    if (this.page==="title" && name==="settings") {this.returnSettings="title";this.page="settings";return true;}
    if (this.page==="pause" && (tabs.includes(name) || name==="laboratory" && s.slot==="laboratorio")) {
      this.page=name==="resume"?null:name;
      if (name==="settings") this.returnSettings="pause";
      if (name==="slots") this.returnSlots="pause";
      if (name==="journal") this.chapter=s.journal().currentChapter;
      return true;
    }
    if (name==="back") {
      this.page=["shop","stash"].includes(this.page)?"dialogue":this.page==="dialogue"||this.page==="travel"?null:"pause";
      return true;
    }
    if (this.page==="dialogue" && name==="choose" && this.dialogue.choices.some(c=>c.id===value))
      return this.talk(this.speaker,value);
    if (this.page==="travel" && name==="travel") {
      s.respondToTravel(value===true);this.page=null;return true;
    }
    if (this.page==="laboratory" && s.slot==="laboratorio") {
      if (name==="mark") {s.lab.mark();return true;}
      if (name==="repeat") {try {s.lab.repeat();return true;} catch {return false;}}
      if (name==="hour" && [8,18.5,21].includes(value)) {s.lab.setHour(value);return true;}
      if (name==="visit" && Object.hasOwn(regions,value)) {s.lab.visit(value);return true;}
    }
    if (this.page==="inventory") {
      if (name==="filter" && categories.includes(value)) {this.category=value;this.selected=null;return true;}
      if (name==="sort" && ["type","rarity","weight"].includes(value)) {this.sortOrder=value;return true;}
      if (name==="select" && s.campaign.bag[value]>0 && Object.hasOwn(catalog.items,value)) {
        this.selected=value;this.equipSlot=null;return true;
      }
      const item=itemFor(this.selected);
      if (name==="handSlot" && isDagger(item) && ["main","secondary"].includes(value) ||
          name==="ringSlot" && item?.slot==="ring" && ["ring1","ring2"].includes(value)) {
        this.equipSlot=value;
        return true;
      }
      if (name==="equip" && this.selected) return s.equip(this.selected,this.equipSlot??undefined);
      if (name==="unequip") return s.unequip(value);
      if (name==="use" && this.selected) return s.use(this.selected);
      if (name==="character") {this.page="character";return true;}
    }
    if (this.page==="character") {
      if (name==="inventory") {this.page="inventory";return true;}
      if (name==="invest") return s.improveAttribute(value);
      if (name==="skills") {this.page="skills";return true;}
      if (name==="reset") {s.resetBuild();return true;}
    }
    if (this.page==="skills") {
      if (name==="train") return s.trainSkill(value);
      if (name==="bind") return s.bindSkill(value);
      if (name==="resetBuild") {s.resetBuild();return true;}
      if (name==="character") {this.page="character";return true;}
    }
    if (this.page==="stash" && (name==="deposit" || name==="withdraw")) {
      return s.transfer(value?.id,value?.count??1,name==="deposit");
    }
    if (this.page==="journal") {
      if (name==="chapter" && [1,2,3].includes(value)) {this.chapter=value;return true;}
      if (name==="track") return s.trackQuest(value);
    }
    if (this.page==="community" && name==="title") return s.selectTitle(value);
    if (this.page==="shop") {
      if (name==="buy") return s.buy(value,this.shop);
      if (name==="sell") return s.sell(value,this.shop);
    }
    if (this.page==="slots") {
      const launching=this.returnSlots==="title";
      if (name==="start") {
        if (!launching || this.recoveryToConfirm===s.slot) {
          this.recoveryToConfirm=null;
          this.page=null;
          return true;
        }
        this.slotError=null;
        try {
          const saved=s.load();
          this.chapter=s.journal().currentChapter;
          if (s.saves.recovered===s.slot) this.recoveryToConfirm=s.slot;
          else this.page=saved || s.slot==="laboratorio"?null:"intro";
        } catch {
          this.slotError="Este save não pôde ser carregado. Selecione outra jornada.";
        }
        return true;
      }
      if (name==="slot") {
        if (!slotsList.includes(value)) return false;
        if (value===s.slot) return true;
        const next=new s.constructor({slot:value,storage:this.storage});
        if (!launching) {
          try {next.load();} catch {
            this.slotError="A jornada selecionada não pôde ser carregada.";
            return true;
          }
        }
        this.session=next;
        this.chapter=next.journal().currentChapter;
        this.selected=null;
        this.equipSlot=null;
        this.slotError=null;
        this.recoveryToConfirm=null;
        return true;
      }
      if (!launching && (name==="save" || name==="load")) {
        try {
          this.slotError=null;
          if (name==="load") return s.load();
          s.save();
        } catch {
          this.slotError=name==="save"?"Não foi possível registrar a partida.":"Este save não pôde ser carregado.";
        }
        return true;
      }
    }
    if (this.page==="settings" && name==="set" && this.validPreference(value?.key,value?.setting)) {
      this.prefs[value.key]=value.setting;
      this.storage.setItem(settingsKey,JSON.stringify(this.prefs));
      return true;
    }
    return false;
  }
  step(dt,input) {
    if (this.page) {this.session.player.bowCharge=null;return;}
    this.session.step(dt,input);
    if (this.session.pendingTravel) {this.session.player.bowCharge=null;this.page="travel";}
  }

  model() {
    const s=this.session;
    const page=this.page;
    if (!page || page==="title") return {page};
    if (page==="intro") return {page,paragraphs:[...introduction]};
    if (page==="dialogue") return {page,speaker:this.speaker,...this.dialogue};
    if (page==="travel") {
      const offer=s.pendingTravel;
      return {page,allowed:!!offer?.allowed,message:offer?.message};
    }
    if (page==="pause") return {page,options:s.slot==="laboratorio"?[...tabs,"laboratory"]:[...tabs]};
    if (page==="settings") return {page,prefs:{...this.prefs},controls:{...controls}};
    if (page==="laboratory" && s.slot==="laboratorio") return {page,...s.lab.inspect()};
    if (page==="slots") {
      const launching=this.returnSlots==="title";
      return {page,slot:s.slot,slots:[...slotsList],launching,hasSave:s.saves.has(s.slot),error:this.slotError,
        recoveryToConfirm:this.recoveryToConfirm===s.slot,
        recovered:s.saves.recovered===s.slot,
        actions:launching?["start","slot"]:["start","save","load","slot"]};
    }
    const state=s.view();
    if (page==="inventory") {
      const matches=row=>this.category==="all" ||
        (this.category==="armor"?["armor","shield","amulet"].includes(row.item.type):
          this.category==="materials"?["material","quest"].includes(row.item.type):row.item.type===this.category);
      const byName=(a,b)=>a.item.name.localeCompare(b.item.name,"pt-BR");
      const bag=state.bag.filter(matches).sort((a,b)=>{
        if (this.sortOrder==="rarity") return rarityOrder.indexOf(b.item.rarity)-rarityOrder.indexOf(a.item.rarity)||byName(a,b);
        if (this.sortOrder==="weight") return b.item.weight*b.count-a.item.weight*a.count||byName(a,b);
        return a.item.type.localeCompare(b.item.type)||byName(a,b);
      });
      const item=bag.find(i=>i.id===this.selected)??null;
      const equipSlot=item?this.equipSlot??targetSlot(state.equipped,item.item):null;
      const next=item?.item.slot?withEquipped(state.equipped,item.id,equipSlot):null;
      const weaponMode=equipSlot==="bow"?"bow":"sword";
      const preview=next?combatStats(s,weaponMode,next):null;
      const selected=item?{...item,equipSlot,comparison:compare(state.equipped,item.id,equipSlot),
        equipped:state.equipped[equipSlot]===item.id,copies:equippedCopies(state.equipped,item.id),preview,
        fits:!!next,stowed:state.equipped.secondary && next && !next.secondary?itemFor(state.equipped.secondary)?.name:null}:null;
      return {page,coins:state.coins,weight:state.weight,capacity:state.capacity,bag,selected,
        categories,category:this.category,sort:this.sortOrder,secondaryAction:state.character.derived.secondaryAction,
        equipment:slots.map(slot=>({slot,id:state.equipped[slot]??null,name:itemFor(state.equipped[slot])?.name??null})),
        actions:["select","equip","unequip","use","character","filter","sort","ringSlot","handSlot"]};
    }
    if (page==="character") return {page,...state.character,companion:state.companion,actions:["invest","reset","skills","inventory"]};
    if (page==="skills") return {page,...state.character.skills,attributes:state.character.attributes};
    if (page==="stash") {
      const stash=s.availableStash()??{};
      return {page,weight:state.weight,capacity:state.capacity,bag:state.bag.filter(row=>row.item.type!=="quest")
        .map(row=>({...row,free:row.count-equippedCopies(state.equipped,row.id)})),
        stored:Object.entries(stash).filter(([id,count])=>count>0&&itemFor(id))
          .map(([id,count])=>({id,count,name:itemFor(id).name}))};
    }
    if (page==="journal") return {page,...s.journal(this.chapter),social:state.social,expedition:state.expedition,chapters:[1,2,3],tracked:s.campaign.trackedQuest??null};
    if (page==="community") return {page,...state.community,social:state.social,bonds:state.bonds};
    if (page==="map") {
      const district=districts[s.zone];
      return {page,zone:regionNames[s.zone],environment:state.environment,tracked:questMarkers(s),
        size:[...regions[s.zone].size],player:{x:s.player.x,y:s.player.y},targets:state.targets,
        obstacles:s.collision.rects.map(rect=>({...rect})),passages:mapPassages(s.zone,s.campaign,s.cleared),
        terrain:district?{paths:district.paths,water:district.water}:null};
    }
    if (page==="shop") return {page,shop:this.shop,coins:state.coins,stock:s.stock(this.shop).map(id=>({id,item:catalog.items[id],price:s.price(id,this.shop)})),bag:state.bag};
    return {page:null};
  }
}
