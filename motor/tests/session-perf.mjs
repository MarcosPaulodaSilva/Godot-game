import test from "node:test";
import assert from "node:assert/strict";
import { Session } from "../game/session.js";
import { normalizeScene, sceneIndexKey, sceneKey, scenePileKey } from "../game/scenes.js";
import { MemoryStorage } from "../engine/save.js";

test("a Oficina prepara as pilhas uma vez por quadro e atualiza o alvo após a coleta",t=>{
  const scene=normalizeScene({formato:1,id:"arena",nome:"Arena",base:"vazio",tamanho:[480,320],
    chegada:[0,100],chao:{tipos:[],linhas:[]},objetos:[],criaturas:[],
    itens:Array.from({length:24},(_,i)=>({item:"red_tonic",qtd:2,x:12+i*8,y:100}))});
  const storage=new MemoryStorage();
  storage.setItem(sceneKey(scene.id),JSON.stringify(scene));
  storage.setItem(sceneIndexKey,JSON.stringify({cenarios:[{id:"arena",nome:"Arena"}],oficina:"arena"}));
  const s=new Session({storage,slot:"laboratorio"});
  s.lab.visit("oficina");
  const piles=t.mock.method(s,"scenePiles");
  const first=s.worldView();
  assert.equal(first.ground.length,24);
  assert.equal(first.ground[0].near,true);
  assert.deepEqual(first.interactionPoint,{x:12,y:100});
  assert.match(first.interaction,/×2$/);
  assert.equal(piles.mock.callCount(),1);
  assert.ok(s.interact(scenePileKey(scene,0)));
  const next=s.worldView();
  assert.equal(next.ground.length,23);
  assert.equal(next.ground[0].key,scenePileKey(scene,1));
  assert.equal(next.ground[0].near,true);
  assert.deepEqual(next.interactionPoint,{x:20,y:100});
  assert.equal(first.ground.length,24);
});
