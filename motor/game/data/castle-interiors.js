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
export const castleFurniture={
  hall:[
    furniture("royalThrone",0,-106,43,15),
    furniture("wineBanner",-94,-149,24),furniture("wineBanner",94,-149,24),
    furniture("stoneHearth",-228,-118,46,14,48,-22),furniture("stoneHearth",228,-118,46,14,48,-22),
    furniture("palaceSconce",-152,-146,17,0,46,-16),furniture("palaceSconce",152,-146,17,0,46,-16),
    furniture("palaceChair",-184,-67,18,8),furniture("palaceChair",185,-67,18,8),
    furniture("palaceDesk",-184,-45,58,15),furniture("palaceDesk",185,-45,58,15),
    furniture("bench",-222,-9,32,8),furniture("bench",223,-9,32,8),
    furniture("bench",-136,141,35,8),furniture("bench",140,141,35,8)
  ],
  archives:[
    ...[-224,-174,-124,124,174,224].map(x=>furniture("archiveWallCase",x,-124,47,13)),
    furniture("leafBanner",-48,-150,19),furniture("leafBanner",48,-150,19),
    furniture("stoneHearth",0,-126,42,14,58,-21),
    furniture("palaceSconce",-85,-147,16,0,54,-15),furniture("palaceSconce",85,-147,16,0,54,-15),
    // Nicasia's desk stands near the catalogues, with its own chair and oil lamp.
    furniture("archiveLowCase",75,-59,43,12),
    furniture("palaceChair",8,-31,18,8),furniture("archiveDesk",8,-10,52,14,29,-22,12),
    // East bay: standing consultation near the collection. West: seated reading by the maps.
    furniture("archiveLowCase",212,-59,46,12),furniture("archiveLectern",151,-53,25,10),
    furniture("archiveLowCase",-213,104,46,12),furniture("palaceChair",-151,101,18,8),
    furniture("archiveDesk",-151,121,52,14,27,-22,12),
    furniture("bench",222,132,34,8)
  ]
};
