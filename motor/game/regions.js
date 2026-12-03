import { CollisionWorld } from "../engine/collision.js";
import grunwald from "./data/grunwald.json" with { type:"json" };

export const crossingSite = { x:-515,y:-115 };

export const regions = {
  village: {
    size:[1280,720], spawn:[0,90],
    sites:{ village_stash:[-268,-18],village_crate:[-250,-6],supply_crate:[31,94],forge_tools:[-159,29], wedding:[-14,70], wait_morning:[-270,-33], old_stone:[-510,-25], crossing:[crossingSite.x,crossingSite.y], herb_north:[285,-92], herb_east:[380,22], herb_south:[262,165] },
    residents:{
      konrad:{ home:[-335,87], work:[58,45], errands:[{from:9,to:11,point:[152,38],activity:"conferindo a estrada"}], meet:[84,52], job:"patrulhando", stops:[[110,62],[151,34]] },
      elsbeth:{ home:[218,-55], work:[260,-49], shelter:[224,-38], errands:[{from:8,to:9.5,point:[237,-20],activity:"separando ervas no posto"}], meet:[62,40], job:"preparando remédios", stops:[[236,-28],[295,-58]] },
      brunna:{ home:[-188,-9], work:[-150,12], shelter:[-171,17], errands:[{from:14,to:15.5,point:[-247,-7],activity:"levando contas à estalagem"}], meet:[-35,64], job:"na forja", stops:[[-169,14],[-129,10]] },
      gerda:{ home:[369,176], work:[318,183], shelter:[365,183], errands:[{from:10,to:12,point:[293,167],activity:"desobstruindo a vala"}], meet:[49,68], job:"na lavoura", stops:[[284,183],[312,203]] },
      otto:{ home:[-290,-48], work:[-247,-27], shelter:[-276,-39], errands:[{from:11,to:14,point:[-24,63],activity:"conferindo os cestos da feira"}], meet:[-17,82], job:"atendendo viajantes", stops:[[-253,3],[-289,-22]] },
      henning:{home:[-208,177],work:[-196,17],shelter:[-171,24],meet:[-62,76],job:"separando ferramentas",
        stops:[[-162,35],[-181,18]],errands:[{from:13,to:14,point:[-25,100],activity:"recolhendo ferramentas emprestadas"}]},
      eliza:{home:[392,184],work:[286,174],shelter:[385,187],meet:[30,99],job:"preparando os cestos",
        stops:[[307,157],[316,213]],errands:[{from:12,to:14,point:[35,99],activity:"levando a colheita à praça"}]}
    },
    enemies:[
      ["wolf-1","wolf",370,75],["wolf-2","wolf",412,93],
      ["bandit-1","bandit",513,110],["bandit-2","bandit",572,123],["bandit-3","veteran",556,230],["road-archer","archer",555,-15]
    ]
  },
  city:{
    size:[1024,680],spawn:[0,275],sites:{wait_morning:[-274,190],city_stash:[-258,181],market_crate:[-232,139],market_manifest:[201,160]},
    blocks:[[-482,-249,330,89],[152,-249,330,89],[-126,-300,252,72],[-470,76,104,114],[360,65,110,129],[-471,-139,108,83],[360,-126,110,94]],
    residents:{
      signe:{home:[-295,-146],work:[-298,-68],shelter:[-295,-112],job:"conferindo o livro da Guilda",stops:[[-284,-49],[-255,-53]]},
      mathilde:{home:[-330,143],work:[-210,118],shelter:[-327,119],job:"pesando farinha",errands:[{from:12,to:14,point:[-115,159],activity:"atendendo a banca da feira"}],stops:[[-238,114],[-210,152]]},
      rikard:{home:[321,148],work:[234,111],shelter:[335,143],job:"conferindo as carroças",stops:[[206,116],[252,138]]}
    },enemies:[]
  },
  hall:{
    size:[600,420],spawn:[0,155],sites:{wait_morning:[-61,148]},blocks:[[-60,-120,120,35],[-270,-108,65,216],[205,-82,65,177]],
    residents:{
      beatrice:{home:[0,-72],work:[0,-63],job:"recebendo os relatos",errands:[{from:13,to:15,point:[-92,-48],activity:"conferindo o despacho"}]},
      kian:{home:[119,-70],work:[133,-54],job:"checando as plantas",stops:[[148,-36],[116,-84]]},
      henry:{home:[-158,-107],work:[-115,-61],job:"comparando os registros",stops:[[-142,-52],[-104,-30]]},
      julian:{home:[152,-110],work:[108,33],job:"ouvindo os condutores",stops:[[129,53],[89,21]]},
      falkenberg:{home:[172,104],work:[146,72],job:"conferindo a escala da estrada",stops:[[166,66],[144,88]]},
      eichenwald:{home:[-172,104],work:[-140,64],job:"revisando as contas da remessa",stops:[[-158,54],[-143,83]]},
      silberhain:{home:[-69,125],work:[-57,42],job:"separando as cópias do relatório",stops:[[-79,34],[-47,58]]}
    },enemies:[]
  },
  archives:{
    size:[600,420],spawn:[0,155],sites:{wait_morning:[-61,148]},blocks:[[-260,-125,100,58],[160,-125,100,58],[-100,-53,200,40]],
    residents:{nicasia:{home:[57,-91],work:[29,17],job:"organizando os relatos",stops:[[49,27],[12,39]]}},enemies:[]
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
    {id:"crypt_portal", axis:"y", at:-204, direction:-1, span:[497,551], to:"crypt", arrival:[0,280]}
  ],
  city: [
    {id:"city_exit", axis:"y", at:311, direction:1, span:[-44,44], to:"village", arrival:[-566,13], hours:3},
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
  if (zone === "village") {
    for (const s of grunwald.structures)
      if (s.foot) c.addRect(s.x-s.foot[0]/2,s.y-s.foot[1],...s.foot);
    for (const t of grunwald.trees) c.addCircle(t.x,t.y,Math.max(7,t.w*0.11));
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
  const name = { village:"Grünwald",city:"Vadronia",hall:"Salão Morigan",archives:"Arquivo",crypt:"Cripta do Marco Partido" }[exit.to];
  return {...exit, allowed, message: allowed ? "Continuar para " + name + "?" : reason};
}
