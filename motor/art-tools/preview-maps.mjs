import { mkdir, writeFile } from "node:fs/promises";
import { districts } from "../game/data/districts.js";
import { createNodeGame } from "./node-host.mjs";
import { hurtRadius } from "../game/combat.js";

const target=new URL("../../local-artifacts/novos-mapas/",import.meta.url);
await mkdir(target,{recursive:true});

for (const zone of ["village","city","hall","archives","crypt"]) {
  const [w,h]=districts[zone]?.size??[900,540];
  const {game,surface}=await createNodeGame({width:w,height:h});
  const s=game.controls.session;
  if (zone==="crypt") s.beginExpedition();
  s.lab.visit(zone);
  // Past the fade from black that opens a new place (runtime arrival).
  for (let i=0;i<30;i++) game.advance(1/60);
  await writeFile(new URL(zone+".png",target),surface.encodeSync("png"));
  {
    const ctx=surface.getContext("2d");
    ctx.save();
    // Same transform as the world layer: the camera follows the hero and zooms 1.5.
    game.engine.camera.apply(ctx);
    ctx.fillStyle="rgba(204,70,88,.38)";
    for (const {x,y,w:width,h:height} of s.collision.rects) ctx.fillRect(x,y,width,height);
    for (const {x,y,r} of s.collision.circles) {
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    }
    ctx.strokeStyle="rgba(255,200,90,.95)";
    for (const e of s.enemies) if (e.hp>0) {ctx.beginPath();ctx.arc(e.x,e.y,hurtRadius(e),0,Math.PI*2);ctx.stroke();}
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
