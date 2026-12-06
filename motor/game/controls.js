import { FrameClock } from "../engine/frame-clock.js";
import { Session } from "./session.js";
import { Menus } from "./menus.js";
import { GameSound } from "./sound.js";
import { MenuCanvas } from "./menu-canvas.js";

// The d-pad drinks from the belt during play: left 1, up 2, right 3.
const padActions=[[0,"Space"],[2,"KeyQ"],[3,"KeyR"],[4,"ShiftLeft"],[5,"mouse0"],[6,"mouse2"],
  [14,"Digit1"],[12,"Digit2"],[15,"Digit3"]];
const beltKeys=[["Digit1","Numpad1"],["Digit2","Numpad2"],["Digit3","Numpad3"]];
// In the inventory, X equips or uses the selected item, like E on the keyboard, and Y opens the
// item actions, like F.
const padMenu=[[0,"Enter"],[1,"Escape"],[2,"KeyE"],[3,"KeyF"],[8,"KeyI"],[9,"Escape"],[12,"FocusPrevious"],
  [13,"Tab"],[14,"ArrowUp"],[15,"ArrowDown"]];

// Menus consume input before the simulation, including in tests without a canvas.
export function createGameControls(options={}) {
  const menus=new Menus(new Session(options));
  const panel=new MenuCanvas(menus,options.itemIcons);
  const clock=new FrameClock();
  if (options.title) menus.page="title";
  const held=new Set(),pressed=new Set();
  let aim;
  const sound=options.createVoice?new GameSound(options.createVoice):null;
  let padStick={x:0,y:0};
  let padButtons=[],padNeedsNeutral=false;
  const edge=(code,down)=>{
    if (down) {if (!held.has(code)) pressed.add(code);held.add(code);}
    else held.delete(code);
  };
  const any=(...keys)=>keys.some(key=>held.has(key));
  const clearActions=()=>{
    pressed.clear();
    for (const key of ["mouse0","mouse2","pad:mouse0","pad:mouse2"]) held.delete(key);
    menus.session.player.bowCharge=null;
  };
  const panelKey=code=>{
    const wasPanel=!!menus.page;
    const handled=panel.key(code);
    if (handled && (wasPanel || menus.page)) clearActions();
    return handled;
  };
  const controls={
    get session(){return menus.session;},
    // The Canvas panel, read by the visual checks to find cells and drag targets.
    get panel(){return panel;},
    get panelOpen(){return !!menus.page;},
    get atmosphere(){return menus.prefs.atmosphere;},
    get shake(){return menus.prefs.shake;},
    key(code,down) {
      if (!down) {held.delete(code);return false;}
      if (held.has(code)) return false;
      sound?.unlock();
      if (panelKey(code)) {held.add(code);return true;}
      if (!menus.page) edge(code,true);
      return false;
    },
    clear() {
      clearActions();
      held.clear();padButtons=[];padStick={x:0,y:0};padNeedsNeutral=true;clock.reset();
      aim=undefined;
    },
    gamepad(gamepad) {
      const axis=i=>{
        const value=gamepad?.axes?.[i]??0;
        return Number.isFinite(value) && Math.abs(value)>.2?value:0;
      };
      const x=axis(0),y=axis(1);
      const buttons=Array.from({length:16},(_,i)=>!!gamepad?.buttons?.[i]?.pressed);
      if (padNeedsNeutral) {
        if (x || y || buttons.some(Boolean)) return;
        padNeedsNeutral=false;
      }
      padStick={x,y};
      const rising=i=>buttons[i]&&!padButtons[i];
      const wasPanel=!!menus.page;
      const bindings=wasPanel?padMenu:[[1,"KeyE"],[8,"KeyI"],[9,"Escape"]];
      for (const [i,code] of bindings) if (rising(i) && panelKey(code)) break;
      for (const [i,code] of padActions) {
        const key="pad:"+code;
        if (!buttons[i] || wasPanel || menus.page) held.delete(key);
        else {
          held.add(key);
          if (rising(i)) pressed.add(key);
        }
      }
      padButtons=buttons;
    },
    // over: the release happened on the game screen (letting go elsewhere cancels a drag).
    pointer({button,down,screen,world,over=true}) {
      aim=world;
      if (!down) {
        edge("mouse"+button,false);
        if (button===0 && menus.page) {
          const handled=panel.release(screen?.x,screen?.y,over && !!screen);
          if (handled) clearActions();
          return handled;
        }
        panel.cancelDrag();
        return false;
      }
      sound?.unlock();
      if (menus.page) {
        const handled=(button===0 || button===2) && !!screen && panel.press(screen.x,screen.y,button);
        if (handled) clearActions();
        return handled;
      }
      edge("mouse"+button,down);return false;
    },
    aimAt(point) {aim=point;},
    hover(screen) {return !!menus.page && !!screen && panel.move(screen.x,screen.y);},
    readLetter(id) {
      if (menus.page || !menus.openLetter(id)) return false;
      sound?.unlock();
      clearActions();
      return true;
    },
    wheel(screen,delta) {return !!menus.page && !!screen && panel.wheel(screen.x,screen.y,delta);},
    advance(elapsed) {return clock.advance(elapsed,dt=>controls.tick(dt));},
    tick(dt) {
      const previous=menus.session.player.hp, priorSwing=menus.session.player.swing;
      const wasPanel=menus.page;
      if (!menus.page) panel.cancelDrag();
      menus.step(dt,{
        x:Number(any("KeyD","ArrowRight"))-Number(any("KeyA","ArrowLeft"))+padStick.x,
        y:Number(any("KeyS","ArrowDown"))-Number(any("KeyW","ArrowUp"))+padStick.y,
        run:any("ShiftLeft","ShiftRight","pad:ShiftLeft"),attack:pressed.has("mouse0")||pressed.has("pad:mouse0"),
        secondary:pressed.has("mouse2")||pressed.has("pad:mouse2"),secondaryHeld:any("mouse2","pad:mouse2"),
        dash:pressed.has("Space")||pressed.has("pad:Space"),swap:pressed.has("KeyQ")||pressed.has("pad:KeyQ"),pulse:pressed.has("KeyR")||pressed.has("pad:KeyR"),aim,
        belt:beltKeys.findIndex(([key,pad])=>pressed.has(key)||pressed.has(pad)||pressed.has("pad:"+key))
      });
      if (wasPanel!==menus.page) clearActions();
      if (sound) {
        const current=menus.session.player;
        const effects=[];
        if (current.swing && current.swing!==priorSwing) effects.push(current.swing.mode==="bow"?"bow":"attack");
        if (current.hp<previous) effects.push(current.guard?"guard":"hurt");
        sound.apply(menus.session,menus.prefs,effects,menus.atTitle());
      }
      pressed.clear();
    },
    stopAudio() {sound?.stop();},
    autosave() {return menus.autosave();},
    drawPanel(ctx,w,h) {return panel.draw(ctx,w,h);},
    view(){return menus.model();},
    worldView(){return menus.session.worldView();}
  };
  return controls;
}
