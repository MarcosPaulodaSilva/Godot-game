import { FrameClock } from "../engine/frame-clock.js";
import { Session } from "./session.js";
import { Menus } from "./menus.js";
import { footstepFor, GameSound } from "./sound.js";
import { MenuCanvas } from "./menu-canvas.js";
import { combatStats } from "./progression.js";

// The d-pad drinks from the belt during play: left 1, up 2, right 3.
const padActions=[[0,"Space"],[2,"KeyQ"],[3,"KeyR"],[4,"ShiftLeft"],[5,"mouse0"],[6,"mouse2"],
  [14,"Digit1"],[12,"Digit2"],[15,"Digit3"]];
const beltKeys=[["Digit1","Numpad1"],["Digit2","Numpad2"],["Digit3","Numpad3"]];
// In the inventory, X equips or uses the selected item, like E on the keyboard, and Y opens the
// item actions, like F.
const padMenu=[[0,"Enter"],[1,"Escape"],[2,"KeyE"],[3,"KeyF"],[8,"KeyI"],[9,"Escape"],[12,"FocusPrevious"],
  [13,"Tab"],[14,"ArrowUp"],[15,"ArrowDown"]];

// A press that lands a little before the hero is free (the end of a swing, a dodge) is
// kept this long and fires as soon as it can, so quick combos are not lost.
// Cover the sword's .18 s recovery plus one simulation tick after impact.
const attackBuffer=.20, bufferTime=.16, actionBuffer=.35, stickDeadZone=.2;
const confirmKeys=new Set(["Enter","KeyE","KeyF","Space","Delete"]);
// Notices on the HUD and the sound that goes with each tone (Session.notify).
const noticeSounds={quest:"quest",coins:"coins",item:"pickup",use:"drink",warn:"uiDeny",save:"uiConfirm"};
const magicModes=new Set(["pulse","rupture"]);

// Feedback for sound: what the hero just did, what the world answered, what the panel did.
function soundEvents(cues) {
  const out=[];
  for (const c of cues) {
    if (c.type==="strike") {
      const fades=c.kind==="shadow" || c.crypt;
      out.push({sound:c.heavy?"heavyHit":"hit",x:c.x,y:c.y});
      if (c.broke && !c.killed) out.push({sound:"breakStance",x:c.x,y:c.y});
      if (c.killed) out.push({sound:fades?"vanish":"kill",x:c.x,y:c.y});
    } else if (c.type==="hurt") {out.push("hurt");if (c.heavy) out.push("heavyHit");}
    else if (c.type==="block") out.push("guard");
    else if (c.type==="fallen") out.push("heavyHit");
    else if (c.type==="parry" || c.type==="evade") out.push(c.type);
    else if (c.type==="dash") out.push("dash");
    else if (c.type==="winded") out.push("uiDeny");
    else if (c.type==="telegraph") out.push({sound:c.technique==="rune"?"runeMark":"telegraph",x:c.x,y:c.y});
    else if (c.type==="cryptImpact" && c.shape!=="sweep")
      out.push({sound:c.shape==="rune"?"spell":c.shape==="circle"?"stoneWave":"dash",x:c.x,y:c.y});
    else if (c.type==="shot") out.push({sound:c.projectile==="orb"?"orb":"shot",x:c.x,y:c.y});
    else if (c.type==="treasure") out.push("treasure");
    else if (c.type==="rest") out.push("quest");
    else if (c.type==="levelUp") out.push("levelUp");
  }
  return out;
}

// In the browser the title screen opens the scene editor (motor/editor) in the same window.
function openEditorPage() {
  const place=globalThis.location;
  if (typeof place?.assign!=="function") return false;
  place.assign(new URL("../editor/",import.meta.url).href);
  return true;
}

// Menus consume input before the simulation, including in tests without a canvas.
export function createGameControls(options={}) {
  const menus=new Menus(new Session(options));
  const panel=new MenuCanvas(menus,options.itemIcons);
  const clock=new FrameClock();
  // A host that plays the opening film (tools/jogar) asks for it; Opções can turn it off.
  if (options.title) menus.page=options.prologue && menus.prefs.prologue?"prologue":"title";
  menus.openEditor=options.openEditor===undefined?(typeof globalThis.location?.assign==="function"?openEditorPage:null):options.openEditor;
  const held=new Set(),pressed=new Set();
  let aim;
  // A blow from the keyboard (keybindings.js "attack") goes where the hero faces until the mouse moves again.
  let keyAim=false;
  // The last hands on the game: the HUD prints gamepad buttons after a gamepad press.
  let device="keyboard";
  const sound=options.createVoice?new GameSound(options.createVoice):null;
  let padStick={x:0,y:0};
  let padButtons=[],padNeedsNeutral=false;
  // Attack and dodge presses waiting for the hero to be free (see bufferTime).
  const buffered={attack:0,offhand:0,dash:0,swap:0,pulse:0};
  // Panel sounds waiting for the next frame, and world cues waiting for the runtime's effects.
  let uiSounds=[],cues=[];
  const heardNotices=new WeakSet();
  let priorWard=0,lastLevel=null,lastCampaign=null,lastFrame=0;
  const edge=(code,down)=>{
    if (down) {if (!held.has(code)) pressed.add(code);held.add(code);}
    else held.delete(code);
  };
  const any=(...keys)=>keys.some(key=>held.has(key));
  const moveX=()=>Number(any("KeyD","ArrowRight"))-Number(any("KeyA","ArrowLeft"))+padStick.x;
  const moveY=()=>Number(any("KeyS","ArrowDown"))-Number(any("KeyW","ArrowUp"))+padStick.y;
  // Um toque pode começar e terminar entre dois passos de simulação.
  let dashDirection=null;
  const rememberDash=()=>{dashDirection={x:moveX(),y:moveY()};};
  const clearActions=()=>{
    dashDirection=null;
    pressed.clear();
    buffered.attack=buffered.offhand=buffered.dash=buffered.swap=buffered.pulse=0;
    for (const key of ["mouse0","mouse2","pad:mouse0","pad:mouse2","key:attack","key:secondary"]) held.delete(key);
    menus.session.player.bowCharge=null;
  };
  const panelSound=(before,handled,kind)=>{
    if (!sound || !handled) return;
    const after=menus.page;
    if (!before && after) uiSounds.push("uiOpen");
    else if (before && !after) uiSounds.push("uiClose");
    else if (before!==after || kind==="confirm") uiSounds.push("uiConfirm");
    else uiSounds.push("uiMove");
  };
  const panelKey=code=>{
    const wasPanel=!!menus.page,before=menus.page;
    const handled=panel.key(code);
    panelSound(before,handled,confirmKeys.has(code)?"confirm":"move");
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
    // Opções: clarões (bodies and the red edge) and damage numbers, read by the impact effects.
    get flashes(){return menus.prefs.flashes;},
    get numbers(){return menus.prefs.numbers;},
    // The runtime hands over full screen when the host has it: {active, toggle()}.
    set fullscreen(host){menus.fullscreen=host;},
    // Physical key codes are read through the player's bindings (Opções > Teclas): `play` is the
    // code the game knows for that key, the same one used by the menus and the simulation.
    key(code,down,shift=false) {
      const play=menus.keys.play(code),id=play??"unbound:"+code;
      if (!down) {held.delete(id);return false;}
      if (held.has(id)) return false;
      sound?.unlock();
      device="keyboard";
      const forPanel=menus.page && shift && code==="Tab"?"FocusPrevious":
        menus.page?menus.keys.panel(code,menus.page):play;
      if (forPanel && panelKey(forPanel)) {held.add(id);return true;}
      if (!menus.page && play) {
        edge(play,true);
        if (play==="Space") rememberDash();
        if (play==="key:attack" || play==="key:secondary") keyAim=true;
      }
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
        return Number.isFinite(value)?value:0;
      };
      // A round dead zone on the stick's length, not one per axis: a push a little off the
      // horizontal keeps its angle instead of snapping to the axis ("Doing thumbstick dead zones right").
      const rawX=axis(0),rawY=axis(1),tilted=Math.hypot(rawX,rawY)>stickDeadZone;
      const x=tilted?rawX:0,y=tilted?rawY:0;
      const buttons=Array.from({length:16},(_,i)=>!!gamepad?.buttons?.[i]?.pressed);
      if (padNeedsNeutral) {
        if (x || y || buttons.some(Boolean)) return;
        padNeedsNeutral=false;
      }
      const startedMoving=tilted && !padStick.x && !padStick.y;
      padStick={x,y};
      const rising=i=>buttons[i]&&!padButtons[i];
      // Switch aim when the stick leaves neutral or a pad action starts. A held stick
      // still moves the hero without taking aim away from a more recent mouse input.
      if (!menus.page && (startedMoving || padActions.some(([i])=>rising(i)))) keyAim=true;
      if (x || y || buttons.some((on,i)=>on && !padButtons[i])) device="pad";
      const wasPanel=!!menus.page;
      const bindings=wasPanel?padMenu:[[1,"KeyE"],[8,"KeyI"],[9,"Escape"]];
      for (const [i,code] of bindings) if (rising(i) && panelKey(code)) break;
      for (const [i,code] of padActions) {
        const key="pad:"+code;
        if (!buttons[i] || wasPanel || menus.page) held.delete(key);
        else {
          held.add(key);
          if (rising(i)) {
            pressed.add(key);
            if (code==="Space") rememberDash();
          }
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
          const before=menus.page;
          const handled=panel.release(screen?.x,screen?.y,over && !!screen);
          if (before!==menus.page) panelSound(before,handled,"confirm");
          if (handled) clearActions();
          return handled;
        }
        panel.cancelDrag();
        return false;
      }
      sound?.unlock();
      keyAim=false;device="keyboard";
      if (menus.page) {
        const before=menus.page;
        const handled=(button===0 || button===2) && !!screen && panel.press(screen.x,screen.y,button);
        panelSound(before,handled,"confirm");
        if (handled) clearActions();
        return handled;
      }
      edge("mouse"+button,down);return false;
    },
    // moved: the pointer really moved (the runtime also re-aims every frame at a still cursor).
    aimAt(point,moved=false) {aim=point;if (moved) keyAim=false;},
    hover(screen) {return !!menus.page && !!screen && panel.move(screen.x,screen.y);},
    readLetter(id) {
      if (menus.page || !menus.openLetter(id)) return false;
      sound?.unlock();
      if (sound) uiSounds.push("uiOpen");
      clearActions();
      return true;
    },
    wheel(screen,delta) {return !!menus.page && !!screen && panel.wheel(screen.x,screen.y,delta);},
    advance(elapsed) {return clock.advance(elapsed,dt=>controls.tick(dt));},
    tick(dt) {
      const previous=menus.session.player.hp, priorSwing=menus.session.player.swing;
      const wasPanel=menus.page;
      if (!menus.page) panel.cancelDrag();
      if (pressed.has("mouse0")||pressed.has("pad:mouse0")||pressed.has("key:attack")) {
        buffered.attack=attackBuffer;
        buffered.offhand=0;
      }
      const secondary=pressed.has("mouse2")||pressed.has("pad:mouse2")||pressed.has("key:secondary");
      if (secondary && combatStats(menus.session).secondaryAction==="offhand") {
        buffered.offhand=bufferTime;
        buffered.attack=0;
      }
      if (pressed.has("Space")||pressed.has("pad:Space")) buffered.dash=bufferTime;
      // Weapon swap and the skill wait for the hero like the attack does, instead of being lost mid-swing.
      if (pressed.has("KeyQ")||pressed.has("pad:KeyQ")) buffered.swap=actionBuffer;
      if (pressed.has("KeyR")||pressed.has("pad:KeyR")) buffered.pulse=actionBuffer;
      const priorDodge=menus.session.player.dodge,priorWeapon=menus.session.player.weapon,priorCooldown=menus.session.player.skillCooldown??0;
      menus.step(dt,{
        x:moveX(),y:moveY(),dashDirection,
        run:any("ShiftLeft","ShiftRight","pad:ShiftLeft"),attack:buffered.attack>0,
        secondary,offhand:buffered.offhand>0,
        secondaryHeld:any("mouse2","pad:mouse2","key:secondary"),
        dash:buffered.dash>0,swap:buffered.swap>0,pulse:buffered.pulse>0,aim:keyAim?undefined:aim,
        belt:beltKeys.findIndex(([key,pad])=>pressed.has(key)||pressed.has(pad)||pressed.has("pad:"+key))
      });
      const s=menus.session,current=s.player;
      const swung=!!current.swing && current.swing!==priorSwing;
      buffered.attack=swung?0:Math.max(0,buffered.attack-dt);
      buffered.offhand=swung || current.weapon!==priorWeapon?0:Math.max(0,buffered.offhand-dt);
      buffered.dash=current.dodge>priorDodge?0:Math.max(0,buffered.dash-dt);
      if (!buffered.dash) dashDirection=null;
      buffered.swap=current.weapon!==priorWeapon?0:Math.max(0,buffered.swap-dt);
      buffered.pulse=(current.skillCooldown??0)>priorCooldown?0:Math.max(0,buffered.pulse-dt);
      if (wasPanel!==menus.page) clearActions();
      const fresh=s.drainFeedback?.()??[];
      // Experience only grows in play; a loaded journey (a new campaign object) stays quiet.
      if (lastCampaign===s.campaign && s.level>lastLevel) fresh.push({type:"levelUp",x:current.x,y:current.y,level:s.level});
      lastCampaign=s.campaign;lastLevel=s.level;
      cues.push(...fresh);
      if (cues.length>64) cues.splice(0,cues.length-64);
      if (sound) {
        const effects=[...uiSounds];
        uiSounds=[];
        if (swung) effects.push(current.swing.mode==="bow"?"bow":magicModes.has(current.swing.mode)?"spell":"attack");
        if (current.skillWard>0 && !(priorWard>0)) effects.push("spell");
        // A hit not announced by a cue (a fixture that changes the hero's life directly).
        if (current.hp<previous && !fresh.some(c=>c.type==="hurt" || c.type==="block")) effects.push(current.guard?"guard":"hurt");
        effects.push(...soundEvents(fresh));
        for (const notice of s.notices??[]) if (!heardNotices.has(notice)) {
          heardNotices.add(notice);
          if (noticeSounds[notice.tone]) effects.push(noticeSounds[notice.tone]);
        }
        // Footfalls on the first and third frames of the walk and run cycles.
        const walking=current.animation==="walk" || current.animation==="run";
        if (walking && current.frame!==lastFrame && (current.frame===1 || current.frame===3))
          effects.push(footstepFor(s));
        lastFrame=walking?current.frame:0;
        sound.apply(s,menus.prefs,effects,menus.atTitle(),{dt,paused:!!menus.page && !menus.atTitle()});
      }
      priorWard=current.skillWard??0;
      pressed.clear();
    },
    // World cues since the last call (hits, parries, dashes, level ups), for impact effects.
    drainFeedback() {return cues.splice(0);},
    stopAudio() {sound?.stop();},
    disposeAudio() {sound?.stop({dispose:true});},
    autosave() {return menus.autosave();},
    drawPanel(ctx,w,h) {return panel.draw(ctx,w,h);},
    view(){return menus.model();},
    // The HUD prints the keys the player chose (interaction, skill and belt). With a panel
    // open the world is a backdrop: its prompts and objective arrow stay hidden.
    worldView(){
      const view=menus.session.worldView(),keys=menus.keys;
      view.keys=device==="pad"?{interact:"B",pulse:"Y",belt:["◀","▲","▶"]}:
        {interact:keys.name("interact"),pulse:keys.name("pulse"),belt:[keys.name("belt1"),keys.name("belt2"),keys.name("belt3")]};
      view.panel=!!menus.page;
      return view;
    }
  };
  return controls;
}
