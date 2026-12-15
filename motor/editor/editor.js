// Editor de cenários do Projeto R. Abre em /motor/editor/ (botão "Editor de cenários" no
// título do jogo). Monta cenários com o chão em células, as peças da paleta, criaturas e
// itens, e grava no mesmo armazenamento do jogo: com o Jogar Projeto R.exe, um arquivo
// cenario-<id>.json ao lado dos saves; num servidor comum, o localStorage do navegador.
// O formato e as regras ficam em ../game/scenes.js; o desenho em ../game/scene-art.js.
import { groundTexture, groundTypes, pieceGroups, sceneCreatures, sceneFolk, scenePieces } from "../game/data/scene-pieces.js";
import { baseSize, builtInScenes, cutOffPoints, layeredZones, encodeGround, groundGrid, normalizeScene, objectFootprint, pieceById,
  protectedPoints, readScene, sceneIndexKey, sceneItems, sceneKey, sceneSize, sceneSolids, SceneBook } from "../game/scenes.js";
import { drawSceneGround, drawSceneObject, groundUrl, loadSceneArt, pieceUrl } from "../game/scene-art.js";
import { cryptBraziers, cryptChamberRect, cryptDoors, cryptLayout, cryptMasonry, cryptScenery, maskRects } from "../game/regions.js";
import { cryptChambers } from "../game/data/crypt-chambers.js";
import { drawCryptDecor, drawCryptFloorMarks, drawCryptGate, drawCryptObstacle } from "../game/crypt-art.js";
import { drawDistrict } from "../game/data/district-props.js";
import { drawCastleFloor, drawArchiveThreshold } from "../game/castle-floor.js";
import { castleFurniture, castleWalls } from "../game/data/castle-interiors.js";
import { inventoryAtlas, itemIcon, pieceIcons } from "../game/item-art.js";
import { itemFor } from "../game/equipment.js";

const $=id=>document.getElementById(id);
const canvas=$("mapa"),ctx=canvas.getContext("2d");
const status=(text,tone="")=>{$("estado").textContent=text;$("estado").className=tone;};
const loadImage=url=>new Promise((resolve,reject)=>{
  const image=new Image();
  image.onload=()=>resolve(image);
  image.onerror=()=>reject(new Error("Imagem não encontrada: "+url));
  image.src=url;
});

// ---------- Armazenamento: o mesmo do jogo ----------
// Com o Jogar Projeto R.exe há /api/saves (um arquivo por chave em %APPDATA%\Projeto R\saves);
// sem ele, o localStorage desta página. Os saves de jornada nunca são lidos nem escritos aqui.
async function openStorage() {
  try {
    const answer=await fetch("/api/saves",{cache:"no-store"});
    if (!answer.ok) throw new Error();
    const all=await answer.json();
    const memory=new Map(Object.entries(all).filter(([key])=>key.startsWith("cenario")));
    const send=(key,value)=>fetch("/api/saves/"+key,{method:value==null?"DELETE":"PUT",body:value})
      .then(r=>{if (!r.ok) throw new Error(r.statusText);});
    return {where:"arquivos do jogo",
      getItem:key=>memory.get(key)??null,
      async setItem(key,value) {await send(key,value);memory.set(key,value);},
      async removeItem(key) {await send(key,null);memory.delete(key);}};
  } catch {
    $("voltar").href="../../tools/jogar/";
    return {where:"este navegador",
      getItem:key=>localStorage.getItem(key),
      async setItem(key,value) {localStorage.setItem(key,value);},
      async removeItem(key) {localStorage.removeItem(key);}};
  }
}
const storage=await openStorage();
const readIndex=()=>{
  try {
    const index=JSON.parse(storage.getItem(sceneIndexKey)??"null");
    if (index && Array.isArray(index.cenarios)) return index;
  } catch {/* índice estragado: recomeça */}
  return {cenarios:[],oficina:null};
};
let index=readIndex();

// ---------- Arte ----------
status("Carregando a arte…");
const art=await loadSceneArt(loadImage);
const terrain=Object.fromEntries(await Promise.all(["village","city","hall","archives"].map(async zone=>
  [zone,await loadImage(new URL(`../assets/new-world/terrain/${zone}.png`,import.meta.url))])));
// A cripta são câmaras separadas, cada uma com o próprio chão (data/crypt-chambers.js).
const cryptWallTexture=await loadImage(new URL("../assets/new-world/terrain/crypt-wall.png",import.meta.url));
const cryptFloors=await Promise.all(cryptChambers.map((c,i)=>loadImage(new URL(`../assets/new-world/terrain/crypt-${i}.png`,import.meta.url))));
const folkArt=new Map(await Promise.all(sceneFolk.map(async f=>[f.id,await loadImage(new URL(`../assets/new-world/actor/${f.id}.png`,import.meta.url))])));
const creatureArt=new Map(await Promise.all(sceneCreatures.map(async c=>[c.id,await loadImage(new URL(`../assets/new-world/actor/${c.sprite}.png`,import.meta.url))])));
const iconUrl=id=>{
  const icon=itemIcon(itemFor(id));
  return new URL(pieceIcons.includes(icon)?`../assets/new-world/icon/items/${icon}.png`:inventoryAtlas.includes(icon)?`../assets/new-world/icon/${icon}.png`:"../assets/new-world/icon/pouch.png",import.meta.url);
};
const itemArt=new Map();
const itemImage=id=>{
  if (!itemArt.has(id)) {
    itemArt.set(id,null);
    loadImage(iconUrl(id)).then(image=>{itemArt.set(id,image);draw();}).catch(()=>{});
  }
  return itemArt.get(id);
};

// ---------- Estado do editor ----------
let scene;            // cenário normalizado em edição
let cells;            // chão: array cols*rows com o id do tipo ou null
let grid;             // {cols, rows, cell, left, top}
let selection=null;   // {list:"objetos"|"criaturas"|"itens", i}: o principal, que o painel mostra
let group=[];         // outros escolhidos com Shift ou com a caixa de seleção
let clipboard=null;   // cópias de Ctrl+C: [{list, o}]
let tool="selecionar";
let brush={kind:"chao",id:"grama"};  // o que está "na mão": {kind:"peca"|"criatura"|"item"|"chao", id}
let dirty=false;
let cutOff=[];         // pontos que o cenário deixou sem caminho (conferidos ao salvar)
const undo=[],redo=[];
const view={x:0,y:0,zoom:1};
let pointer=null,hover=null,spaceHeld=false;

const sceneChoices=()=>{
  const out=[{id:"village",nome:"Grünwald (por cima da pintura)"},{id:"city",nome:"Vadronia (por cima da pintura)"},
    {id:"hall",nome:"Salão Morigan (castelo)"},{id:"archives",nome:"Arquivo (castelo)"},
    {id:"crypt",nome:"Cripta do Marco Partido"},
    {id:"clareira",nome:"Clareira de exemplo"}];
  for (const entry of index.cenarios) if (!out.some(o=>o.id===entry.id)) out.push({id:entry.id,nome:entry.nome});
  return out;
};
function fillSceneList(current) {
  $("cenario").replaceChildren(...sceneChoices().map(o=>new Option(o.nome,o.id,false,o.id===current)));
}

function loadScene(id) {
  const book=new SceneBook(storage);
  // Uma região do jogo sem camada salva começa vazia.
  const found=book.scene(id) ?? readScene(storage.getItem(sceneKey(id))) ??
    (layeredZones.includes(id)?normalizeScene({formato:1,id,nome:sceneChoices().find(c=>c.id===id).nome,base:id,chao:{tipos:[],linhas:[]},objetos:[],criaturas:[],moradores:[],itens:[]}):null);
  if (!found) {status("Cenário não encontrado: "+id,"erro");return;}
  setScene(found);
  fitView();
  undo.length=0;redo.length=0;dirty=false;
  status(`${scene.nome} aberto. ${storage.getItem(sceneKey(id))?"Versão salva por você.":"Versão que vem com o jogo."}`);
}
function setScene(next) {
  scene=next;
  cutOff=[];
  const g=groundGrid(scene);
  grid=g;
  cells=new Array(g.cols*g.rows);
  for (let r=0;r<g.rows;r++) for (let c=0;c<g.cols;c++) cells[r*g.cols+c]=g.at(c,r);
  choose([]);
  fillSceneList(scene.id);
  refreshPanel();
  draw();
}
// Cada mudança passa por aqui: guarda o estado anterior para desfazer.
function remember() {
  undo.push(JSON.stringify(currentScene()));
  if (undo.length>200) undo.shift();
  redo.length=0;
  dirty=true;
}
function currentScene() {
  return {...scene,chao:encodeGround(cells,grid.cols,grid.rows)};
}
function restoreFrom(text) {
  const keep=view.x+","+view.y+","+view.zoom;
  setScene(normalizeScene(JSON.parse(text)));
  [view.x,view.y,view.zoom]=keep.split(",").map(Number);
  draw();
}

// ---------- Vista ----------
let pixelRatio=1;
function resize() {
  const box=canvas.getBoundingClientRect();
  pixelRatio=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.round(box.width*pixelRatio);
  canvas.height=Math.round(box.height*pixelRatio);
  draw();
}
function fitView() {
  const [w,h]=sceneSize(scene),box=canvas.getBoundingClientRect();
  view.zoom=Math.min(box.width/(w+40),box.height/(h+40));
  view.x=0;view.y=0;
}
const toWorld=(sx,sy)=>{
  const box=canvas.getBoundingClientRect();
  return {x:view.x+(sx-box.left-box.width/2)/view.zoom,y:view.y+(sy-box.top-box.height/2)/view.zoom};
};
const snap=n=>$("encaixe").checked?Math.round(n/4)*4:Math.round(n);
const inside=(x,y)=>{const [w,h]=sceneSize(scene);return Math.abs(x)<=w/2 && Math.abs(y)<=h/2;};

// ---------- Desenho ----------
const creatureHeight=34;
function spriteBox(list,o) {
  if (list==="objetos") {
    const piece=pieceById.get(o.peca),image=art.get("prop/"+o.peca);
    const w=piece.w*(o.escala??1),h=image?w*image.height/image.width:w;
    return {x:o.x-w/2,y:o.y-h,w,h};
  }
  if (list==="criaturas") {
    const image=creatureArt.get(o.tipo),h=creatureHeight,w=image?h*image.width/image.height:h;
    return {x:o.x-w/2,y:o.y-h,w,h};
  }
  if (list==="moradores") {
    const image=folkArt.get(o.figura),h=creatureHeight,w=image?h*image.width/image.height:h;
    return {x:o.x-w/2,y:o.y-h,w,h};
  }
  return {x:o.x-8,y:o.y-14,w:16,h:16};
}
function draw() {
  if (!scene) return;
  const W=canvas.width,H=canvas.height,k=view.zoom*pixelRatio;
  ctx.setTransform(1,0,0,1,0,0);
  ctx.fillStyle="#0b1113";ctx.fillRect(0,0,W,H);
  ctx.setTransform(k,0,0,k,W/2-view.x*k,H/2-view.y*k);
  const [w,h]=sceneSize(scene);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  if (scene.base==="crypt") {
    ctx.fillStyle="#16131a";ctx.fillRect(-w/2,-h/2,w,h);
    for (const [i,floor] of cryptFloors.entries()) {
      const r=cryptChamberRect(i);
      ctx.drawImage(floor,r.x,r.y,r.w,r.h);
    }
  } else if (castleFurniture[scene.base]) {
    drawCastleFloor(ctx,terrain[scene.base],scene.base,w,h);
    if (scene.base==="hall") drawArchiveThreshold(ctx,terrain.hall,false);
  } else if (terrain[scene.base]) {
    ctx.drawImage(terrain[scene.base],-w/2,-h/2,w,h);
    drawDistrict(ctx,scene.base,art,terrain.village,terrain[scene.base]);
  }
  else {ctx.fillStyle="#2f3d2a";ctx.fillRect(-w/2,-h/2,w,h);}
  const live=currentScene();
  const left=view.x-W/2/k,top=view.y-H/2/k;
  drawSceneGround(ctx,live,art,{view:{x:left,y:top,w:W/k,h:H/k}});
  // A mobília que já faz parte do castelo aparece como fundo (não dá para selecionar).
  if (scene.base==="crypt") drawCryptBackground();
  for (const f of castleFurniture[scene.base]??[]) {
    const image=art.get("prop/"+f.sprite);
    if (image) drawSceneObject(ctx,image,{x:f.x,y:f.y,w:f.w,depth:f.depth?undefined:0});
  }
  if ($("grade").checked) {
    ctx.strokeStyle="rgba(255,255,255,.12)";ctx.lineWidth=1/k;
    ctx.beginPath();
    for (let c=0;c<=grid.cols;c++) {ctx.moveTo(grid.left+c*grid.cell,-h/2);ctx.lineTo(grid.left+c*grid.cell,h/2);}
    for (let r=0;r<=grid.rows;r++) {ctx.moveTo(-w/2,grid.top+r*grid.cell);ctx.lineTo(w/2,grid.top+r*grid.cell);}
    ctx.stroke();
  }
  // Objetos, criaturas e itens em ordem de profundidade, como no jogo.
  const nodes=[];
  for (const [i,o] of scene.objetos.entries()) nodes.push({y:o.y,draw:()=>{
    const piece=pieceById.get(o.peca);
    drawSceneObject(ctx,art.get("prop/"+o.peca),{x:o.x,y:o.y,w:piece.w*(o.escala??1),mirror:!!o.espelhar,depth:piece.base[1]?undefined:0});
  },list:"objetos",i});
  for (const o of scene.objetos) if (o.destino) nodes.push({y:o.y+.1,draw:()=>{
    ctx.fillStyle="rgba(232,191,120,.9)";ctx.strokeStyle="#20262c";ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(o.x,o.y+2);ctx.lineTo(o.x+5,o.y+8);ctx.lineTo(o.x,o.y+14);ctx.lineTo(o.x-5,o.y+8);ctx.closePath();ctx.fill();ctx.stroke();
  }});
  for (const [i,c] of scene.criaturas.entries()) nodes.push({y:c.y,draw:()=>{
    const b=spriteBox("criaturas",c),image=creatureArt.get(c.tipo);
    ctx.fillStyle="rgba(190,40,40,.45)";ctx.beginPath();ctx.ellipse(c.x,c.y,10,4,0,0,Math.PI*2);ctx.fill();
    if (image) ctx.drawImage(image,b.x,b.y,b.w,b.h);
  },list:"criaturas",i});
  for (const [i,m] of scene.moradores.entries()) nodes.push({y:m.y,draw:()=>{
    const b=spriteBox("moradores",m),image=folkArt.get(m.figura);
    ctx.fillStyle="rgba(120,190,255,.4)";ctx.beginPath();ctx.ellipse(m.x,m.y,9,3.5,0,0,Math.PI*2);ctx.fill();
    if (image) {
      ctx.save();
      if (m.espelhar) {ctx.translate(m.x*2,0);ctx.scale(-1,1);}
      ctx.drawImage(image,b.x,b.y,b.w,b.h);ctx.restore();
    }
    if (m.fala) {ctx.fillStyle="#fff6dc";ctx.strokeStyle="#20262c";ctx.lineWidth=.8;ctx.fillRect(m.x+5,b.y-2,9,6);ctx.strokeRect(m.x+5,b.y-2,9,6);}
  },list:"moradores",i});
  for (const [i,it] of scene.itens.entries()) nodes.push({y:it.y,draw:()=>{
    const image=itemImage(it.item);
    ctx.fillStyle="rgba(255,240,190,.35)";ctx.beginPath();ctx.ellipse(it.x,it.y,9,4,0,0,Math.PI*2);ctx.fill();
    if (image) ctx.drawImage(image,it.x-8,it.y-15,16,16);
    if (it.qtd>1) {ctx.fillStyle="#fff";ctx.font="7px system-ui";ctx.fillText("×"+it.qtd,it.x+5,it.y);}
  },list:"itens",i});
  nodes.sort((a,b)=>a.y-b.y);
  for (const n of nodes) n.draw();
  if (scene.base==="vazio") {
    const [x,y]=scene.chegada;
    ctx.strokeStyle="#e8bf78";ctx.lineWidth=2/k;
    ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle="#e8bf78";ctx.font=`${11/view.zoom}px system-ui`;ctx.fillText("chegada",x+9,y+3);
  }
  if ($("colisao").checked) drawCollision(live,k);
  for (const [x,y] of cutOff) {
    ctx.strokeStyle="#ff5a4a";ctx.lineWidth=2.5/k;
    ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.moveTo(x-5,y-5);ctx.lineTo(x+5,y+5);ctx.moveTo(x+5,y-5);ctx.lineTo(x-5,y+5);ctx.stroke();
  }
  for (const g of chosen()) {
    const b=spriteBox(g.list,scene[g.list][g.i]);
    ctx.strokeStyle=same(g,selection)?"#e8bf78":"#9fd0ff";ctx.lineWidth=2/k;ctx.setLineDash([6/k,4/k]);
    ctx.strokeRect(b.x,b.y,b.w,b.h);ctx.setLineDash([]);
  }
  if (pointer?.box && hover) {
    const a=pointer.from;
    ctx.strokeStyle="#9fd0ff";ctx.lineWidth=1.5/k;ctx.setLineDash([4/k,3/k]);
    ctx.fillStyle="rgba(159,208,255,.08)";
    ctx.fillRect(a.x,a.y,hover.x-a.x,hover.y-a.y);
    ctx.strokeRect(a.x,a.y,hover.x-a.x,hover.y-a.y);ctx.setLineDash([]);
  }
  // Fantasma da peça na mão, onde ela cairá.
  if (hover && tool==="colocar" && brush.kind!=="chao" && inside(hover.x,hover.y)) {
    ctx.globalAlpha=.55;
    const x=snap(hover.x),y=snap(hover.y);
    if (brush.kind==="peca") {
      const piece=pieceById.get(brush.id);
      drawSceneObject(ctx,art.get("prop/"+brush.id),{x,y,w:piece.w},{shadow:false});
    } else if (brush.kind==="criatura") {
      const b=spriteBox("criaturas",{tipo:brush.id,x,y}),image=creatureArt.get(brush.id);
      if (image) ctx.drawImage(image,b.x,b.y,b.w,b.h);
    } else if (brush.kind==="morador") {
      const b=spriteBox("moradores",{figura:brush.id,x,y}),image=folkArt.get(brush.id);
      if (image) ctx.drawImage(image,b.x,b.y,b.w,b.h);
    } else {
      const image=itemImage(brush.id);
      if (image) ctx.drawImage(image,x-8,y-15,16,16);
    }
    ctx.globalAlpha=1;
  }
  if (hover && (tool==="pincel" || tool==="borracha")) {
    const size=Number($("pincel").value),{c,r}=cellAt(hover);
    const c0=c-Math.floor((size-1)/2),r0=r-Math.floor((size-1)/2);
    ctx.strokeStyle=tool==="pincel"?"#e8bf78":"#efaa8b";ctx.lineWidth=2/k;
    ctx.strokeRect(grid.left+c0*grid.cell,grid.top+r0*grid.cell,size*grid.cell,size*grid.cell);
  }
  ctx.strokeStyle="rgba(232,191,120,.6)";ctx.lineWidth=1.5/k;ctx.strokeRect(-w/2,-h/2,w,h);
}
// A cripta muda de planta a cada expedição: o fundo mostra a primeira planta das cinco
// câmaras, com as portas, os braseiros e os pontos fixos. A conferência de caminhos testa
// as três plantas, câmara por câmara.
const cryptPlan=cryptLayout(0);
function drawCryptBackground() {
  for (const [i,chamber] of cryptChambers.entries()) {
    const r=cryptChamberRect(i),style=chamber.style;
    drawCryptDecor(ctx,{},r,i,style);
    drawCryptFloorMarks(ctx,{},chamber.center,style,i);
    for (const [index,[x,y,w,h]] of cryptMasonry(cryptPlan,i).entries())
      drawCryptObstacle(ctx,{}, {x:x+w/2,y:y+h,w,h,style,origin:chamber.center[0],seed:index+i},cryptWallTexture);
    for (const door of cryptDoors(i,cryptPlan.variant)) drawCryptGate(ctx,door.art,!door.requires,style,{});
    ctx.fillStyle="rgba(240,220,180,.85)";ctx.font="bold 16px serif";ctx.fillText(chamber.name,r.x+24,r.y-8);
  }
  const sprites={crypt_inscription:"stone",crypt_chest:"chest",crypt_branch:"chest",crypt_altar:"stone",crypt_reliquary:"chest"};
  for (const f of cryptScenery) drawSceneObject(ctx,art.get("prop/"+sprites[f.id]),{x:f.x,y:f.y,w:f.w});
  for (const b of cryptBraziers) drawSceneObject(ctx,art.get("prop/brazier"),{x:b.x,y:b.y,w:b.w});
}
function drawCollision(live,k) {
  if (scene.base!=="vazio") {
    ctx.fillStyle="rgba(220,70,70,.28)";
    for (const [x,y,w,h] of maskRects(scene.base)) ctx.fillRect(x,y,w,h);
    for (const [x,y,w,h] of castleWalls[scene.base]??[]) ctx.fillRect(x,y,w,h);
    for (const {x,y,w,depth} of castleFurniture[scene.base]??[]) if (depth) ctx.fillRect(x-w/2,y-depth,w,depth);
    if (scene.base==="crypt") for (const {x,y,w,depth} of [...cryptScenery,...cryptBraziers]) ctx.fillRect(x-w/2,y-depth,w,depth);
  }
  const keep=scene.base==="vazio"?[scene.chegada]:protectedPoints(scene.base);
  const {rects,skipped}=sceneSolids(live,keep);
  ctx.fillStyle="rgba(255,120,40,.45)";
  for (const [x,y,w,h] of rects) ctx.fillRect(x,y,w,h);
  ctx.strokeStyle="rgba(255,230,120,.9)";ctx.lineWidth=1.5/k;ctx.setLineDash([3/k,3/k]);
  for (const i of skipped) {const r=objectFootprint(scene.objetos[i]);ctx.strokeRect(...r);}
  ctx.setLineDash([]);
  ctx.fillStyle="#9fe3ff";
  for (const [x,y] of keep) {ctx.beginPath();ctx.arc(x,y,2.2,0,Math.PI*2);ctx.fill();}
}

// ---------- Paleta ----------
const tabs=[{id:"chao",nome:"Chão"},...pieceGroups];
let tab="chao";
function paletteEntries() {
  if (tab==="chao") return groundTypes.map(t=>({kind:"chao",id:t.id,nome:t.nome,src:groundUrl(t.id)}));
  if (tab==="criaturas") return sceneCreatures.map(c=>({kind:"criatura",id:c.id,nome:c.nome,src:new URL(`../assets/new-world/actor/${c.sprite}.png`,import.meta.url)}));
  if (tab==="moradores") return sceneFolk.map(f=>({kind:"morador",id:f.id,nome:f.nome,src:new URL(`../assets/new-world/actor/${f.id}.png`,import.meta.url)}));
  if (tab==="itens") return sceneItems.map(i=>({kind:"item",id:i.id,nome:i.nome,src:iconUrl(i.id)}));
  return scenePieces.filter(p=>p.grupo===tab).map(p=>({kind:"peca",id:p.id,nome:p.nome,src:pieceUrl(p.id)}));
}
function fillPalette() {
  $("abas").replaceChildren(...tabs.map(t=>{
    const b=document.createElement("button");
    b.textContent=t.nome;b.className=t.id===tab?"ativo":"";
    b.onclick=()=>{tab=t.id;fillPalette();};
    return b;
  }));
  const query=$("busca").value.trim().toLowerCase();
  const entries=paletteEntries().filter(e=>!query || e.nome.toLowerCase().includes(query));
  $("pecas").replaceChildren(...entries.map(e=>{
    const div=document.createElement("div");
    div.className="peca"+(brush.kind===e.kind && brush.id===e.id?" ativo":"");
    div.title=e.nome;
    const img=new Image();img.src=e.src;img.alt="";
    div.append(img,document.createTextNode(e.nome));
    div.onclick=()=>{
      brush={kind:e.kind,id:e.id};
      setTool(e.kind==="chao"?"pincel":"colocar");
      fillPalette();
    };
    return div;
  }));
}
function setTool(next) {
  tool=next;
  for (const b of document.querySelectorAll("[data-tool]")) b.classList.toggle("ativo",b.dataset.tool===tool);
  const tips={selecionar:"Clique num objeto para selecionar; arraste para mover.",
    colocar:"Clique no mapa para colocar a peça escolhida na paleta. Esc solta a peça.",
    pincel:"Clique e arraste para pintar o chão escolhido na paleta (aba Chão).",
    borracha:"Clique e arraste para apagar o chão pintado (volta a aparecer o que está embaixo)."};
  $("dica").textContent=tips[tool];
  draw();
}

// ---------- Painel da seleção ----------
function refreshPanel() {
  const box=$("selecao");
  const o=selection && scene[selection.list][selection.i];
  const many=chosen().length;
  if (!o) {box.innerHTML='<p class="vazio">Clique num objeto do cenário para editar. Shift+clique ou arraste uma caixa para escolher vários.</p>';}
  else if (many>1) {
    box.innerHTML=`<p><b>${many} escolhidos</b></p><p class="nota">Arraste qualquer um para mover o grupo. Setas movem, F espelha, [ e ] mudam o tamanho, Ctrl+C/Ctrl+V copiam, Delete apaga.</p>`;
    const row=document.createElement("div");row.className="botoes";
    for (const [label,fn] of [["Duplicar",duplicate],["Apagar",removeSelected]]) {
      const button=document.createElement("button");button.textContent=label;button.onclick=fn;row.append(button);
    }
    box.append(row);
  }
  else {
    box.replaceChildren();
    const title=document.createElement("p");
    const add=(...nodes)=>box.append(...nodes);
    if (selection.list==="objetos") {
      const piece=pieceById.get(o.peca);
      title.innerHTML=`<b>${piece.nome}</b>`;add(title);
      const scale=document.createElement("label");
      scale.innerHTML=`Tamanho <input type="range" min=".25" max="3" step=".05" value="${o.escala??1}"> <span>${Math.round((o.escala??1)*100)}%</span>`;
      const range=scale.querySelector("input");
      range.onpointerdown=()=>remember();
      range.oninput=()=>{o.escala=Number(range.value);scale.querySelector("span").textContent=Math.round(o.escala*100)+"%";draw();};
      add(scale);
      add(checkbox("Espelhar",!!o.espelhar,v=>{o.espelhar=v;}));
      if (piece.base[1]) add(checkbox("Bloqueia a passagem",o.solido!==false,v=>{o.solido=v;}));
      // Passage: E diante do objeto leva a um cenário novo (ou de volta).
      const door=document.createElement("label");
      door.innerHTML='Leva para <select style="max-width:140px"></select>';
      const pickDoor=door.querySelector("select");
      const targets=[["","nenhum lugar"],...sceneChoices().filter(c=>c.id!==scene.id && !layeredZones.includes(c.id)).map(c=>[c.id,c.nome])];
      if (scene.base==="vazio") targets.push(["voltar","de volta para onde o herói veio"]);
      if (o.destino && !targets.some(([id])=>id===o.destino)) targets.push([o.destino,o.destino+" (não encontrado)"]);
      pickDoor.replaceChildren(...targets.map(([id,nome])=>new Option(nome,id,false,(o.destino??"")===id)));
      pickDoor.onchange=()=>{remember();if (pickDoor.value) o.destino=pickDoor.value;else delete o.destino;refreshPanel();draw();};
      add(door);
      if (o.destino) {
        const how=document.createElement("p");how.className="nota";
        how.textContent="No jogo, chegue perto da base deste objeto e aperte E para atravessar.";
        add(how);
      }
      const keep=scene.base==="vazio"?[scene.chegada]:protectedPoints(scene.base);
      if (o.solido!==false && sceneSolids({...currentScene(),objetos:[o],chao:{tipos:[],linhas:[]}},keep).skipped.length) {
        const warn=document.createElement("p");warn.className="aviso";
        warn.textContent="Este objeto cobre um ponto importante (chegada, posto de morador ou ponto de interação). No jogo ele não bloqueia, para ninguém ficar preso.";
        add(warn);
      }
    } else if (selection.list==="criaturas") {
      title.innerHTML=`<b>${sceneCreatures.find(c=>c.id===o.tipo).nome}</b>`;add(title);
      const note=document.createElement("p");note.className="nota";
      note.textContent=scene.base==="vazio"?"Aparece quando você entra na Oficina.":"Criaturas só aparecem nos cenários novos (Oficina). Em Grünwald e Vadronia elas ficam guardadas, mas não entram no jogo.";
      add(note);
    } else if (selection.list==="moradores") {
      title.innerHTML=`<b>${sceneFolk.find(f=>f.id===o.figura).nome}</b>`;add(title);
      const say=document.createElement("label");
      say.innerHTML='Fala <textarea rows="3" maxlength="140" style="width:100%" placeholder="O que diz quando o herói chega perto"></textarea>';
      const area=say.querySelector("textarea");area.value=o.fala??"";
      area.onfocus=()=>remember();
      area.oninput=()=>{const v=area.value.replace(/\s+/g," ").trim();if (v) o.fala=v;else delete o.fala;draw();};
      // As teclas do editor (Delete, setas, F) não valem enquanto se escreve a fala.
      area.onkeydown=e=>e.stopPropagation();
      add(say);
      add(checkbox("Espelhar",!!o.espelhar,v=>{o.espelhar=v;}));
      const note=document.createElement("p");note.className="nota";
      note.textContent="Fica parado, vira para o herói quando ele chega perto e mostra a fala num balão. Não bloqueia a passagem. Vale em todos os cenários, inclusive nas camadas de Grünwald e Vadronia.";
      add(note);
    } else {
      title.innerHTML=`<b>${itemFor(o.item).name}</b>`;add(title);
      const count=document.createElement("label");
      count.innerHTML=`Quantidade <input type="number" min="1" max="99" value="${o.qtd}" style="width:64px">`;
      const input=count.querySelector("input");
      input.onfocus=()=>remember();
      input.oninput=()=>{o.qtd=Math.max(1,Math.min(99,Math.round(Number(input.value)||1)));draw();};
      add(count);
      const note=document.createElement("p");note.className="nota";
      note.textContent="O herói recolhe uma vez por jornada (na Oficina, a cada visita).";
      add(note);
    }
    const buttons=document.createElement("div");buttons.className="botoes";
    const btn=(label,f)=>{const b=document.createElement("button");b.textContent=label;b.onclick=f;buttons.append(b);};
    btn("Duplicar",duplicate);btn("Apagar",removeSelected);
    add(buttons);
  }
  const [w,h]=sceneSize(scene);
  const painted=cells.filter(Boolean).length;
  $("info").innerHTML=`<p><b>${scene.nome}</b></p>
    <p class="nota">${scene.base==="vazio"?"Lugar novo, jogado na Oficina ou por uma passagem.":"Camada por cima do lugar do jogo; vale na jornada normal."}</p>
    <p class="nota">${w} × ${h} unidades · ${scene.objetos.length} objetos · ${painted} células de chão · ${scene.criaturas.length} criaturas · ${scene.moradores.length} moradores · ${scene.itens.length} itens</p>
    <p class="nota">Grava em: ${storage.where}.</p>`;
  if (scene.base==="vazio") {
    const name=document.createElement("label");
    name.innerHTML=`Nome <input value="" maxlength="60" style="width:140px">`;
    const input=name.querySelector("input");input.value=scene.nome;
    input.onfocus=()=>remember();
    input.onchange=()=>{scene.nome=input.value.trim()||scene.nome;refreshPanel();};
    const arrival=document.createElement("button");
    arrival.textContent="Mudar a chegada do herói";
    arrival.onclick=()=>{setTool("selecionar");placingArrival=true;$("dica").textContent="Clique no mapa onde o herói deve chegar.";};
    $("info").append(name,arrival);
  }
  const check=document.createElement("button");
  check.textContent="Conferir caminhos";
  check.title="Confere se moradores, passagens e itens continuam alcançáveis a pé";
  check.onclick=()=>{
    try {cutOff=cutOffPoints(normalizeScene(currentScene()));} catch (error) {status(error.message,"erro");return;}
    draw();
    status(cutOff.length?`${cutOff.length} ponto(s) sem caminho a pé (X vermelho).`:"Tudo alcançável a pé.",cutOff.length?"erro":"ok");
  };
  $("info").append(check);
}
let placingArrival=false;
function checkbox(label,value,set) {
  const el=document.createElement("label");
  el.innerHTML=`${label} <input type="checkbox" ${value?"checked":""}>`;
  el.querySelector("input").onchange=e=>{remember();set(e.target.checked);refreshPanel();draw();};
  return el;
}

// ---------- Ações ----------
function pick(at) {
  const order=[];
  for (const list of ["objetos","criaturas","moradores","itens"]) for (const [i,o] of scene[list].entries()) order.push({list,i,y:o.y,o});
  order.sort((a,b)=>b.y-a.y);
  // Itens e criaturas são pequenos: ganham do objeto grande atrás deles.
  order.sort((a,b)=>(a.list==="objetos")-(b.list==="objetos"));
  for (const entry of order) {
    const b=spriteBox(entry.list,entry.o);
    if (at.x>=b.x && at.x<=b.x+b.w && at.y>=b.y && at.y<=b.y+b.h) return {list:entry.list,i:entry.i};
  }
  return null;
}
const same=(a,b)=>a.list===b.list && a.i===b.i;
// Tudo o que está escolhido agora: o principal e o grupo.
function chosen() {
  const all=selection?[selection,...group.filter(g=>!same(g,selection))]:[...group];
  return all.filter(g=>scene[g.list][g.i]);
}
function choose(entries) {
  selection=entries[0]??null;
  group=entries.slice(1);
}
function toggleChosen(hit) {
  const all=chosen();
  if (all.some(g=>same(g,hit))) choose(all.filter(g=>!same(g,hit)));
  else choose([hit,...all]);
}
// Tira várias entradas sem bagunçar os índices: do fim para o começo de cada lista.
function removeEntries(entries) {
  for (const g of [...entries].sort((a,b)=>b.i-a.i)) scene[g.list].splice(g.i,1);
}
function boxSelect(a,b,add) {
  const x0=Math.min(a.x,b.x),x1=Math.max(a.x,b.x),y0=Math.min(a.y,b.y),y1=Math.max(a.y,b.y);
  const found=[];
  for (const list of ["objetos","criaturas","moradores","itens"]) for (const [i,o] of scene[list].entries())
    if (o.x>=x0 && o.x<=x1 && o.y>=y0 && o.y<=y1) found.push({list,i});
  const keep=add?chosen().filter(g=>!found.some(f=>same(f,g))):[];
  choose([...found,...keep]);
}
function copyChosen() {
  const all=chosen();
  if (!all.length) return false;
  clipboard=all.map(g=>({list:g.list,o:JSON.parse(JSON.stringify(scene[g.list][g.i]))}));
  status(`${all.length} copiado(s). Ctrl+V cola onde o mouse estiver.`,"ok");
  return true;
}
const limits={objetos:600,criaturas:24,moradores:24,itens:24};
// Cola as cópias com o centro do grupo no ponto pedido (ou ao lado do original).
function pasteCopies(copies,at) {
  if (!copies?.length) return;
  const cx=copies.reduce((n,c)=>n+c.o.x,0)/copies.length,cy=copies.reduce((n,c)=>n+c.o.y,0)/copies.length;
  const dx=at?snap(at.x)-Math.round(cx):12,dy=at?snap(at.y)-Math.round(cy):6;
  const [w,h]=sceneSize(scene);
  for (const list of Object.keys(limits)) {
    const n=copies.filter(c=>c.list===list).length;
    if (n && scene[list].length+n>limits[list]) {status(`Não cabe: o cenário aceita no máximo ${limits[list]} ${list}.`,"erro");return;}
  }
  remember();
  const added=[];
  for (const c of copies) {
    const o={...JSON.parse(JSON.stringify(c.o)),x:Math.max(-w/2,Math.min(w/2,c.o.x+dx)),y:Math.max(-h/2,Math.min(h/2,c.o.y+dy))};
    scene[c.list].push(o);
    added.push({list:c.list,i:scene[c.list].length-1});
  }
  choose(added);
  refreshPanel();draw();
}
function place(at) {
  if (!inside(at.x,at.y)) return;
  const x=snap(at.x),y=snap(at.y);
  const limit={peca:["objetos",600],criatura:["criaturas",24],morador:["moradores",24],item:["itens",24]}[brush.kind];
  if (scene[limit[0]].length>=limit[1]) {status(`O cenário já tem o máximo de ${limit[1]} ${limit[0]}.`,"erro");return;}
  remember();
  if (brush.kind==="peca") scene.objetos.push({peca:brush.id,x,y});
  if (brush.kind==="criatura") scene.criaturas.push({tipo:brush.id,x,y});
  if (brush.kind==="item") scene.itens.push({item:brush.id,qtd:1,x,y});
  if (brush.kind==="morador") scene.moradores.push({figura:brush.id,x,y});
  choose([{list:limit[0],i:scene[limit[0]].length-1}]);
  refreshPanel();draw();
}
function removeSelected() {
  const all=chosen();
  if (!all.length) return;
  remember();
  removeEntries(all);
  choose([]);refreshPanel();draw();
}
function duplicate() {
  const all=chosen();
  if (!all.length) return;
  pasteCopies(all.map(g=>({list:g.list,o:scene[g.list][g.i]})));
}
const cellAt=({x,y})=>({c:Math.floor((x-grid.left)/grid.cell),r:Math.floor((y-grid.top)/grid.cell)});
function paint(at) {
  const size=Number($("pincel").value),{c,r}=cellAt(at);
  const c0=c-Math.floor((size-1)/2),r0=r-Math.floor((size-1)/2);
  const value=tool==="pincel"?brush.id:null;
  if (tool==="pincel" && brush.kind!=="chao") return;
  for (let rr=r0;rr<r0+size;rr++) for (let cc=c0;cc<c0+size;cc++)
    if (cc>=0 && rr>=0 && cc<grid.cols && rr<grid.rows) cells[rr*grid.cols+cc]=value;
  draw();
}

// ---------- Mouse e teclado ----------
canvas.addEventListener("contextmenu",e=>e.preventDefault());
canvas.addEventListener("pointerdown",e=>{
  canvas.focus();
  canvas.setPointerCapture(e.pointerId);
  const at=toWorld(e.clientX,e.clientY);
  if (e.button===2 || e.button===1 || spaceHeld) {pointer={pan:true,sx:e.clientX,sy:e.clientY,vx:view.x,vy:view.y};return;}
  if (placingArrival) {
    if (inside(at.x,at.y)) {remember();scene.chegada=[snap(at.x),snap(at.y)];}
    placingArrival=false;setTool(tool);refreshPanel();draw();return;
  }
  if (tool==="pincel" || tool==="borracha") {remember();paint(at);pointer={paint:true};return;}
  if (tool==="colocar") {
    const hit=pick(at);
    if (e.altKey || !hit) {place(at);return;}
  }
  const hit=pick(at);
  if (e.shiftKey) {
    if (hit) toggleChosen(hit);
    else pointer={box:true,from:at,add:true};
    refreshPanel();draw();return;
  }
  if (!hit) {choose([]);refreshPanel();pointer={box:true,from:at,add:false};draw();return;}
  // Clicar em quem já está no grupo arrasta o grupo inteiro.
  const all=chosen();
  if (all.some(g=>same(g,hit))) choose([hit,...all.filter(g=>!same(g,hit))]);
  else choose([hit]);
  refreshPanel();draw();
  pointer={move:true,from:at,start:chosen().map(g=>({g,x:scene[g.list][g.i].x,y:scene[g.list][g.i].y})),moved:false};
});
canvas.addEventListener("pointermove",e=>{
  hover=toWorld(e.clientX,e.clientY);
  if (pointer?.pan) {
    view.x=pointer.vx-(e.clientX-pointer.sx)/view.zoom;view.y=pointer.vy-(e.clientY-pointer.sy)/view.zoom;
  } else if (pointer?.paint) paint(hover);
  else if (pointer?.move) {
    if (!pointer.moved) {remember();pointer.moved=true;}
    const [w,h]=sceneSize(scene);
    // O principal encaixa na grade; o resto do grupo anda o mesmo tanto.
    const lead=pointer.start[0];
    const dx=snap(lead.x+hover.x-pointer.from.x)-lead.x,dy=snap(lead.y+hover.y-pointer.from.y)-lead.y;
    for (const {g,x,y} of pointer.start) {
      const o=scene[g.list][g.i];
      o.x=Math.max(-w/2,Math.min(w/2,x+dx));
      o.y=Math.max(-h/2,Math.min(h/2,y+dy));
    }
  }
  const [x,y]=[Math.round(hover.x),Math.round(hover.y)];
  status(`x ${x} · y ${y}${dirty?" · alterações não salvas":""}`);
  draw();
});
canvas.addEventListener("pointerup",e=>{
  if (pointer?.box) boxSelect(pointer.from,toWorld(e.clientX,e.clientY),pointer.add);
  if (pointer?.paint || pointer?.move || pointer?.box) refreshPanel();
  pointer=null;draw();
});
canvas.addEventListener("pointerleave",()=>{hover=null;draw();});
canvas.addEventListener("wheel",e=>{
  e.preventDefault();
  const before=toWorld(e.clientX,e.clientY);
  view.zoom=Math.max(.2,Math.min(8,view.zoom*Math.exp(-e.deltaY*.0015)));
  const after=toWorld(e.clientX,e.clientY);
  view.x+=before.x-after.x;view.y+=before.y-after.y;
  draw();
},{passive:false});
window.addEventListener("keydown",e=>{
  if ($("teste").hidden===false) {if (e.code==="F2") {e.preventDefault();closeTest();}return;}
  if (e.target.matches("input,select,textarea") && e.target.type!=="checkbox") return;
  const ctrl=e.ctrlKey||e.metaKey;
  if (e.code==="Space") {spaceHeld=true;e.preventDefault();return;}
  if (ctrl && e.code==="KeyZ") {e.preventDefault();e.shiftKey?doRedo():doUndo();return;}
  if (ctrl && e.code==="KeyY") {e.preventDefault();doRedo();return;}
  if (ctrl && e.code==="KeyS") {e.preventDefault();save();return;}
  if (ctrl && e.code==="KeyD") {e.preventDefault();duplicate();return;}
  if (ctrl && e.code==="KeyC") {if (copyChosen()) e.preventDefault();return;}
  if (ctrl && e.code==="KeyX") {if (copyChosen()) {e.preventDefault();removeSelected();}return;}
  if (ctrl && e.code==="KeyV") {e.preventDefault();pasteCopies(clipboard,hover && inside(hover.x,hover.y)?hover:null);return;}
  if (ctrl && e.code==="KeyA") {e.preventDefault();choose(["objetos","criaturas","moradores","itens"].flatMap(list=>scene[list].map((_,i)=>({list,i}))));refreshPanel();draw();return;}
  if (ctrl) return;
  if (e.code==="Delete" || e.code==="Backspace") {e.preventDefault();removeSelected();return;}
  if (e.code==="Escape") {setTool("selecionar");choose([]);placingArrival=false;refreshPanel();draw();return;}
  if (e.code==="KeyV") setTool("selecionar");
  if (e.code==="KeyC") setTool("colocar");
  if (e.code==="KeyB") setTool("pincel");
  if (e.code==="KeyE") setTool("borracha");
  if (e.code==="KeyT") openTest();
  if (e.code==="KeyG") {$("grade").checked=!$("grade").checked;draw();}
  const all=chosen();
  if (!all.length) return;
  const props=all.filter(g=>g.list==="objetos").map(g=>scene.objetos[g.i]);
  if (e.code==="KeyF" && props.length) {remember();for (const o of props) o.espelhar=!o.espelhar;refreshPanel();draw();}
  if ((e.code==="BracketLeft" || e.code==="BracketRight") && props.length) {
    remember();
    for (const o of props) o.escala=Math.max(.25,Math.min(3,Math.round(((o.escala??1)+(e.code==="BracketRight"?.1:-.1))*100)/100));
    refreshPanel();draw();
  }
  const step=e.shiftKey?8:1,arrows={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[e.code];
  if (arrows) {e.preventDefault();remember();for (const g of all) {const o=scene[g.list][g.i];o.x+=arrows[0];o.y+=arrows[1];}draw();}
});
window.addEventListener("keyup",e=>{if (e.code==="Space") spaceHeld=false;});
function doUndo() {
  if (!undo.length) return;
  redo.push(JSON.stringify(currentScene()));
  restoreFrom(undo.pop());dirty=true;
}
function doRedo() {
  if (!redo.length) return;
  undo.push(JSON.stringify(currentScene()));
  restoreFrom(redo.pop());dirty=true;
}

// ---------- Salvar, exportar, importar ----------
async function save() {
  try {
    const clean=normalizeScene(currentScene());
    await storage.setItem(sceneKey(clean.id),JSON.stringify(clean));
    if (clean.base==="vazio") {
      index.cenarios=index.cenarios.filter(e=>e.id!==clean.id);
      index.cenarios.push({id:clean.id,nome:clean.nome});
      index.oficina=clean.id;
      await storage.setItem(sceneIndexKey,JSON.stringify(index));
    }
    dirty=false;
    fillSceneList(clean.id);
    cutOff=cutOffPoints(clean);draw();
    if (cutOff.length) {
      status(`Salvo, mas ${cutOff.length} ponto(s) ficaram sem caminho a pé (marcados com X vermelho): moradores ou o herói não conseguem chegar lá. Afaste ou desligue a colisão do que fecha a passagem.`,"erro");
      return;
    }
    status(`Salvo em ${storage.where}. ${clean.base==="vazio"?"É o cenário da Oficina agora.":"Vale na jornada normal."} Se o jogo estiver aberto, aperte F5 nele para carregar a versão nova.`,"ok");
  } catch (error) {status("Não foi possível salvar: "+error.message,"erro");}
}
$("salvar").onclick=save;
$("desfazer").onclick=doUndo;
$("refazer").onclick=doRedo;
$("exportar").onclick=()=>{
  const blob=new Blob([JSON.stringify(normalizeScene(currentScene()),null,1)],{type:"application/json"});
  const a=document.createElement("a");
  a.href=URL.createObjectURL(blob);a.download=`cenario-${scene.id}.json`;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  status(`Arquivo cenario-${scene.id}.json baixado. Para ele vir junto com o jogo, mande para o Claude ou o Codex.`,"ok");
};
$("importar").onclick=()=>$("arquivo").click();
$("arquivo").onchange=async e=>{
  const file=e.target.files[0];e.target.value="";
  if (!file) return;
  try {
    const next=normalizeScene(JSON.parse(await file.text()));
    remember();setScene(next);fitView();draw();
    status(`${next.nome} importado. Clique em Salvar para o jogo usar.`,"ok");
  } catch (error) {status("Arquivo de cenário inválido: "+error.message,"erro");}
};
$("restaurar").onclick=async()=>{
  if (!builtInScenes[scene.id] && !layeredZones.includes(scene.id)) {status("Este cenário não vem com o jogo; não há outra versão.","erro");return;}
  if (!confirm(`Apagar a sua versão de "${scene.nome}" e voltar à que vem com o jogo?`)) return;
  await storage.removeItem(sceneKey(scene.id));
  loadScene(scene.id);
  status("Voltou à versão que vem com o jogo.","ok");
};
$("cenario").onchange=e=>{
  if (dirty && !confirm("Há alterações não salvas. Trocar de cenário mesmo assim?")) {fillSceneList(scene.id);return;}
  loadScene(e.target.value);
};
$("novo").onclick=()=>{
  $("novo-chao").replaceChildren(new Option("Nenhum","",false,false),...groundTypes.map(t=>new Option(t.nome,t.id,false,t.id==="grama")));
  $("dialogo-novo").showModal();
};
$("dialogo-novo").addEventListener("close",()=>{
  if ($("dialogo-novo").returnValue!=="criar") return;
  const nome=$("novo-nome").value.trim()||"Cenário";
  const base=nome.normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,32)||"cenario";
  let id=base,n=2;
  const taken=new Set(sceneChoices().map(o=>o.id));
  while (taken.has(id)) id=`${base}-${n++}`;
  const w=Number($("novo-largura").value)||800,h=Number($("novo-altura").value)||480;
  const floor=$("novo-chao").value;
  const cols=Math.ceil(w/groundTexture.cell),rows=Math.ceil(h/groundTexture.cell);
  try {
    const next=normalizeScene({formato:1,id,nome,base:"vazio",tamanho:[w,h],chegada:[0,Math.round(h/2-48)],
      chao:floor?{tipos:[floor],linhas:Array.from({length:rows},()=>"0".repeat(cols))}:{tipos:[],linhas:[]},
      objetos:[],criaturas:[],moradores:[],itens:[]});
    setScene(next);fitView();draw();
    undo.length=0;redo.length=0;dirty=true;
    status(`${nome} criado. Monte e clique em Salvar.`,"ok");
  } catch (error) {status(error.message,"erro");}
});
for (const b of document.querySelectorAll("[data-tool]")) b.onclick=()=>setTool(b.dataset.tool);
for (const id of ["grade","colisao","encaixe"]) $(id).onchange=()=>{draw();canvas.focus();};
$("busca").oninput=fillPalette;
window.addEventListener("beforeunload",e=>{if (dirty) e.preventDefault();});

// ---------- Testar no jogo ----------
// Uma partida de Laboratório só na memória: nenhuma jornada salva é lida ou alterada.
let testGame=null;
async function openTest() {
  if (testGame) return;
  let clean;
  try {clean=normalizeScene(currentScene());} catch (error) {status(error.message,"erro");return;}
  $("teste").hidden=false;
  status("Abrindo o teste…");
  const memory=new Map();
  // Os cenários novos salvos vão junto, para as passagens do teste levarem até eles.
  for (const entry of index.cenarios) {
    const text=storage.getItem(sceneKey(entry.id));
    if (text) memory.set(sceneKey(entry.id),text);
  }
  const testStorage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,String(v)),removeItem:k=>memory.delete(k)};
  const scenes=new SceneBook(testStorage);
  scenes.use(clean);
  const { createMapRuntime }=await import("../game/runtime.js");
  const screen=$("tela");
  testGame=await createMapRuntime(screen,{width:960,height:540,title:false,slot:"laboratorio",storage:testStorage,scenes,
    loadImage,openEditor:null,getGamepad:()=>[...(navigator.getGamepads?.()??[])].find(Boolean)??null,
    createVoice:path=>new Audio(new URL("../"+path,import.meta.url))});
  const session=testGame.controls.session;
  const zone=clean.base==="vazio"?"oficina":clean.base;
  // O herói começa no centro da vista do editor, se ali estiver livre; senão na chegada.
  const center=[Math.round(view.x),Math.round(view.y)];
  try {session.place(zone,center);} catch {session.place(zone);}
  session.lab.setHour(Number($("hora").value));
  testGame.start();
  screen.focus();
  status("Testando. Ande com WASD; F2 ou o botão volta ao editor.","ok");
}
function closeTest() {
  testGame?.dispose();
  testGame=null;
  $("teste").hidden=true;
  canvas.focus();
  status("De volta ao editor.");
}
$("testar").onclick=openTest;
$("fechar-teste").onclick=closeTest;
$("hora").onchange=()=>{testGame?.controls.session.lab.setHour(Number($("hora").value));$("tela").focus();};

// ---------- Início ----------
new ResizeObserver(resize).observe(canvas);
fillPalette();
setTool("selecionar");
const asked=new URLSearchParams(location.search).get("cenario");
loadScene(asked && sceneChoices().some(o=>o.id===asked)?asked:"village");
resize();fitView();draw();
status(`Pronto. Escolha uma peça na paleta à esquerda e clique no mapa. Os cenários gravam em ${storage.where}.`);
