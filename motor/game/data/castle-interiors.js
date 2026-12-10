const furniture=(sprite,x,y,w,depth=0,light=0,lightOffset=-7,lightX=0)=>({sprite,x,y,w,depth,light,lightOffset,lightX});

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
const council=(x,y,w=76)=>furniture("councilTable",x,y,w,Math.round(w*.23));
const shelf=(x,y,w=58)=>furniture("archiveCase",x,y,w,Math.round(w*.30));
const chair=(x,y)=>furniture("palaceChair",x,y,18,8);
const candle=(x,y)=>furniture("floorCandles",x,y,12,5,32,-31);

export const castleFurniture={
  hall:[
    furniture("royalThrone",0,-106,43,15),
    furniture("wineBanner",-94,-149,24),furniture("wineBanner",94,-149,24),
    furniture("stoneHearth",-228,-118,46,14,48,-22),furniture("stoneHearth",228,-118,46,14,48,-22),
    furniture("palaceSconce",-152,-146,17,0,46,-16),furniture("palaceSconce",152,-146,17,0,46,-16),
    chair(-190,-70),chair(190,-70),council(-190,-44),council(190,-44),
    candle(-239,-40),candle(239,-40),
    furniture("bench",-222,0,34,8),furniture("bench",223,0,34,8),
    furniture("bench",-136,141,35,8),furniture("bench",140,141,35,8)
  ],
  archives:[
    ...[-239,-178,-117,117,178,239].map(x=>shelf(x,-117)),
    furniture("leafBanner",-48,-150,19),furniture("leafBanner",48,-150,19),
    furniture("stoneHearth",0,-126,42,14,58,-21),
    furniture("palaceSconce",-82,-147,16,0,54,-15),furniture("palaceSconce",82,-147,16,0,54,-15),
    // Chairs and original furnishings serve the desk, counter, and reading bays.
    chair(-17,-35),council(-17,-10,73),candle(-65,-16),
    shelf(-229,-31),shelf(-164,-31),shelf(174,-22),shelf(239,-22),
    shelf(-230,65),furniture("archiveLectern",145,36,24,10),candle(178,35),
    chair(-147,83),council(-147,110,73),candle(-195,107),
    chair(132,96),council(132,122,73),
    furniture("bench",229,135,35,8)
  ]
};
