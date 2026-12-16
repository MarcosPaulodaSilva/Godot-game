import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { Session } from "../game/session.js";
import { Menus } from "../game/menus.js";
import { MenuCanvas } from "../game/menu-canvas.js";
import { createGameControls } from "../game/controls.js";
import { MemoryStorage } from "../engine/save.js";
import { buildCollision } from "../game/regions.js";
import { groundTypes, sceneFolk, scenePieces } from "../game/data/scene-pieces.js";
import { builtInScenes, cutOffPoints, encodeGround, groundGrid, normalizeScene, objectFootprint, protectedPoints,
  sceneIndexKey, sceneKey, sceneSolids, SceneBook } from "../game/scenes.js";

const root=new URL("../",import.meta.url);
const blank=(extra={})=>({formato:1,id:"teste",nome:"Teste",base:"vazio",tamanho:[480,320],chegada:[0,100],
  chao:{tipos:[],linhas:[]},objetos:[],criaturas:[],itens:[],...extra});
const storageWith=(...scenes)=>{
  const storage=new MemoryStorage();
  for (const scene of scenes) storage.setItem(sceneKey(scene.id),JSON.stringify(scene));
  return storage;
};

test("a leitura por quadro reaproveita a camada e segue alterações, remoções e testes do editor",()=>{
  const storage=storageWith({...builtInScenes.village,nome:"A praça"});
  const book=new SceneBook(storage);
  const original=book.forZone("village");
  assert.equal(original.nome,"A praça");
  assert.equal(book.forZone("village"),original);
  const edit=book.scene("village");
  edit.nome="A praça reformada";
  assert.equal(original.nome,"A praça");
  storage.setItem(sceneKey("village"),JSON.stringify(edit));
  const revised=book.forZone("village");
  assert.equal(revised.nome,edit.nome);
  assert.notEqual(revised,original);
  storage.setItem(sceneKey("village"),null);
  assert.deepEqual(book.forZone("village"),normalizeScene(builtInScenes.village));
  assert.equal(book.use(edit),book.forZone("village"));
});

test("a Oficina troca de camada com o índice mesmo sem reiniciar a sessão",()=>{
  const storage=storageWith(blank(),blank({id:"outra"}));
  const book=new SceneBook(storage);
  storage.setItem(sceneIndexKey,JSON.stringify({oficina:"teste"}));
  const first=book.forZone("oficina");
  assert.equal(first.id,"teste");
  assert.equal(book.forZone("oficina"),first);
  storage.setItem(sceneIndexKey,JSON.stringify({oficina:"outra"}));
  assert.equal(book.forZone("oficina").id,"outra");
  assert.equal(book.forZone("oficina","teste").id,"teste");
});

test("a paleta e as texturas do editor apontam para arquivos que existem",()=>{
  for (const piece of scenePieces) assert.ok(existsSync(new URL(`assets/new-world/prop/${piece.id}.png`,root)),piece.id);
  for (const type of groundTypes) assert.ok(existsSync(new URL(`assets/cenario/chao/${type.id}.png`,root)),type.id);
  assert.ok(existsSync(new URL("editor/index.html",root)) && existsSync(new URL("editor/editor.js",root)));
});

test("os cenários que vêm com o jogo são válidos e nenhum objeto deles perde a colisão",()=>{
  for (const [id,raw] of Object.entries(builtInScenes)) {
    const scene=normalizeScene(raw);
    assert.equal(scene.id,id);
    const keep=scene.base==="vazio"?[scene.chegada]:protectedPoints(scene.base);
    assert.deepEqual(sceneSolids(scene,keep).skipped,[],id);
  }
});

test("o formato do cenário recusa dados estragados com mensagem clara",()=>{
  assert.throws(()=>normalizeScene({...blank(),formato:2}),/Formato/);
  assert.throws(()=>normalizeScene({...blank(),id:"Com Espaço"}),/Nome/);
  assert.throws(()=>normalizeScene({...blank(),base:"village",id:"outro"}),/id da região/);
  assert.throws(()=>normalizeScene(blank({objetos:[{peca:"dragao",x:0,y:0}]})),/Objeto inválido/);
  assert.throws(()=>normalizeScene(blank({objetos:[{peca:"oak",x:9000,y:0}]})),/Objeto inválido/);
  assert.throws(()=>normalizeScene(blank({criaturas:[{tipo:"guardian",x:0,y:0}]})),/Criatura/);
  assert.throws(()=>normalizeScene(blank({itens:[{item:"red_tonic",qtd:0,x:0,y:0}]})),/Item/);
  assert.throws(()=>normalizeScene(blank({chao:{tipos:["lava"],linhas:["0"]}})),/Chão/);
  assert.throws(()=>normalizeScene(blank({chao:{tipos:["grama"],linhas:["01"]}})),/Chão/);
});

test("o chão grava em linhas compactas e volta igual",()=>{
  const scene=normalizeScene(blank());
  const grid=groundGrid(scene),cells=new Array(grid.cols*grid.rows).fill(null);
  cells[0]="grama";cells[3]="agua";cells[grid.cols+1]="calcada";
  const chao=encodeGround(cells,grid.cols,grid.rows);
  assert.deepEqual(chao,{tipos:["grama","agua","calcada"],linhas:["0..1",".2"]});
  const back=groundGrid(normalizeScene(blank({chao})));
  assert.equal(back.at(0,0),"grama");assert.equal(back.at(3,0),"agua");assert.equal(back.at(1,1),"calcada");
  assert.equal(back.at(2,0),null);assert.equal(back.at(5,9),null);
});

test("objetos sólidos e água bloqueiam o corpo; pontos importantes nunca ficam presos",()=>{
  const water={tipos:["agua"],linhas:[...Array(3)].map(()=>"").concat(["0000"])};
  const scene=normalizeScene(blank({chao:water,objetos:[{peca:"well",x:100,y:0},{peca:"oak",x:0,y:100},{peca:"flowers",x:-100,y:0,solido:false}]}));
  const {rects,skipped}=sceneSolids(scene,[scene.chegada]);
  assert.deepEqual(skipped,[1],"o carvalho em cima da chegada não bloqueia");
  assert.equal(rects.length,2,"o poço e a faixa de água");
  const s=new Session({storage:storageWith(scene)});
  s.scenery.use(scene);
  s.place("oficina");
  assert.deepEqual([s.player.x,s.player.y],[0,100]);
  assert.ok(s.collision.blocked(100,-3,7),"o poço bloqueia");
  assert.ok(!s.collision.blocked(-100,-3,7),"canteiro marcado como não sólido");
  assert.ok(s.collision.blocked(-210,-100,7),"água bloqueia");
  // Footprint covers only the base of the sprite, not its top.
  const [,y,,h]=objectFootprint(scene.objetos[0]);
  assert.ok(y+h===0 && h<20);
});

test("Grünwald usa o cenário salvo pelo jogador e protege chegadas e postos",()=>{
  const village=normalizeScene({...builtInScenes.village,objetos:[{peca:"crate",x:-140,y:20},{peca:"inn",x:0,y:90}]});
  const s=new Session({storage:storageWith(village)});
  assert.equal(s.zone,"village");
  assert.equal(s.worldView().scenery.objetos.length,2);
  const [x,y,w,h]=objectFootprint(village.objetos[0]);
  assert.ok(s.collision.blocked(x+w/2,y+h/2,3),"o caixote bloqueia");
  assert.ok(!buildCollision("village").blocked(x+w/2,y+h/2,3),"sem o cenário o lugar é livre");
  assert.ok(!s.collision.blocked(0,90,7),"a estalagem por cima da chegada não prende ninguém");
  // A broken stored scene falls back to the one that ships with the game.
  const broken=new MemoryStorage();broken.setItem(sceneKey("village"),"{quebrado");
  assert.deepEqual(new SceneBook(broken).forZone("village"),normalizeScene(builtInScenes.village));
});

test("o mapa da Oficina usa as dimensões e o nome do cenário aberto",()=>{
  const scene=normalizeScene(blank({id:"arena",nome:"Arena ampla",tamanho:[1200,800],chegada:[540,100]}));
  const s=new Session({storage:storageWith(scene),slot:"laboratorio"});
  s.scenery.use(scene);
  s.place("oficina");
  const menu=new Menus(s);
  menu.key("Escape");
  assert.ok(menu.action("map"));
  const map=menu.model();
  assert.deepEqual(map.size,[1200,800]);
  assert.equal(map.zone,"Oficina de cenários · Arena ampla");
  assert.deepEqual(map.player,{x:540,y:100});
});

test("a Oficina joga o cenário marcado, com criaturas e itens que voltam a cada visita",()=>{
  const scene=normalizeScene(blank({id:"arena",criaturas:[{tipo:"wolf",x:150,y:-80}],itens:[{item:"red_tonic",qtd:2,x:12,y:100}]}));
  const storage=storageWith(scene);
  storage.setItem(sceneIndexKey,JSON.stringify({cenarios:[{id:"arena",nome:"Arena"}],oficina:"arena"}));
  const s=new Session({storage,slot:"laboratorio"});
  s.lab.visit("oficina");
  assert.equal(s.enemies.length,1);
  assert.equal(s.enemies[0].kind,"wolf");
  const pile=s.worldView().ground.find(p=>p.id==="red_tonic");
  assert.ok(pile);
  const before=s.campaign.bag.red_tonic??0;
  assert.ok(s.interact(pile.key));
  assert.equal(s.campaign.bag.red_tonic,before+2);
  assert.ok(!s.worldView().ground.some(p=>p.key===pile.key),"recolhido some do chão");
  // Save and load inside the workshop keeps the finds.
  s.save();
  const again=new Session({storage,slot:"laboratorio"});
  assert.ok(again.load());
  assert.equal(again.zone,"oficina");
  assert.ok(!again.worldView().ground.some(p=>p.key===pile.key));
  again.place("oficina");
  assert.ok(again.worldView().ground.some(p=>p.key===pile.key),"na Oficina os itens voltam a cada visita");
});

test("um objeto novo em cima de onde o herói foi salvo não o prende ao carregar",()=>{
  const storage=new MemoryStorage();
  const s=new Session({storage});
  s.place("village",[-250,75]);
  s.save();
  storage.setItem(sceneKey("village"),JSON.stringify({...builtInScenes.village,objetos:[{peca:"cottage",x:-250,y:95}]}));
  const again=new Session({storage});
  assert.ok(again.load());
  assert.ok(!again.collision.blocked(again.player.x,again.player.y,again.player.r));
});

test("o título oferece o Editor de cenários quando o host sabe abri-lo",()=>{
  let opened=0;
  const controls=createGameControls({title:true,openEditor:()=>{opened++;return true;}});
  assert.equal(controls.panel.menus.model().editor,true);
  assert.ok(controls.panel.menus.action("editor"));
  assert.equal(opened,1);
  const plain=new Menus(new Session());
  plain.page="title";
  assert.equal(plain.model().editor,false);
  assert.equal(plain.action("editor"),false);
  const texts=[],ctx={fillText(t){texts.push(t);},measureText(t){return {width:t.length*8};},save(){},restore(){},fillRect(){},strokeRect(){},beginPath(){},rect(){},clip(){}};
  new MenuCanvas(controls.panel.menus).draw(ctx,960,540);
  assert.ok(texts.includes("Editor de cenários"),texts.join(" / "));
});

test("o editor só usa chaves de armazenamento aceitas pelo Jogar Projeto R",()=>{
  const go=readFileSync(new URL("../../tools/jogar/main.go",import.meta.url),"utf8");
  const pattern=new RegExp(go.match(/saveKey = regexp\.MustCompile\(`([^`]+)`\)/)[1]);
  for (const key of [sceneKey("village"),sceneKey("city"),sceneKey("minha-vila-2"),sceneIndexKey]) assert.match(key,pattern);
});

test("uma passagem do editor leva de Grünwald a um cenário novo e traz de volta ao mesmo ponto",()=>{
  const arena=normalizeScene(blank({id:"arena",objetos:[{peca:"gateArch",x:0,y:60,solido:false,destino:"voltar"}]}));
  const village=normalizeScene({...builtInScenes.village,objetos:[{peca:"gateArch",x:-140,y:20,destino:"arena"}]});
  const storage=storageWith(arena,village);
  const s=new Session({storage});
  const menus=new Menus(s);
  s.place("village",[-140,40]);
  const door=s.worldView().interaction;
  assert.equal(door,"Entrar em Teste");
  assert.ok(menus.talk(s.nearestInteraction()));
  assert.equal(s.zone,"oficina");
  assert.deepEqual([s.player.x,s.player.y],[0,100],"chega na chegada do cenário");
  assert.ok(menus.page===null || menus.page===undefined,"atravessar não abre conversa");
  s.place("oficina",[0,80]);
  assert.equal(s.worldView().interaction,"Voltar para Grünwald");
  // Saving inside the new scene and loading again keeps the scene and the way back.
  s.save();
  const again=new Session({storage});
  assert.ok(again.load());
  assert.equal(again.sceneHere().id,"arena");
  again.place("oficina",[0,80]);
  assert.ok(again.interact(again.nearestInteraction()).moved);
  assert.equal(again.zone,"village");
  assert.deepEqual([again.player.x,again.player.y],[-140,40]);
  assert.equal(again.campaign.flags.workshop,undefined);
});

test("passagem para um lugar que não existe avisa e não leva",()=>{
  const village=normalizeScene({...builtInScenes.village,objetos:[{peca:"gateArch",x:-140,y:20,destino:"sumiu"}]});
  const s=new Session({storage:storageWith(village)});
  s.place("village",[-140,40]);
  const answer=s.interact(s.nearestInteraction());
  assert.match(answer.text,/não leva/);
  assert.equal(s.zone,"village");
  assert.throws(()=>normalizeScene(blank({objetos:[{peca:"oak",x:0,y:0,destino:"Lugar Errado"}]})),/Destino/);
});

test("o Salão e o Arquivo aceitam uma camada do editor sem fechar a porta do Arquivo",()=>{
  const hall=normalizeScene({formato:1,id:"hall",nome:"Salão",base:"hall",chao:{tipos:["lajes"],linhas:["0000"]},
    objetos:[{peca:"archiveCase",x:-200,y:120},{peca:"barrels",x:262,y:150}],criaturas:[],itens:[]});
  const s=new Session({storage:storageWith(hall)});
  s.place("hall");
  assert.equal(s.worldView().scenery.id,"hall");
  assert.ok(s.collision.blocked(-200,115,5),"a estante bloqueia");
  assert.ok(!s.collision.blocked(262,145,5),"barris diante da porta do Arquivo não fecham a passagem");
  assert.equal(new SceneBook(new MemoryStorage()).forZone("crypt").base,"crypt");
});

test("o editor avisa quando objetos fecham o caminho de moradores e passagens",()=>{
  for (const raw of Object.values(builtInScenes)) assert.deepEqual(cutOffPoints(normalizeScene(raw)),[]);
  const fenced=normalizeScene({...builtInScenes.city,objetos:[{peca:"bench",x:-49,y:-10},{peca:"bench",x:50,y:-10}]});
  assert.ok(cutOffPoints(fenced).length>5,"bancos dos dois lados da fonte fecham a avenida");
});

test("a camada da cripta vale nas três plantas e nunca fecha portões nem a saída",()=>{
  const scene=normalizeScene(builtInScenes.crypt);
  assert.deepEqual(sceneSolids(scene,protectedPoints("crypt")).skipped,[]);
  for (const seed of [0,1,2]) {
    const s=new Session();
    s.campaign.expedition={seed,layoutVersion:3,encounterVersion:3};
    s.place("crypt");
    assert.ok(s.worldView().scenery.objetos.length>10);
    assert.ok(!s.collision.blocked(0,280,7),"chegada livre");
  }
  assert.deepEqual(cutOffPoints(normalizeScene(builtInScenes.crypt)),[],"nenhuma porta ou ponto fica sem caminho");
  // An object in the doorway of the Sentinel's grate is kept from blocking it.
  const gate=normalizeScene({...builtInScenes.crypt,objetos:[{peca:"sarcophagus",x:0,y:-650}]});
  assert.deepEqual(sceneSolids(gate,protectedPoints("crypt")).skipped,[0]);
});

test("a Oficina tem dia, noite, tempo e música, sem trazer os ataques noturnos da vila",()=>{
  const scene=normalizeScene(blank({id:"praca",objetos:[{peca:"lantern",x:40,y:40}]}));
  const storage=storageWith(scene);
  storage.setItem(sceneIndexKey,JSON.stringify({cenarios:[{id:"praca",nome:"Praça"}],oficina:"praca"}));
  const s=new Session({storage,slot:"laboratorio"});
  s.lab.visit("oficina");
  s.lab.setHour(22);
  assert.equal(s.outdoors,true);
  assert.equal(s.environment.night,true);
  assert.ok(s.environment.weather,"o céu da Oficina segue o tempo do jogo");
  for (let i=0;i<120;i++) s.step(1/30);
  assert.equal(s.zone,"oficina");
  assert.equal(s.enemies.length,0,"a noite da Oficina não chama sombras nem bandidos");
});

test("moradores do editor: figura conhecida, fala aparada, espelho guardado e cenário antigo sem a lista",()=>{
  const base={formato:1,id:"praca",nome:"Praça",base:"vazio",tamanho:[400,300],chao:{tipos:[],linhas:[]},objetos:[],criaturas:[],itens:[]};
  assert.deepEqual(normalizeScene(base).moradores,[],"cenário salvo antes da 0.10.89 continua valendo");
  const scene=normalizeScene({...base,moradores:[{figura:"worker",x:10,y:-20,fala:"  Bom   dia,\n forasteiro! ",espelhar:true},{figura:"guard",x:0,y:0,fala:""}]});
  assert.deepEqual(scene.moradores,[{figura:"worker",x:10,y:-20,fala:"Bom dia, forasteiro!",espelhar:true},{figura:"guard",x:0,y:0}]);
  assert.equal(normalizeScene({...base,moradores:[{figura:"worker",x:0,y:0,fala:"x".repeat(400)}]}).moradores[0].fala.length,140);
  assert.throws(()=>normalizeScene({...base,moradores:[{figura:"konrad",x:0,y:0}]}),/Morador inválido/);
  assert.throws(()=>normalizeScene({...base,moradores:[{figura:"worker",x:900,y:0}]}),/Morador inválido/);
  assert.throws(()=>normalizeScene({...base,moradores:Array.from({length:25},()=>({figura:"worker",x:0,y:0}))}),/moradores/);
  for (const f of sceneFolk) assert.ok(existsSync(new URL(`../assets/new-world/actor/${f.id}.png`,import.meta.url)),f.id);
});
