// Cenários montados no editor (motor/editor): chão pintado em células, objetos da paleta,
// criaturas e itens. Um cenário com base "village", "city", "hall" ou "archives" é uma
// camada por cima de Grünwald, Vadronia, do Salão ou do Arquivo e vale na jornada normal. Um cenário com base
// "vazio" é um lugar novo, jogado na Oficina (Laboratório ou botão Testar do editor).
//
// Formato (versão 1), em JSON:
//   {formato:1, id, nome, base:"village"|"city"|"vazio", tamanho:[w,h] (só no vazio),
//    chegada:[x,y] (só no vazio), chao:{tipos:["grama",…], linhas:["..00..", …]},
//    objetos:[{peca,x,y,escala?,espelhar?,solido?}], criaturas:[{tipo,x,y}], itens:[{item,qtd,x,y}],
//    moradores:[{figura,x,y,fala?,espelhar?}] (opcional; desde a 0.10.89)}
// Coordenadas em unidades do mundo, com (0,0) no centro do mapa; x,y de um objeto é o pé.
// Em chao.linhas, cada caractere é o índice (0-9, a-z) do tipo em chao.tipos; "." é vazio.
// A camada separada de chão, objetos e colisão segue o formato de mapas do Tiled
// (https://doc.mapeditor.org/en/stable/reference/json-map-format/).
import { groundTexture, groundTypes, sceneCreatures, sceneFolk, scenePieces } from "./data/scene-pieces.js";
import { catalog, droppable } from "./equipment.js";
import { paintingSizes, districtScale, outdoorPassages } from "./data/districts.js";
import { ambushSpawns, buildCollision, crossingSite, cryptChamberOf, cryptChamberRect, cryptDoors, cryptEnemies, guestResidents, regions } from "./regions.js";
import { cryptChambers } from "./data/crypt-chambers.js";
import { nightSpawns } from "./night-watch.js";
import villageScene from "./data/cenarios/village.json" with {type:"json"};
import citySceneData from "./data/cenarios/city.json" with {type:"json"};
import sampleScene from "./data/cenarios/clareira.json" with {type:"json"};
import hallScene from "./data/cenarios/hall.json" with {type:"json"};
import archivesScene from "./data/cenarios/archives.json" with {type:"json"};
import cryptScene from "./data/cenarios/crypt.json" with {type:"json"};

export const sceneFormat=1;
export const workshopZone="oficina";
export const sceneBases=["village","city","hall","archives","crypt","vazio"];
// Regiões do jogo que aceitam uma camada do editor. Na cripta, a camada vale para as três
// plantas sorteadas: os pontos protegidos e a conferência de caminhos cobrem todas.
export const layeredZones=["village","city","hall","archives","crypt"];
const cryptVariants=[0,1,2];
export const pieceById=new Map(scenePieces.map(p=>[p.id,p]));
export const groundById=new Map(groundTypes.map(t=>[t.id,t]));
export const creatureById=new Map(sceneCreatures.map(c=>[c.id,c]));
export const sceneItems=Object.values(catalog.items).filter(droppable).map(item=>({id:item.id,nome:item.name}));
const itemIds=new Set(sceneItems.map(i=>i.id));
const glyphs="0123456789abcdefghijklmnopqrstuvwxyz";
const limits={objetos:600,criaturas:24,itens:24,moradores:24,lado:4000};
const folkById=new Set(sceneFolk.map(f=>f.id));
// Chaves de armazenamento: o jogo e o editor leem e gravam os mesmos nomes.
export const sceneKey=id=>"cenario-"+id;
export const sceneIndexKey="cenarios-indice";
// Cenários que vêm com o jogo; os do jogador, gravados no armazenamento, têm precedência.
export const builtInScenes={village:villageScene,city:citySceneData,hall:hallScene,archives:archivesScene,crypt:cryptScene,clareira:sampleScene};

export function baseSize(base,size) {
  if (base==="vazio") return size;
  if (!paintingSizes[base]) return [...regions[base].size];
  const [w,h]=paintingSizes[base],k=districtScale[base];
  return [Math.round(w*k),Math.round(h*k)];
}

const finite=(...n)=>n.every(Number.isFinite);
const round=n=>Math.round(n*10)/10;

/** Valida e devolve uma cópia limpa; lança erro com mensagem em português se algo não serve. */
export function normalizeScene(raw) {
  if (!raw || typeof raw!=="object" || Array.isArray(raw)) throw new Error("Cenário inválido");
  if (raw.formato!==sceneFormat) throw new Error("Formato de cenário desconhecido");
  const id=String(raw.id??"");
  if (!/^[a-z0-9-]{1,40}$/.test(id)) throw new Error("Nome de arquivo do cenário inválido");
  if (!sceneBases.includes(raw.base)) throw new Error("Base do cenário inválida");
  if (raw.base!=="vazio" && id!==raw.base) throw new Error("A camada de uma região do jogo precisa ter o id da região");
  let size;
  if (raw.base==="vazio") {
    const [w,h]=raw.tamanho??[];
    if (!finite(w,h) || w<160 || h<160 || w>limits.lado || h>limits.lado) throw new Error("Tamanho do cenário inválido");
    size=[Math.round(w),Math.round(h)];
  }
  const [w,h]=baseSize(raw.base,size);
  const inside=(x,y)=>finite(x,y) && Math.abs(x)<=w/2 && Math.abs(y)<=h/2;
  const scene={formato:sceneFormat,id,nome:String(raw.nome??id).slice(0,60),base:raw.base};
  if (size) scene.tamanho=size;
  if (raw.base==="vazio") {
    const [x,y]=raw.chegada??[0,0];
    if (!inside(x,y)) throw new Error("Chegada fora do cenário");
    scene.chegada=[round(x),round(y)];
  }
  const cols=Math.ceil(w/groundTexture.cell),rows=Math.ceil(h/groundTexture.cell);
  const tipos=raw.chao?.tipos??[],linhas=raw.chao?.linhas??[];
  if (!Array.isArray(tipos) || tipos.length>glyphs.length || tipos.some(t=>!groundById.has(t)) ||
      !Array.isArray(linhas) || linhas.length>rows || linhas.some(l=>typeof l!=="string" || l.length>cols))
    throw new Error("Chão do cenário inválido");
  for (const line of linhas) for (const c of line)
    if (c!=="." && !(glyphs.indexOf(c)>=0 && glyphs.indexOf(c)<tipos.length)) throw new Error("Chão do cenário inválido");
  scene.chao={tipos:[...tipos],linhas:linhas.map(l=>l.replace(/\.+$/,""))};
  while (scene.chao.linhas.length && !scene.chao.linhas.at(-1)) scene.chao.linhas.pop();
  const list=(name,max)=>{
    const value=raw[name]??[];
    if (!Array.isArray(value) || value.length>max) throw new Error(`Lista de ${name} inválida`);
    return value;
  };
  scene.objetos=list("objetos",limits.objetos).map(o=>{
    if (!pieceById.has(o?.peca) || !inside(o.x,o.y)) throw new Error("Objeto inválido: "+(o?.peca??"?"));
    const out={peca:o.peca,x:round(o.x),y:round(o.y)};
    if (o.escala!==undefined && o.escala!==1) {
      if (!finite(o.escala) || o.escala<.25 || o.escala>4) throw new Error("Escala inválida");
      out.escala=round(o.escala*10)/10;
    }
    if (o.espelhar) out.espelhar=true;
    if (o.solido===false) out.solido=false;
    // Passage: walking up to the object and pressing E leads to another scene ("voltar" = back).
    if (o.destino!==undefined) {
      if (o.destino!=="voltar" && !/^[a-z0-9-]{1,40}$/.test(String(o.destino))) throw new Error("Destino de passagem inválido");
      out.destino=o.destino;
    }
    return out;
  });
  scene.criaturas=list("criaturas",limits.criaturas).map(c=>{
    if (!creatureById.has(c?.tipo) || !inside(c.x,c.y)) throw new Error("Criatura inválida");
    return {tipo:c.tipo,x:round(c.x),y:round(c.y)};
  });
  scene.itens=list("itens",limits.itens).map(i=>{
    const qtd=i?.qtd??1;
    if (!itemIds.has(i?.item) || !inside(i.x,i.y) || !Number.isSafeInteger(qtd) || qtd<1 || qtd>99) throw new Error("Item inválido");
    return {item:i.item,qtd,x:round(i.x),y:round(i.y)};
  });
  scene.moradores=list("moradores",limits.moradores).map(m=>{
    if (!folkById.has(m?.figura) || !inside(m.x,m.y)) throw new Error("Morador inválido");
    const out={figura:m.figura,x:round(m.x),y:round(m.y)};
    const fala=typeof m.fala==="string"?m.fala.replace(/\s+/g," ").trim().slice(0,140):"";
    if (fala) out.fala=fala;
    if (m.espelhar) out.espelhar=true;
    return out;
  });
  return scene;
}

export const sceneSize=scene=>baseSize(scene.base,scene.tamanho);

/** Tipo de chão por célula: devolve uma função (col,row) → id ou null, e as dimensões da grade. */
export function groundGrid(scene) {
  const [w,h]=sceneSize(scene),cell=groundTexture.cell;
  const {tipos,linhas}=scene.chao;
  return {cols:Math.ceil(w/cell),rows:Math.ceil(h/cell),cell,left:-w/2,top:-h/2,
    at:(col,row)=>{
      const c=linhas[row]?.[col];
      return c && c!=="." ? tipos[glyphs.indexOf(c)] ?? null : null;
    }};
}

/** Grava a grade de volta no formato compacto (usado pelo editor). */
export function encodeGround(cells,cols,rows) {
  const tipos=[...new Set(cells.filter(Boolean))].slice(0,glyphs.length);
  const linhas=[];
  for (let r=0;r<rows;r++) {
    let line="";
    for (let c=0;c<cols;c++) {
      const t=cells[r*cols+c],i=t?tipos.indexOf(t):-1;
      line+=i<0?".":glyphs[i];
    }
    linhas.push(line.replace(/\.+$/,""));
  }
  while (linhas.length && !linhas.at(-1)) linhas.pop();
  return {tipos,linhas};
}

/** Retângulo [x,y,w,h] que a base de um objeto ocupa, ou null se ele não bloqueia. */
export function objectFootprint(o) {
  const piece=pieceById.get(o.peca);
  if (!piece || o.solido===false) return null;
  const k=o.escala??1,[frac,depth]=piece.base;
  if (!frac || !depth) return null;
  const w=piece.w*k*frac,d=depth*k;
  return [o.x-w/2,o.y-d,w,d];
}

const blocksPoint=([x,y,w,h],[px,py],margin)=>px>x-margin && px<x+w+margin && py>y-margin && py<y+h+margin;

/**
 * Retângulos que bloqueiam o corpo: bases dos objetos sólidos e faixas de água.
 * `keep` lista pontos que nunca podem ficar presos (chegadas, postos dos moradores,
 * pontos de interação); um retângulo que cobre um deles não bloqueia e vai em `skipped`.
 */
export function sceneSolids(scene,keep=[],margin=9) {
  const rects=[],skipped=[];
  for (const [i,o] of scene.objetos.entries()) {
    const rect=objectFootprint(o);
    if (!rect) continue;
    if (keep.some(p=>blocksPoint(rect,p,margin))) skipped.push(i);
    else rects.push(rect);
  }
  const grid=groundGrid(scene);
  for (let row=0;row<grid.rows;row++) {
    let start=-1;
    for (let col=0;col<=grid.cols;col++) {
      const wet=col<grid.cols && groundById.get(grid.at(col,row))?.blocks;
      if (wet && start<0) start=col;
      if (!wet && start>=0) {
        const rect=[grid.left+start*grid.cell,grid.top+row*grid.cell,(col-start)*grid.cell,grid.cell];
        if (!keep.some(p=>blocksPoint(rect,p,margin))) rects.push(rect);
        start=-1;
      }
    }
  }
  return {rects,skipped};
}

/** Lê um cenário salvo; devolve null (sem lançar) se o texto estiver ausente ou estragado. */
export function readScene(text) {
  if (!text) return null;
  try {return normalizeScene(JSON.parse(text));} catch {return null;}
}

/**
 * Os cenários que uma partida usa. Para Grünwald e Vadronia vale a versão gravada pelo
 * jogador (cenario-village / cenario-city) ou, sem ela, a que vem com o jogo. A Oficina
 * joga o cenário marcado em cenarios-indice ("oficina"), ou a clareira de exemplo.
 */
export class SceneBook {
  constructor(storage=null,{builtIn=builtInScenes}={}) {
    this.storage=storage;
    this.builtIn=builtIn;
    this.overrides=new Map();
    this.layers=new Map();
    this.workshop=null;
  }
  storedText(id) {
    try {return this.storage?.getItem(sceneKey(id))??null;} catch {return null;}
  }
  stored(id) {return readScene(this.storedText(id));}
  // O editor usa scene() para obter cópias editáveis. No jogo, vários leitores
  // consultam a mesma camada por quadro. Só guarde a última de cada região.
  layer(zone,id) {
    if (this.overrides.has(id)) return this.overrides.get(id);
    const text=this.storedText(id),raw=this.builtIn[id];
    const prior=this.layers.get(zone);
    if (prior && prior.id===id && prior.text===text && prior.raw===raw) return prior.scene;
    const scene=readScene(text)??(raw?normalizeScene(raw):null);
    this.layers.set(zone,{id,text,raw,scene});
    return scene;
  }
  scene(id) {
    if (this.overrides.has(id)) return this.overrides.get(id);
    const stored=this.stored(id);
    if (stored) return stored;
    const builtIn=this.builtIn[id];
    return builtIn?normalizeScene(builtIn):null;
  }
  workshopId() {
    if (this.workshop) return this.workshop;
    try {
      const index=JSON.parse(this.storage?.getItem(sceneIndexKey)??"null");
      if (typeof index?.oficina==="string") return index.oficina;
    } catch {/* índice estragado: usa o exemplo */}
    return "clareira";
  }
  /** Cenário em uso numa região do jogo (null se não houver). `current`: o cenário novo em que o herói entrou por uma passagem. */
  forZone(zone,current=null) {
    if (layeredZones.includes(zone)) return this.layer(zone,zone);
    if (zone!==workshopZone) return null;
    const scene=(current && this.layer(zone,current)) || this.layer(zone,this.workshopId());
    return scene?.base==="vazio"?scene:(this.fallback??=normalizeScene(builtInScenes.clareira));
  }
  /** Usa este cenário no lugar do gravado (o botão Testar do editor). */
  use(scene) {
    const clean=normalizeScene(scene);
    this.overrides.set(clean.id,clean);
    if (clean.base==="vazio") this.workshop=clean.id;
    return clean;
  }
}

// Pontos que um objeto do cenário nunca pode prender: chegadas, passagens, pontos de
// interação, postos e paradas dos moradores (inclusive convidados) e inimigos iniciais.
function pairs(value,out=[]) {
  if (Array.isArray(value)) {
    if (value.length>=2 && Number.isFinite(value[0]) && Number.isFinite(value[1]) &&
        (value.length===2 || typeof value[2]!=="number")) out.push([value[0],value[1]]);
    else if (value.length>=4 && typeof value[0]==="string" && Number.isFinite(value[2])) out.push([value[2],value[3]]);
    else for (const v of value) pairs(v,out);
  } else if (value && typeof value==="object") for (const v of Object.values(value)) pairs(v,out);
  return out;
}
export function protectedPoints(zone) {
  const region=regions[zone];
  if (!region) return [];
  // The hall also keeps the arrival back from the Archive and the Archive door itself.
  const extra=zone==="village"?[nightSpawns,ambushSpawns]:zone==="hall"?[[238,133],[262,135],[262,150]]:
    zone==="crypt"?cryptVariants.flatMap(seed=>[
      ...cryptEnemies({seed,layoutVersion:3,encounterVersion:3}),
      // Every door of every chamber: the approach, the doorway and the arrival beyond it.
      ...cryptChambers.flatMap((c,i)=>cryptDoors(i,seed).flatMap(d=>{
        const x=(d.span[0]+d.span[1])/2;
        return [[x,d.at-d.direction*16],[x,d.at+d.direction*6],d.arrival];
      }).filter(([x,y])=>cryptChamberOf(x,y)>=0))]):[];
  const own={village:["west","portal"],city:["city","hall"]}[zone]??[];
  const passages=own.flatMap(id=>[outdoorPassages[id].arrival,outdoorPassages[id].position]);
  const points=pairs([region.spawn,region.sites,region.residents,region.enemies,guestResidents[zone]??{},passages,...extra]);
  if (zone==="village") points.push([crossingSite.x,crossingSite.y]);
  return points;
}

// Criaturas e itens de um cenário recebem ids próprios, separados dos do jogo.
export const sceneEnemyId=(scene,i)=>`cena-${scene.id}-${i}`;
export const scenePileKey=(scene,i)=>`pile:cena:${scene.id}:${i}`;
export const isScenePile=key=>typeof key==="string" && key.startsWith("pile:cena:");
export const sceneEnemies=scene=>scene.criaturas.map((c,i)=>[sceneEnemyId(scene,i),c.tipo,c.x,c.y]);

// Passagens: objetos com destino viram pontos de interação logo à frente da base.
export const doorPrefix="porta:";
export const isDoor=id=>typeof id==="string" && id.startsWith(doorPrefix);
export const sceneDoors=scene=>!scene?[]:scene.objetos.flatMap((o,i)=>o.destino?[{id:doorPrefix+i,x:o.x,y:o.y+6,destino:o.destino}]:[]);

// Caminhos: pontos importantes que o cenário deixou sem caminho a pé a partir da chegada.
// Faz duas varreduras em grade de 4 unidades (sem e com o cenário) e devolve só os pontos
// que o cenário isolou, para o editor avisar antes que um morador fique preso.
function reachable(collision,points,start,[w,h],r=6,step=4,[left,top]=[-w/2,-h/2]) {
  const cols=Math.ceil(w/step),rows=Math.ceil(h/step);
  const seen=new Uint8Array(cols*rows),queue=[];
  const cell=(x,y)=>[Math.round((x-left)/step),Math.round((y-top)/step)];
  const free=(c,r2)=>c>=0 && r2>=0 && c<cols && r2<rows && !collision.blocked(left+c*step,top+r2*step,r);
  const [sc,sr]=cell(...start);
  if (free(sc,sr)) {seen[sr*cols+sc]=1;queue.push(sc,sr);}
  for (let i=0;i<queue.length;i+=2) {
    const c=queue[i],r2=queue[i+1];
    for (const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nc=c+dc,nr=r2+dr;
      if (nc<0 || nr<0 || nc>=cols || nr>=rows || seen[nr*cols+nc]) continue;
      seen[nr*cols+nc]=2;
      if (free(nc,nr)) {seen[nr*cols+nc]=1;queue.push(nc,nr);}
    }
  }
  return points.map(([x,y])=>{
    const [c,r2]=cell(x,y);
    for (let dr=-2;dr<=2;dr++) for (let dc=-2;dc<=2;dc++) if (seen[(r2+dr)*cols+c+dc]===1 && c+dc>=0 && c+dc<cols) return true;
    return false;
  });
}
export function cutOffPoints(scene) {
  const zone=scene.base==="vazio"?workshopZone:scene.base;
  const size=sceneSize(scene);
  const keep=scene.base==="vazio"?[scene.chegada]:protectedPoints(zone);
  const start=scene.base==="vazio"?scene.chegada:regions[zone].spawn;
  const points=scene.base==="vazio"?[...sceneDoors(scene).map(d=>[d.x,d.y]),...scene.itens.map(i=>[i.x,i.y])]:keep;
  const solids=sceneSolids(scene,keep).rects;
  // The crypt is checked chamber by chamber, in each of its plans, from the chamber's stairs.
  const worlds=zone==="crypt"?cryptVariants.flatMap(seed=>cryptChambers.map((c,i)=>{
    const r=cryptChamberRect(i),door=cryptDoors(i,seed).find(d=>d.side==="south");
    return {make:()=>buildCollision("crypt",{},seed,i),start:[(door.span[0]+door.span[1])/2,door.at-30],
      area:[r.w,r.h],origin:[r.x,r.y]};
  })):[{make:()=>buildCollision(zone),start,area:size}];
  const cut=new Set();
  for (const world of worlds) {
    const base=world.make();
    if (scene.base==="vazio") base.bounds={x:-size[0]/2+6,y:-size[1]/2+6,w:size[0]-12,h:size[1]-12};
    const before=scene.base==="vazio"?points.map(()=>true):reachable(base,points,world.start,world.area,6,4,world.origin);
    for (const rect of solids) base.addRect(...rect);
    const after=reachable(base,points,world.start,world.area,6,4,world.origin);
    points.forEach((p,i)=>{if (before[i] && !after[i]) cut.add(i);});
  }
  return points.filter((p,i)=>cut.has(i));
}
