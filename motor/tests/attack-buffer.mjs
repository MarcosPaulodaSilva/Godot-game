import test from "node:test";
import assert from "node:assert/strict";
import {createGameControls} from "../game/controls.js";

test("toque no impacto da espada encadeia só mais um ataque",()=>{
  const c=createGameControls({}),p=c.session.player;
  const tap=()=>{c.key("KeyJ",true);c.key("KeyJ",false);};
  tap();
  for(let i=0;i<20 && !p.swing?.struck;i++) c.tick(1/60);
  assert.ok(p.swing?.struck);
  let prior=p.swing,count=0;
  tap();
  for(let i=0;i<60;i++) {
    c.tick(1/60);
    if(p.swing && p.swing!==prior) count++;
    prior=p.swing;
  }
  assert.equal(count,1);
});
