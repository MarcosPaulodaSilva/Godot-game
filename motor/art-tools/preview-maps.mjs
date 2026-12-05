import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { districts } from "../game/data/districts.js";
import { createMapRuntime } from "../game/runtime.js";

const target=new URL("../../local-artifacts/novos-mapas/",import.meta.url);
await mkdir(target,{recursive:true});
const canvasFor=(width,height)=>{
  const surface=createCanvas(width,height);
  const canvas=new EventTarget();
  canvas.getContext=()=>surface.getContext("2d");
  return {canvas,surface};
};

for (const zone of ["village","city","hall","archives","crypt"]) {
  const [w,h]=districts[zone]?.size??[900,540];
  const {canvas,surface}=canvasFor(w,h);
  canvas.getBoundingClientRect=()=>({left:0,top:0,width:w,height:h});
  const game=await createMapRuntime(canvas,{
    width:w,height:h,title:false,slot:"laboratorio",loadImage:url=>loadImage(fileURLToPath(url))
  });
  const s=game.controls.session;
  if (zone==="crypt") s.beginExpedition();
  s.lab.visit(zone);
  game.advance(0);
  await writeFile(new URL(zone+".png",target),surface.encodeSync("png"));
  if (districts[zone]) {
    const ctx=surface.getContext("2d");
    ctx.save();
    ctx.translate(w/2,h/2);
    ctx.fillStyle="rgba(204,70,88,.29)";
    for (const {x,y,w:width,h:height} of s.collision.rects) ctx.fillRect(x,y,width,height);
    for (const {x,y,r} of s.collision.circles) {
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
    await writeFile(new URL(zone+"-hitboxes.png",target),surface.encodeSync("png"));
    game.advance(0);
  }
  if (zone==="village") {
    const key=code=>{
      game.controls.key(code,true);
      game.controls.key(code,false);
    };
    key("Escape");
    game.advance(0);
    // Pick "map" by name, so the preview keeps working when the pause menu gains options.
    const mapOption=game.controls.view().options?.indexOf("map")??-1;
    if (mapOption<0) throw Error("O menu de pausa não tem a opção do mapa.");
    for (let i=0;i<mapOption;i++) key("Tab");
    key("Enter");
    if (game.controls.view().zone!=="Grünwald") throw Error("O mapa não abriu pelo menu de pausa.");
    game.advance(0);
    await writeFile(new URL("village-map-menu.png",target),surface.encodeSync("png"));
    key("Escape");key("Escape");
    s.lab.visit("village","crossing");
    s.campaign.quests.inspect="done";
    s.campaign.flags.work="lanterna";
    game.advance(0);
    await writeFile(new URL("village-bridge-lantern.png",target),surface.encodeSync("png"));
    s.campaign.flags.work="abrigo";
    game.advance(0);
    await writeFile(new URL("village-bridge-shelter.png",target),surface.encodeSync("png"));
  }
  game.dispose();
}
