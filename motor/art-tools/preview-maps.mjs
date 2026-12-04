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
  game.dispose();
}
