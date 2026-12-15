import { campaignLetters, chapterNumber, chapters, guidedMission, readCampaignLetter, trackableStatuses } from "./campaign.js";
import { journeyObjective, questMarkers, residentMarker } from "./objectives.js";
import { itemContext } from "./item-context.js";
import { beltable, beltSize, buyerAccepts, droppable, catalog, compare, equippedCopies, isDagger, itemFor, itemStats, kindRank, offHandFits, rarityOrder, refineLevel, refineMax, sellValue, slots, targetSlot, withEquipped } from "./equipment.js";
import { waitingPlaces, cryptChamberRect, mapPassages, regionNames, regions } from "./regions.js";
import { cryptChambers } from "./data/crypt-chambers.js";
import { districts, villageArrival } from "./data/districts.js";
import { combatStats, levelInfo } from "./progression.js";
import { clockLabel, dayAt, hourAt, hoursLater, residentsAway } from "./clock.js";
import { KeyBindings, bindable, validBindings, keyName } from "./keybindings.js";
import { gameVersion } from "./version.js";
import { prologueLength } from "./prologue.js";
import { sceneSize, workshopZone } from "./scenes.js";

// Keep older customized controls, including a dodge bound to L or M.
const quickPages={KeyM:"map",KeyL:"journal"};
const shortcuts=keys=>Object.fromEntries(Object.entries(quickPages)
  .filter(([code])=>keys.play(code)===code).map(([code,page])=>[page,keyName(code)]));
const pauseOptions=["resume","journal","map","slots","settings"];
const settingsKey="projeto-r-js-preferences-v1";
const slotsList=["jornada-1","jornada-2","jornada-3","laboratorio"];
const introduction=[
  "A estrada se abre, e os primeiros telhados aparecem entre as árvores. Há fumaça nas chaminés e som de martelo perto da praça. Uma carroça volta vazia pela estrada.",
  "Você cruza a entrada da vila, sacode a poeira das botas e segue em direção às vozes."
];
// The impact shake starts at half strength, small as the design asks (SUPER-MASTER-PROMPT, game feel);
// preferences saved before keep their own value.
// flashes: the red edge and the bright bodies when someone is hit (off for light sensitivity);
// numbers: damage numbers over the bodies; keys: only the remapped keys (keybindings.js);
// prologue: the opening film before the title (prologue.js), always skippable.
const defaults={master:1,music:1,sfx:1,shake:.5,atmosphere:true,flashes:true,numbers:true,prologue:true,keys:{}};
const toggles=new Set(["atmosphere","flashes","numbers","prologue"]);
// Seconds of black the title rises from after the opening, skipped or watched to the end.
const titleFadeTime=.7;
const categories=["all","weapon","armor","consumable","materials"];
const slotNames={main:"Mão principal",secondary:"Segunda mão",bow:"Arco",head:"Cabeça",torso:"Torso",hands:"Mãos",
  legs:"Pernas",boots:"Botas",amulet:"Colar",ring1:"Anel esquerdo",ring2:"Anel direito"};
const fitsSlot=(item,slot)=>slot==="secondary"?item.type==="shield" || isDagger(item):
  slot.startsWith("ring")?item.slot==="ring":item.slot===slot;
const inCategory=(item,category)=>category==="all" ||
  (category.startsWith("slot:")?fitsSlot(item,category.slice(5)):
    category==="armor"?["armor","shield","amulet"].includes(item.type):
      category==="materials"?["material","quest"].includes(item.type):item.type===category);
// Each line says what the key does first, as in the controls card of the 0.16.1 prototype;
// "Shift" or "Q" alone told nothing to someone who had not played yet. The keyboard keys
// follow the player's choices (keybindings.js); mouse and gamepad lines are fixed.
function controlLines(keys) {
  const n=id=>keys.name(id);
  return {
    movement:`Mover · ${n("up")}${n("left")}${n("down")}${n("right")} ou setas`,run:`Correr · ${n("run")}`,
    attack:`Atacar · botão esquerdo ou ${n("attack")}`,
    secondary:`Ação da arma · botão direito ou ${n("secondary")} (escudo, ataque forte ou tensão do arco)`,
    dodge:`Esquivar · ${n("dodge")}`,swap:`Trocar espada e arco · ${n("swap")}`,pulse:`Habilidade escolhida · ${n("pulse")}`,
    belt:`Beber do cinto · ${n("belt1")}, ${n("belt2")} e ${n("belt3")}`,
    interact:`Falar, abrir ou recolher · ${n("interact")}`,inventory:`Inventário e personagem · ${n("inventory")}`,
    pause:["Pausa · ESC",...Object.entries(shortcuts(keys)).map(([id,key])=>(id==="map"?"Mapa":"Diário")+" · "+key)].join("     "),
    drag:"Inventário · arraste peças, tônicos e pilhas",drop:"Inventário · Delete larga, − e + mudam a quantidade",
    gamepad:"Controle · RB ataca, LT ação da arma, A esquiva, B fala, X troca de arma, Y habilidade, LB corre, direcional bebe do cinto",
    gamepadMenu:"Controle nos menus · A confirma, B volta, X equipa ou usa, Y abre as ações do item",
    fullscreen:"Tela cheia · F11"
  };
}

export class Menus {
  constructor(session,storage=session.saves.storage) {
    this.session=session;
    this.storage=storage;
    this.page=null;
    this.selected=null;
    this.category="all";
    this.sortOrder="type";
    this.equipSlot=null;
    this.amount=1;
    this.wholeStack=false;
    this.contextMenu=null;
    this.notice=null;
    this.chapter=session.journal().currentChapter;
    this.journalHistory=false;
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
    this.keys=new KeyBindings(this.prefs.keys);
    // The action waiting for a new key in Opções (null when none).
    this.rebinding=null;
    // Set by the runtime when the host can enter full screen: {active, toggle()}.
    this.fullscreen=null;
    // Seconds into the opening film, and the black the title still rises from after it.
    this.prologueTime=0;
    this.titleFade=0;
  }
  atTitle() {
    return this.page==="prologue" || this.page==="title" || this.page==="intro" ||
      this.page==="slots" && this.returnSlots==="title" ||
      this.page==="settings" && this.returnSettings==="title";
  }

  validPreference(key,value) {
    if (!Object.hasOwn(defaults,key)) return false;
    if (key==="keys") return validBindings(value);
    return toggles.has(key) ? typeof value==="boolean" : Number.isFinite(value) && value>=0 && value<=1;
  }

  key(code) {
    // Waiting for a new key in Opções: ESC cancels, a reserved key is refused, any other is taken.
    if (this.rebinding) {
      if (this.page!=="settings") this.rebinding=null;
      else {
        if (code==="Escape") this.rebinding=null;
        else if (this.keys.bind(this.rebinding,code)) {this.rebinding=null;this.storePrefs({keys:this.keys.overrides()});}
        else this.notice={text:`${keyName(code)} fica reservada ao jogo. Escolha outra tecla ou ESC.`,tone:"warn"};
        return true;
      }
    }
    // The item menu answers first: Escape closes it without leaving the inventory.
    if (this.page!=="inventory") this.contextMenu=null;
    if (this.contextMenu) {
      if (code==="Escape" || code==="KeyF" || code==="ContextMenu") {this.contextMenu=null;return true;}
      const index=["Digit1","Digit2","Digit3","Digit4","Digit5","Digit6","Digit7"].indexOf(code.replace("Numpad","Digit"));
      if (index>=0) {this.action("context",index);return true;}
      // Keyboard and gamepad walk the list; Enter, E or A runs the highlighted action.
      const menu=this.contextMenu, step={ArrowDown:1,ArrowRight:1,Tab:1,ArrowUp:-1,ArrowLeft:-1,FocusPrevious:-1}[code];
      if (step) {menu.focus=(menu.focus+step+menu.actions.length)%menu.actions.length;return true;}
      if (code==="Enter" || code==="KeyE" || code==="NumpadEnter") {this.action("context",menu.focus);return true;}
      return true;
    }
    // Any key leaves the opening film for the title.
    if (this.page==="prologue") return this.action("skipPrologue");
    if (this.page==="intro") {
      if (code==="Escape" || code==="Enter") return this.action("begin");
      return code==="KeyI";
    }
    if (code==="KeyI" && (this.page==="title" || this.page==="slots" && this.returnSlots==="title" ||
        this.page==="settings" && this.returnSettings==="title")) return true;
    if (this.page==="travel" && code==="Escape") return this.action("travel",false);
    if (this.page==="travel" && code==="KeyI") return true;
    const quick=Object.hasOwn(quickPages,code)?quickPages[code]:null;
    if (quick && this.keys.play(code)===code && !this.session.pendingTravel &&
        [null,"pause","map","journal"].includes(this.page)) {
      if (this.page===quick) {this.page=null;return true;}
      return this.openPage(quick);
    }
    if (code==="Escape" && this.page==="title") return true;
    if (code==="Escape" && this.page==="slots") {this.page=this.returnSlots;return true;}
    if (code==="Escape" && this.page==="settings") {this.page=this.returnSettings;this.notice=null;return true;}
    if (code==="Escape" && (["dialogue","letter","community"].includes(this.page) || this.page==="map" && this.mapFromJournal)) return this.action("back");
    if (code==="Escape") {this.page=this.page===null?"pause":this.page==="pause"?null:"pause";return true;}
    if (code==="KeyI") {this.page=this.page==="inventory"?null:"inventory";this.notice=null;return true;}
    if (this.page==="dialogue" && (code==="KeyE" || code==="Enter") && !this.dialogue.choices.length) return this.action("back");
    if (this.page==="dialogue" && code==="KeyE") {
      const primary=this.dialogue.choices[0];
      if (["accept","turn_in","invite"].includes(primary.id)) return this.action("choose",primary.id);
    }
    if (this.page==="inventory" && (code==="KeyF" || code==="ContextMenu")) {
      const source=this.selectedSource();
      if (source) this.openContext(source);
      else this.askForItem();
      return true;
    }
    if (code==="KeyE" && this.page==="inventory") {if (!this.selected) this.askForItem();else this.action("primary");return true;}
    if (this.page==="inventory") {
      const slot=["Digit1","Digit2","Digit3"].indexOf(code.replace("Numpad","Digit"));
      if (slot>=0) {if (!this.selected) this.askForItem();else this.action("belt",slot);return true;}
      if (code==="Delete" || code==="Backspace") {if (!this.selected) this.askForItem();else this.action("drop");return true;}
      if (code==="Minus" || code==="NumpadSubtract") {this.action("amount",-1);return true;}
      if (code==="Equal" || code==="NumpadAdd") {this.action("amount",1);return true;}
    }
    if (code==="KeyE" && !this.page) {
      if (this.session.pendingTravel) {this.page="travel";return true;}
      const id=this.session.nearestInteraction();
      return id ? this.talk(id) : false;
    }
    return false;
  }

  talk(id,choice) {
    const before={...this.session.campaign.quests};
    const dialogue=this.session.interact(id,choice);
    if (!dialogue) return false;
    const change=Object.entries(this.session.campaign.quests).find(([quest,status])=>before[quest]!==status);
    if (change) {
      const [quest,status]=change;
      const mission=chapters.flatMap(chapter=>chapter.missions).find(m=>m.id===quest);
      if (mission) this.session.notify((status==="done"?"Missão concluída · ":"Missão aceita · ")+mission.title,"quest");
      if (mission && status==="done") this.session.cue("questDone",{title:mission.title});
      this.autosave();
    }
    if (dialogue.timePassed && !change) this.autosave();
    if (dialogue.moved) {this.autosave();return true;}
    if (id.startsWith("herb_") || dialogue.pickedUp) return true;
    this.dialogue=dialogue;
    this.speaker=id;
    this.page="dialogue";
    if (dialogue.shop) this.openShop(dialogue.shop);
    if (dialogue.stash) this.page="stash";
    return true;
  }

  // One line per slot on the save screen: where the journey stopped, so three slots are not
  // three identical buttons. It reads the stored copy, never the session in play.
  slotSummary(slot) {
    let state;
    try {state=this.session.saves.peek(slot);} catch {return "Save danificado";}
    if (!state) return slot==="laboratorio"?"Área de testes":"Vazia · nova jornada";
    const campaign=state.campaign??{};
    const parts=[];
    try {parts.push(`Capítulo ${chapterNumber(campaign)}`);} catch { /* an older record may lack quests */ }
    parts.push(`Dia ${dayAt(state.seconds??0)}`,`Nível ${levelInfo(campaign.xp??0).level}`);
    if (regionNames[state.zone]) parts.push(regionNames[state.zone]);
    return parts.join(" · ");
  }

  // The journey is written after each crossing, each mission accepted or delivered and when the
  // window is hidden or closed. Before, only "Salvar partida" in the pause menu kept progress,
  // and closing the game lost everything since then. The title screen and the opening never save.
  autosave() {
    if (this.atTitle() || this.page==="intro") return false;
    try {
      this.session.save();
      this.session.notify("Jornada salva","save");
      return true;
    } catch {
      this.session.notify("Não foi possível salvar a jornada.","warn");
      return false;
    }
  }

  openLetter(id) {
    if (this.page!==null && this.page!=="journal" || !readCampaignLetter(this.session.campaign,id)) return false;
    this.returnLetter=this.page;
    this.letter=id;
    this.page="letter";
    return true;
  }

  openShop(id) {
    if (!this.session.stock(id).length) return false;
    this.shop=id;this.page="shop";return true;
  }

  openPage(page) {
    this.mapFromJournal=page==="map" && this.page==="journal" && !this.journalHistory;
    this.page=page;
    if (page==="journal") {
      this.chapter=this.session.journal().currentChapter;
      this.journalHistory=false;
    }
    return true;
  }

  action(name,value) {
    const s=this.session;
    if (this.page==="prologue" && name==="skipPrologue") {this.endPrologue();return true;}
    if (this.page==="title" && name==="play") {
      this.returnSlots="title";this.slotError=null;this.recoveryToConfirm=null;this.page="slots";return true;
    }
    if (this.page==="intro" && name==="begin") {
      s.place("village",villageArrival);
      this.page=null;
      return true;
    }
    if (this.page==="title" && name==="settings") {this.returnSettings="title";this.page="settings";return true;}
    // The scene editor is its own page (motor/editor); the host decides how to open it.
    if (this.page==="title" && name==="editor") return !!this.openEditor?.();
    if (this.page==="pause" && (pauseOptions.includes(name) || name==="laboratory" && s.slot==="laboratorio")) {
      if (name==="settings") this.returnSettings="pause";
      if (name==="slots") this.returnSlots="pause";
      return this.openPage(name==="resume"?null:name);
    }
    if (name==="back") {
      if (this.page==="map" && this.mapFromJournal) return this.openPage("journal");
      if (this.page==="letter") this.page=this.returnLetter;
      else if (this.page==="community") this.page="journal";
      else if (["shop","stash"].includes(this.page)) this.page="dialogue";
      else this.page=this.page==="dialogue" || this.page==="travel"?null:"pause";
      return true;
    }
    if (this.page==="dialogue" && name==="choose" && this.dialogue.choices.some(c=>c.id===value))
      return this.talk(this.speaker,value);
    if (this.page==="travel" && name==="travel") {
      if (s.respondToTravel(value===true)) this.autosave();
      this.page=null;return true;
    }
    if (this.page==="laboratory" && s.slot==="laboratorio") {
      if (name==="mark") {s.lab.mark();return true;}
      if (name==="repeat") {try {s.lab.repeat();return true;} catch {return false;}}
      if (name==="hour" && [8,18.5,21].includes(value)) {s.lab.setHour(value);return true;}
      if (name==="visit" && Object.hasOwn(regions,value)) {s.lab.visit(value);return true;}
    }
    if (this.page==="inventory") {
      if (name==="filter" && (categories.includes(value) || value?.startsWith?.("slot:") && Object.hasOwn(slotNames,value.slice(5)))) {
        this.category=value;return true;
      }
      if (name==="sort" && ["type","rarity","weight"].includes(value)) {this.sortOrder=value;return true;}
      if (name==="select" && s.campaign.bag[value]>0 && Object.hasOwn(catalog.items,value)) {
        this.pick(value);return true;
      }
      // The equipment figure: a worn piece opens its sheet, an empty slot lists what fits it.
      if (name==="slot" && Object.hasOwn(slotNames,value)) {
        const id=s.equipped[value];
        if (id) {this.pick(id);this.equipSlot=value;this.amount=1;this.wholeStack=false;}
        else {this.category="slot:"+value;this.selected=null;this.equipSlot=null;}
        return true;
      }
      if (name==="move" && Number.isInteger(value) && value) {
        const list=this.model().visible;
        if (!list.length) return false;
        const at=list.findIndex(row=>row.id===this.selected);
        const next=at<0?0:Math.max(0,Math.min(list.length-1,at+value));
        this.pick(list[next].id);
        return true;
      }
      const item=itemFor(this.selected);
      if (name==="handSlot" && isDagger(item) && ["main","secondary"].includes(value) ||
          name==="ringSlot" && item?.slot==="ring" && ["ring1","ring2"].includes(value)) {
        this.equipSlot=value;
        return true;
      }
      if (name==="primary" && item) {
        if (item.effect) return this.action("use");
        if (!item.slot) {
          // E (X on the gamepad) on a pelt or a quest piece used to do nothing at all.
          this.notice={text:`${item.name} não se usa nem se veste. Veja na ficha para que serve.`,tone:"warn"};
          return false;
        }
        const slot=this.equipSlot??targetSlot(s.equipped,item);
        return this.action(s.equipped[slot]===item.id?"unequip":"equip",slot);
      }
      if (name==="equip" && item) {
        const slot=this.equipSlot??targetSlot(s.equipped,item);
        const stowed=s.equipped.secondary;
        const ok=s.equip(this.selected,slot);
        if (ok) {
          this.equipSlot=slot;
          const back=stowed && !s.equipped.secondary?` · ${itemFor(stowed).name} voltou à mochila`:"";
          this.notice={text:`${item.name} em ${slotNames[slot].toLowerCase()}${back}.`,tone:"good"};
        } else this.notice={text:this.equipProblem(item,slot),tone:"warn"};
        return ok;
      }
      if (name==="unequip") {
        const worn=itemFor(s.equipped[value]);
        const ok=s.unequip(value);
        if (ok) this.notice={text:`${worn.name} voltou à mochila.`,tone:"good"};
        return ok;
      }
      if (name==="use" && item) {
        const problem=s.useProblem(this.selected);
        if (problem) {this.notice={text:problem,tone:"warn"};return false;}
        s.use(this.selected);
        s.acknowledgeBag();
        const {hp,stamina}=s.lastEffect;
        this.notice={text:[hp&&`+${hp} PV`,stamina&&`+${stamina} de fôlego`].filter(Boolean).join(" · ")+".",tone:"good"};
        return true;
      }
      if (name==="amount" && item) {
        const free=Math.max(1,s.freeCount(this.selected));
        this.amount=value==="all"?free:Math.max(1,Math.min(free,this.chosenAmount()+(Number.isInteger(value)?value:0)));
        this.wholeStack=this.amount===free;
        return true;
      }
      if (name==="drop") return this.dropSelected(Number.isInteger(value)?value:this.chosenAmount());
      // 1, 2 and 3 in the inventory put the chosen consumable in that belt space, or take it out.
      if (name==="belt" && Number.isInteger(value) && value>=0 && value<beltSize) {
        if (!item) return false;
        if (!beltable(item)) {this.notice={text:"Só consumíveis vão para o cinto.",tone:"warn"};return false;}
        if (s.beltSlots()[value]===item.id) {
          s.setBelt(value,null);
          this.notice={text:`${item.name} saiu do cinto.`,tone:"good"};
          return true;
        }
        return this.toBelt(value,item.id);
      }
      if (name==="unbelt" && Number.isInteger(value) && s.beltSlots()[value]) {
        const label=itemFor(s.beltSlots()[value]).name;
        s.setBelt(value,null);
        this.notice={text:`${label} saiu do cinto.`,tone:"good"};
        return true;
      }
      // A belt space shows its tonic in the sheet; an empty one lists what can go in it.
      if (name==="beltSlot" && Number.isInteger(value) && value>=0 && value<beltSize) {
        const id=s.beltSlots()[value];
        if (id && s.campaign.bag[id]>0) {this.pick(id);return true;}
        this.category="consumable";this.selected=null;this.equipSlot=null;
        // An empty shortcut also says where to get more, from the same lines as "Onde achar".
        const where=id && itemContext(s,id).origins[0];
        this.notice={text:!id?`Arraste um consumível para o espaço ${value+1}.`:
          `Sem ${itemFor(id).name} na mochila.${where?` ${where}.`:""}`,tone:"warn"};
        return true;
      }
      if (name==="context") {
        const entry=this.contextMenu?.actions[value];
        this.contextMenu=null;
        if (!entry) return false;
        return entry.place?this.place(entry.place.from,entry.place.to):this.action(entry.action,entry.value);
      }
      if (name==="closeContext") {this.contextMenu=null;return true;}
      if (name==="place") return this.place(value?.from,value?.to);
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
    if (this.page==="map" && name==="clear_resident") {
      delete s.campaign.trackedResident;
      return true;
    }
    if (this.page==="journal") {
      if (name==="quest_map" && !this.journalHistory && questMarkers(s)?.points.length) return this.openPage("map");
      if (name==="letter") return this.openLetter(value);
      if (name==="community") {this.page="community";return true;}
      if (name==="history") {
        this.journalHistory=!this.journalHistory;
        if (!this.journalHistory) this.chapter=s.journal().currentChapter;
        return true;
      }
      if (name==="chapter" && Number.isInteger(value) && value>=1 && value<=chapters.length) {this.chapter=value;this.journalHistory=true;return true;}
      if (name==="track") return s.trackQuest(value);
    }
    if (this.page==="community" && name==="title") return s.selectTitle(value);
    if (this.page==="shop" && (name==="buy" || name==="sell")) {
      const ok=name==="buy"?s.buy(value,this.shop):s.sell(value,this.shop);
      const item=itemFor(value);
      this.notice=ok?{text:`${name==="buy"?"Comprou":"Vendeu"} ${item.name}.`,tone:"good"}:
        name==="buy" && item?{text:s.campaign.coins<s.price(value,this.shop)?"Coroas insuficientes.":"Não está disponível.",tone:"warn"}:null;
      return ok;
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
          // The journey being left is kept as it is before the other one opens.
          this.autosave();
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
      this.storePrefs({[value.key]:value.setting});
      return true;
    }
    if (this.page==="settings" && name==="rebind" && bindable.some(entry=>entry.id===value)) {
      this.rebinding=value;this.notice=null;return true;
    }
    if (this.page==="settings" && name==="resetKeys") {
      this.rebinding=null;this.storePrefs({keys:{}});return true;
    }
    if (this.page==="settings" && name==="fullscreen" && this.fullscreen) {
      this.fullscreen.toggle();return true;
    }
    return false;
  }
  storePrefs(change) {
    Object.assign(this.prefs,change);
    if (change.keys) this.keys.set(change.keys);
    this.notice=null;
    try {this.storage.setItem(settingsKey,JSON.stringify(this.prefs));}
    catch { /* The choice holds for this session even when the disk refuses it. */ }
  }
  // The actions that make sense for one item, in the order a player reaches for them.
  contextActions(source) {
    const s=this.session, beltSlots=s.beltSlots();
    const id=source?.kind==="belt"?beltSlots[source.index]:source?.kind==="slot"?s.equipped[source.slot]:source?.id;
    const item=itemFor(id);
    if (!item) return [];
    const actions=[], add=(label,action,value)=>actions.push({label,action,value}),
      move=(label,to)=>actions.push({label,place:{from:source,to}});
    if (source.kind==="belt") {
      if (s.campaign.bag[id]>0) add("Ver na ficha","beltSlot",source.index);
      add(`Tirar do espaço ${source.index+1}`,"unbelt",source.index);
      return actions;
    }
    const free=s.freeCount(id);
    if (source.kind==="slot") {
      add("Desequipar","unequip",source.slot);
      if (item.slot==="ring") move(`Passar para ${slotNames[source.slot==="ring1"?"ring2":"ring1"]}`,{kind:"slot",slot:source.slot==="ring1"?"ring2":"ring1"});
      if (isDagger(item)) move(`Passar para ${slotNames[source.slot==="main"?"secondary":"main"]}`,{kind:"slot",slot:source.slot==="main"?"secondary":"main"});
      if (droppable(item)) move("Largar no chão",{kind:"ground"});
      return actions;
    }
    if (item.slot && free>0) {
      const targets=item.slot==="ring"?["ring1","ring2"]:isDagger(item)?["main","secondary"]:[targetSlot(s.equipped,item)];
      for (const slot of targets)
        if (fitsSlot(item,slot) && withEquipped({...s.equipped},id,slot))
          move(targets.length>1?`Equipar em ${slotNames[slot].toLowerCase()}`:"Equipar",{kind:"slot",slot});
    }
    if (item.effect) add("Usar","use");
    if (beltable(item)) {
      for (let i=0;i<beltSize;i++) if (beltSlots[i]!==id) move(this.beltChange(i,id).label||`Pôr no cinto · espaço ${i+1}`,{kind:"belt",index:i});
      const at=beltSlots.indexOf(id);
      if (at>=0) add(`Tirar do espaço ${at+1}`,"unbelt",at);
    }
    if (droppable(item) && free>0) {
      // "Largar todas" read wrong for a masculine item (dois tônicos), and a single copy
      // read as if more were left; the sheet's button already says "Largar no chão".
      move(free>1?"Largar 1 no chão":"Largar no chão",{kind:"ground"});
      actions.at(-1).place.from={...source,count:1};
      if (free>1) {move(`Largar a pilha (${free})`,{kind:"ground"});actions.at(-1).place.from={...source,count:free};}
    }
    return actions;
  }

  // The chosen item as F sees it: the worn piece when it was picked on the figure, else the bag.
  selectedSource() {
    const s=this.session, id=this.selected;
    if (!id) return null;
    const slot=this.equipSlot??(s.freeCount(id)?null:slots.find(k=>s.equipped[k]===id));
    return slot && s.equipped[slot]===id?{kind:"slot",slot}:{kind:"bag",id};
  }

  openContext(source) {
    const actions=this.contextActions(source);
    if (!actions.length) {
      this.contextMenu=null;
      // A quest piece has nothing to do; F and the right button used to stay silent on it.
      const item=source?.kind==="bag"?itemFor(source.id):null;
      if (item) this.notice={text:`${item.name} não se usa, não se veste e fica com você.`,tone:"warn"};
      return false;
    }
    const id=source.kind==="belt"?this.session.beltSlots()[source.index]:source.kind==="slot"?this.session.equipped[source.slot]:source.id;
    if (this.session.campaign.bag[id]>0) {this.pick(id);if (source.kind==="slot") {this.equipSlot=source.slot;this.amount=1;this.wholeStack=false;}}
    this.contextMenu={source,title:itemFor(id).name,actions,focus:0};
    return true;
  }

  // F, E, Delete and 1 2 3 act on the chosen item; with none chosen (the inventory just opened,
  // the last one was dropped) the key says how to choose instead of doing nothing.
  askForItem() {
    this.notice={text:this.model().visible.length?"Escolha um item primeiro: setas, direcional ou clique.":"Nada na mochila nesta aba.",tone:"warn"};
  }

  // An occupied belt space is not overwritten in silence: the action says the tonic there leaves
  // the belt or trades places (the two spaces show below the list), and the notice confirms it.
  beltChange(index,id) {
    const slots=this.session.beltSlots(), there=slots[index], from=slots.indexOf(id);
    if (!there || there===id) return {label:"",note:""};
    const name=itemFor(there).name;
    // Short labels keep the list beside the item without covering the sheet.
    return from>=0?{label:`Trocar com o espaço ${index+1}`,note:`; ${name} passou para o ${from+1}`}:
      {label:`Pôr no espaço ${index+1} · sai ${name}`,note:`, no lugar de ${name}`};
  }

  toBelt(index,id) {
    const change=this.beltChange(index,id);
    if (!this.session.setBelt(index,id)) return false;
    this.notice={text:`${itemFor(id).name} no espaço ${index+1} do cinto${change.note}.`,tone:"good"};
    return true;
  }

  pick(id) {
    this.selected=id;this.equipSlot=null;
    this.amount=Math.max(1,this.session.freeCount(id));
    this.wholeStack=true;
  }

  // The quantity on the sheet. It starts on the whole free stack and follows the stack when it
  // grows or shrinks (a tonic drunk with 1, a pile picked up); a smaller number the player chose
  // stays, but never above what is free, so Delete drops exactly what the sheet shows.
  chosenAmount(id=this.selected) {
    const free=Math.max(1,this.session.freeCount(id));
    return this.wholeStack?free:Math.min(this.amount,free);
  }

  dropSelected(count=this.chosenAmount()) {
    const s=this.session, item=itemFor(this.selected);
    if (!item) return false;
    const problem=s.dropProblem(this.selected,count);
    if (problem) {this.notice={text:problem,tone:"warn"};return false;}
    s.drop(this.selected,count);
    this.notice={text:`${count>1?count+" × ":""}${item.name} no chão · ${this.keys.name("interact")} recolhe`,tone:"good"};
    if (!s.freeCount(this.selected)) this.selected=null;
    else this.amount=this.chosenAmount();
    return true;
  }

  // Drag and drop in the inventory. A source or a target is the bag grid, a space of the
  // equipment figure, a belt space or the ground outside the panel.
  place(from,to) {
    const s=this.session;
    if (!from || !to) return false;
    const id=from.kind==="belt"?s.beltSlots()[from.index]:from.kind==="slot"?s.equipped[from.slot]:from.id;
    const item=itemFor(id);
    if (!item) return false;
    if (from.kind==="belt") {
      if (to.kind==="belt" && Number.isInteger(to.index)) {
        if (to.index===from.index) return false;
        return this.toBelt(to.index,id);
      }
      // Dragging a shortcut off the belt only empties the space; the tonics stay in the bag.
      return this.action("unbelt",from.index);
    }
    if (to.kind==="belt") {
      if (!Number.isInteger(to.index) || to.index<0 || to.index>=beltSize) return false;
      if (!beltable(item)) {this.notice={text:"Só consumíveis vão para o cinto.",tone:"warn"};return false;}
      return this.toBelt(to.index,id);
    }
    if (from.kind==="bag" && to.kind==="slot") {
      if (!Object.hasOwn(slotNames,to.slot)) return false;
      if (!fitsSlot(item,to.slot)) {this.notice={text:`${item.name} não serve em ${slotNames[to.slot].toLowerCase()}.`,tone:"warn"};return false;}
      this.pick(id);this.equipSlot=to.slot;
      return this.action("equip",to.slot);
    }
    if (from.kind==="slot" && to.kind==="bag") {
      this.pick(id);
      const ok=this.action("unequip",from.slot);
      if (ok) this.selected=id;
      return ok;
    }
    if (from.kind==="slot" && to.kind==="slot") return this.swapSlots(from.slot,to.slot);
    if (to.kind==="ground") {
      if (!droppable(item)) {this.notice={text:s.dropProblem(id,1),tone:"warn"};return false;}
      if (from.kind==="slot") {
        // A worn piece comes off and goes down in one gesture.
        const worn={...s.equipped};
        if (!s.unequip(from.slot)) return false;
        this.pick(id);
        if (!this.dropSelected(1)) {Object.assign(s.equipped,worn);s.updateStats();return false;}
        return true;
      }
      const count=Math.min(Math.max(1,from.count??this.chosenAmount(id)),s.freeCount(id));
      this.pick(id);
      return this.dropSelected(count);
    }
    return false;
  }

  // Exchange two spaces of the figure, such as the two rings or a pair of daggers.
  swapSlots(a,b) {
    const s=this.session, A=s.equipped[a], B=s.equipped[b];
    if (a===b || !Object.hasOwn(slotNames,b)) return false;
    const itemA=itemFor(A), itemB=itemFor(B);
    if (!fitsSlot(itemA,b) || B && !fitsSlot(itemB,a)) {
      this.notice={text:`${itemA.name} não serve em ${slotNames[b].toLowerCase()}.`,tone:"warn"};return false;
    }
    const before={...s.equipped};
    const next={...before,[b]:A};
    if (B) next[a]=B; else delete next[a];
    const secondary=itemFor(next.secondary);
    if (next.secondary && !offHandFits(next,secondary)) {
      this.notice={text:this.equipProblem(secondary,"secondary"),tone:"warn"};
      return false;
    }
    for (const slot of Object.keys(s.equipped)) delete s.equipped[slot];
    Object.assign(s.equipped,next);
    s.player.bowCharge=null;
    s.updateStats();
    this.pick(A);this.equipSlot=b;this.amount=1;this.wholeStack=false;
    this.notice={text:`${itemA.name} em ${slotNames[b].toLowerCase()}.`,tone:"good"};
    return true;
  }

  equipProblem(item,slot) {
    const s=this.session;
    if (!withEquipped(s.equipped,item.id,slot))
      return item.type==="shield"?"Equipe uma espada na mão principal.":"Equipe uma adaga na mão principal.";
    return "Todas as cópias já estão equipadas.";
  }

  endPrologue() {
    this.page="title";this.titleFade=titleFadeTime;
  }
  step(dt,input) {
    if (this.page==="prologue") {
      this.prologueTime+=dt;
      if (this.prologueTime>=prologueLength) this.endPrologue();
    } else this.titleFade=Math.max(0,this.titleFade-dt);
    if (this.page) {this.session.player.bowCharge=null;return;}
    this.session.step(dt,input);
    if (this.session.pendingTravel) {this.session.player.bowCharge=null;this.page="travel";}
  }

  model() {
    const s=this.session;
    const page=this.page;
    if (!page) return {page};
    if (page==="prologue") return {page,time:this.prologueTime};
    if (page==="title") return {page,editor:!!this.openEditor,version:gameVersion,fade:this.titleFade/titleFadeTime};
    if (page==="intro") return {page,paragraphs:[...introduction]};
    if (page==="dialogue") return {page,interactKey:this.keys.name("interact"),speaker:this.speaker,speakerName:s.interactionName(this.speaker),...this.dialogue};
    if (page==="letter") return {page,...campaignLetters(s.campaign).find(letter=>letter.id===this.letter)};
    if (page==="travel") {
      const offer=s.pendingTravel;
      const trip={page,allowed:!!offer?.allowed,message:offer?.message};
      if (offer?.allowed && offer.hours) {
        const arrival=hoursLater(s.seconds,offer.hours);
        trip.schedule=clockLabel(s.hour)+" → "+clockLabel(hourAt(arrival))+"   ·   "+offer.hours+" h de viagem";
        if (waitingPlaces[offer.to] && residentsAway(hourAt(arrival)))
          trip.curfew="Na chegada, os moradores estarão recolhidos. Espere até as 7h "+waitingPlaces[offer.to].where+".";
      }
      return trip;
    }
    if (page==="pause") return {page,shortcuts:shortcuts(this.keys),inventoryKey:this.keys.name("inventory"),options:s.slot==="laboratorio"?[...pauseOptions,"laboratory"]:[...pauseOptions],
      letter:campaignLetters(s.campaign).some(letter=>letter.unread),version:gameVersion};
    if (page==="settings") return {page,prefs:{...this.prefs},controls:controlLines(this.keys),
      bindings:bindable.map(entry=>({id:entry.id,label:entry.label,key:this.keys.name(entry.id),changed:this.keys.code(entry.id)!==entry.code})),
      rebinding:this.rebinding,notice:this.notice,fullscreen:this.fullscreen?!!this.fullscreen.active:null};
    if (page==="laboratory" && s.slot==="laboratorio") return {page,...s.lab.inspect()};
    if (page==="slots") {
      const launching=this.returnSlots==="title";
      return {page,slot:s.slot,slots:[...slotsList],launching,hasSave:s.saves.has(s.slot),error:this.slotError,
        summaries:Object.fromEntries(slotsList.map(slot=>[slot,this.slotSummary(slot)])),
        recoveryToConfirm:this.recoveryToConfirm===s.slot,
        recovered:s.saves.recovered===s.slot,
        actions:launching?["start","slot"]:["start","save","load","slot"]};
    }
    const state=s.view();
    if (page==="inventory") {
      const byName=(a,b)=>a.item.name.localeCompare(b.item.name,"pt-BR");
      const rows=state.bag.map(row=>({...row,free:row.count-equippedCopies(state.equipped,row.id)}));
      const bag=rows.filter(row=>inCategory(row.item,this.category)).sort((a,b)=>{
        if (this.sortOrder==="rarity") return rarityOrder.indexOf(b.item.rarity)-rarityOrder.indexOf(a.item.rarity)||byName(a,b);
        if (this.sortOrder==="weight") return b.item.weight*b.count-a.item.weight*a.count||byName(a,b);
        return kindRank(a.item)-kindRank(b.item)||rarityOrder.indexOf(b.item.rarity)-rarityOrder.indexOf(a.item.rarity)||byName(a,b);
      });
      const item=rows.find(i=>i.id===this.selected)??null;
      const equipSlot=item?.item.slot?this.equipSlot??targetSlot(state.equipped,item.item):null;
      const next=item?.item.slot?withEquipped(state.equipped,item.id,equipSlot):null;
      const weaponMode=equipSlot==="bow"?"bow":"sword";
      const preview=next?combatStats(s,weaponMode,next):null;
      let selected=null;
      if (item) {
        const comparison=next?compare(state.equipped,item.id,equipSlot,state.upgrades):{};
        const refined=refineLevel(state.upgrades,item.id),own=itemStats(item.item,state.upgrades);
        const equipped=!!equipSlot && state.equipped[equipSlot]===item.id;
        const names=[...new Set([...Object.keys(own),...Object.keys(comparison)])];
        const effect=item.item.effect;
        selected={...item,equipSlot,comparison,equipped,copies:equippedCopies(state.equipped,item.id),preview,fits:!!next,
          stowed:state.equipped.secondary && next && !next.secondary?itemFor(state.equipped.secondary)?.name:null,
          refined,refineMax:refineMax(item.item),
          stats:names.map(id=>({id,value:own[id]??0,delta:equipped?0:comparison[id]??0}))
            .filter(stat=>stat.value || stat.delta),
          replaces:!equipped && equipSlot && state.equipped[equipSlot]?itemFor(state.equipped[equipSlot]).name:null,
          sale:{value:sellValue(item.item,refined),buyers:["brunna","otto","mathilde"].filter(shop=>buyerAccepts(shop,item.item))},
          use:effect?{problem:s.useProblem(item.id),heal:effect.heal?effect.heal+state.character.derived.tonicBonus:0,
            baseHeal:effect.heal??0,healBonus:effect.heal?state.character.derived.tonicBonus:0,
            stamina:effect.stamina??0,key:s.beltSlots().indexOf(item.id)+1}:null,
          amount:this.chosenAmount(item.id),
          drop:{allowed:droppable(item.item),problem:s.dropProblem(item.id,this.chosenAmount(item.id))},
          context:itemContext(s,item.id)};
      }
      const derived=state.character.derived;
      // The footer lists only the keys that do something for the chosen item, like the action list.
      const keys=["Setas · escolher"];
      if (selected) {
        const it=selected.item;
        if (it.effect) keys.push("E · usar");
        else if (it.slot) keys.push(selected.equipped?"E · desequipar":"E · equipar");
        if (this.contextActions(this.selectedSource()).length) keys.push("F · ações");
        if (beltable(it)) keys.push("1 2 3 · cinto");
        // − and + change how many Delete drops, so they only show for a stack that can be dropped.
        if (selected.drop.allowed && selected.free>1) keys.push("− + · quantidade");
        if (selected.drop.allowed && selected.free>0) keys.push("Delete · largar");
      }
      keys.push("ESC · voltar");
      return {page,keys,coins:state.coins,weight:state.weight,capacity:state.capacity,bag,visible:bag.filter(row=>row.free>0),selected,
        categories,category:this.category,slotFilter:this.category.startsWith("slot:")?slotNames[this.category.slice(5)]:null,
        sort:this.sortOrder,secondaryAction:derived.secondaryAction,notice:this.notice,
        contextMenu:this.contextMenu?{title:this.contextMenu.title,actions:this.contextMenu.actions.map(a=>a.label),focus:this.contextMenu.focus}:null,
        summary:{damage:derived.damage,defense:derived.defense,reduction:derived.reduction,ward:derived.ward,hp:state.character.hp,maxHp:state.character.maxHp,
          stamina:state.character.stamina,maxStamina:state.character.maxStamina},
        equipment:slots.map(slot=>({slot,id:state.equipped[slot]??null,name:itemFor(state.equipped[slot])?.name??null})),
        belt:s.beltSlots().map((id,index)=>({index,id,item:itemFor(id),count:id?state.bag.find(row=>row.id===id)?.count??0:0})),
        actions:["select","slot","move","primary","equip","unequip","use","character","filter","sort","ringSlot","handSlot",
          "amount","drop","belt","beltSlot","unbelt","place","context","closeContext"]};
    }
    if (page==="character") return {page,...state.character,companion:state.companion,actions:["invest","reset","skills","inventory"]};
    if (page==="skills") return {page,...state.character.skills,attributes:state.character.attributes};
    if (page==="stash") {
      const stash=s.availableStash()??{};
      const order=(a,b)=>kindRank(a.item)-kindRank(b.item)||a.item.name.localeCompare(b.item.name,"pt-BR");
      return {page,location:regionNames[s.zone],weight:state.weight,capacity:state.capacity,bag:state.bag.filter(row=>row.item.type!=="quest")
        .map(row=>({...row,free:row.count-equippedCopies(state.equipped,row.id)})).sort(order),
        stored:Object.entries(stash).filter(([id,count])=>count>0&&itemFor(id))
          .map(([id,count])=>({id,count,name:itemFor(id).name,item:itemFor(id)})).sort(order)};
    }
    if (page==="journal") {
      const journal=s.journal(this.chapter),guide=guidedMission(s.campaign);
      const visible=this.journalHistory?journal.missions:journal.missions.filter(m=>trackableStatuses.includes(m.status));
      return {page,...journal,shortcuts:shortcuts(this.keys),social:state.social,expedition:state.expedition,tracked:guide?.id??null,
        mapped:!this.journalHistory && !!questMarkers(s,guide)?.points.length,
        guide:journeyObjective(s,guide),visible,history:this.journalHistory,letters:campaignLetters(s.campaign)};
    }
    if (page==="community") return {page,...state.community,social:state.social,bonds:state.bonds};
    if (page==="map") {
      const district=districts[s.zone];
      const workshop=s.zone===workshopZone?s.sceneHere():null;
      // The crypt map shows the chamber where the hero stands, centred like any other map.
      const here=s.zone==="crypt"?s.cryptHere():null;
      const room=here?cryptChamberRect(here.chamber):null;
      const ox=room?room.x+room.w/2:0,oy=room?room.y+room.h/2:0;
      const shift=p=>p&&{...p,x:p.x-ox,y:p.y-oy};
      const tracked=questMarkers(s),resident=residentMarker(s);
      const area=room?cryptChambers[here.chamber].name:workshop?.nome;
      const zone=area?`${regionNames[s.zone]} · ${area}`:regionNames[s.zone];
      const size=room?[room.w,room.h]:workshop?sceneSize(workshop):[...regions[s.zone].size];
      return {page,zone,zoneId:s.zone,shortcuts:shortcuts(this.keys),instruction:journeyObjective(s)?.instruction,
        painted:district?district.size:null,environment:state.environment,
        tracked:tracked&&{...tracked,points:tracked.points.map(shift)},
        resident:resident&&{...resident,point:shift(resident.point)},
        size,player:shift({x:s.player.x,y:s.player.y}),targets:state.targets.map(t=>shift({...t,name:t.name??s.interactionName(t.id)})),
        obstacles:s.collision.rects.map(shift),passages:mapPassages(s.zone,s.campaign,s.cleared,here).map(shift),
        terrain:district?{paths:district.paths,water:district.water}:null};
    }
    if (page==="shop") {
      const owned=id=>(s.campaign.bag[id]??0)+Object.values(s.campaign.stashes??{}).reduce((n,stash)=>n+(stash[id]??0),0);
      // A positive change in the main stat of the slot marks a purchase as an upgrade.
      const gain=id=>{
        const item=catalog.items[id];
        if (!item.slot) return null;
        const diff=compare(state.equipped,id,undefined,state.upgrades);
        const key=["damage","armor","block","hp","ward","stamina"].find(k=>diff[k]);
        return key?{stat:key,delta:diff[key]}:null;
      };
      return {page,shop:this.shop,coins:state.coins,notice:this.notice,
        stock:s.stock(this.shop).map(id=>({id,item:catalog.items[id],price:s.price(id,this.shop),owned:owned(id),
          affordable:state.coins>=s.price(id,this.shop),soldOut:!!catalog.items[id].unique && owned(id)>0,gain:gain(id)})),
        bag:state.bag,
        sell:state.bag.map(row=>({...row,free:row.count-equippedCopies(state.equipped,row.id),value:sellValue(row.item,refineLevel(state.upgrades,row.id))}))
          .filter(row=>row.free>0 && buyerAccepts(this.shop,row.item))};
    }
    return {page:null};
  }
}
