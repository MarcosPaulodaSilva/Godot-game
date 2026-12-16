import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Session } from "../game/session.js";
import { buildCollision, cryptBraziers, cryptChamberOf, cryptChamberRect, cryptDoors, cryptEnemies, cryptScenery, regions, travelOffer } from "../game/regions.js";
import { cryptChambers, cryptPath } from "../game/data/crypt-chambers.js";
import { route } from "../game/routes.js";
import { cryptWarning } from "../game/crypt-effects.js";
import { createEnemy, projectileAngles } from "../game/combat.js";

const dt=1/60;
const tick=(g,n,input)=>{for (let i=0;i<n;i++) g.step(dt,input);};

const point=([x,y])=>({x,y});
const stairsOf=(i,variant)=>{
  const door=cryptDoors(i,variant).find(d=>d.side==="south");
  return {x:(door.span[0]+door.span[1])/2,y:door.at-30};
};

test("a cripta é uma sequência de câmaras separadas, cada uma maior que a tela",()=>{
  // Rock between every chamber: the camera (640 x 360 units) never shows the next one.
  const rects=cryptChambers.map((c,i)=>cryptChamberRect(i));
  for (const [i,a] of rects.entries()) {
    assert.ok(a.w>=640 && a.h>=360,cryptChambers[i].id);
    for (const b of rects.slice(i+1))
      assert.ok(a.x+a.w<=b.x || b.x+b.w<=a.x || a.y+a.h<=b.y || b.y+b.h<=a.y,"câmaras sobrepostas");
  }
  const offsets=new Set();
  for (const seed of [1038,1039,1040]) {
    const variant=seed%3;
    offsets.add(cryptDoors(1,variant).map(d=>d.span[0]).join(","));
    for (const [i] of cryptChambers.entries()) {
      const collision=buildCollision("crypt",{},seed,i),start=stairsOf(i,variant);
      // Every door of the chamber and every point inside it can be reached from its stairs.
      for (const door of cryptDoors(i,variant)) {
        const goal={x:(door.span[0]+door.span[1])/2,y:door.at-door.direction*16};
        assert.ok(route(collision,start,goal,7).length,`${seed} ${cryptChambers[i].id} ${door.id}`);
      }
      for (const [id,site] of Object.entries(regions.crypt.sites)) if (cryptChamberOf(...site)===i)
        assert.ok(route(collision,start,point(site),7).length,id);
      const roster=cryptEnemies({seed,encounterVersion:3}).filter(([, ,x,y])=>cryptChamberOf(x,y)===i);
      assert.equal(roster.length,[4,5,4,6,6][i]);
      assert.ok(roster.some(([,kind])=>kind==="rune_shard"));
      assert.ok(roster.some(([,kind])=>kind==="rune_wisp"));
      for (const [index,def] of roster.entries()) {
        const {id,x,y,r}=createEnemy(def);
        assert.equal(collision.blocked(x,y,r),false,id);
        assert.ok(route(collision,start,{x,y},7).length,id);
        assert.ok(Math.hypot(x-start.x,y-start.y)>150,id);
        for (const [other,,ox,oy] of roster.slice(index+1))
          assert.ok(Math.hypot(x-ox,y-oy)>54,`${id} / ${other}`);
      }
    }
  }
  assert.equal(offsets.size,3,"cada planta muda o lugar das grades");
  // The path: entrance, Sentinel, Colossus, Guardian; the ossuary hangs off the Sentinel's hall.
  assert.deepEqual(cryptPath.map(i=>cryptChambers[i].enemies.map(([id])=>id).find(id=>/sentry|captain|guardian/.test(id))??null),
    [null,"crypt-sentry","crypt-captain","crypt-guardian"]);
});

test("retomar uma expedição antiga conserva a guarnição até a próxima incursão",()=>{
  const g=new Session({slot:"laboratorio"});
  g.beginExpedition();
  g.campaign.expedition.encounterVersion=2;
  g.place("crypt",[0,280]);
  g.enemies[0].hp=7;
  g.save();
  assert.ok(g.load());
  assert.equal(g.enemies[0].hp,7);
  g.place("crypt",cryptChambers[1].center);
  assert.deepEqual(g.enemies.map(e=>e.id),["crypt-sentry","crypt-keystone"]);
  g.campaign.expedition.finished=true;
  g.place("village");
  g.beginExpedition();
  g.place("crypt",[0,280]);
  assert.equal(g.enemies.length,4);
});

test("a expedição reabre a mesma planta e um save da cripta antiga continua na câmara certa",()=>{
  const g=new Session({slot:"laboratorio"});
  g.beginExpedition();
  g.campaign.expedition.seed=1039;
  g.cleared["crypt-sentry"]=true;
  g.lab.visit("crypt","crypt_altar");
  assert.equal(g.cryptHere().chamber,3);
  assert.ok(g.enemies.some(e=>e.id==="crypt-captain"));
  const current=g.snapshot();
  g.save();
  g.lab.visit("village");
  assert.ok(g.load());
  assert.equal(g.cryptHere().chamber,3);
  assert.equal(g.view().expedition.stages.find(stage=>!stage.cleared).id,"crypt-captain");
  assert.equal(g.view().expedition.name,"Passagens da Vigília");
  assert.equal(travelOffer({id:"crypt_exit",to:"village"},g.campaign,g.cleared).allowed,false);
  // A save from 0.10.94: one room, the hero past the first gate, a creature mid-fight.
  current.campaign.expedition.layoutVersion=2;
  Object.assign(current.player,{x:104,y:100});
  current.enemies=[{...current.enemies[0],x:46,y:5}];
  current.encounters={crypt:{scope:"1:1039",living:{"crypt-captain":{x:46,y:5,hp:3}}}};
  g.restore(current);
  assert.equal(g.zone,"crypt");
  assert.equal(g.campaign.expedition.layoutVersion,3);
  assert.equal(g.cryptHere().chamber,3,"o herói segue da câmara do Colosso");
  assert.equal(g.collision.blocked(g.player.x,g.player.y,7),false);
  const captain=g.enemies.find(e=>e.id==="crypt-captain");
  assert.equal(captain.hp,captain.maxHp,"o Colosso desperta de novo no posto da câmara nova");
});

test("os objetos da cripta barram o corpo e deixam as interações no piso livre",()=>{
  const s=new Session({slot:"laboratorio"});
  for (const seed of [1038,1039,1040]) for (const [i] of cryptChambers.entries()) {
    const collision=buildCollision("crypt",{},seed,i);
    for (const {x,y,depth} of [...cryptScenery,...cryptBraziers]) if (cryptChamberOf(x,y)===i)
      assert.equal(collision.blocked(x,y-depth/2,7),true);
    for (const [x,y] of Object.values(regions.crypt.sites)) if (cryptChamberOf(x,y)===i)
      assert.equal(collision.blocked(x,y,7),false);
  }
  s.beginExpedition();
  s.lab.visit("crypt","crypt_inscription");
  assert.equal(s.worldView().interaction,"Inscrições da cripta");
  assert.match(s.interact("crypt_inscription").text,/Colosso/);
});

function encounter(kind,half=false) {
  const g=new Session({slot:"laboratorio"});
  g.lab.visit("crypt");
  const e=createEnemy([`crypt-${kind}`,kind,0,236]);
  if (half) e.hp=e.maxHp/2;
  g.enemies=[e];
  e.techniqueWait=0;
  g.step(dt);
  return {g,e};
}

test("investida do Colosso mantém a direção do aviso e permite desvio lateral ou aparo",()=>{
  const {g,e}=encounter("captain");
  const [warning]=g.view().expedition.danger;
  assert.equal(warning.shape,"lane");
  assert.equal(warning.dx,0);
  assert.equal(warning.dy,1);
  g.save();
  tick(g,22,{x:1});
  assert.equal(e.technique.dx,0);
  assert.match(cryptWarning(g.worldView()).instruction,/faixa/);
  assert.ok(!g.drainFeedback().some(c=>c.type==="cryptImpact"));
  tick(g,28);
  assert.equal(g.player.hp,g.player.maxHp);
  assert.ok(e.y>236);
  const impacts=g.drainFeedback().filter(c=>c.type==="cryptImpact");
  assert.equal(impacts.length,1);
  assert.deepEqual([impacts[0].shape,impacts[0].y,impacts[0].range],["lane",236,warning.range]);
  assert.equal(g.view().expedition.danger.length,0);

  const parry=encounter("captain");
  tick(parry.g,46);
  const hp=parry.g.player.hp;
  tick(parry.g,5,{secondaryHeld:true,aim:parry.e});
  assert.equal(parry.g.player.hp,hp);
  assert.equal(parry.e.y,236);
  assert.ok(parry.e.recovery>1);

  const face=encounter("captain");
  tick(face.g,50);
  assert.ok(face.g.player.hp<face.g.player.maxHp);
  assert.ok(Math.hypot(face.g.player.x,face.g.player.y-280)<=23.01);
});

test("a onda do Guardião cresce na segunda fase e a esquiva no impacto evita dano",()=>{
  const first=encounter("guardian");
  const second=encounter("guardian",true);
  assert.equal(first.e.technique.phase,1);
  assert.equal(second.e.technique.phase,2);
  assert.ok(second.e.technique.range>first.e.technique.range);
  assert.ok(second.e.technique.duration<first.e.technique.duration);
  first.g.step(dt,{attack:true,aim:first.e});
  tick(first.g,10);
  assert.ok(first.e.hp<first.e.maxHp);
  assert.ok(first.e.technique,"Golpe normal não cancela a onda carregada");
  tick(first.g,50,{secondaryHeld:true,aim:first.e});
  assert.ok(first.g.player.hp<first.g.player.maxHp,"O escudo é insuficiente contra a onda");
  const hp=second.g.player.hp;
  tick(second.g,39);
  second.g.step(dt,{dash:true,x:1});
  tick(second.g,8);
  assert.equal(second.g.player.hp,hp);
  assert.equal(second.g.view().expedition.danger.length,0);
});

test("carregar a partida no meio do aviso preserva o tempo e a área da onda",()=>{
  const {g}=encounter("guardian",true);
  tick(g,12);
  const before=g.view().expedition.danger;
  g.save();
  tick(g,55);
  assert.equal(g.view().expedition.danger.length,0);
  assert.ok(g.load());
  assert.deepEqual(g.view().expedition.danger,before);
  tick(g,35);
  assert.ok(g.player.hp<g.player.maxHp);
  assert.equal(g.view().expedition.danger.length,0);
});

test("carregar um aviso incompleto do Guardião recupera a cópia válida",()=>{
  const {g}=encounter("guardian",true);
  const {saves,slot}=g;
  const key=saves.key(slot);
  const warning=g.view().expedition.danger;
  g.save();
  tick(g,12);
  g.save();
  const damaged=JSON.parse(saves.storage.getItem(key));
  delete damaged.state.enemies[0].technique.damage;
  saves.storage.setItem(key,JSON.stringify(damaged));

  assert.ok(g.load());
  assert.equal(saves.recovered,slot);
  assert.deepEqual(g.view().expedition.danger,warning);
  tick(g,50);
  assert.ok(g.player.hp>0 && g.player.hp<g.player.maxHp);
});

test("as três plantas abrigam a guarnição rúnica e cada forma tem um sprite",()=>{
  for (const seed of [1038,1039,1040]) {
    const g=new Session({slot:"laboratorio"});
    g.beginExpedition();
    g.campaign.expedition.seed=seed;
    const group=[];
    for (const [i] of cryptChambers.entries()) {
      g.lab.visit("crypt");
      g.place("crypt",[stairsOf(i,seed%3).x,stairsOf(i,seed%3).y]);
      for (const actor of g.view().expedition.actors) {
        assert.equal(cryptChamberOf(actor.x,actor.y),i,"só a câmara do herói desperta");
        assert.equal(g.collision.blocked(actor.x,actor.y,7),false,actor.id);
        group.push(actor);
      }
    }
    assert.equal(group.length,25);
    assert.equal(new Set(group.map(actor=>actor.id)).size,25);
    assert.deepEqual([...new Set(group.map(e=>e.sprite))].sort(),
      ["rune_colossus","rune_guardian","rune_sentry","rune_shard","rune_wisp"]);
    for (const sprite of new Set(group.map(e=>e.sprite))) {
      const header=readFileSync(new URL(`../assets/actors/${sprite}.png`,import.meta.url));
      assert.equal(header.subarray(1,4).toString(),"PNG");
    }
    assert.equal(cryptEnemies({...g.campaign.expedition,encounterVersion:undefined}).length,4);
    const old=cryptEnemies({...g.campaign.expedition,encounterVersion:2});
    assert.equal(old.length,10);
    assert.deepEqual(cryptEnemies(g.campaign.expedition).slice(0,10),old);
  }
});

test("o Guardião marca duas posições em sequência e Konrad sai da primeira runa",()=>{
  const {g,e}=encounter("guardian",true);
  e.technique=null;
  e.techniqueWait=0;
  g.campaign.flags.konradDuty="follow";
  g.residents.konrad={x:5,y:280,r:6,inside:false,frame:0,activity:"acompanhando"};
  g.step(dt);
  const [first]=g.view().expedition.danger;
  assert.equal(first.shape,"rune");
  assert.match(cryptWarning(g.worldView()).title,/1\/2/);
  assert.deepEqual([first.x,first.y],[0,280]);
  assert.equal(g.residents.konrad.activity,"afastando-se da runa");
  const hp=g.player.hp;
  tick(g,22,{x:1});
  tick(g,36);
  const [second]=g.view().expedition.danger;
  assert.equal(second.shape,"rune");
  assert.equal(second.remaining,0);
  assert.match(cryptWarning(g.worldView()).title,/2\/2/);
  const release=g.drainFeedback().find(c=>c.type==="cryptImpact");
  assert.deepEqual([release.x,release.y,release.range],[first.x,first.y,first.range]);
  assert.ok(second.x>first.x+first.range);
  assert.equal(g.player.hp,hp);
  assert.equal(g.campaign.flags.konradHp,undefined);
  g.save();
  assert.ok(g.load());
  assert.deepEqual(g.view().expedition.danger,[second]);
  tick(g,22,{x:1});
  tick(g,30);
  assert.equal(g.player.hp,hp);
  assert.equal(g.view().expedition.danger.length,0);
});

test("Sentinela dos Glifos abre um leque de orbes distinto de uma Fagulha Rúnica",()=>{
  const s=new Session({slot:"laboratorio"});
  s.lab.visit("crypt");
  const {x,y}=s.player;
  const sentry=createEnemy(["crypt-sentry","sentry",x,y-80]);
  s.enemies=[sentry];
  s.step(dt);
  assert.match(cryptWarning(s.worldView()).title,/Salva tripla/);
  tick(s,53);
  assert.equal(s.projectiles.length,0);
  s.step(dt);
  assert.equal(s.projectiles.length,3);
  for (const [i,shot] of s.projectiles.entries())
    assert.ok(Math.abs(Math.atan2(-shot.vx,shot.vy)-projectileAngles(sentry.id)[i])<1e-6);
  assert.ok(s.projectiles.every(p=>p.type==="orb" && p.owner===sentry.id));
  assert.ok(s.projectiles[0].vx>0 && s.projectiles[2].vx<0);
  const wisp=createEnemy(["wisp-test","rune_wisp",x,y-80]);
  wisp.windup=dt;
  s.enemies=[wisp];
  s.projectiles=[];
  s.step(dt);
  assert.equal(s.projectiles.length,1);
});

test("esquivar para trás perto da escada não abre a volta à vila",()=>{
  const g=new Session({slot:"laboratorio"});
  g.lab.visit("crypt");
  g.player.y=275;
  g.player.stamina=100;
  tick(g,20,{y:1,dash:true});
  assert.equal(g.zone,"crypt");
  assert.equal(g.pendingTravel,null);
  assert.ok(g.player.y<310);
  // Outside an expedition (Laboratório) the stairs simply lead up, without a travel panel.
  tick(g,40,{y:1});
  assert.equal(g.zone,"village");
  assert.equal(g.pendingTravel,null);
});

test("dentro da expedição a escada só abre depois do Guardião, e a saída norte leva direto à vila",()=>{
  const g=new Session({slot:"laboratorio"});
  g.beginExpedition();
  g.lab.visit("crypt");
  tick(g,60,{y:1});
  assert.equal(g.zone,"crypt");
  assert.equal(g.pendingTravel,null);
  assert.match(g.notices.at(-1).text,/Guardião/);
  assert.equal(g.sceneProgress().gates.find(gate=>gate.side==="south").open,false,"a grade da escada aparece fechada");
  g.cleared["crypt-guardian"]=true;
  g.lab.visit("crypt","crypt_reliquary");
  const exit=cryptDoors(4).find(d=>d.id==="crypt_exit");
  Object.assign(g.player,{x:(exit.span[0]+exit.span[1])/2,y:exit.at+12});
  tick(g,30,{y:-1});
  assert.equal(g.zone,"village");
  assert.equal(g.campaign.expedition.finished,true);
});

test("a cripta orienta até os três guardiões sem apagar a missão escolhida na vila",()=>{
  const s=new Session({slot:"laboratorio"});
  s.trackQuest("road");
  s.beginExpedition();s.lab.visit("crypt");
  for (const [id,name] of [["crypt-sentry","Sentinela"],["crypt-captain","Colosso"],["crypt-guardian","Guardião"]]) {
    const v=s.worldView();
    assert.equal(v.objective.title,"Saída da cripta");
    assert.ok(v.objective.instruction.includes(name));
    assert.ok(v.guide.length);
    assert.equal(s.campaign.trackedQuest,"road");
    s.cleared[id]=true;
  }
  assert.equal(s.worldView().objective.id,"road");
  assert.match(s.worldView().objective.instruction,/Konrad/);
  s.lab.visit("crypt","crypt_reliquary");
  assert.match(s.worldView().objective.instruction,/relicário/);
  s.interact("crypt_reliquary","claim");
  assert.match(s.worldView().objective.instruction,/Konrad/);
});

test("só as esferas iluminam o chão em voo e inimigos dissipados apagam",async()=>{
  const {cryptLights}=await import("../game/crypt-light.js");
  const lights=cryptLights({
    enemies:[{kind:"rune_wisp",x:10,y:30,hp:0},{kind:"rune_shard",x:20,y:40,fading:true}],
    projectiles:[{type:"arrow",x:30,y:50},{type:"orb",x:40,y:60}]
  },[]);
  assert.deepEqual(lights.map(l=>[l.x,l.y]),[[40,60]]);
});

test("o altar preserva a luz com vida e fôlego cheios, até em uma confirmação tardia",()=>{
  const s=new Session({slot:"laboratorio"});
  s.beginExpedition();
  s.lab.visit("crypt","crypt_altar");
  assert.match(s.worldView().interactionAction,/bloqueado/);
  s.cleared["crypt-captain"]=true;
  s.player.hp=s.player.maxHp;
  s.player.stamina=s.maxStamina();
  assert.equal(s.interact("crypt_altar").choices.length,0);
  assert.match(s.interact("crypt_altar","claim").text,/ficará acesa/);
  assert.ok(!s.campaign.expedition.opened.crypt_altar);
  s.player.stamina-=25;
  assert.equal(s.worldView().interactionAction,"Descansar no altar");
  assert.equal(s.interact("crypt_altar").choices[0].label,"Recuperar o fôlego");
  s.interact("crypt_altar","claim");
  assert.equal(s.player.stamina,s.maxStamina());
  assert.equal(s.worldView().interactionAction,"Altar apagado");
});

test("a ação do baú acompanha a guarda e o saque",()=>{
  const s=new Session({slot:"laboratorio"});
  s.beginExpedition();
  s.lab.visit("crypt","crypt_chest");
  assert.match(s.worldView().interactionAction,/bloqueado/);
  s.cleared["crypt-sentry"]=true;
  assert.match(s.worldView().interactionAction,/Abrir Baú/);
  s.interact("crypt_chest","claim");
  assert.equal(s.worldView().interactionAction,"Baú vazio");
});
