import { CollisionWorld } from "../engine/collision.js";
import { crossingSite, districts } from "./data/districts.js";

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
    size:[600,420],spawn:[0,155],sites:{wait_morning:[-61,148]},blocks:[[-60,-120,120,35],[-270,-108,65,216],[205,-82,65,177]],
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
    size:[600,420],spawn:[0,155],sites:{wait_morning:[-61,148]},blocks:[[-260,-125,100,58],[160,-125,100,58],[-100,-53,200,40]],
    residents:{nicasia:{home:[57,-91],work:[29,17],job:"organizando os relatos",offset:6,stops:[[49,27,"comparando testemunhos na mesa"],[12,39,"separando os depoimentos reservados"]],errands:[{from:15,to:16.5,point:[-135,40],activity:"consultando a planta antiga da travessia"}]}},enemies:[]
  },
  crypt:{
    size:[700,680],spawn:[0,280],
    sites:{crypt_inscription:[65,262],crypt_chest:[-56,183],crypt_altar:[-126,5],crypt_reliquary:[57,-242],crypt_branch:[-262,258]},
    blocks:[[-163,143,18,68],[-163,278,18,56]],
    gates:[["crypt-sentry",[-60,112,120,30]],["crypt-captain",[-65,-92,130,30]]],
    residents:{}, enemies:[["crypt-sentry","sentry",-18,181],["crypt-captain","captain",46,5],["crypt-guardian","guardian",0,-224]]
  }
};



const exits = {
  village: [
    {id:"west_road", axis:"x", at:-609, direction:-1, span:[-15,43], to:"city", arrival:[0,275], hours:3},
    {id:"crypt_portal", axis:"y", at:-204, direction:-1, span:[508,540], to:"crypt", arrival:[0,280]}
  ],
  city: [
    {id:"city_exit", axis:"y", at:311, direction:1, span:[-22,22], to:"village", arrival:[-566,13], hours:3},
    {id:"castle_gate", axis:"y", at:-202, direction:-1, span:[-40,40], to:"hall", arrival:[0,155]}
  ],
  hall:[
    {id:"palace_exit",axis:"y",at:179,direction:1,span:[-50,50],to:"city",arrival:[0,-174]},
    {id:"archive_door",axis:"x",at:272,direction:1,span:[109,161],to:"archives",arrival:[0,155]}
  ],
  archives:[{id:"archive_exit",axis:"y",at:179,direction:1,span:[-46,46],to:"hall",arrival:[238,133]}],
  crypt:[{id:"crypt_retreat",axis:"y",at:310,direction:1,span:[-52,52],to:"village",arrival:[524,-165]},
    {id:"crypt_exit",axis:"y",at:-297,direction:-1,span:[-54,54],to:"village",arrival:[524,-165]}]
};

export const regionNames={village:"Grünwald",city:"Vadronia",hall:"Salão Morigan",archives:"Arquivo",crypt:"Cripta do Marco Partido"};
const roadOrder=["crypt","village","city","hall","archives"];

function passagePoint(exit) {
  const across=(exit.span[0]+exit.span[1])/2;
  const approach=exit.at-exit.direction*16;
  return {x:exit.axis==="x"?approach:across,y:exit.axis==="y"?approach:across,name:regionNames[exit.to]};
}

export function nextPassage(from,to) {
  const here=roadOrder.indexOf(from),there=roadOrder.indexOf(to);
  const step=roadOrder[here+Math.sign(there-here)];
  const exit=(exits[from]??[]).find(path=>path.to===step);
  return exit?passagePoint(exit):null;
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
  for (const block of region.blocks ?? []) c.addRect(...block);
  if (zone==="crypt") {
    const layout=cryptLayout(seed,layoutVersion);
    for (const block of layout.obstacles) c.addRect(...block);
    for (const [id,[x,y,w,h]] of layout.gates) {
      c.addRect(-350,y,x+350,h);
      c.addRect(x+w,y,350-x-w,h);
      if (!cleared[id]) c.addRect(x,y,w,h);
    }
  }
  const district=districts[zone];
  if (district) {
    for (const prop of district.props) {
      if (!prop.base?.[0]) continue;
      const [width,height]=prop.base;
      c.addRect(prop.x-width/2,prop.y-height,width,height);
    }
    for (const polygon of district.water) addWaterCollision(c,polygon);
    for (const wall of district.walls??[]) c.addRect(...wall);
  }
  return c;
}

// Match the painted shore in thin bands. Adjacent bands cover the lake
// continuously, except where the bridge is drawn between two water sections.
function addWaterCollision(collision,points) {
  const top=Math.min(...points.map(point=>point[1]));
  const bottom=Math.max(...points.map(point=>point[1]));
  for (let y=top;y<bottom;y+=5) {
    const height=Math.min(5,bottom-y),center=y+height/2;
    const intersections=[];
    for (let i=0;i<points.length;i++) {
      const [a,b]=points[i],[x,v]=points[(i+1)%points.length];
      if ((b>center)!==(v>center)) intersections.push(a+(x-a)*(center-b)/(v-b));
    }
    intersections.sort((a,b)=>a-b);
    for (let i=0;i+1<intersections.length;i+=2) {
      const left=Math.ceil(intersections[i]),right=Math.floor(intersections[i+1]);
      if (right>left) collision.addRect(left,y,right-left,height);
    }
  }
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
  return {...exit, allowed, message: allowed ? "Continuar para " + name + "?" : reason};
}
