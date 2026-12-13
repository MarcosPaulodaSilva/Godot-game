// Teclas remapeáveis (Opções > Controles). O jogo continua lendo os códigos de sempre
// (KeyW, Space, KeyE...): a tecla que o jogador escolheu é traduzida para o código da ação
// antes de chegar aos menus e à simulação. As setas, o ESC e os atalhos dos painéis não mudam.
// Referência: o remapeamento por ação do Flare (flare-engine, "Keybindings" nas Opções), que
// troca as duas ações quando a tecla nova já estava em uso.

export const bindable=[
  {id:"up",label:"Mover para cima",code:"KeyW"},
  {id:"left",label:"Mover para a esquerda",code:"KeyA"},
  {id:"down",label:"Mover para baixo",code:"KeyS"},
  {id:"right",label:"Mover para a direita",code:"KeyD"},
  {id:"run",label:"Correr",code:"ShiftLeft"},
  {id:"dodge",label:"Esquivar",code:"Space"},
  // Without a mouse the blow goes where the hero faces.
  {id:"attack",label:"Atacar sem mouse",code:"KeyJ",canonical:"key:attack"},
  {id:"secondary",label:"Ação da arma sem mouse",code:"KeyK",canonical:"key:secondary"},
  {id:"swap",label:"Trocar espada e arco",code:"KeyQ"},
  {id:"pulse",label:"Habilidade escolhida",code:"KeyR"},
  {id:"interact",label:"Falar, abrir ou recolher",code:"KeyE"},
  {id:"inventory",label:"Inventário e personagem",code:"KeyI"},
  {id:"belt1",label:"Beber do cinto 1",code:"Digit1"},
  {id:"belt2",label:"Beber do cinto 2",code:"Digit2"},
  {id:"belt3",label:"Beber do cinto 3",code:"Digit3"}
];
const byId=new Map(bindable.map(entry=>[entry.id,entry]));
const canonicalOf=entry=>entry.canonical??entry.code;
// Keys the game keeps for itself: pause, debug panel, reload and full screen.
const reserved=new Set(["Escape","F1","F5","F11","MetaLeft","MetaRight","ContextMenu","Tab","FocusPrevious"]);

export const defaultBindings=()=>Object.fromEntries(bindable.map(entry=>[entry.id,entry.code]));

export function bindableCode(code) {
  return typeof code==="string" && /^[A-Za-z][A-Za-z0-9]{1,24}$/.test(code) && !reserved.has(code) && !code.startsWith("mouse");
}

// Stored overrides: only known actions, valid keys and no key used twice.
export function validBindings(value) {
  if (!value || typeof value!=="object" || Array.isArray(value)) return false;
  const merged={...defaultBindings()};
  for (const [id,code] of Object.entries(value)) {
    if (!byId.has(id) || !bindableCode(code)) return false;
    merged[id]=code;
  }
  return new Set(Object.values(merged)).size===bindable.length;
}

const names={Space:"Espaço",ShiftLeft:"Shift",ShiftRight:"Shift direito",ControlLeft:"Ctrl",ControlRight:"Ctrl direito",
  AltLeft:"Alt",AltRight:"Alt Gr",Enter:"Enter",NumpadEnter:"Enter numérico",Backspace:"Backspace",Delete:"Delete",
  ArrowUp:"↑",ArrowDown:"↓",ArrowLeft:"←",ArrowRight:"→",CapsLock:"Caps Lock",Insert:"Insert",Home:"Home",End:"End",
  PageUp:"Page Up",PageDown:"Page Down",Minus:"−",Equal:"=",Comma:",",Period:".",Slash:"/",Semicolon:"Ç",Quote:"~",
  BracketLeft:"´",BracketRight:"[",Backslash:"]",IntlBackslash:"\\",IntlRo:"/",Backquote:"'"};
// A readable name for a key code, as printed on a Brazilian ABNT2 keyboard.
export function keyName(code) {
  if (!code) return "—";
  if (names[code]) return names[code];
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  if (/^Numpad\d$/.test(code)) return "Num "+code.slice(6);
  return code;
}

export class KeyBindings {
  constructor(overrides={}) {this.set(overrides);}
  set(overrides) {
    this.codes={...defaultBindings(),...(validBindings(overrides)?overrides:{})};
    this.actionOf=new Map(Object.entries(this.codes).map(([id,code])=>[code,id]));
  }
  // Only the keys that differ from the default are stored.
  overrides() {
    const defaults=defaultBindings();
    return Object.fromEntries(Object.entries(this.codes).filter(([id,code])=>defaults[id]!==code));
  }
  code(id) {return this.codes[id];}
  name(id) {return keyName(this.codes[id]);}
  // Gives `id` the key `code`; the action that had it takes the old key of `id`.
  bind(id,code) {
    if (!byId.has(id) || !bindableCode(code)) return false;
    const old=this.codes[id],other=this.actionOf.get(code);
    const next={...this.codes,[id]:code};
    if (other && other!==id) next[other]=old;
    const defaults=defaultBindings();
    this.set(Object.fromEntries(Object.entries(next).filter(([key,value])=>defaults[key]!==value)));
    return true;
  }
  // What the game reads for a physical key during play: the action's usual code, null for a
  // default key whose action moved elsewhere, or the key itself (arrows, ESC, numpad...).
  play(code) {
    const id=this.actionOf.get(code);
    if (id) return canonicalOf(byId.get(id));
    if (bindable.some(entry=>entry.code===code)) return null;
    return code;
  }
  // In panels the menu shortcuts stay fixed; only the inventory key closes the inventory and
  // the interaction key answers in a conversation, as they do in play.
  panel(code,page) {
    const id=this.actionOf.get(code);
    if (id==="inventory" && (page==="inventory" || page==="pause" || !page)) return "KeyI";
    if (id==="interact" && page==="dialogue") return "KeyE";
    return code;
  }
}
