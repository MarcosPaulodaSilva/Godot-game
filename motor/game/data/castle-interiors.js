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
  hall:[
    furniture("royalThrone",0,-108,48,17),
    furniture("wineBanner",-92,-150,30),furniture("wineBanner",92,-150,30),
    furniture("stoneHearth",-228,-116,59,18,57),
    furniture("councilTable",-147,6,107,23),furniture("councilTable",211,-105,96,24),
    furniture("archiveLectern",-205,77,28,12),furniture("bench",-96,152,44,12),
    furniture("floorCandles",-65,-104,16,8,36),furniture("floorCandles",65,-104,16,8,36),
    furniture("floorCandles",-78,116,16,8,36),furniture("floorCandles",78,116,16,8,36)
  ],
  archives:[
    furniture("archiveCase",-183,-106,96,22),furniture("archiveCase",184,-106,96,22),
    furniture("leafBanner",-74,-150,30),furniture("leafBanner",74,-150,30),
    furniture("stoneHearth",0,-130,50,17,47),
    furniture("councilTable",16,-10,104,25),furniture("archiveLectern",-133,15,33,14),
    furniture("councilTable",151,92,100,21),furniture("bench",-96,152,44,12),
    furniture("floorCandles",-69,-44,14,8,30),furniture("floorCandles",82,-44,14,8,30),
    furniture("floorCandles",-88,32,14,8,30)
  ]
};
