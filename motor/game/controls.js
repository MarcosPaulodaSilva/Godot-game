import { Session } from "./session.js";
import { Menus } from "./menus.js";
import { GameSound } from "./sound.js";
import { MenuCanvas } from "./menu-canvas.js";

// The host provides its own canvas, frame loop and camera. A menu consumes input
// before the simulation sees it, using the same commands as the Node tests.
export function createGameControls(options={}) {
  const menus=new Menus(new Session(options));
  const panel=new MenuCanvas(menus);
  if (options.title) menus.page="title";
  const held=new Set(),pressed=new Set();
  let aim;
  const sound=options.createVoice?new GameSound(options.createVoice):null;
  let padStick={x:0,y:0};
  let padButtons=[];
  const edge=(code,down)=>{
    if (down) {if (!held.has(code)) pressed.add(code);held.add(code);}
    else held.delete(code);
  };
  const any=(...keys)=>keys.some(key=>held.has(key));
  const panelKey=code=>{
    const handled=panel.key(code);
    if (handled && menus.page) {
      menus.session.player.bowCharge=null;
      pressed.clear();
    }
    return handled;
  };
  return {
    get session(){return menus.session;},
    key(code,down) {
      if (down && !held.has(code) && panelKey(code)) {held.add(code);return true;}
      edge(code,down);return false;
    },
    clear() {held.clear();pressed.clear();padButtons=[];padStick={x:0,y:0};menus.session.player.bowCharge=null;},
    gamepad(gamepad) {
      const axis=i=>Math.abs(gamepad?.axes?.[i]??0)>.2?gamepad.axes[i]:0;
      padStick={x:axis(0),y:axis(1)};
      const button=[...Array(16)].map((_,i)=>!!gamepad?.buttons?.[i]?.pressed);
      for (const [i,code] of [[0,"Space"],[1,"KeyE"],[2,"KeyQ"],[3,"KeyR"],[4,"ShiftLeft"],[5,"mouse0"],[6,"mouse2"],[8,"KeyI"],[9,"Escape"]]) {
        if ([1,8,9].includes(i) && button[i]&&!padButtons[i] && panelKey(code)) continue;
        if (![1,8,9].includes(i)) edge("pad:"+code,button[i]);
      }
      padButtons=button;
    },
    pointer({button,down,screen,world}) {
      aim=world;
      if (!down) {edge("mouse"+button,false);return false;}
      if (menus.page) return button===0 && panel.click(screen.x,screen.y);
      edge("mouse"+button,down);return false;
    },
    aimAt(point) {aim=point;},
    tick(dt) {
      const previous=menus.session.player.hp, priorSwing=menus.session.player.swing;
      menus.step(dt,{
        x:Number(any("KeyD","ArrowRight"))-Number(any("KeyA","ArrowLeft"))+padStick.x,
        y:Number(any("KeyS","ArrowDown"))-Number(any("KeyW","ArrowUp"))+padStick.y,
        run:any("ShiftLeft","ShiftRight","pad:ShiftLeft"),attack:pressed.has("mouse0")||pressed.has("pad:mouse0"),
        secondary:pressed.has("mouse2")||pressed.has("pad:mouse2"),secondaryHeld:any("mouse2","pad:mouse2"),
        dash:pressed.has("Space")||pressed.has("pad:Space"),swap:pressed.has("KeyQ")||pressed.has("pad:KeyQ"),pulse:pressed.has("KeyR")||pressed.has("pad:KeyR"),aim
      });
      const current=menus.session.player;
      const effects=[];
      if (current.swing && current.swing!==priorSwing) effects.push(current.swing.mode==="bow"?"bow":"attack");
      if (current.hp<previous) effects.push(current.guard?"guard":"hurt");
      sound?.apply(menus.session,menus.prefs,effects);
      pressed.clear();
    },
    stopAudio() {sound?.stop();},
    drawPanel(ctx,w,h) {return panel.draw(ctx,w,h);},
    view(){return menus.model();}
  };
}
