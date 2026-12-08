const furniture=(sprite,x,y,w,depth=0,light=0)=>({sprite,x,y,w,depth,light});

export const archiveDoor={at:272,span:[109,161]};
export const palaceFurnishings=["royalThrone","councilTable","archiveCase","stoneHearth",
  "wineBanner","leafBanner","floorCandles","archiveLectern"];
// The back wall is 54 units deep since 0.10.97: the Grünwald-style rooms show its face
// with the arched windows (art-tools/castle-rooms.py).
const rim=[[-294,-204,588,54],[-294,-150,13,354],[-281,187,231,17],[50,187,231,17]];
export const castleWalls={
  hall:[...rim,[281,-150,13,archiveDoor.span[0]+150],[281,archiveDoor.span[1],13,204-archiveDoor.span[1]]],
  archives:[...rim,[281,-150,13,354]]
};
export const castleFurniture={
  // 0.10.99: tudo em pares simétricos e no mesmo tamanho (pedido de Marcos: nada solto no meio
  // da sala nem estantes de tamanhos diferentes). Duas mesas iguais nas laterais do tapete.
  hall:[
    furniture("royalThrone",0,-108,48,17),
    furniture("wineBanner",-92,-150,30),furniture("wineBanner",92,-150,30),
    furniture("stoneHearth",-228,-116,59,18,57),furniture("stoneHearth",228,-116,59,18,57),
    furniture("councilTable",-172,10,100,23),furniture("councilTable",172,10,100,23),
    furniture("bench",-180,150,44,12),furniture("bench",180,150,44,12),
    furniture("floorCandles",-65,-104,16,8,36),furniture("floorCandles",65,-104,16,8,36),
    furniture("floorCandles",-78,116,16,8,36),furniture("floorCandles",78,116,16,8,36)
  ],
  // Estantes todas do mesmo tamanho: quatro na parede do fundo e duas fileiras de cada lado,
  // como numa biblioteca. A mesa de leitura fica no meio, com o atril ao lado das estantes.
  archives:[
    furniture("archiveCase",-224,-110,62,20),furniture("archiveCase",-150,-110,62,20),
    furniture("archiveCase",150,-110,62,20),furniture("archiveCase",224,-110,62,20),
    furniture("archiveCase",-222,40,62,20),furniture("archiveCase",-222,118,62,20),
    furniture("archiveCase",222,40,62,20),furniture("archiveCase",222,118,62,20),
    furniture("leafBanner",-74,-150,30),furniture("leafBanner",74,-150,30),
    furniture("stoneHearth",0,-130,50,17,47),
    furniture("councilTable",8,-10,104,25),furniture("archiveLectern",-133,15,33,14),
    furniture("bench",-96,152,44,12),
    furniture("floorCandles",-74,-44,14,8,30),furniture("floorCandles",88,-44,14,8,30)
  ]
};
