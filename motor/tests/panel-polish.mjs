import test from "node:test";
import assert from "node:assert/strict";
import { MemoryStorage } from "../engine/save.js";
import { Session } from "../game/session.js";
import { Menus } from "../game/menus.js";
import { MenuCanvas } from "../game/menu-canvas.js";

function openPanel(page) {
  const menus=new Menus(new Session({storage:new MemoryStorage()}));
  menus.key("Escape");
  assert.ok(menus.action(page));
  const panel=new MenuCanvas(menus);
  return function footer(width) {
    const drawn=[];
    const ctx={
      save(){},restore(){},fillRect(){},strokeRect(){},beginPath(){},rect(){},clip(){},
      measureText(str){return {width:str.length*8};},
      fillText(str,x,y){drawn.push({str,x,y,end:x+this.measureText(str).width});}
    };
    assert.ok(panel.draw(ctx,width,360));
    const {x,y,w,h}=panel.panelRect;
    const lines=drawn.filter(row=>row.y>y+h-40 && row.y<y+h && row.str.includes(" · "));
    assert.ok(lines.every(row=>row.x>=x+18 && row.end<=x+w-18));
    if (lines.length===2) assert.ok(lines[1].y-lines[0].y>=16);
    return lines.map(row=>row.str);
  };
}

test("Opções mantém a navegação e o ajuste ao reduzir e ampliar a janela",()=>{
  const footer=openPanel("settings");
  const wide=footer(960);
  assert.equal(wide.length,1);
  const small=footer(640);
  assert.equal(small.length,2);
  assert.deepEqual(small.join("   ").split(/ {3,}/),["↑ ↓ · rolar","Tab · selecionar","← → · ajustar","Enter · mudar","ESC · voltar"]);
  assert.deepEqual(footer(960),wide);
});

test("Diário conserva os comandos de rolagem e abertura junto aos atalhos de página",()=>{
  const lines=openPanel("journal")(640);
  assert.equal(lines.length,2);
  assert.match(lines.join(" "),/↑ ↓ · rolar.*Tab · escolher.*Enter · abrir.*M · Mapa.*L · jogar.*ESC · voltar/);
});
