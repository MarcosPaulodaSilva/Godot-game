import { CollisionWorld } from "../engine/collision.js";
import { cityAt, crossingSite, districtScale, districts, markedStone, outdoorPassages, villageAt } from "./data/districts.js";
import { archiveDoor, castleFurniture, castleWalls } from "./data/castle-interiors.js";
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
  village:[["chest",[262,557],16],["crate",[758,530],15]],
  city:[["ledger",[608,452],18],["ledger",[1360,860],17],["chest",[870,790],17],["crate",[870,662],17]]
};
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

export const regions = {
  village: {
    size:districts.village.size, spawn:[0,90],
    sites:{ village_stash:[-268,-18],village_crate:[-250,-6],supply_crate:[31,94],forge_tools:[-159,29], wedding:[-14,70], wait_morning:[-270,-33], old_stone:[-510,-25], crossing:[crossingSite.x,crossingSite.y], herb_north:[285,-92], herb_east:[380,22], herb_south:[262,165] },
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
    size:districts.city.size,spawn:[0,275],sites:{wait_morning:[-274,190],city_stash:[-258,181],market_crate:[-232,139],market_manifest:[201,160]},
    residents:{
      signe:{home:[-295,-146],work:[-301,-87],shelter:[-295,-112],job:"conferindo o livro da Guilda",offset:3,stops:[[-284,-65,"checando o quadro de despachos"],[-255,-53,"organizando os comprovantes"]],errands:[{from:10,to:11.5,point:[-188,109],activity:"conferindo as contas no mercado"}]},
      mathilde:{home:[-412,188],work:[-216,118],shelter:[-239,75],job:"pesando farinha",offset:8,errands:[{from:12,to:14,point:[-173,146],activity:"atendendo a banca da feira"},{from:18,to:20,point:[-252,135],activity:"recolhendo os sacos da banca"}],stops:[[-238,114,"conferindo o peso dos sacos"],[-210,152,"arrumando a mercadoria"]]},
      rikard:{home:[408,137],work:[234,111],shelter:[403,132],job:"conferindo as carroças",offset:13,stops:[[206,116,"recebendo os condutores"],[252,138,"checando as amarras da carga"]],errands:[{from:15,to:16.5,point:[186,75],activity:"conferindo a fila da estrada"}]}
    },enemies:[]
  },
  hall:{
    size:[600,420],spawn:[0,155],sites:{wait_morning:[-61,148]},
    residents:{
      beatrice:{home:[0,-72],work:[0,-63],job:"recebendo os relatos",offset:4,stops:[[-78,-53,"revisando os pedidos da Coroa"],[51,-64,"conferindo a lista da audiência"]],errands:[{from:13,to:15,point:[-92,-48],activity:"conferindo o despacho"}]},
      kian:{home:[119,-70],work:[133,-54],job:"checando as plantas",offset:10,stops:[[148,-36,"comparando amostras da margem"],[116,-84,"conferindo a escala dos mapas"]]},
      henry:{home:[-158,-107],work:[-115,-61],job:"comparando os registros",offset:6,stops:[[-142,-52,"checando os pesos da remessa"],[-104,-30,"revisando as contas com a Guilda"]]},
      julian:{home:[152,-110],work:[108,33],job:"ouvindo os condutores",offset:1,stops:[[129,53,"conferindo a escala da guarda"],[89,21,"revendo o trecho da escolta"]]},
      falkenberg:{home:[172,104],work:[146,72],job:"conferindo a escala da estrada",offset:6,stops:[[166,66,"marcando os postos da ronda"],[144,88,"revisando o turno dos guardas"]]},
      eichenwald:{home:[-172,104],work:[-140,64],job:"revisando as contas da remessa",offset:13,stops:[[-158,54,"comparando os pesos da carga"],[-143,83,"organizando a próxima remessa"]]},
      silberhain:{home:[-69,125],work:[-57,42],job:"separando as cópias do relatório",offset:9,stops:[[-79,34,"conferindo as assinaturas"],[-47,58,"guardando os relatos reservados"]]}
    },enemies:[]
  },
  archives:{
    size:[600,420],spawn:[0,155],sites:{wait_morning:[-61,148]},
    residents:{nicasia:{home:[57,-91],work:[29,17],job:"organizando os relatos",offset:6,stops:[[49,27,"comparando testemunhos na mesa"],[12,39,"separando os depoimentos reservados"]],errands:[{from:15,to:16.5,point:[-135,40],activity:"consultando a planta antiga da travessia"}]}},enemies:[]
  },
  // Lugar dos cenários próprios feitos no editor (scenes.js): tamanho, chegada, criaturas e
  // itens vêm do cenário em uso. Só o Laboratório e o botão Testar do editor levam até aqui.
  oficina:{size:[640,400],spawn:[0,120],sites:{},residents:{},enemies:[]},
  crypt:{
    size:[700,680],spawn:[0,280],
    sites:{crypt_inscription:[65,262],crypt_chest:[-56,183],crypt_altar:[-126,5],crypt_reliquary:[57,-242],crypt_branch:[-262,258]},
    blocks:[[-163,143,18,68],[-163,278,18,56]],
    gates:[["crypt-sentry",[-60,112,120,30]],["crypt-captain",[-65,-92,130,30]]],
    residents:{}, enemies:[["crypt-sentry","sentry",-18,181],["crypt-captain","captain",46,5],["crypt-guardian","guardian",0,-224]]
  }
};


// Chapter 4 guests (campaign.js chapterFourCast decides who is where). The delegations
// lodge at the Guild in the capital and at the inn in Grünwald.
export const guestResidents={
  city:{
    leif:{home:[-295,-146],work:[-160,-50],job:"observando o pátio da Guilda",offset:5,stops:[[-130,-55,"conferindo o mapa da estrada"],[-250,-50,"conversando com os condutores"]]},
    elara:{home:[-295,-146],work:[-18,58],job:"examinando as bancas da feira",offset:11,stops:[[2,36,"lendo os rótulos das ervas"],[-28,118,"observando o movimento da feira"]]}
  },
  village:{
    escort:{
      julian:{home:[-291,-61],work:[-522,94],job:"vigiando a Estrada Real",offset:1,stops:[[-500,100,"conferindo a curva da estrada"],[-540,88,"protegendo a delegação"]]},
      elara:{home:[-291,-61],work:[-548,98],job:"esperando a escolta",offset:11,stops:[[-556,90,"observando a estrada"],[-530,104,"ajustando o capuz"]]}
    },
    stone:{
      julian:{home:[-291,-61],work:[-462,12],job:"vigiando a margem",offset:1,stops:[[-440,14,"olhando a estrada"],[-480,10,"esperando Elara"]]},
      elara:{home:[-291,-61],work:[-500,10],job:"observando a Pedra Marcada",offset:11,stops:[[-512,12,"comparando os entalhes"],[-490,14,"desenhando os traços"]]}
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
    {id:"archive_door",axis:"x",...archiveDoor,direction:1,to:"archives",arrival:[0,155]}
  ],
  archives:[{id:"archive_exit",axis:"y",at:179,direction:1,span:[-46,46],to:"hall",arrival:[238,133]}],
  crypt:[{id:"crypt_retreat",axis:"y",at:310,direction:1,span:[-52,52],to:"village",arrival:outdoorPassages.portal.arrival},
    {id:"crypt_exit",axis:"y",at:-297,direction:-1,span:[-54,54],to:"village",arrival:outdoorPassages.portal.arrival}]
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
  wedding:[688,521],wait_morning:[230,572],crossing:[731,210],
  herb_north:[650,219],herb_east:[1239,183],herb_south:[1205,686]
}).map(([id,xy])=>[id,villageAt(...xy)]));
regions.village.sites.old_stone=markedStone.approach;
regions.city.spawn=outdoorPassages.city.arrival;
regions.city.sites=Object.fromEntries(Object.entries({
  wait_morning:[905,720],city_stash:[905,775],market_crate:[905,650],market_manifest:[1360,882]
}).map(([id,xy])=>[id,cityAt(...xy)]));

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
const roadOrder=["crypt","village","city","hall","archives"];

function passagePoint(exit) {
  const across=(exit.span[0]+exit.span[1])/2;
  const approach=exit.at-exit.direction*16;
  return {x:exit.axis==="x"?approach:across,y:exit.axis==="y"?approach:across,name:regionNames[exit.to]};
}

function nextExit(from,to) {
  const here=roadOrder.indexOf(from),there=roadOrder.indexOf(to);
  const step=roadOrder[here+Math.sign(there-here)];
  return (exits[from]??[]).find(path=>path.to===step);
}

export function nextPassage(from,to) {
  const exit=nextExit(from,to);
  return exit?passagePoint(exit):null;
}

export function nextPassageAccess(from,to,campaign,cleared) {
  const exit=nextExit(from,to);
  if (!exit) return null;
  const {allowed,message}=travelOffer(exit,campaign,cleared);
  return {point:passagePoint(exit),restriction:allowed?null:message};
}

export function mapPassages(zone,campaign,cleared) {
  return (exits[zone]??[]).map(exit=>({
    ...passagePoint(exit),id:exit.id,allowed:travelOffer(exit,campaign,cleared).allowed
  }));
}

export function cryptLayout(seed,version=2) {
  const positions=[
    [[-208,202,34,26],[123,233,38,28],[150,-52,32,27],[-143,-162,34,28]],
    [[-232,167,34,24],[196,195,34,32],[-205,30,28,31],[177,-187,34,32]],
    [[-184,243,35,23],[167,175,29,34],[197,12,36,25],[-158,-151,32,30]]
  ];
  const variant=Math.abs(seed|0)%positions.length;
  const offsets=[[0,0],[104,-104],[-84,96]];
  const name=version===1?"Galeria antiga":["Nave do Marco","Passagens da Vigília","Claustro Partido"][variant];
  const gates=regions.crypt.gates.map(([id,[x,y,w,h]],i)=>[id,[x+(version===1?0:offsets[variant][i]),y,w,h]]);
  return {
    variant,name,gates,obstacles:seed===null?[]:positions[variant],
    branch:variant===1?[["crypt-branch","rune_shard",-254,225]]:[["crypt-branch","rune_wisp",-254,225]]
  };
}

const cryptSupport=[
  ["crypt-vestige","rune_shard",75,224],["crypt-wisp","rune_wisp",105,168],
  ["crypt-keystone","rune_shard",103,34],["crypt-lantern","rune_wisp",-108,-22],
  ["crypt-shard","rune_shard",-96,-190],["crypt-echo","rune_wisp",115,-217]
];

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
export const cryptBraziers=[
  {x:-304,y:194,w:21,depth:8},{x:304,y:194,w:21,depth:8},
  {x:-302,y:-11,w:21,depth:8},{x:302,y:-11,w:21,depth:8},
  {x:-76,y:-278,w:23,depth:8},{x:89,y:-278,w:23,depth:8}
];

// Muralhas do contorno pintadas no chão da cripta (art-tools/crypt-terrain.py): a do norte
// tem topo e face até a porta do Guardião, as laterais e a do sul só o topo. Os vãos das
// duas portas ficam livres.
export const cryptPerimeter=[
  [-350,-340,20,680],[330,-340,20,680],
  [-350,-340,301,43],[49,-340,301,43],
  [-350,312,302,28],[48,312,302,28]
];

export function cryptMasonry(layout) {
  const edge=regions.crypt.size[0]/2;
  return [...regions.crypt.blocks,...layout.obstacles,...layout.gates.flatMap(([, [x,y,w,h]])=>[
    [-edge,y,x+edge,h],[x+w,y,edge-x-w,h]
  ])];
}
export function cryptEnemies(expedition) {
  const branch=expedition ? cryptLayout(expedition.seed,expedition.layoutVersion??1).branch : [];
  const support=expedition?.encounterVersion===2 ? cryptSupport : [];
  return [...regions.crypt.enemies,...branch,...support];
}

export function buildCollision(zone, cleared = {}, seed = null, layoutVersion=2) {
  const region = regions[zone];
  if (!region) throw new RangeError("Região inválida");
  const c = new CollisionWorld();
  const [w,h] = region.size;
  c.bounds = {x:-w/2+6,y:-h/2+6,w:w-12,h:h-12};
  for (const wall of castleWalls[zone]??[]) c.addRect(...wall);
  for (const {x,y,w,depth} of castleFurniture[zone]??[]) if (depth) c.addRect(x-w/2,y-depth,w,depth);
  if (zone==="crypt") {
    const layout=cryptLayout(seed,layoutVersion);
    for (const block of cryptMasonry(layout)) c.addRect(...block);
    for (const wall of cryptPerimeter) c.addRect(...wall);
    for (const {x,y,w,depth} of [...cryptScenery,...cryptBraziers]) c.addRect(x-w/2,y-depth,w,depth);
    for (const [id,span] of layout.gates) if (!cleared[id]) c.addRect(...span);
  }
  const district=districts[zone];
  if (district) {
    c.navigationStep=zone==="city"?3:4;
    for (const rect of maskRects(zone)) c.addRect(...rect);
    for (const rect of fixtureRects(zone)) c.addRect(...rect);
  }
  return c;
}


export function detectExit(zone, before, after) {
  for (const exit of exits[zone] ?? []) {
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
export function travelOffer(exit, campaign, cleared = {}) {
  const done = id => campaign.quests[id] === "done";
  const conditions = {
    west_road:[done("invitation"),"A Estrada Real recebe viajantes com convite dos Morigan."],
    castle_gate:[done("flour") && done("caravan"),"Traga os dois relatos registrados na Guilda."],
    archive_door:[done("audience"),"A Sala dos Relatórios abre após a audiência."],
    crypt_exit:[!!(campaign.expedition ? cleared["crypt-guardian"] : done("guardian")),"O Guardião ainda protege a saída."]
  };
  const [allowed, reason] = conditions[exit.id] ?? [true, ""];
  const name=regionNames[exit.to];
  const prompt=exit.id==="crypt_portal"?"Atravessar o portal da "+name+"?":"Continuar para "+name+"?";
  return {...exit,allowed,message:allowed?prompt:reason};
}
