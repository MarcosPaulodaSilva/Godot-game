import { CollisionWorld } from "../engine/collision.js";
import { cityAt, crossingSite, districtScale, districts, markedStone, outdoorPassages, villageAt } from "./data/districts.js";
import { archiveDoor, castleFurniture, castleStations, castleWalls } from "./data/castle-interiors.js";
import { cryptChambers, cryptPlans, cryptWall } from "./data/crypt-chambers.js";
import villageMask from "./data/colisao-village.json" with {type:"json"};
import cityMask from "./data/colisao-city.json" with {type:"json"};

// The collision of the painted towns comes from a mask traced over the final
// artwork (docs/arte/novos-mapas/colisao). Each entry is a rectangle in
// painting pixels; the engine applies the same transform used for the image.
const paintedMasks={village:villageMask,city:cityMask};
// Small props drawn over the painting (map-art.js). They block the outline
// they occupy, and each interaction point sits just in front of its prop.
const fixtureAspect={stone:100/83,chest:.75,crate:100/97,ledger:40/48};
export const paintedFixtures={
  village:[["chest",[262,557],16,"village_stash"],["crate",[758,530],15,"supply_crate"],["crate",[342,552],15,"village_crate"]],
  city:[["ledger",[1360,860],17,"market_manifest"],["chest",[870,790],17,"city_stash"],["crate",[870,662],17,"market_crate"]]
};
// The seat is the visual anchor. Its approach is on the walkable side of the wall or bench.
const castleSeats=zone=>castleFurniture[zone].filter(p=>p.sprite==="bench" && p.y>100)
  .map(({x,y})=>({base:[x,y],approach:[x,y+13]}));
export const waitingPlaces={
  village:{name:"Banco da estalagem",where:"no banco da estalagem",
    night:"Otto deixa o banco do lado de fora para os viajantes que chegam depois de fechar a estalagem.",
    morning:"O cheiro do primeiro caldo chega ao banco. Já são sete da manhã.",
    seats:[{base:villageAt(219,555),approach:villageAt(219,574)}]},
  city:{name:"Banco da feira",where:"no banco da feira",
    night:"Os feirantes já cobriram as bancas. Os carregadores costumam esperar aqui pelas primeiras carroças.",
    morning:"São sete da manhã. As primeiras carroças chegam à feira.",
    seats:[{base:cityAt(1088,695),approach:cityAt(1046,710)}]},
  hall:{name:"Banco de audiências",where:"no banco de audiências",
    night:"As audiências terminaram. Os bancos da entrada ficam à disposição de quem precisa falar com a corte pela manhã.",
    morning:"São sete da manhã. A guarda abre o salão para as audiências.",seats:castleSeats("hall")},
  archives:{name:"Banco de leitura",where:"no banco de leitura",
    night:"Os escribas guardaram as penas. Há um banco junto à entrada para quem aguarda a abertura do Arquivo.",
    morning:"São sete da manhã. O Arquivo volta a receber leitores.",seats:castleSeats("archives")}
};
export const isSeat=id=>id==="wait_morning" || id==="wait_right";
export const crossingArt={bridge:villageAt(765,191),shelter:villageAt(689,188),lamp:villageAt(703,188)};
export const fixturePoints={crossing:crossingArt.bridge,old_stone:markedStone.base,forge_tools:villageAt(524,501)};
for (const [zone,fixtures] of Object.entries(paintedFixtures)) {
  const at=zone==="village"?villageAt:cityAt;
  for (const [,position,,id] of fixtures) if (id) fixturePoints[id]=at(...position);
}
export function fixtureRects(zone) {
  const at=zone==="village"?villageAt:cityAt;
  const rects=(paintedFixtures[zone]??[]).map(([sprite,point,w])=>{
    const [x,y]=at(...point),h=w*fixtureAspect[sprite];
    return [x-w/2,y-h,w,h];
  });
  if (zone==="village") {
    const [x,y]=markedStone.base,w=markedStone.width,h=w*fixtureAspect.stone;
    rects.push([x-w/2,y-h,w,h]);
  }
  return rects;
}

export function maskRects(zone) {
  const mask=paintedMasks[zone],scale=districtScale[zone];
  if (!mask) return [];
  const [w,h]=mask.fonte;
  return mask.retangulos.map(([x,y,rw,rh])=>[(x-w/2)*scale,(y-h/2)*scale,rw*scale,rh*scale]);
}

export { crossingSite };

const {deskXs:[recordsDesk,mapsDesk],deskY:hallDeskY}=castleStations.hall;
const {clerk,study}=castleStations.archives;
const hallDeskFront=hallDeskY+16;
const clerkDeskFront=clerk.y+16;

export const regions = {
  village: {
    size:districts.village.size, spawn:[0,90],
    sites:{ village_stash:[-268,-18],village_crate:[-250,-6],supply_crate:[31,94],forge_tools:[-159,29], wedding:[-14,70], old_stone:[-510,-25], crossing:[crossingSite.x,crossingSite.y], herb_north:[285,-92], herb_east:[380,22], herb_south:[262,165] },
    residents:{
      konrad:{ home:[-355,77], work:[58,45], errands:[{from:9,to:11,point:[152,38],activity:"conferindo a estrada"}], meet:[84,52], rainMeet:[-211,5], job:"observando a praça", offset:2, stops:[[110,62,"conferindo as cercas da estrada"],[151,34,"procurando rastros na estrada"]] },
      elsbeth:{ home:[218,-67], work:[260,-49], shelter:[224,-38], errands:[{from:8,to:9.5,point:[237,-20],activity:"separando ervas no posto"}], meet:[62,40], rainMeet:[-224,-2], job:"preparando remédios", offset:9, stops:[[236,-28,"arejando os panos do posto"],[295,-58,"conferindo as ervas da margem"]] },
      brunna:{ home:[-187,-20], work:[-150,12], shelter:[-171,17], errands:[{from:14,to:15.5,point:[-247,-7],activity:"levando contas à estalagem"}], meet:[-35,64], rainMeet:[-234,-13], job:"trabalhando na bigorna", offset:5, stops:[[-169,14,"separando tenazes no cavalete"],[-129,10,"conferindo o carvão da forja"]] },
      gerda:{ home:[372,163], work:[318,183], shelter:[365,183], errands:[{from:10,to:12,point:[293,167],activity:"desobstruindo a vala"}], meet:[49,68], rainMeet:[-245,4], job:"examinando os canteiros", offset:11, stops:[[284,183,"limpando a vala da horta"],[312,203,"conferindo a cerca dos canteiros"]] },
      otto:{ home:[-291,-61], work:[-247,-27], shelter:[-276,-39], errands:[{from:11,to:14,point:[-24,63],activity:"conferindo os cestos da feira"}], meet:[-17,82], rainMeet:[-251,-15], job:"atendendo viajantes", offset:12, stops:[[-253,3,"checando o estoque no pátio"],[-289,-22,"preparando a entrada da estalagem"]] },
      henning:{home:[-219,164],work:[-196,17],shelter:[-171,24],meet:[-62,76],rainMeet:[-234,12],job:"separando ferramentas",
        offset:0,stops:[[-162,35,"contando as ferramentas no banco"],[-181,18,"recolhendo peças para conserto"]],errands:[{from:13,to:14,point:[-25,100],activity:"recolhendo ferramentas emprestadas"}]},
      eliza:{home:[390,163],work:[286,174],shelter:[385,187],meet:[30,99],rainMeet:[-260,3],job:"preparando os cestos",
        offset:7,stops:[[307,157,"guardando os cestos junto à cerca"],[316,213,"colhendo nos canteiros do sul"]],errands:[{from:12,to:14,point:[35,99],activity:"levando a colheita à praça"}]}
    },
    enemies:[
      ["wolf-1","wolf",370,75],["wolf-2","wolf",412,93],
      ["bandit-1","bandit",513,110],["bandit-2","bandit",572,123],["bandit-3","veteran",556,230],["road-archer","archer",555,-15]
    ]
  },
  city:{
    size:districts.city.size,spawn:[0,275],sites:{city_stash:[-258,181],market_crate:[-232,139],market_manifest:[201,160]},
    residents:{
      signe:{home:[-295,-146],work:[-301,-87],shelter:[-295,-112],job:"conferindo o livro da Guilda",offset:3,stops:[[-284,-65,"checando o quadro de despachos"],[-255,-53,"organizando os comprovantes"]],errands:[{from:10,to:11.5,point:[-188,109],activity:"conferindo as contas no mercado"}]},
      mathilde:{home:[-412,188],work:[-216,118],shelter:[-239,75],job:"pesando farinha",offset:8,errands:[{from:12,to:14,point:[-173,146],activity:"atendendo a banca da feira"},{from:18,to:20,point:[-252,135],activity:"recolhendo os sacos da banca"}],stops:[[-238,114,"conferindo o peso dos sacos"],[-210,152,"arrumando a mercadoria"]]},
      rikard:{home:[408,137],work:[234,111],shelter:[403,132],job:"conferindo as carroças",offset:13,stops:[[206,116,"recebendo os condutores"],[252,138,"checando as amarras da carga"]],errands:[{from:15,to:16.5,point:[186,75],activity:"conferindo a fila da estrada"}]}
    },enemies:[]
  },
  hall:{
    size:[600,420],spawn:[0,155],sites:{},
    residents:{
      beatrice:{home:[0,-72],work:[0,-63],job:"recebendo os relatos",offset:4,stops:[[-78,-53,"revisando os pedidos da Coroa"],[51,-64,"conferindo a lista da audiência"]],errands:[{from:13,to:15,point:[recordsDesk+48,hallDeskFront],activity:"conferindo o despacho"}]},
      kian:{home:[119,-70],work:[mapsDesk,hallDeskFront],job:"checando as plantas",offset:10,
        stops:[[mapsDesk-26,hallDeskFront,"comparando amostras da margem"],[mapsDesk+26,hallDeskFront,"conferindo a escala dos mapas"]]},
      henry:{home:[-158,-107],work:[recordsDesk,hallDeskFront],job:"comparando os registros",offset:6,
        stops:[[recordsDesk-26,hallDeskFront,"checando os pesos da remessa"],[recordsDesk+26,hallDeskFront,"revisando as contas com a Guilda"]]},
      julian:{home:[152,-110],work:[108,33],job:"ouvindo os condutores",offset:1,stops:[[129,53,"conferindo a escala da guarda"],[89,21,"revendo o trecho da escolta"]]},
      falkenberg:{home:[172,104],work:[146,72],job:"conferindo a escala da estrada",offset:6,stops:[[166,66,"marcando os postos da ronda"],[144,88,"revisando o turno dos guardas"]]},
      eichenwald:{home:[-172,104],work:[-140,64],job:"revisando as contas da remessa",offset:13,stops:[[-158,54,"comparando os pesos da carga"],[-143,83,"organizando a próxima remessa"]]},
      silberhain:{home:[-69,125],work:[-57,42],job:"separando as cópias do relatório",offset:9,stops:[[-79,34,"conferindo as assinaturas"],[-47,58,"guardando os relatos reservados"]]}
    },enemies:[]
  },
  archives:{
    size:[600,420],spawn:[0,155],sites:{},
    residents:{nicasia:{home:[57,-91],work:[clerk.x,clerkDeskFront],job:"organizando os relatos",offset:6,
      stops:[[clerk.x+24,clerkDeskFront,"comparando testemunhos na mesa"],[clerk.x-24,clerkDeskFront,"separando os depoimentos reservados"]],
      errands:[{from:15,to:16.5,point:[study.deskXs[0],study.lecternY+14],activity:"consultando a planta antiga da travessia"}]}},enemies:[]
  },
  // Lugar dos cenários próprios feitos no editor (scenes.js): tamanho, chegada, criaturas e
  // itens vêm do cenário em uso. Só o Laboratório e o botão Testar do editor levam até aqui.
  oficina:{size:[640,400],spawn:[0,120],sites:{},residents:{},enemies:[]},
  // Câmaras separadas (data/crypt-chambers.js): os pontos e inimigos abaixo são globais.
  crypt:{size:[2600,4000],spawn:[0,280],sites:{},residents:{},enemies:[]}
};


// Chapter 4 guests (campaign.js chapterFourCast decides who is where). The delegations
// lodge at the Guild in the capital and at the inn in Grünwald.
export const guestResidents={
  city:{
    leif:{home:cityAt(445,423),work:cityAt(589,467),shelter:cityAt(445,445),job:"observando o pátio da Guilda",offset:5,
      stops:[[...cityAt(635,482),"conferindo o mapa da estrada"],[...cityAt(550,466),"conversando com os condutores"]]},
    elara:{home:cityAt(454,425),work:cityAt(196,587),shelter:cityAt(180,588),job:"examinando as bancas da feira",offset:11,
      stops:[[...cityAt(197,570),"lendo os rótulos das ervas"],[...cityAt(175,610),"observando o movimento da feira"]]}
  },
  village:{
    escort:{
      julian:{home:villageAt(304,574),work:villageAt(223,602),job:"vigiando a Estrada Real",offset:1,
        stops:[[...villageAt(237,594),"conferindo a curva da estrada"],[...villageAt(214,596),"protegendo a delegação"]]},
      elara:{home:villageAt(321,580),work:villageAt(164,613),job:"esperando a escolta junto à placa da estrada",offset:11,
        stops:[[...villageAt(175,597),"observando a estrada"],[...villageAt(171,623),"ajustando o capuz"]]}
    },
    stone:{
      julian:{home:villageAt(304,574),work:villageAt(372,306),job:"vigiando a margem",offset:1,
        stops:[[...villageAt(350,340),"vigiando o caminho da margem"],[...villageAt(380,301),"esperando Elara"]]},
      elara:{home:villageAt(321,580),work:villageAt(346,326),job:"observando a Pedra Marcada",offset:11,
        stops:[[...villageAt(342,307),"comparando os entalhes"],[...villageAt(365,327),"desenhando os traços"]]}
    }
  }
};
// The ambush on the Royal Road during the escort, just inside the west entrance of Grünwald.
export const ambushSpawns=[["ambush-1","bandit",-412,94],["ambush-2","veteran",-392,102],["ambush-3","archer",-462,134]];



const exits = {
  village: [
    {id:"west_road", axis:"x", at:outdoorPassages.west.position[0], direction:-1, span:outdoorPassages.west.span, to:"city", arrival:outdoorPassages.city.arrival, hours:3},
    {id:"crypt_portal", axis:"y", at:outdoorPassages.portal.position[1], direction:-1, span:outdoorPassages.portal.span, to:"crypt", arrival:[0,280]}
  ],
  city: [
    {id:"city_exit", axis:"y", at:outdoorPassages.city.position[1], direction:1, span:outdoorPassages.city.span, to:"village", arrival:outdoorPassages.west.arrival, hours:3},
    {id:"castle_gate", axis:"y", at:outdoorPassages.hall.position[1], direction:-1, span:outdoorPassages.hall.span, to:"hall", arrival:[0,155]}
  ],
  hall:[
    {id:"palace_exit",axis:"y",at:179,direction:1,span:[-50,50],to:"city",arrival:outdoorPassages.hall.arrival},
    // Salão e Arquivo são salas vizinhas do mesmo palácio: a porta leva direto, sem
    // perguntar se a viagem continua (direct). A pergunta fica para as viagens de verdade.
    {id:"archive_door",axis:"x",...archiveDoor,direction:1,to:"archives",arrival:[0,155],direct:true}
  ],
  archives:[{id:"archive_exit",axis:"y",at:179,direction:1,span:[-46,46],to:"hall",arrival:[238,133],direct:true}]
};

// Keep the original occupations and schedules, with points aligned to the painting.
function placeResident(zone,id,at,points) {
  const {home,work,meet,shelter,rainMeet,stops,errands}=points;
  const resident=regions[zone].residents[id];
  for (const [key,pos] of Object.entries({home,work,meet,shelter,rainMeet})) {
    if (pos) resident[key]=at(...pos);
  }
  resident.stops=resident.stops.map(([,,text],i)=>[...at(...stops[i]),text]);
  if (errands) resident.errands=resident.errands.map((slot,i)=>({...slot,point:at(...errands[i])}));
}

regions.village.spawn=villageAt(727,531);
regions.village.sites=Object.fromEntries(Object.entries({
  village_stash:[262,570],village_crate:[342,570],supply_crate:[758,543],forge_tools:[520,522],
  wedding:[688,521],crossing:[731,210],
  herb_north:[650,219],herb_east:[1239,183],herb_south:[1205,686]
}).map(([id,xy])=>[id,villageAt(...xy)]));
regions.village.sites.old_stone=markedStone.approach;
regions.city.spawn=outdoorPassages.city.arrival;
regions.city.sites=Object.fromEntries(Object.entries({
  city_stash:[905,775],market_crate:[905,650],market_manifest:[1360,882]
}).map(([id,xy])=>[id,cityAt(...xy)]));

for (const [zone,place] of Object.entries(waitingPlaces)) {
  regions[zone].sites.wait_morning=place.seats[0].approach;
  if (place.seats[1]) regions[zone].sites.wait_right=place.seats[1].approach;
}

placeResident("village","konrad",villageAt,{home:[715,394],work:[781,546],
  meet:[782,522],rainMeet:[270,580],stops:[[973,549],[1126,558]],errands:[[927,550]]});
placeResident("village","elsbeth",villageAt,{home:[1022,520],work:[1022,530],shelter:[1013,526],
  meet:[847,529],rainMeet:[245,578],stops:[[1017,518],[1087,557]],errands:[[1024,541]]});
placeResident("village","brunna",villageAt,{home:[455,497],work:[492,494],shelter:[480,498],
  meet:[646,529],rainMeet:[325,580],stops:[[470,502],[512,524]],errands:[[318,570]]});
placeResident("village","gerda",villageAt,{home:[1018,740],work:[1051,749],shelter:[1022,745],
  meet:[814,535],rainMeet:[255,586],stops:[[1160,789],[1095,786]],errands:[[1043,768]]});
placeResident("village","otto",villageAt,{home:[315,574],work:[298,580],shelter:[290,575],
  meet:[695,541],rainMeet:[300,585],stops:[[262,578],[345,578]],errands:[[818,502]]});
placeResident("village","henning",villageAt,{home:[671,707],work:[522,524],shelter:[455,497],
  meet:[660,552],rainMeet:[285,590],stops:[[500,526],[471,503]],errands:[[707,552]]});
placeResident("village","eliza",villageAt,{home:[1018,742],work:[1086,739],shelter:[1023,746],
  meet:[796,553],rainMeet:[340,585],stops:[[1240,789],[1230,686]],errands:[[783,530]]});
placeResident("city","signe",cityAt,{home:[437,425],work:[575,458],shelter:[437,418],
  stops:[[650,470],[437,446]],errands:[[185,520]]});
placeResident("city","mathilde",cityAt,{home:[868,742],work:[868,700],shelter:[866,722],
  stops:[[900,690],[870,620]],errands:[[160,600],[160,665]]});
placeResident("city","rikard",cityAt,{home:[1350,805],work:[1290,805],shelter:[1265,790],
  stops:[[1320,850],[1250,880]],errands:[[1020,840]]});

const roadEnemies=[[1260,547],[1316,560],[1475,470],[1545,412],[1558,486],[1380,532]];
regions.village.enemies=regions.village.enemies.map(([id,kind],i)=>[id,kind,...villageAt(...roadEnemies[i])]);

export const regionNames={village:"Grünwald",city:"Vadronia",hall:"Salão Morigan",archives:"Arquivo",crypt:"Cripta do Marco Partido",oficina:"Oficina de cenários"};
// The card shown on entering a place: [name, line beneath]. A crypt chamber shows its own name
// with the crypt beneath; the scene workshop shows nothing.
const placeLines={village:"Reino de Vadronia",city:"Capital do reino",hall:"Castelo real",archives:"Castelo real"};
export function placeTitle(session) {
  const zone=session?.zone;
  if (zone==="crypt") {
    const index=cryptChamberOf(session.player.x,session.player.y);
    return index!=null && cryptChambers[index]?[cryptChambers[index].name,regionNames.crypt]:[regionNames.crypt,""];
  }
  return placeLines[zone]?[regionNames[zone],placeLines[zone]]:[null];
}
const roadOrder=["crypt","village","city","hall","archives"];

function passagePoint(exit) {
  const across=(exit.span[0]+exit.span[1])/2;
  const approach=exit.at-exit.direction*16;
  const name=exit.chamber!=null?cryptChambers[exit.chamber].name:regionNames[exit.to];
  return {x:exit.axis==="x"?approach:across,y:exit.axis==="y"?approach:across,name};
}

// The exits of the place where the hero stands. In the crypt, `here` names the chamber and
// the plan of the expedition ({chamber, variant}).
export function exitsHere(zone,here) {
  if (zone==="crypt") return cryptDoors(here?.chamber??0,here?.variant??0);
  return exits[zone]??[];
}

// The first door on the way from one chamber to another chamber or out ("village").
export function cryptWay(from,goal,variant=0) {
  const seen=new Set([from]),queue=[[from,null]];
  while (queue.length) {
    const [index,first]=queue.shift();
    for (const door of cryptDoors(index,variant)) {
      const next=door.chamber??door.to;
      if (next===goal) return first??door;
      if (door.chamber==null || seen.has(next)) continue;
      seen.add(next);
      queue.push([next,first??door]);
    }
  }
  return null;
}

function nextExit(from,to,here) {
  if (from==="crypt") return cryptWay(here?.chamber??0,"village",here?.variant??0);
  const here2=roadOrder.indexOf(from),there=roadOrder.indexOf(to);
  const step=roadOrder[here2+Math.sign(there-here2)];
  return (exits[from]??[]).find(path=>path.to===step);
}

export function nextPassage(from,to,here) {
  const exit=nextExit(from,to,here);
  return exit?passagePoint(exit):null;
}

export function nextPassageAccess(from,to,campaign,cleared,here) {
  const exit=nextExit(from,to,here);
  if (!exit) return null;
  const {allowed,message}=travelOffer(exit,campaign,cleared);
  return {point:passagePoint(exit),restriction:allowed?null:message};
}

export function mapPassages(zone,campaign,cleared,here) {
  return exitsHere(zone,here).map(exit=>{
    const {allowed,message}=travelOffer(exit,campaign,cleared);
    return {...passagePoint(exit),id:exit.id,allowed,restriction:allowed?null:message,hours:exit.hours??0};
  });
}

// ---- Cripta em câmaras (0.10.96) ----
// Cada câmara de data/crypt-chambers.js vira um retângulo do plano da cripta. A câmera e a
// colisão ficam presas na câmara onde o herói está; as portas levam à próxima com o
// escurecer de sempre, sem perguntar.
const chamberAt=(index,[x,y])=>{const [cx,cy]=cryptChambers[index].center;return [cx+x,cy+y];};
export function cryptChamberRect(index) {
  const {center:[cx,cy],size:[w,h]}=cryptChambers[index];
  return {x:cx-w/2,y:cy-h/2,w,h};
}
export function cryptChamberOf(x,y) {
  return cryptChambers.findIndex((c,i)=>{
    const r=cryptChamberRect(i);
    return x>=r.x && x<=r.x+r.w && y>=r.y && y<=r.y+r.h;
  });
}
export const cryptVariant=seed=>seed==null?0:Math.abs(seed|0)%cryptPlans.length;

// Pontos de chegada: pela escada do sul, ou diante de uma das portas do norte.
function arrivalAt(index,via,variant) {
  const r=cryptChamberRect(index),[cx]=cryptChambers[index].center;
  if (via==="south") return [cx,r.y+r.h-60];
  const door=cryptChambers[index].north[+via.split(":")[1]];
  return [cx+door.x[variant],r.y+cryptWall.north+26];
}

// As portas de uma câmara, no formato das saídas das outras regiões (detectExit).
export function cryptDoors(index,variant=0) {
  const chamber=cryptChambers[index],r=cryptChamberRect(index),[cx]=chamber.center;
  const destination=door=>door.to==="village"?{to:"village",arrival:outdoorPassages.portal.arrival}:
    {to:"crypt",chamber:door.to,arrival:arrivalAt(door.to,door.via,variant)};
  const doors=chamber.north.map((door,i)=>{
    const x=cx+door.x[variant];
    return {id:door.id,axis:"y",at:r.y+cryptWall.north,direction:-1,span:[x-49,x+49],direct:true,
      requires:door.requires??null,side:"north",slot:i,art:[x-49,r.y+cryptWall.cap,98,cryptWall.north-cryptWall.cap],
      ...destination(door)};
  });
  const south=chamber.south;
  doors.push({id:south.id,axis:"y",at:r.y+r.h-30,direction:1,span:[cx-48,cx+48],direct:true,
    requires:null,side:"south",art:[cx-48,r.y+r.h-cryptWall.south-1,96,16],...destination(south)});
  return doors;
}

export function cryptLayout(seed) {
  const variant=cryptVariant(seed);
  const obstacles=cryptChambers.map((chamber,i)=>seed===null?[]:chamber.obstacles[variant].map(([x,y,w,h])=>{
    const [gx,gy]=chamberAt(i,[x,y]);return [gx,gy,w,h];
  }));
  const [bx,by]=chamberAt(2,[0,-30]);
  return {
    variant,name:cryptPlans[variant],obstacles,
    branch:[["crypt-branch",variant===1?"rune_shard":"rune_wisp",bx,by]]
  };
}

// Muralhas do contorno de cada câmara, pintadas no chão (art-tools/crypt-terrain.py): a do
// norte com topo e face, as laterais e a do sul só com o topo. Os vãos das portas ficam
// livres; uma grade fechada barra o herói pela regra da porta (travelOffer), com aviso.
export function cryptPerimeter(index,variant=0) {
  const r=cryptChamberRect(index),{north,side,south}=cryptWall;
  const walls=[[r.x,r.y,side,r.h],[r.x+r.w-side,r.y,side,r.h]];
  const strip=(y,h,gaps)=>{
    let left=r.x;
    for (const [a,b] of gaps.sort((p,q)=>p[0]-q[0])) {walls.push([left,y,a-left,h]);left=b;}
    walls.push([left,y,r.x+r.w-left,h]);
  };
  const doors=cryptDoors(index,variant);
  strip(r.y,north,doors.filter(d=>d.side==="north").map(d=>d.span));
  strip(r.y+r.h-south,south,doors.filter(d=>d.side==="south").map(d=>d.span));
  return walls.filter(([, ,w])=>w>0);
}

regions.crypt.sites=Object.fromEntries(cryptChambers.flatMap((chamber,i)=>
  Object.entries(chamber.sites).map(([id,point])=>[id,chamberAt(i,point)])));

export const cryptScenery=[
  {id:"crypt_inscription",w:22,offset:16,depth:8},
  {id:"crypt_chest",w:28,offset:17,depth:11},
  {id:"crypt_branch",w:26,offset:8,depth:10},
  {id:"crypt_altar",w:31,offset:20,shiftX:-12,depth:15},
  {id:"crypt_reliquary",w:37,offset:19,depth:13},
].map(({id,w,offset,shiftX=0,depth})=>{
  const [x,y]=regions.crypt.sites[id];
  return {id,x:x+shiftX,y:y-offset,w,depth};
});
for (const {id,x,y} of cryptScenery) fixturePoints[id]=[x,y];
export const cryptBraziers=cryptChambers.flatMap((chamber,i)=>chamber.braziers.map(point=>{
  const [x,y]=chamberAt(i,point);
  return {x,y,w:i===4?23:21,depth:8};
}));

export function cryptMasonry(layout,chamber=null) {
  return chamber==null?layout.obstacles.flat():layout.obstacles[chamber]??[];
}
export function cryptEnemies(expedition) {
  const layout=cryptLayout(expedition?.seed??null);
  // Preserve a guarnição e a ordem de uma expedição já salva, inclusive ao voltar de outra sala.
  const version=expedition?.encounterVersion??1;
  const bosses=[],support=[],reinforcements=[];
  for (const [i,chamber] of cryptChambers.entries()) {
    for (const [id,kind,x,y] of chamber.enemies) {
      const gate=chamber.north.find(door=>door.requires===id);
      if (gate) {
        bosses.push([id,kind,...chamberAt(i,[x==="gate"?gate.x[layout.variant]:x,y])]);
      } else if (version>=2) support.push([id,kind,...chamberAt(i,[x,y])]);
    }
    if (version>=3) for (const [id,kind,x,y] of chamber.reinforcements)
      reinforcements.push([id,kind,...chamberAt(i,[x,y])]);
  }
  return [...bosses,...(expedition?layout.branch:[]),...support,...reinforcements];
}
regions.crypt.enemies=cryptEnemies(null);

export function buildCollision(zone, cleared = {}, seed = null, chamber = 0) {
  const region = regions[zone];
  if (!region) throw new RangeError("Região inválida");
  const c = new CollisionWorld();
  const [w,h] = region.size;
  c.bounds = {x:-w/2+6,y:-h/2+6,w:w-12,h:h-12};
  for (const wall of castleWalls[zone]??[]) c.addRect(...wall);
  for (const {x,y,w,depth} of castleFurniture[zone]??[]) if (depth) c.addRect(x-w/2,y-depth,w,depth);
  if (zone==="crypt") {
    // Só a câmara do herói existe para o corpo e para a câmera.
    const index=cryptChambers[chamber]?chamber:0,r=cryptChamberRect(index);
    c.bounds={x:r.x+6,y:r.y+6,w:r.w-12,h:r.h-12};
    const layout=cryptLayout(seed);
    for (const block of cryptMasonry(layout,index)) c.addRect(...block);
    for (const wall of cryptPerimeter(index,layout.variant)) c.addRect(...wall);
    for (const {x,y,w,depth} of [...cryptScenery,...cryptBraziers])
      if (cryptChamberOf(x,y)===index) c.addRect(x-w/2,y-depth,w,depth);
  }
  const district=districts[zone];
  if (district) {
    c.navigationStep=zone==="city"?3:4;
    for (const rect of maskRects(zone)) c.addRect(...rect);
    for (const rect of fixtureRects(zone)) c.addRect(...rect);
  }
  return c;
}


export function detectExit(zone, before, after, list = exits[zone] ?? []) {
  for (const exit of list) {
    const {axis, at, direction, span} = exit;
    const crossed = (before[axis]-at)*direction < 0 && (after[axis]-at)*direction >= 0;
    if (!crossed) continue;
    const across = axis === "x" ? "y" : "x";
    const ratio = (at-before[axis])/(after[axis]-before[axis]);
    const lateral = before[across]+(after[across]-before[across])*ratio;
    if (lateral >= span[0] && lateral <= span[1]) return exit;
  }
  return null;
}
const doorLocks={
  "crypt-sentry":"A grade não se ergue enquanto a Sentinela dos Glifos estiver de pé.",
  "crypt-captain":"A grade não se ergue enquanto o Colosso de Basalto estiver de pé."
};
export function travelOffer(exit, campaign, cleared = {}) {
  const done = id => campaign.quests[id] === "done";
  const conditions = {
    west_road:[done("invitation"),"A Estrada Real recebe viajantes com convite dos Morigan."],
    castle_gate:[done("flour") && done("caravan"),"Traga os dois relatos registrados na Guilda."],
    archive_door:[done("audience"),"A Sala dos Relatórios abre após a audiência."],
    crypt_exit:[!!(campaign.expedition ? cleared["crypt-guardian"] : done("guardian")),"O Guardião ainda protege a saída."],
    // Quem desce numa expedição só sai pela vitória (ou carregado depois de uma queda).
    crypt_retreat:[!campaign.expedition || campaign.expedition.finished || !!cleared["crypt-guardian"],
      "A grade da escada desceu atrás de você. Só se sai da cripta depois de derrotar o Guardião."]
  };
  const lock=exit.requires && exit.id!=="crypt_exit" && !cleared[exit.requires]?doorLocks[exit.requires]:null;
  const [allowed, reason] = lock ? [false, lock] : conditions[exit.id] ?? [true, ""];
  const name=exit.chamber!=null?cryptChambers[exit.chamber].name:regionNames[exit.to];
  const prompt=exit.id==="crypt_portal"?`Atravessar o portal da ${name}? Lá dentro não há volta: a saída só se abre depois do Guardião.`:
    "Continuar para "+name+"?";
  return {...exit,allowed,message:allowed?prompt:reason};
}
