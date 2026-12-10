// Paleta do editor de cenários (motor/editor). Cada peça é um sprite já usado pelo jogo,
// com a largura em que aparece no mundo (unidades; o herói tem 36 de altura) e a base
// que bloqueia o corpo. A base é medida a partir do pé do sprite:
//   base: [fração da largura, profundidade em unidades]; 0 de profundidade = não bloqueia.
// Construções bloqueiam a fachada inteira (o telhado passa por cima de quem está atrás);
// árvores bloqueiam só o tronco; objetos pequenos bloqueiam o próprio contorno.

const building=(id,nome,w,depth=.42)=>({id,nome,grupo:"construcoes",w,base:[.86,Math.round(w*depth)]});
const nature=(id,nome,w,base)=>({id,nome,grupo:"natureza",w,base});
const object=(id,nome,w,base=[.86,Math.max(4,Math.round(w*.35))])=>({id,nome,grupo:"objetos",w,base});
const palace=(id,nome,w,base=[.86,Math.max(4,Math.round(w*.35))])=>({id,nome,grupo:"castelo",w,base});
const crypt=(id,nome,w,base)=>({id,nome,grupo:"cripta",w,base});

export const pieceGroups=[
  {id:"construcoes",nome:"Construções"},
  {id:"natureza",nome:"Natureza"},
  {id:"objetos",nome:"Objetos"},
  {id:"castelo",nome:"Castelo e interiores"},
  {id:"cripta",nome:"Cripta"},
  {id:"criaturas",nome:"Criaturas"},
  {id:"moradores",nome:"Moradores"},
  {id:"itens",nome:"Itens"}
];

// Sprites em motor/assets/new-world/prop/<id>.png.
export const scenePieces=[
  building("cottage","Casa de campo",92),
  building("inn","Estalagem",118),
  building("forge","Forja",104),
  building("healer","Casa da curandeira",104),
  building("farm","Casa da fazenda",104),
  building("residence","Sobrado",112),
  building("bakery","Padaria",104),
  building("guild","Guilda",132),
  building("marketHouse","Casa de comércio",112),
  building("marketHall","Mercado coberto",124,.36),
  building("warehouse","Armazém",116,.36),
  building("ruin","Ruína",104,.3),
  building("gateArch","Arco de pedra",92,.16),
  building("gateTower","Torre de vigia",54,.32),
  building("castle","Castelo",230,.4),
  nature("oak","Carvalho",72,[.2,9]),
  nature("pine","Pinheiros",62,[.3,9]),
  nature("flowers","Canteiro florido",32,[.9,6]),
  nature("stone","Pedra marcada",26,[.86,12]),
  nature("bush","Arbusto",26,[.8,7]),
  object("well","Poço",32),
  object("barrels","Barris",28),
  object("crate","Caixote",17),
  object("chest","Baú",17),
  object("chestOpen","Baú aberto",17),
  object("wagon","Carroça",36),
  object("stall","Banca de feira",46,[.86,14]),
  object("tent","Barraca",48,[.86,16]),
  object("bench","Banco",26,[.9,6]),
  object("anvil","Bigorna",22),
  object("fence","Cerca",40,[.95,4]),
  object("lantern","Poste de lanterna",16,[.3,4]),
  object("brazier","Braseiro",18),
  object("pier","Píer de madeira",52,[0,0]),
  object("stoneHearth","Lareira de pedra",34),
  // Desenhadas por art-tools/outdoor-props.py (0.10.90).
  object("campfire","Fogueira",24,[.8,7]),
  object("logpile","Lenha empilhada",28,[.9,9]),
  object("haystack","Monte de feno",30,[.9,10]),
  object("signpost","Placa de caminho",14,[.25,3]),
  object("cityNotice","Quadro de avisos",28,[.8,6]),
  palace("archiveCase","Estante ornamentada",34),
  palace("archiveWallCase","Estante de parede",47,[1,13]),
  palace("archiveLowCase","Estante baixa",46,[1,12]),
  palace("archiveDesk","Mesa de leitura",52,[1,14]),
  palace("palaceDesk","Mesa de atendimento",58,[1,15]),
  palace("palaceChair","Cadeira de trabalho",18,[1,8]),
  palace("palaceSconce","Arandela do palácio",17,[0,0]),
  palace("archiveLectern","Atril com livro",20),
  palace("councilTable","Mesa de conselho",42),
  palace("royalThrone","Trono",26),
  palace("floorCandles","Castiçal",10,[.6,3]),
  palace("leafBanner","Estandarte de folha",14,[.5,3]),
  palace("wineBanner","Estandarte vinho",14,[.5,3]),
  palace("bookPile","Pilha de livros",16,[.8,5]),
  palace("urn","Urna",12,[.8,5]),
  // Desenhadas por art-tools/scene-props.mjs.
  crypt("sarcophagus","Sarcófago",42,[.92,15]),
  crypt("brokenPillar","Coluna quebrada",18,[.8,8]),
  crypt("rubble","Entulho",26,[.8,6]),
  crypt("bones","Ossos",22,[0,0]),
  crypt("candles","Velas no chão",14,[0,0])
];

// Inimigos que um cenário próprio pode colocar (tipos de combat.js; sprite em actor/).
export const sceneCreatures=[
  {id:"wolf",nome:"Lobo",sprite:"wolf"},
  {id:"hound",nome:"Cão sombrio",sprite:"hound"},
  {id:"bandit",nome:"Bandido",sprite:"outlaw"},
  {id:"veteran",nome:"Veterano",sprite:"veteran"},
  {id:"archer",nome:"Arqueira",sprite:"archer"},
  {id:"husk",nome:"Casca",sprite:"husk"},
  {id:"shadow",nome:"Sombra",sprite:"shade"},
  {id:"rune_shard",nome:"Fragmento rúnico",sprite:"shard"},
  {id:"rune_wisp",nome:"Fagulha rúnica",sprite:"wisp"}
];

// Moradores que um cenário pode pôr de pé (sprite em actor/). Ficam parados, viram para o
// herói quando ele chega perto e, se tiverem fala, dizem a frase num balão. Não bloqueiam
// o corpo, então nunca fecham um caminho. São figurantes: os personagens da história não
// entram aqui, para não aparecerem duas vezes.
export const sceneFolk=[
  {id:"worker",nome:"Trabalhador"},
  {id:"carrier",nome:"Carregadora"},
  {id:"clerk",nome:"Escrivão"},
  {id:"courier",nome:"Mensageiro"},
  {id:"guard",nome:"Guarda"},
  {id:"noble",nome:"Nobre"},
  {id:"maren",nome:"Viajante de capa"},
  {id:"tobias",nome:"Viajante de azul"},
  {id:"adela",nome:"Viajante de verde"}
];

// Texturas em motor/assets/cenario/chao/<id>.png, geradas por art-tools/scene-tiles.mjs;
// as de pedra com relevo (kit:true) vêm de art-tools/stone-tiles.py, as mesmas pedras do
// chão novo da cripta e de Vadronia.
// Cada célula da grade tem `cell` unidades; a textura repete a cada `units` unidades.
export const groundTexture={pixels:128,units:32,cell:16};
export const groundTypes=[
  {id:"grama",nome:"Grama",style:"grass",color:"#5f8a3e"},
  {id:"campina",nome:"Campina florida",style:"meadow",color:"#6a9444"},
  {id:"mata",nome:"Chão de mata",style:"forest",color:"#3f6232"},
  {id:"terra",nome:"Terra batida",style:"dirt",color:"#8c6c48"},
  {id:"areia",nome:"Areia",style:"sand",color:"#c8b07c"},
  {id:"calcada",nome:"Paralelepípedos",style:"cobble",color:"#978f7e",kit:true},
  {id:"lajes",nome:"Lajes da capital",style:"flagstone",color:"#9a8c70",kit:true},
  {id:"assoalho",nome:"Assoalho",style:"planks",color:"#8a6240"},
  {id:"agua",nome:"Água",style:"water",color:"#3f7290",blocks:true},
  {id:"cripta",nome:"Piso da cripta",style:"crypt",color:"#4f4a5a",kit:true},
  {id:"tapete",nome:"Tapete vinho",style:"carpet",color:"#7a2f34",trim:"#c9a45a"},
  {id:"tapete-verde",nome:"Tapete verde",style:"carpet",color:"#2f5a3e",trim:"#c9a45a"},
  {id:"musgo",nome:"Pedra com musgo",style:"mossy",color:"#56584f",kit:true},
  {id:"cripta-umida",nome:"Cripta úmida",style:"crypt",color:"#4a545a",kit:true},
  {id:"cripta-terra",nome:"Cripta com terra",style:"crypt",color:"#5a534c",kit:true}
];
