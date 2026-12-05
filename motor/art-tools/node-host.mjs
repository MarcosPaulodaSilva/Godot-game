// Host do jogo em Node para ferramentas, medições e capturas: um Canvas real de
// @napi-rs/canvas no lugar do elemento da página, imagens lidas do disco e telas
// auxiliares para o cache de superfícies, como o navegador faz com OffscreenCanvas.
import { fileURLToPath } from "node:url";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { createMapRuntime } from "../game/runtime.js";

/**
 * Cria o jogo completo (mundo, HUD e painéis) num Canvas de width x height pontos
 * lógicos com `pixelRatio` pixels reais por ponto. Por padrão usa o slot "laboratorio",
 * sem título e sem eventos de janela. `cache: false` desenha sem o cache de superfícies.
 * Devolve {game, session, surface, png()}.
 */
export async function createNodeGame({width=960,height=540,pixelRatio=1,cache=true,...options}={}) {
  const surface=createCanvas(Math.round(width*pixelRatio),Math.round(height*pixelRatio));
  const canvas=new EventTarget();
  canvas.getContext=()=>surface.getContext("2d");
  canvas.getBoundingClientRect=()=>({left:0,top:0,width,height});
  const game=await createMapRuntime(canvas,{
    width,height,pixelRatio,title:false,slot:"laboratorio",inputTarget:null,
    loadImage:url=>loadImage(fileURLToPath(url)),
    createSurface:cache?(w,h)=>createCanvas(w,h):null,
    ...options
  });
  return {game,session:game.controls.session,surface,png:()=>surface.encodeSync("png")};
}
