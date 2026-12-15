import { strict as assert } from "node:assert";
import test from "node:test";
import { chapters } from "../game/campaign.js";
import { Session } from "../game/session.js";
import { clearSegment, route } from "../game/routes.js";
import { buildCollision, cryptChamberOf, cryptDoors, exitsHere, nextPassage, regions } from "../game/regions.js";
import { outdoorPassages, toPainting } from "../game/data/districts.js";
import { dayLength, residentsAway, secondsAt } from "../game/clock.js";
import { questMarkers, residentMarker } from "../game/objectives.js";

const STEP = 1 / 60;
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);

function walk(g, destination, { maxFrames=1800, tolerance=1.6, until=null }={}) {
  const zone=g.zone;
  const path=clearSegment(g.collision,g.player,destination,7) ? [destination] : route(g.collision,g.player,destination,7);
  assert.ok(path.length, `Sem caminho em ${zone} para ${JSON.stringify(destination)}`);
  let frames=0,last;
  for (const point of path) {
    last=point;
    while (distance(g.player,point)>tolerance && frames++<maxFrames) {
      if (g.player.hp<52) g.use("red_tonic");
      g.step(STEP,{x:point.x-g.player.x,y:point.y-g.player.y});
      assert.equal(g.zone,zone,"A caminhada precisa permanecer no mapa até a confirmação");
      if (g.pendingTravel?.allowed || until?.()) return frames;
    }
    if (until?.()) return frames;
    if (frames>=maxFrames) break;
  }
  assert.ok(distance(g.player,destination)<=tolerance, `Parou em ${g.player.x.toFixed(1)},${g.player.y.toFixed(1)} antes de ${JSON.stringify(last)} a caminho de ${JSON.stringify(destination)} em ${zone}`);
  return frames;
}

function nearby(g,id) {
  const site=regions[g.zone].sites[id];
  const actor=g.residents[id];
  const target=actor ?? {x:site[0],y:site[1]};
  const trail=[];
  for(let attempt=0; attempt<12; attempt++) {
    trail.push(`${Math.round(target.x)},${Math.round(target.y)} ${target.activity??""} / você ${Math.round(g.player.x)},${Math.round(g.player.y)}`);
    if (actor && residentsAway(g.hour)) {
      const [x,y]=regions[g.zone].sites.wait_morning;
      walk(g,{x,y});
      assert.equal(g.interact("wait_morning").choices[0]?.id,"wait");
      g.interact("wait_morning","wait");
      return nearby(g,id);
    }
    if (!target.inside && distance(g.player,target)<30) return;
    const spots=[17,13,22].flatMap(d=>Array.from({length:8},(_,i)=>({x:target.x+Math.cos(i*Math.PI/4)*d,y:target.y+Math.sin(i*Math.PI/4)*d})));
    const available=spots.filter(p=>!g.collision.blocked(p.x,p.y,9) &&
      clearSegment(g.collision,p,target,1) &&
      (clearSegment(g.collision,g.player,p,7) || route(g.collision,g.player,p,7).length))
      .sort((a,b)=>distance(g.player,a)-distance(g.player,b));
    assert.ok(available.length,id+" sem acesso em "+(g.zone==="village"||g.zone==="city"?toPainting(g.zone,[target.x,target.y]):[target.x,target.y])+" "+g.hour.toFixed(1)+"h "+target.activity);
    walk(g,available[0]);

  }
  assert.fail(`Não encontrou ${id} para conversar em ${g.zone} às ${g.hour.toFixed(1)}h: ${trail.join(" | ")}`);
}

function talk(g,id,choice) {
  nearby(g,id);
  const result=g.interact(id,choice);
  assert.ok(result,id);
  return result;
}

function walkAcross(g, axis, at, other, direction, accepted=true) {
  const approach={ [axis]:at-direction*15, [axis==="x"?"y":"x"]:other };
  walk(g,approach);
  const start=g.collision;
  for(let i=0;i<32 && !g.pendingTravel && g.collision===start;i++) g.step(STEP,{[axis]:direction});
  // Rooms of the same palace open straight away, without the travel panel.
  if (g.collision!==start) return true;
  assert.ok(g.pendingTravel, g.zone+" faixa "+at);
  return g.respondToTravel(accepted);
}

// Crypt doors and the palace rooms open at once (no travel panel): true when the hero passed.
function walkDoor(g,id) {
  const door=exitsHere(g.zone,g.zone==="crypt"?g.cryptHere():null).find(d=>d.id===id);
  assert.ok(door,id);
  const x=(door.span[0]+door.span[1])/2;
  walk(g,{x,y:door.at-door.direction*15});
  const start=g.collision;
  for (let i=0;i<40 && g.collision===start;i++) g.step(STEP,{y:door.direction});
  assert.equal(g.pendingTravel,null,"passagem direta não abre o painel de viagem");
  return g.collision!==start;
}

function walkOutdoor(g,key,accepted=true) {
  const [x,y]=outdoorPassages[key].position;
  if (key==="west") return walkAcross(g,"x",x,y,-1,accepted);
  return walkAcross(g,"y",y,x,key==="city"?1:-1,accepted);
}

test("a escolta retoma as rondas fora da chegada depois de voltar de Vadronia",()=>{
  const g=new Session({slot:"laboratorio"});
  for (const id of ["invitation","council","ending","summons","north_guests","pine_guests"])
    g.campaign.quests[id]="done";
  g.campaign.quests.escort="active";
  g.campaign.quests.treaty_counts="active";
  g.campaign.flags.escortPlan="proteger";
  g.skipTo(secondsAt(8));
  assert.ok(walkOutdoor(g,"west"));
  talk(g,"rikard");
  assert.equal(g.campaign.flags.treatyNotes.rikard,true);
  assert.ok(g.residents.leif && !g.residents.elara && !g.residents.julian);
  assert.ok(walkOutdoor(g,"city"));
  const arrival={x:g.player.x,y:g.player.y};
  assert.deepEqual([arrival.x,arrival.y],outdoorPassages.west.arrival);
  assert.ok(!residentsAway(g.hour));
  g.save();
  g.load();
  const stops={julian:new Set(),elara:new Set()};
  for (let i=0;i<42*60;i++) {
    for (const [id,visited] of Object.entries(stops)) {
      const actor=g.residents[id];
      assert.ok(!actor.inside && distance(actor,arrival)>65,id+" deixou livre a chegada");
      if (!actor.frame) visited.add(actor.x+","+actor.y);
    }
    g.step(STEP);
  }
  for (const visited of Object.values(stops)) assert.ok(visited.size>=2,"a ronda avançou entre paradas");
  assert.match(talk(g,"julian").text,/Derrube os três/);
});

test("ao voltar de madrugada os moradores despertam e Nicasia sai pela Estrada Real",()=>{
  const g=new Session({slot:"laboratorio"});
  Object.assign(g.campaign.quests,{invitation:"done",survey:"done"});
  // Isola a troca de turno dos combates da madrugada.
  Object.assign(g.cleared,{"shade-south":true,"shade-east":true});
  g.skipTo(secondsAt(22));
  assert.ok(walkOutdoor(g,"west"));
  assert.ok(walkOutdoor(g,"city"));
  assert.ok(g.hour<6);
  assert.ok(g.residents.nicasia.inside && g.residents.otto.inside);
  assert.ok(!g.residents.konrad.inside);
  for (let i=0;i<60*60 && g.residents.otto.inside;i++) g.step(STEP);
  assert.ok(!g.residents.otto.inside && !g.residents.nicasia.inside);
  g.campaign.quests.inspect="done";
  const road=nextPassage("village","archives");
  const nicasia=g.residents.nicasia;
  for (let i=0;i<25*60 && g.residents.nicasia;i++) g.step(STEP);
  assert.equal(g.residents.nicasia,undefined);
  assert.ok(distance(nicasia,road)<=3,"Nicasia chegou à passagem antes de sair do mapa");
  assert.ok(g.residents.otto);
});

function defeat(g,id) {
  const enemy=g.enemies.find(e=>e.id===id);
  assert.ok(enemy,id);
  if (!enemy.hp) return;
  // Approach from any side that the traced scenery leaves open.
  const spots=[43,36,50,28,22].flatMap(d=>Array.from({length:16},(_,i)=>({x:enemy.x+Math.cos(i*Math.PI/8)*d,y:enemy.y+Math.sin(i*Math.PI/8)*d})));
  const open=spots.filter(p=>!g.collision.blocked(p.x,p.y,9) && clearSegment(g.collision,p,enemy,2))
    .sort((a,b)=>distance(g.player,a)-distance(g.player,b));
  assert.ok(open.length,id+" em "+Math.round(enemy.x/.75+836)+","+Math.round(enemy.y/.75+470.5));
  // Bodies collide now: stop the approach once the foe closes in and fight from there.
  walk(g,open[0],{until:()=>distance(g.player,enemy)<=60});
  for(let ticks=0; ticks<1500 && enemy.hp; ticks++) {
    if(g.player.hp < 57) g.use("red_tonic");
    const range=distance(g.player,enemy);
    const intent={aim:enemy};
    if(range>49) {intent.x=enemy.x-g.player.x;intent.y=enemy.y-g.player.y;}
    // Heavy foes keep their swing through light blows (poise): read the wind-up and dodge.
    const telegraph=enemy.technique?.time ?? (enemy.windup>0 ? enemy.windup : null);
    if (telegraph!=null && !g.player.swing) {
      if (telegraph<.17 && !g.player.dodge) {
        intent.x=g.player.x-enemy.x;intent.y=g.player.y-enemy.y;intent.dash=true;
      }
    } else if(range<=52 && !g.player.swing && g.player.stamina>=10) intent.attack=true;
    g.step(STEP,intent);
  }
  assert.equal(enemy.hp,0,id);
}
test("geometria dos pontos de diálogo, entradas e spawns",()=>{
  for(const [zone,region] of Object.entries(regions)) {
    // In the crypt each point is checked in its own chamber, from that chamber's stairs.
    const chamber=([x,y])=>zone==="crypt"?cryptChamberOf(x,y):0;
    const col=p=>buildCollision(zone,{},null,chamber(p));
    const entry=p=>{
      if (zone!=="crypt") return {x:region.spawn[0],y:region.spawn[1]};
      const door=cryptDoors(chamber(p)).find(d=>d.side==="south");
      return {x:(door.span[0]+door.span[1])/2,y:door.at-30};
    };
    for(const [id,p] of Object.entries({...region.sites,spawn:region.spawn,...Object.fromEntries(region.enemies.map(([id,,x,y])=>[id,[x,y]]))})) {
      assert.ok(chamber(p)>=0,zone+" "+id+" fora das câmaras");
      assert.equal(col(p).blocked(...p,7),false,zone+" "+id);
    }
    for (const [id,[x,y]] of Object.entries(region.sites))
      assert.ok(route(col([x,y]),entry([x,y]),{x,y},7).length,zone+" "+id+" deve ser alcançável a pé");
  }
});

test("o comprovante sai do pátio de cargas e chega a Signe a pé na nova Vadronia",()=>{
  for (const [hour,weather] of [[8,"limpo"],[14.4,"chuva"]]) {
    const g=new Session({slot:"laboratorio"});
    g.lab.setHour(hour);
    g.lab.visit("city");
    assert.equal(g.localWeather,weather);
    const coins=g.campaign.coins, fame=g.journal().fame.city;
    assert.match(talk(g,"rikard","social:job:city_slip").text,/armazém, junto ao pátio de cargas/);
    talk(g,"rikard","social:promise:city_slip");
    assert.match(g.view().social.jobs[0].next,/armazém de Vadronia/);
    assert.ok(g.view().targets.some(target=>target.id==="market_manifest" && target.objective));
    assert.equal(g.interactionName("market_manifest"),"Comprovante da feira");
    talk(g,"market_manifest","collect");
    assert.equal(g.view().social.jobs[0].target,"signe");
    assert.match(g.view().social.jobs[0].next,/Signe em Vadronia/);
    g.save();
    assert.ok(g.load());
    assert.match(talk(g,"signe","social:deliver:city_slip").text,/fecha a conta/);
    assert.equal(g.campaign.coins,coins+10);
    assert.equal(g.journal().fame.city,fame+1);
    assert.equal(g.view().social.jobs[0].status,"done");
    assert.match(talk(g,"rikard","social:followup:city_slip").text,/livro da feira/);
    assert.equal(g.campaign.coins,coins+10);
  }
});

test("ao voltar à vila depois do recolhimento o rastreio orienta a esperar Nicasia",()=>{
  const g=new Session({slot:"laboratorio"});
  for (const chapter of chapters.slice(0,2)) {
    for (const mission of chapter.missions) g.campaign.quests[mission.id]="done";
  }
  for (const id of ["survey","plans","flood","relief"]) g.campaign.quests[id]="done";
  g.skipTo(secondsAt(14));
  assert.ok(g.trackQuest("field_review"));
  assert.ok(walkOutdoor(g,"west"));
  assert.match(questMarkers(g).note,/passagem para Grünwald/);
  assert.ok(walkOutdoor(g,"city"));
  assert.ok(residentsAway(g.hour) && g.residents.nicasia.inside);
  g.save();
  assert.ok(g.load());
  assert.ok(g.residents.nicasia.inside);
  const [x,y]=regions.village.sites.wait_morning;
  const objective=g.worldView().objective;
  assert.equal(objective.id,"field_review");
  assert.match(objective.instruction,/Nicasia já se recolheu.*7h/);
  assert.equal(objective.resident,null);
  assert.deepEqual(questMarkers(g).points,[{x,y}]);
  assert.equal(questMarkers(g).note,objective.instruction);
  assert.match(talk(g,"wait_morning","wait").text,/sete da manhã/);
  assert.equal(g.worldView().objective.resident,"nicasia");
  assert.match(g.worldView().objective.instruction,/ancoradouro/);
  assert.match(talk(g,"nicasia").text,/Gerda tinha razão/);
  assert.equal(g.campaign.quests.field_review,"done");
});

test("a espera a partir do recolhimento avança até a manhã seguinte",()=>{
  const g=new Session({slot:"laboratorio"});
  g.skipTo(secondsAt(19.5));
  assert.match(talk(g,"wait_morning","wait").text,/sete da manhã/);
  assert.equal(g.seconds,dayLength+secondsAt(7));
});

test("uma jornada casada antiga encontra Nicasia no Arquivo para o tratado e a sucessão",()=>{
  for (const [chapter,goal] of [[4,"after_council"],[5,"nicasia_record"]]) {
    const g=new Session({slot:"laboratorio"});
    for (const part of chapters.slice(0,chapter-1)) {
      for (const mission of part.missions) g.campaign.quests[mission.id]="done";
    }
    const complete=chapter===4?chapters[3].missions.filter(mission=>mission.id!==goal).map(mission=>mission.id):["crown_letter"];
    for (const id of complete) g.campaign.quests[id]="done";
    Object.assign(g.campaign.flags,{ending:"casamento",guardian:true});
    g.lab.setHour(8);
    g.lab.visit("village");
    g.save();
    assert.ok(g.load());
    const mission=g.journal().missions.find(item=>item.id===goal);
    assert.match(questMarkers(g,mission).note??"",/passagem para Vadronia/,goal);
    assert.ok(walkOutdoor(g,"west"));
    assert.ok(walkOutdoor(g,"hall"));
    assert.ok(walkAcross(g,"x",272,133,1));
    g.save();
    assert.ok(g.load());
    assert.ok(g.residents.nicasia,goal);
    talk(g,"nicasia");
    assert.equal(g.campaign.quests[goal],"done");
    assert.equal(g.campaign.flags.ending,"casamento");
  }
});

test("um pedido antigo pendente leva ao Arquivo e não exige votos na praça",()=>{
  const g=new Session({slot:"laboratorio"});
  for (const part of chapters.slice(0,3)) {
    for (const mission of part.missions) g.campaign.quests[mission.id]="done";
  }
  delete g.campaign.quests.ending;
  delete g.campaign.quests.inspect;
  g.lab.setHour(8);
  g.lab.visit("village");
  assert.ok(g.residents.nicasia);
  g.campaign.quests.inspect="done";
  Object.assign(g.campaign.flags,{betrothed:true,endingDeferred:true,guardian:true});
  g.campaign.trackedResident="nicasia";
  g.save();
  assert.ok(g.load());
  assert.equal(g.residents.nicasia,undefined);
  assert.ok(!g.view().targets.some(target=>target.id==="wedding"));
  assert.match(residentMarker(g).note,/Próxima passagem · Vadronia/);
  assert.equal(g.worldView().objective.id,"ending");
  assert.match(questMarkers(g).note,/passagem para Vadronia/);
  assert.ok(walkOutdoor(g,"west"));
  assert.ok(walkOutdoor(g,"hall"));
  assert.ok(walkAcross(g,"x",272,133,1));
  assert.match(talk(g,"nicasia").text,/podemos deixá-la para depois/);
  assert.equal(g.journal().ending,null);
  assert.equal(g.journal().currentChapter,4);
  assert.equal(g.campaign.flags.betrothed,true,"o save conserva o histórico da conversa");
});

test("campanha percorrida a pé, com combate e aproximação sem casamento",()=>{
  const g=new Session({slot:"laboratorio"});
  let rescues=0;
  let rested=0;
  const rescue=g.rescue.bind(g), wait=g.waitForMorning.bind(g);
  g.rescue=()=>{rescues++;rescue();};
  g.waitForMorning=choice=>{if(choice==="wait") rested++;return wait(choice);};
  assert.equal(g.journal(3).missions[0].status,"bloqueada");
  assert.equal(walkOutdoor(g,"west"),false);
  assert.equal(g.zone,"village");
  for(const id of ["konrad","elsbeth","brunna","gerda","otto"]) talk(g,id,"accept");
  talk(g,"old_stone");
  for(const id of ["herb_north","herb_east","herb_south"]) talk(g,id);
  talk(g,"herb_north");
  assert.equal(g.campaign.bag.silverleaf,3);
  for(const [id] of regions.village.enemies) defeat(g,id);
  for(const id of ["konrad","elsbeth","gerda","otto","brunna"]) talk(g,id,"turn_in");
  assert.equal(g.journal().fame.village,5);
  assert.ok(g.equip("iron_sword"));
  assert.ok(g.equip("leather_torso"));
  assert.equal(walkOutdoor(g,"portal"),true);
  // The crypt is a run of small chambers: from the stairs no boss is in sight, the way back
  // stays shut until the Guardian falls and each grate waits for its encounter.
  assert.deepEqual(g.enemies.map(e=>e.kind).filter(kind=>!kind.startsWith("rune_")),[]);
  assert.equal(walkDoor(g,"crypt_retreat"),false);
  assert.equal(g.zone,"crypt");
  assert.ok(walkDoor(g,"crypt_door_1"));
  assert.equal(walkDoor(g,"crypt_gate_1"),false,"A grade da Sentinela segura a passagem");
  defeat(g,"crypt-sentry");
  assert.equal(talk(g,"crypt_chest").choices[0]?.id,"claim");
  talk(g,"crypt_chest","claim");
  assert.equal(talk(g,"crypt_chest","claim").choices.length,0);
  assert.ok(walkDoor(g,"crypt_side"));
  defeat(g,"crypt-branch");
  assert.equal(talk(g,"crypt_branch").choices[0]?.id,"claim");
  talk(g,"crypt_branch","claim");
  assert.ok(walkDoor(g,"crypt_down_side"));
  assert.ok(walkDoor(g,"crypt_gate_1"));
  assert.equal(walkDoor(g,"crypt_gate_2"),false,"A grade do Colosso segura a passagem");
  defeat(g,"crypt-captain");
  talk(g,"crypt_altar","claim");
  g.save();
  assert.ok(g.load());
  assert.ok(walkDoor(g,"crypt_gate_2"));
  defeat(g,"crypt-guardian");
  talk(g,"crypt_reliquary","claim");
  assert.ok(walkDoor(g,"crypt_exit"));
  assert.equal(g.zone,"village");
  talk(g,"brunna","invite");
  assert.equal(g.journal().currentChapter,2);
  assert.equal(walkOutdoor(g,"west",false),false);
  assert.equal(walkOutdoor(g,"west"),true);
  assert.equal(walkOutdoor(g,"hall"),false);
  talk(g,"signe"); talk(g,"mathilde"); talk(g,"rikard");
  assert.ok(walkOutdoor(g,"hall"));
  talk(g,"beatrice","ensaio");
  assert.ok(walkAcross(g,"x",272,133,1));
  talk(g,"nicasia");
  assert.ok(walkAcross(g,"y",179,0,1));
  assert.ok(walkAcross(g,"y",179,0,1));
  talk(g,"rikard");
  assert.ok(walkOutdoor(g,"city"));
  assert.match(talk(g,"brunna").text,/Gerda e Elsbeth/);
  assert.equal(g.journal().currentChapter,3);
  assert.equal(g.campaign.quests.survey,"done");
  assert.equal(g.campaign.quests.plans,"done");
  talk(g,"gerda"); talk(g,"elsbeth");
  assert.match(talk(g,"nicasia").text,/marca deixada pela cheia/);
  talk(g,"brunna","abrigo");
  talk(g,"crossing");
  g.step(STEP,{x:1,dash:true});
  assert.ok(g.player.stamina<100);
  talk(g,"crossing","rest");
  assert.equal(g.player.stamina,100);
  assert.ok(walkOutdoor(g,"west"));
  assert.ok(walkOutdoor(g,"hall"));
  assert.ok(walkAcross(g,"x",272,133,1));
  assert.ok(talk(g,"nicasia").choices.some(c=>c.id==="anonimo"));
  talk(g,"nicasia","anonimo");
  assert.equal(g.campaign.flags.reportWitnesses,"anonimo");
  assert.ok(walkAcross(g,"y",179,0,1));
  assert.match(talk(g,"beatrice").text,/enviados/);
  for (const id of ["falkenberg","eichenwald","silberhain"]) {
    assert.ok(talk(g,id).choices.some(c=>c.id==="hear_house"));
    talk(g,id,"hear_house");
  }
  assert.ok(talk(g,"beatrice").choices.some(c=>c.id==="eichenwald"));
  talk(g,"beatrice","eichenwald");
  assert.equal(g.journal().housePledge.id,"eichenwald");
  assert.ok(walkAcross(g,"x",272,133,1));
  assert.match(talk(g,"nicasia").text,/cópia do termo/);
  assert.equal(g.journal().currentChapter,4,"fechar o registro já avança a história");
  assert.equal(g.journal().ending,null,"a conversa de trabalho não decide o relacionamento");
  assert.ok(talk(g,"nicasia","topics").choices.some(c=>c.id==="bond:margin"));
  talk(g,"nicasia","bond:margin");
  talk(g,"nicasia","bond:listen");
  assert.deepEqual(talk(g,"nicasia","bond:pace").choices.map(c=>c.id).filter(id=>id!=="topics"),["bond:aproximar","bond:amizade","bond:tempo"]);
  talk(g,"nicasia","bond:aproximar");
  g.save();
  assert.ok(g.load());
  assert.equal(g.campaign.flags.nicasiaPace,"aproximar");
  assert.equal(g.journal().ending,null);
  assert.ok(g.journal(3).missions.every(m=>m.status==="concluída"));
  assert.ok(g.view().chapter.missions.some(m=>m.id==="summons" && m.status==="em andamento"));
  assert.ok(walkAcross(g,"y",179,0,1));
  assert.match(talk(g,"beatrice").text,/Migriard e Vitehria/);
  assert.ok(walkAcross(g,"x",272,133,1));
  assert.match(talk(g,"nicasia").text,/três traços/);
  assert.ok(walkAcross(g,"y",179,0,1));
  talk(g,"henry");
  assert.equal(g.campaign.quests.treaty_counts,undefined,"o tratado espera a chegada de Leif");
  assert.ok(walkAcross(g,"y",179,0,1));
  assert.match(talk(g,"leif").text,/Leif Haldren/);
  assert.match(talk(g,"elara").text,/Elara Nachtwald/);
  assert.ok(walkOutdoor(g,"hall"));
  assert.match(talk(g,"henry").text,/Antes de prometer/);
  assert.deepEqual(talk(g,"julian").choices.map(c=>c.id).filter(id=>id!=="topics"),["avancar","proteger"]);
  assert.match(talk(g,"julian","proteger").text,/placa da Estrada Real/);
  assert.ok(g.residents.julian,"Julian só parte quando o jogador sai do salão");
  assert.ok(walkAcross(g,"y",179,0,1));
  talk(g,"rikard");
  assert.equal(g.campaign.flags.treatyNotes.rikard,true);
  assert.equal(g.residents.elara,undefined,"Elara já seguiu para Grünwald");
  assert.ok(walkOutdoor(g,"city"));
  assert.ok(g.residents.julian && g.residents.elara);
  for (const id of ["ambush-1","ambush-2","ambush-3"]) defeat(g,id);
  assert.equal(g.campaign.flags.ambushDefeated,3);
  talk(g,"otto");
  assert.equal(g.campaign.flags.treatyNotes.otto,true);
  assert.match(talk(g,"julian").text,/fogueira/);
  assert.equal(g.campaign.quests.escort,"done");
  nearby(g,"old_stone");
  const [stoneX,stoneY]=regions.village.sites.old_stone;
  for (let i=0;i<1200 && !residentsAway(g.hour) && distance(g.residents.elara,{x:stoneX,y:stoneY})>55;i++) g.step(STEP);
  assert.match(talk(g,"elara").text,/Pinheirais Negros/);
  assert.equal(walkOutdoor(g,"portal"),true);
  // The Guardian no longer flinches at every light blow (poise): like a person, this scripted
  // hero carries tonics into the awakened crypt instead of trading blows with nothing in the bag.
  g.campaign.bag.red_tonic=(g.campaign.bag.red_tonic??0)+4;
  assert.ok(walkDoor(g,"crypt_door_1"));
  defeat(g,"crypt-sentry");
  assert.ok(walkDoor(g,"crypt_gate_1"));
  defeat(g,"crypt-captain");
  talk(g,"crypt_altar","claim");
  assert.ok(walkDoor(g,"crypt_gate_2"));
  defeat(g,"crypt-guardian");
  assert.ok(talk(g,"crypt_reliquary").choices.some(c=>c.id==="shard"));
  assert.match(talk(g,"crypt_reliquary","shard").text,/Nada se abre/);
  assert.equal(g.campaign.quests.shard_door,"done");
  assert.ok(walkDoor(g,"crypt_exit"));
  // From level 4 the road keeps up with the hero (roadMight); this walk ignores the bandits, so it carries tonics.
  g.campaign.bag.red_tonic+=3;
  assert.ok(walkOutdoor(g,"west"));
  assert.ok(walkOutdoor(g,"hall"));
  assert.deepEqual(talk(g,"henry").choices.map(c=>c.id).filter(id=>id!=="topics"),["abrigo","escolta","comprovado"]);
  talk(g,"henry","comprovado");
  assert.ok(walkAcross(g,"x",272,133,1));
  assert.ok(talk(g,"nicasia").choices.some(c=>c.id==="arquivo"));
  talk(g,"nicasia","arquivo");
  assert.ok(walkAcross(g,"y",179,0,1));
  assert.match(talk(g,"kian").text,/Nebelheim/);
  assert.deepEqual(talk(g,"beatrice").choices.map(c=>c.id).filter(id=>id!=="topics"),["henry","julian","ambos"]);
  assert.match(talk(g,"beatrice","ambos").text,/Amigo da Coroa/);
  assert.deepEqual(g.campaign.flags.houseStances,{falkenberg:"julian",eichenwald:"tempo",silberhain:"tempo"});
  assert.ok(walkAcross(g,"x",272,133,1));
  const farewell=talk(g,"nicasia").text;
  assert.match(farewell,/Henry e Julian/);
  assert.match(farewell,/aquele chá/);
  assert.match(farewell,/Procure a carta dela/);
  assert.ok(g.journal(4).missions.every(m=>m.status==="concluída"));
  assert.equal(g.journal(4).objective,"Capítulo concluído.");
  assert.equal(g.journal().currentChapter,5,"a conversa com Nicasia abre o Capítulo 5");
  assert.ok(talk(g,"nicasia","topics").choices.some(c=>c.id==="bond:tea"));
  assert.match(talk(g,"nicasia","bond:tea").text,/duas xícaras/);
  g.save();
  assert.ok(g.load());
  assert.equal(g.journal().currentChapter,5);
  assert.equal(g.campaign.flags.nicasiaTea,true);
  assert.equal(g.journal().ending,null);
  assert.equal(rescues,0,"A campanha deve terminar sem recorrer ao resgate");
  assert.ok(rested>0,"A jornada deve passar pela espera até a manhã");
  console.log(`Jornada concluída no dia ${1+Math.floor(g.seconds/420)}, ${g.player.hp}/${g.player.maxHp} PV e ${g.campaign.coins} coroas.`);
});
test("rotina de trabalho, reunião, abrigo e ameaça noturna",()=>{
  const g=new Session({slot:"laboratorio"});
  const initial={...g.residents.brunna};
  g.lab.advance(15);
  assert.notEqual(g.residents.brunna.x,initial.x);
  g.seconds=secondsAt(18.2);
  g.lab.advance(12);
  assert.equal(g.residents.brunna.activity,"na reunião");
  g.seconds=secondsAt(20.2);
  g.lab.advance(12);
  assert.ok(g.residents.brunna.inside);
  assert.ok(g.enemies.some(e=>e.kind==="shadow"));
});


test("sombras retornam ao revisitar a vila na mesma noite e cessam ao amanhecer",()=>{
  const g=new Session({slot:"laboratorio"});
  g.lab.setHour(21);
  g.step();
  const shade=g.enemies.find(e=>e.id==="shade-east");
  shade.hp=0;
  g.defeated(shade);
  g.lab.visit("city");
  g.lab.visit("village");
  g.step();
  assert.deepEqual(g.enemies.filter(e=>e.kind==="shadow").map(e=>e.id),["shade-south"]);
  g.lab.advance(114);
  assert.ok(g.hour>=6 && g.hour<7);
  assert.ok(g.enemies.every(e=>e.kind!=="shadow"));
});


test("Konrad segue pela passagem, espera no local e volta ao posto",()=>{
  const g=new Session({slot:"laboratorio"});
  Object.assign(g.campaign.quests,{road:"done",herbs:"done",forge:"done"});
  assert.ok(talk(g,"otto","social:ask:konrad").choices.some(option=>option.id==="social:locate:konrad"));
  talk(g,"otto","social:locate:konrad");
  talk(g,"konrad","follow");
  assert.ok(walkOutdoor(g,"portal"));
  assert.ok(g.residents.konrad);
  assert.match(residentMarker(g).note,/acompanhando você/);
  talk(g,"konrad","wait");
  const post={...g.campaign.flags.konradPost};
  assert.deepEqual(residentMarker(g).point,{x:post.x,y:post.y});
  assert.match(residentMarker(g).note,/posto combinado/);
  walk(g,{x:45,y:250});
  assert.equal(g.residents.konrad.x,post.x);
  g.lab.mark();
  // The stairs open once the Guardian is down.
  g.cleared["crypt-guardian"]=true;
  assert.ok(walkDoor(g,"crypt_retreat"));
  assert.equal(g.residents.konrad,undefined);
  assert.match(residentMarker(g).note,/posto combinado.*Cripta/);
  assert.ok(walkOutdoor(g,"portal"));
  assert.equal(g.residents.konrad.x,post.x);
  talk(g,"konrad","post");
  assert.equal(g.residents.konrad,undefined);
  // A new expedition: the stairs are shut again until the Guardian falls.
  assert.match(residentMarker(g).note,/Guardião/);
  assert.doesNotMatch(residentMarker(g).note,/posto combinado/);
  g.lab.repeat();
  assert.equal(g.residents.konrad.x,post.x);
  assert.match(residentMarker(g).note,/posto combinado/);
});

test("ronda intercepta as sombras quando o jogador está longe",()=>{
  const g=new Session({slot:"laboratorio"});
  g.lab.visit("village","old_stone");
  g.lab.setHour(20.1);
  const hp=g.player.hp;
  g.step();
  const shadow=g.enemies.find(e=>e.id==="shade-east");
  const start=shadow.x;
  g.lab.advance(20);
  assert.equal(g.player.hp,hp);
  assert.ok(shadow.x<start-30);
  assert.ok(g.enemies.some(e=>e.kind==="shadow" && e.hp<e.maxHp) || (g.view().status.raidBreaches>0));
  const readOnly=g.view();
  readOnly.character.hp=0;
  assert.equal(g.player.hp,hp);
});
