// Desenho dos cenários do editor (scenes.js): o chão em células e os objetos da paleta.
// O jogo (map-art.js) e o editor (motor/editor) usam as mesmas funções, então o que se vê
// no editor é o que aparece na partida.
import { drawUrn } from "./interior-detail.js";
import { groundTexture, groundTypes, scenePieces } from "./data/scene-pieces.js";
import { groundGrid, pieceById, sceneSize } from "./scenes.js";

const assets=new URL("../assets/",import.meta.url);
export const pieceUrl=id=>new URL(`new-world/prop/${id}.png`,assets);
export const groundUrl=id=>new URL(`cenario/chao/${id}.png`,assets);

/** Carrega texturas de chão e sprites da paleta; devolve um Map "ground/<id>" / "prop/<id>" → imagem. */
export async function loadSceneArt(loadImage) {
  const entries=[...groundTypes.map(t=>["ground/"+t.id,groundUrl(t.id)]),...scenePieces.map(p=>["prop/"+p.id,pieceUrl(p.id)])];
  return new Map(await Promise.all(entries.map(async ([key,url])=>[key,await loadImage(url)])));
}

// Ordem de pintura: o que vem depois cobre a borda do que veio antes.
const layerOrder=new Map(["agua","areia","terra","mata","grama","campina","calcada","lajes","assoalho","cripta-terra","cripta-umida","cripta","musgo","tapete","tapete-verde"].map((id,i)=>[id,i]));
const chunk=128;
const builtFloors=new Set(["calcada","lajes","assoalho","cripta","cripta-umida","cripta-terra","tapete","tapete-verde","musgo"]);
// Pseudo-random 0..1 per cell, the same in every frame and on every machine.
const hash=(a,b)=>{
  let n=Math.imul(a*374761393+b*668265263,1274126177)>>>0;
  n=Math.imul(n^(n>>>13),1103515245)>>>0;
  return (n>>>8)/16777216;
};
const revisions=new WeakMap();
let serial=0;
const revision=scene=>{
  if (!revisions.has(scene)) revisions.set(scene,++serial);
  return revisions.get(scene);
};

function paintChunk(ctx,scene,images,x0,y0) {
  const grid=groundGrid(scene),{cell}=grid,tile=groundTexture.units;
  const c0=Math.floor((x0-grid.left)/cell)-1,r0=Math.floor((y0-grid.top)/cell)-1,span=chunk/cell+2;
  const layers=new Map();
  for (let r=r0;r<r0+span;r++) for (let c=c0;c<c0+span;c++) {
    if (c<0 || r<0 || c>=grid.cols || r>=grid.rows) continue;
    const type=grid.at(c,r);
    if (!type) continue;
    if (!layers.has(type)) layers.set(type,[]);
    layers.get(type).push([c,r]);
  }
  const sorted=[...layers.entries()].sort((a,b)=>(layerOrder.get(a[0])??99)-(layerOrder.get(b[0])??99));
  for (const [type,cells] of sorted) {
    const image=images.get("ground/"+type);
    if (!image) continue;
    // Natural ground grows past each cell as a round blob of varying size: neighbours of the
    // same kind merge into one patch and the border against another ground reads as an uneven,
    // organic line. Built floors (paving, slabs, planks) keep straight edges.
    const built=builtFloors.has(type);
    ctx.save();
    ctx.beginPath();
    for (const [c,r] of cells) {
      const x=grid.left+c*cell,y=grid.top+r*cell;
      if (built) {ctx.rect(x-.5,y-.5,cell+1,cell+1);continue;}
      const h=hash(c,r),radius=cell*(.62+.22*h);
      const cx=x+cell/2+(hash(r,c)-.5)*3,cy=y+cell/2+(h-.5)*3;
      ctx.moveTo(cx+radius,cy);ctx.ellipse(cx,cy,radius,radius*.92,0,0,Math.PI*2);
      ctx.rect(x,y,cell,cell);
    }
    ctx.clip("nonzero");
    const tx0=Math.floor((x0-cell)/tile)*tile,ty0=Math.floor((y0-cell)/tile)*tile;
    for (let ty=ty0;ty<y0+chunk+cell;ty+=tile) for (let tx=tx0;tx<x0+chunk+cell;tx+=tile)
      ctx.drawImage(image,tx,ty,tile,tile);
    ctx.restore();
  }
}

/**
 * Desenha o chão do cenário em blocos de 128 unidades. Com `surfaces` (engine/surface-cache.js),
 * cada bloco é pintado uma vez e copiado nos quadros seguintes.
 * `view` = {x, y, w, h}: área visível em unidades do mundo (omitida = tudo).
 */
export function drawSceneGround(ctx,scene,images,{surfaces=null,scale=1,view=null}={}) {
  if (!scene?.chao?.linhas?.length) return;
  const [w,h]=sceneSize(scene);
  const left=-w/2,top=-h/2,key=`cena:${scene.id}:${revision(scene)}`;
  for (let y=top;y<h/2;y+=chunk) for (let x=left;x<w/2;x+=chunk) {
    if (view && (x+chunk<view.x || x>view.x+view.w || y+chunk<view.y || y>view.y+view.h)) continue;
    const paint=g=>paintChunk(g,scene,images,x,y);
    if (surfaces) surfaces.draw(ctx,`${key}:${x}:${y}`,x,y,chunk,chunk,g=>{g.translate(-x,-y);paint(g);},scale);
    else {
      ctx.save();ctx.beginPath();ctx.rect(x,y,chunk,chunk);ctx.clip();paint(ctx);ctx.restore();
    }
  }
}

/** Objetos do cenário como adereços do desenho: {sprite, key, x, y, w, mirror, scene:true}. */
export function sceneProps(scene) {
  if (!scene) return [];
  return scene.objetos.map(o=>{
    const piece=pieceById.get(o.peca);
    return {sprite:o.peca,key:"prop/"+o.peca,x:o.x,y:o.y,w:piece.w*(o.escala??1),mirror:!!o.espelhar,
      depth:piece.base[1]?undefined:0,scene:true};
  });
}

/** Desenha um objeto: sombra no pé e o sprite com a base em (x, y). */
export function drawSceneObject(ctx,image,{x,y,w,mirror=false,depth,sprite},{shadow=true,surfaces}={}) {
  if (!image) return;
  const h=w*image.height/image.width;
  if (shadow && depth!==0) {
    ctx.fillStyle="rgba(20,24,18,.28)";
    ctx.beginPath();ctx.ellipse(x,y-1,w*.42,Math.min(9,Math.max(2.5,h/9)),0,0,Math.PI*2);ctx.fill();
  }
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  if (mirror) ctx.scale(-1,1);
  if (sprite==="urn") drawUrn(ctx,w,surfaces);
  else ctx.drawImage(image,-w/2,-h,w,h);
  ctx.restore();
}
