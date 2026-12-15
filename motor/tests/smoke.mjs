import test from "node:test";
import assert from "node:assert/strict";
import { Session } from "../game/session.js";
import { cityAt, crossingSite, districts, markedStone, outdoorPassages, villageArrival, villageAt } from "../game/data/districts.js";
import { districtProps } from "../game/data/district-props.js";
import { archiveDoor, castleRugs, castleEntrance, castleFurniture, castleStations } from "../game/data/castle-interiors.js";
import { buildCollision, detectExit, mapPassages, regions } from "../game/regions.js";
import { clearSegment, route } from "../game/routes.js";
import { makeRandom } from "../game/map-art.js";

test("as novas fachadas e os objetos de rua ficam em terrenos sólidos",()=>{
  for (const [zone,props] of Object.entries(districtProps)) {
    const collision=buildCollision(zone);
    for (const {x,y,w,sprite} of props) {
      for (const offset of [-.3,0,.3])
        assert.ok(collision.blocked(x+offset*w,y-4,1),zone+" "+sprite+" "+x+","+y);
    }
  }
});

test("passadeiras e tapetes acompanham a porta e o centro das mesas",()=>{
  for (const [zone,[runner,...rugs]] of Object.entries(castleRugs)) {
    assert.equal(runner[0]+runner[2]/2,castleEntrance.x);
    assert.equal(runner[1]+runner[3],castleEntrance.y-6);
    const desks=castleFurniture[zone].filter(p=>p.sprite==="councilTable");
    assert.equal(desks.length,rugs.length);
    for (const desk of desks) {
      assert.ok(rugs.some(([x,y,w,h])=>x+w/2===desk.x && w>=desk.w && y<desk.y-desk.depth && y+h>desk.y));
    }
  }
});

test("os mapas novos cobrem 36 mil passos de movimento sem atravessar seus obstáculos",()=>{
  const session=new Session({slot:"laboratorio"}),random=makeRandom(42031);
  const dirs=[[1,0],[-1,0],[0,-1],[0,1],[1,-1],[-1,1],[1,1],[-1,-1]];
  let steps=0;
  for (const [zone,{size:[w,h]}] of Object.entries(districts)) {
    for (let run=0;run<200;run++) {
      session.lab.setHour(8);
      session.lab.visit(zone);
      session.enemies=[];
      const {collision,player}=session;
      const x=(random()-.5)*(w-34),y=(random()-.5)*(h-34);
      if (!collision.blocked(x,y,player.r)) Object.assign(player,{x,y});
      const [dx,dy]=dirs[run%8];
      for (let i=0;i<90;i++) {
        session.step(1/60,{x:dx,y:dy});
        if (session.pendingTravel) session.respondToTravel(false);
        assert.equal(session.collision.blocked(player.x,player.y,player.r),false);
        steps++;
      }
    }
  }
  assert.equal(steps,36000);
});

test("móveis sólidos do castelo preservam as entradas e as rotas dos moradores",()=>{
  for (const [zone,props] of Object.entries(castleFurniture)) {
    const col=buildCollision(zone);
    for (const {sprite,x,y,depth} of props) if (depth)
      assert.equal(col.blocked(x,y-depth/2,7),true,zone+" "+sprite);
    const spawn={x:0,y:155};
    assert.ok(clearSegment(col,spawn,{x:0,y:185},7),zone+" porta sul");
    if (zone==="archives") {
      const desks=props.filter(({sprite})=>sprite==="archiveCase" || sprite==="councilTable");
      for (const {x,y,sprite} of desks) {
        const front={x,y:y+14};
        assert.equal(col.blocked(front.x,front.y,7),false,`${sprite} (${x}, ${y})`);
        assert.ok(route(col,spawn,front,7).length,`acesso à frente de ${sprite} (${x}, ${y})`);
      }
    }
    for (const [id,resident] of Object.entries(regions[zone].residents)) {
      const points=[resident.home,resident.work,...resident.stops,...(resident.errands??[]).map(slot=>slot.point)];
      for (const [x,y] of points) {
        assert.equal(col.blocked(x,y,7),false,`${zone}: ${id} (${x}, ${y})`);
        assert.ok(route(col,spawn,{x,y},7).length,`${zone}: ${id} (${x}, ${y})`);
      }
    }
  }
  const hall=buildCollision("hall");
  const y=(archiveDoor.span[0]+archiveDoor.span[1])/2;
  assert.ok(clearSegment(hall,{x:210,y},{x:archiveDoor.at+8,y},7));
  assert.ok(hall.blocked(285,y-38,7));

  const s=new Session({slot:"laboratorio"});
  s.lab.visit("hall");
  const old=s.snapshot();
  Object.assign(old.player,{x:-147,y:0});
  old.campaign.coins=77;
  s.restore(old);
  assert.equal(s.zone,"hall");
  assert.equal(s.campaign.coins,77);
  assert.equal(s.collision.blocked(s.player.x,s.player.y,7),false);
});

test("o mobiliário do castelo segue o eixo da soleira e mantém os corredores livres",()=>{
  const axis=castleEntrance.x;
  for (const zone of ["hall","archives"]) {
    const props=castleFurniture[zone];
    for (const {sprite,x,y,w,depth} of props) {
      assert.ok(props.some(p=>p.sprite===sprite && p.x===2*axis-x && p.y===y && p.w===w && p.depth===depth),
        `${zone}: ${sprite} em (${x}, ${y})`);
    }
    const end=zone==="hall"?-88:23;
    assert.ok(clearSegment(buildCollision(zone),{x:axis,y:castleEntrance.y},{x:axis,y:end},7),zone);
  }
  for (const [zone,station] of [["hall",castleStations.hall],["archives",castleStations.archives.study]]) {
    for (const x of station.deskXs) {
      const fronts=castleFurniture[zone];
      assert.ok(fronts.some(p=>p.sprite==="councilTable" && p.x===x && p.y===station.deskY));
      assert.ok(fronts.some(p=>p.sprite==="palaceChair" && p.x===x && p.y===station.seatY));
    }
  }
  const shelves=castleFurniture.archives.filter(p=>p.sprite==="archiveCase");
  const col=buildCollision("archives");
  for (const y of new Set(shelves.map(shelf=>shelf.y))) {
    const wing=shelves.filter(shelf=>shelf.y===y && shelf.x>axis).sort((a,b)=>a.x-b.x);
    assert.ok(wing.length>=2);
    for (let i=1;i<wing.length;i++) assert.equal(wing[i].x-wing[i-1].x,60);
    for (const sign of [-1,1]) {
      assert.ok(clearSegment(col,{x:axis+sign*95,y:y+18},{x:axis+sign*260,y:y+18},7));
    }
  }
});
test("a porta lateral do Salão abre após a audiência e a soleira do Arquivo traz o herói de volta",()=>{
  const s=new Session({slot:"laboratorio"});
  const y=(archiveDoor.span[0]+archiveDoor.span[1])/2;
  const advance=(x,y,steps=42)=>{
    for (let i=0;i<steps;i++) s.step(1/60,{x,y});
  };

  s.place("hall",[235,y]);
  advance(1,0);
  assert.equal(s.zone,"hall");
  s.campaign.quests.audience="done";
  for (let i=0;i<42 && s.zone==="hall";i++) advance(1,0,1);
  assert.equal(s.zone,"archives");
  assert.equal(s.collision.blocked(s.player.x,s.player.y,s.player.r),false);
  for (let i=0;i<42 && s.zone==="archives";i++) advance(0,1,1);
  assert.equal(s.zone,"hall");
  assert.deepEqual([s.player.x,s.player.y],[238,133]);
});
test("margem do lago, ponte, saída da vila e avenida do castelo mantêm acesso livre",()=>{
  const s=new Session({slot:"laboratorio"});
  const xy=([x,y])=>({x,y});
  assert.equal(s.collision.blocked(...villageAt(370,150),7),true);
  assert.ok(clearSegment(s.collision,xy(villageAt(766,179)),xy(villageAt(844,179)),6),"tabuleiro da ponte");
  const sites=[regions.village.sites.old_stone,[crossingSite.x,crossingSite.y],
    outdoorPassages.west.arrival,outdoorPassages.portal.arrival,villageArrival];
  for (const [x,y] of sites) assert.ok(route(s.collision,s.player,{x,y},7).length,"Grünwald "+x+","+y);
  s.lab.visit("city");
  assert.ok(route(s.collision,xy(outdoorPassages.city.position),xy(outdoorPassages.hall.position),7).length,"portão sul ao castelo");
  for (const [x,y] of Object.values(regions.city.sites))
    assert.ok(route(s.collision,s.player,{x,y},7).length,"Vadronia "+x+","+y);
});

test("a saída fica no vão desenhado dos arcos e o diário reconhece o bloqueio da viagem",()=>{
  const s=new Session(),col=buildCollision("city");
  const [gateX,gateY]=outdoorPassages.city.position;
  assert.equal(col.blocked(gateX,gateY,7),false);
  assert.equal(col.blocked(...cityAt(830,900),7),true);
  assert.equal(detectExit("city",{x:gateX-30,y:gateY-1},{x:gateX-30,y:gateY+2}),null);
  assert.equal(detectExit("city",{x:gateX,y:gateY-1},{x:gateX,y:gateY+2}).id,"city_exit");
  const village=buildCollision("village");
  const [portalX,portalY]=outdoorPassages.portal.position;
  assert.equal(village.blocked(portalX,portalY,7),false);
  assert.equal(village.blocked(...villageAt(1420,147),7),true);
  assert.equal(detectExit("village",{x:portalX-26,y:portalY+2},{x:portalX-26,y:portalY-2}),null);
  assert.equal(detectExit("village",{x:portalX,y:portalY+2},{x:portalX,y:portalY-2}).id,"crypt_portal");
  assert.equal(mapPassages("city",s.campaign,s.cleared).find(p=>p.id==="castle_gate").allowed,false);
  Object.assign(s.campaign.quests,{flour:"done",caravan:"done"});
  assert.equal(mapPassages("city",s.campaign,s.cleared).find(p=>p.id==="castle_gate").allowed,true);
});

test("o portal pede confirmação em toda a parte transitável do arco",()=>{
  const s=new Session({slot:"laboratorio"});
  const [,sillY]=outdoorPassages.portal.position;
  const [left,right]=outdoorPassages.portal.span;
  for (let x=left-8;x<=right+8;x++) {
    if (s.collision.blocked(x,sillY,7)) continue;
    const exit=detectExit("village",{x,y:sillY+2},{x,y:sillY-2});
    assert.equal(exit?.id,"crypt_portal",`soleira em ${x}`);
  }

  s.enemies=[];
  // Extremos do vão livre do arco na máscara traçada sobre a pintura.
  for (const pixel of [1460,1487]) {
    const [x,y]=villageAt(pixel,180);
    Object.assign(s.player,{x,y});
    for (let i=0;i<15 && !s.pendingTravel;i++) s.step(1/60,{x:0,y:-1});
    assert.equal(s.zone,"village");
    assert.match(s.pendingTravel?.message??"",/Atravessar o portal/);
    if (pixel===1460) {
      assert.equal(s.respondToTravel(false),false);
      assert.ok(s.player.y>sillY);
      assert.equal(s.campaign.expedition,undefined);
    }
  }
  assert.ok(s.respondToTravel(true));
  assert.equal(s.zone,"crypt");
  assert.ok(s.campaign.expedition);
});

test("a forja, os corredores da lavoura e o pátio da estalagem correspondem ao desenho",()=>{
  const world=buildCollision("village");
  const xy=(x,y)=>{const [px,py]=villageAt(x,y);return {x:px,y:py};};
  const walkable=(points)=>{
    for (let i=1;i<points.length;i++)
      assert.ok(clearSegment(world,xy(...points[i-1]),xy(...points[i]),7),points[i].join(","));
  };
  walkable([[520,560],[500,530],[493,521]]);
  walkable([[1266,592],[1289,640],[1301,686]]);
  walkable([[1180,686],[1490,686]]);
  walkable([[1301,686],[1327,728],[1355,786]]);
  walkable([[1080,784],[1050,768],[1030,750]]);
  walkable([[378,540],[378,450],[352,395],[345,300]]);
  // The inn yard opens through its gate; tables and the low wall block by their base.
  walkable([[313,580],[313,545],[313,528],[262,528],[240,486],[150,486]]);
  walkable([[1050,768],[1030,745],[1000,728],[930,728]]);
  for(const [x,y] of [[452,437],[457,331],[986,106],[1223,638],[1431,709],[1145,769],[926,109],[723,489],
    [522,495],[560,430],[575,472],[570,520],[195,522],[305,507],[200,546],[880,732],[1360,220],[1405,420],[1540,442],[580,250]])
    assert.ok(world.blocked(...villageAt(x,y),7),"obstáculo em "+x+","+y);
  const city=buildCollision("city");
  assert.ok(city.blocked(...cityAt(380,600),7),"bancas do mercado coberto");
  assert.ok(city.blocked(...cityAt(962,470),7),"fonte da praça");
  assert.ok(city.blocked(...cityAt(1300,300),7),"oficina do nordeste");
  assert.ok(city.blocked(...cityAt(1500,700),7),"pátio de cargas cercado");
});

test("moradores e inimigos visíveis começam no chão livre em todos os horários",()=>{
  const s=new Session({slot:"laboratorio"});
  for (const zone of ["village","city"]) for(const hour of [8,12,16,18.6,21]) {
    s.lab.setHour(hour);
    s.lab.visit(zone);
    const actors=[...Object.entries(s.residents),...s.enemies.map(actor=>[actor.id,actor])];
    for (const [id,actor] of actors) {
      if (!actor.inside) assert.equal(s.collision.blocked(actor.x,actor.y,actor.r),false,zone+" "+id+" às "+hour);
    }
  }
});

test("a entrada norte da lavoura e as ruas estreitas ligam as áreas ao mapa principal",()=>{
  const s=new Session({slot:"laboratorio"});
  for(const pixel of [[1266,595],[1289,640],[1301,686],[1450,686],[1355,775]]) {
    const [x,y]=villageAt(...pixel);
    assert.ok(route(s.collision,s.player,{x,y},7).length,"entrada e fileiras da lavoura "+pixel);
  }
  s.lab.visit("city");
  for(const pixel of [[160,660],[905,775],[1360,882],[1700,420],[437,410],[1790,450]]) {
    const [x,y]=cityAt(...pixel);
    assert.ok(route(s.collision,s.player,{x,y},7).length,"rua ou terraço de Vadronia "+pixel);
  }
});

test("a obra, as ervas e os portões passam à tela com o estado real da campanha",()=>{
  const s=new Session({slot:"laboratorio"});
  s.campaign.flags.work="lanterna";
  s.campaign.quests.inspect="done";
  s.harvested.herb_north=true;
  assert.equal(s.worldView().progress.bridgeWork,"lanterna");
  assert.equal(s.worldView().progress.bridgeSurveyed,true);
  assert.ok(s.worldView().progress.harvested.includes("herb_north"));
  assert.ok(!s.view().targets.some(p=>p.id==="herb_north"));
  s.lab.visit("village","crossing");
  assert.match(s.worldView().interaction,/Travessia/);
  s.beginExpedition();
  s.lab.visit("crypt","crypt_chest");
  // Sentinel's hall: the main grate, the open way to the ossuary and the stairs back down.
  assert.deepEqual(s.worldView().progress.gates.map(gate=>gate.open),[false,true,true]);
  const sentry=s.enemies.find(e=>e.id==="crypt-sentry");
  sentry.hp=0;
  s.defeated(sentry);
  assert.deepEqual(s.worldView().progress.gates.map(gate=>gate.open),[true,true,true]);
});

test("a pedra bloqueia o corpo e só sinaliza sua busca a partir de chão visível",()=>{
  const s=new Session({slot:"laboratorio"});
  s.campaign.quests.oldstone="active";
  assert.equal(s.worldView().progress.markedStone,false);
  assert.equal(s.collision.blocked(...markedStone.base,s.player.r),true);
  s.lab.visit("village","old_stone");
  assert.equal(s.collision.blocked(s.player.x,s.player.y,s.player.r),false);
  assert.equal(s.worldView().progress.markedStone,true);
  assert.equal(s.worldView().interaction,"Examinar pedra marcada");
  assert.ok(s.interact("old_stone").text);
  assert.equal(s.campaign.flags.old_stone,true);
  assert.equal(s.worldView().progress.markedStone,false);

  const [x,y]=markedStone.approach;
  delete s.campaign.flags.old_stone;
  Object.assign(s.player,{x:x+30,y});
  s.collision.addRect(x+10,y-15,4,30);
  assert.equal(s.worldView().progress.markedStone,false);
});

test("saves com as plantas anteriores usam uma chegada segura sem perder itens ou confronto",()=>{
  const s=new Session({slot:"laboratorio"});
  const old=s.snapshot();
  delete old.mapEdition;
  Object.assign(old.player,{x:600,y:250});
  old.campaign.coins=126;
  old.campaign.quests.herbs="done";
  old.enemies[0].hp=13;
  const enemyId=old.enemies[0].id;
  s.restore(old);
  assert.equal(s.campaign.coins,126);
  assert.equal(s.campaign.quests.herbs,"done");
  assert.equal(s.enemies.find(enemy=>enemy.id===enemyId).hp,13);
  assert.deepEqual([s.player.x,s.player.y],regions.village.spawn);
  assert.equal(s.collision.blocked(s.player.x,s.player.y,s.player.r),false);

  s.lab.visit("city");
  const city=s.snapshot();
  delete city.mapEdition;
  city.player.y=320;
  s.restore(city);
  assert.deepEqual([s.player.x,s.player.y],regions.city.spawn);
  const current=s.snapshot();
  s.player.x+=4;
  s.restore(current);
  assert.equal(s.player.x,current.player.x);
});

test("saves da malha anterior saem do entulho da ruína e reencontram os bandidos no acampamento",()=>{
  const s=new Session({slot:"laboratorio"});
  const old=s.snapshot();
  old.mapEdition=2;
  // Entulho da ruína: livre na malha 2, que bloqueava a grama ao lado; sólido agora.
  Object.assign(old.player,{x:villageAt(1380,222)[0],y:villageAt(1380,222)[1]});
  const bandit=old.enemies.find(enemy=>enemy.id==="bandit-1");
  Object.assign(bandit,{x:villageAt(1468,453)[0],y:villageAt(1468,453)[1]});
  old.campaign.coins=91;
  s.restore(old);
  assert.equal(s.campaign.coins,91);
  assert.deepEqual([s.player.x,s.player.y],regions.village.spawn);
  const restored=s.enemies.find(enemy=>enemy.id==="bandit-1");
  assert.equal(s.collision.blocked(restored.x,restored.y,restored.r??7),false);
  assert.equal(s.snapshot().mapEdition,4);
});

test("saves da Vadronia antiga voltam ao portão, com moradores e pilhas na cidade nova",()=>{
  const s=new Session({slot:"laboratorio"});
  s.lab.visit("city");
  const old=s.snapshot();
  old.mapEdition=3;
  // Um ponto livre da cidade antiga que hoje cai num telhado.
  Object.assign(old.player,{x:cityAt(1250,620)[0],y:cityAt(1250,620)[1]});
  for (const actor of Object.values(old.residents)) Object.assign(actor,{x:cityAt(1500,700)[0],y:cityAt(1500,700)[1],inside:false});
  old.ground={city:[{key:"pile:wolf_pelt:1:0",id:"wolf_pelt",count:1,x:400,y:-200}]};
  old.campaign.flags.konradPost={zone:"city",x:400,y:-200};
  s.restore(old);
  assert.deepEqual([s.player.x,s.player.y],regions.city.spawn);
  for (const [id,actor] of Object.entries(s.residents))
    if (!actor.inside) assert.equal(s.collision.blocked(actor.x,actor.y,actor.r),false,id);
  assert.deepEqual([s.ground.city[0].x,s.ground.city[0].y],regions.city.spawn);
  assert.deepEqual([s.campaign.flags.konradPost.x,s.campaign.flags.konradPost.y],regions.city.spawn);
});

test("a troca de planta de Vadronia preserva o encontro e o posto de Konrad em Grünwald",()=>{
  const s=new Session({slot:"laboratorio"});
  const [x,y]=villageAt(1490,472);
  const [postX,postY]=villageAt(728,551);
  Object.assign(s.enemies.find(enemy=>enemy.id==="bandit-1"),{x,y,hp:13,windup:.2});
  const post={zone:"village",x:postX,y:postY};
  s.campaign.flags.konradDuty="wait";
  s.campaign.flags.konradPost={...post};
  for (const zone of ["village","city"]) {
    if (s.zone!==zone) s.lab.visit(zone);
    const old=s.snapshot();
    old.mapEdition=3;
    s.restore(old);
    const enemy=zone==="village"?s.enemies.find(e=>e.id==="bandit-1"):s.encounters.village.living["bandit-1"];
    assert.deepEqual([enemy.x,enemy.y,enemy.hp],[x,y,13]);
    if (zone==="village") assert.equal(enemy.windup,.2);
    assert.deepEqual(s.campaign.flags.konradPost,post);
  }
});
