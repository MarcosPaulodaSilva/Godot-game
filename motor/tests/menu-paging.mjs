import test from "node:test";
import assert from "node:assert/strict";
import { MemoryStorage } from "../engine/save.js";
import { Session } from "../game/session.js";
import { Menus } from "../game/menus.js";
import { MenuCanvas } from "../game/menu-canvas.js";

test("PageDown e PageUp percorrem o Diário com sobreposição e respeitam os limites",()=>{
  const menus=new Menus(new Session({storage:new MemoryStorage()}));
  const panel=new MenuCanvas(menus);
  menus.key("Escape");
  menus.action("journal");
  const ctx={save(){},restore(){},fillRect(){},strokeRect(){},beginPath(){},rect(){},clip(){},
    fillText(){},measureText(str){return {width:str.length*8};}};
  panel.draw(ctx,640,360);
  const offset=()=>panel.offsets.get("journal");
  assert.ok(panel.key("PageDown"));
  assert.ok(offset()>120 && offset()<221);
  assert.ok(panel.key("PageUp"));
  assert.equal(offset(),0);
  panel.key("PageUp");
  assert.equal(offset(),0);
  for(let i=0;i<100;i++) panel.key("PageDown");
  assert.equal(offset(),panel.limits.get("journal"));
});
