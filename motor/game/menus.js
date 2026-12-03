import { catalog } from "./equipment.js";
import { regions } from "./regions.js";

const tabs=["resume","inventory","character","journal","map","community","slots","settings"];
const settingsKey="projeto-r-js-preferences-v1";
const defaults={master:1,sfx:1,shake:1,atmosphere:true};
const equipmentSlots=["main","secondary","bow","head","torso","hands","legs","boots","amulet"];
const controls={
  movement:"WASD ou setas",run:"Shift",attack:"Botão esquerdo",block:"Botão direito",dodge:"Espaço",
  swap:"Q",pulse:"R",interact:"E",inventory:"I",pause:"ESC"
};

export class Menus {
  constructor(session,storage=session.saves.storage) {
    this.session=session;
    this.storage=storage;
    this.page=null;
    this.selected=null;
    this.chapter=session.journal().currentChapter;
    this.shop=null;
    this.dialogue=null;
    this.speaker=null;
    this.prefs={...defaults};
    this.returnSettings="pause";
    this.returnSlots="pause";
    try {
      const stored=JSON.parse(this.storage.getItem(settingsKey));
      for (const key of Object.keys(defaults)) if (this.validPreference(key,stored?.[key])) this.prefs[key]=stored[key];
    } catch { /* A damaged preference file does not prevent opening a journey. */ }
  }
  validPreference(key,value) {
    if (!Object.hasOwn(defaults,key)) return false;
    return key==="atmosphere" ? typeof value==="boolean" : Number.isFinite(value) && value>=0 && value<=1;
  }

  key(code) {
    if (this.page==="travel" && code==="Escape") return this.action("travel",false);
    if (this.page==="travel" && code==="KeyI") return true;
    if (code==="Escape" && this.page==="title") return true;
    if (code==="Escape" && this.page==="slots") {this.page=this.returnSlots;return true;}
    if (code==="Escape" && this.page==="settings") {this.page=this.returnSettings;return true;}
    if (code==="Escape") {this.page=this.page===null?"pause":this.page==="pause"?null:"pause";return true;}
    if (code==="KeyI") {this.page=this.page==="inventory"?null:"inventory";return true;}
    if (code==="KeyE" && !this.page) {
      if (this.session.pendingTravel) {this.page="travel";return true;}
      const player=this.session.player;
      const target=this.session.view().targets.filter(x=>x.near)
        .sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y))[0];
      return target ? this.talk(target.id) : false;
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
    return true;
  }

  openShop(id) {
    if (!this.session.stock(id).length) return false;
    this.shop=id;this.page="shop";return true;
  }

  action(name,value) {
    const s=this.session;
    if (this.page==="title" && name==="play") {this.returnSlots="title";this.page="slots";return true;}
    if (this.page==="title" && name==="settings") {this.returnSettings="title";this.page="settings";return true;}
    if (this.page==="pause" && (tabs.includes(name) || name==="laboratory" && s.slot==="laboratorio")) {
      this.page=name==="resume"?null:name;
      if (name==="settings") this.returnSettings="pause";
      if (name==="slots") this.returnSlots="pause";
      if (name==="journal") this.chapter=s.journal().currentChapter;
      return true;
    }
    if (name==="back") {
      this.page=this.page==="shop"?"dialogue":this.page==="dialogue"||this.page==="travel"?null:"pause";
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
      if (name==="select" && s.campaign.bag[value]>0 && Object.hasOwn(catalog.items,value)) {this.selected=value;return true;}
      if (name==="equip" && this.selected) return s.equip(this.selected);
      if (name==="unequip") return s.unequip(value);
      if (name==="use" && this.selected) return s.use(this.selected);
      if (name==="character") {this.page="character";return true;}
    }
    if (this.page==="character") {
      if (name==="invest") return s.improveAttribute(value);
      if (name==="reset") {s.resetAttributes();return true;}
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
      if (name==="start") {if (this.returnSlots==="title") s.load();this.page=null;return true;}
      if (name==="slot") {
        if (!["jornada-1","jornada-2","jornada-3","laboratorio"].includes(value)) return false;
        const current=s.slot;
        if (value===current) return true;
        const next=new s.constructor({slot:value,storage:this.storage});
        next.load();
        this.session=next;
        this.chapter=next.journal().currentChapter;
        this.selected=null;
        return true;
      }
      if (name==="save") {s.save();return true;}
      if (name==="load") return s.load();
    }
    if (this.page==="settings" && name==="set" && this.validPreference(value?.key,value?.setting)) {
      this.prefs[value.key]=value.setting;
      this.storage.setItem(settingsKey,JSON.stringify(this.prefs));
      return true;
    }
    return false;
  }
  step(dt,input) {
    if (this.page) return;
    this.session.step(dt,input);
    if (this.session.pendingTravel) this.page="travel";
  }

  model() {
    const s=this.session;
    const state=s.view();
    const page=this.page;
    if (page==="dialogue") return {page,speaker:this.speaker,...this.dialogue};
    if (page==="travel") return {page,...state.travel};
    if (page==="title") return {page};
    if (page==="pause") return {page,options:s.slot==="laboratorio"?[...tabs,"laboratory"]:[...tabs]};
    if (page==="laboratory" && s.slot==="laboratorio") return {page,...s.lab.inspect()};
    if (page==="inventory") return {page,coins:state.coins,bag:state.bag,
      selected:state.bag.find(item=>item.id===this.selected)??null,
      equipment:equipmentSlots.map(slot=>({slot,id:state.equipped[slot]??null})),actions:["select","equip","unequip","use","character"]};
    if (page==="character") return {page,...state.character,companion:state.companion,actions:["invest","reset"]};
    if (page==="journal") return {page,...s.journal(this.chapter),social:state.social,chapters:[1,2,3],tracked:s.campaign.trackedQuest??null};
    if (page==="community") return {page,...state.community,social:state.social};
    if (page==="map") return {page,zone:state.zone,size:[...regions[state.zone].size],player:{x:s.player.x,y:s.player.y},targets:state.targets,obstacles:s.collision.rects.map(rect=>({...rect}))};
    if (page==="slots") return {page,slot:s.slot,slots:["jornada-1","jornada-2","jornada-3","laboratorio"],actions:["start","save","load","slot"]};
    if (page==="settings") return {page,prefs:{...this.prefs},controls:{...controls}};
    if (page==="shop") return {page,shop:this.shop,coins:state.coins,stock:s.stock(this.shop).map(id=>({id,item:catalog.items[id],price:s.price(id,this.shop)})),bag:state.bag};
    return {page:null};
  }
}
