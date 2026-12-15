const furniture=(sprite,x,y,w,depth=0,light=0,lightOffset=-7,lightX=0)=>({sprite,x,y,w,depth,light,lightOffset,lightX});

export const castleEntrance={x:0,y:187,halfWidth:50};
export const castleEastWall={x:281,width:13};
export const archiveDoor={at:272,span:[109,161]};

const bilateral=x=>[castleEntrance.x-x,castleEntrance.x+x];
const hallDesks=bilateral(184),archiveDesks=bilateral(173);
export const castleStations={
  hall:{deskY:-62,deskXs:hallDesks,seatY:-84},
  archives:{clerk:{x:castleEntrance.x,y:-10,seatY:-32},
    study:{deskY:108,deskXs:archiveDesks,seatY:86,lecternY:45}}
};
const runnerEnd=castleEntrance.y-6;
const {clerk,study}=castleStations.archives;
const {deskXs,seatY,deskY}=study;
export const castleRugs={
  hall:[[castleEntrance.x-51,-99,102,runnerEnd+99],
    ...hallDesks.map(x=>[x-54,-99,108,66])],
  archives:[[castleEntrance.x-44,47,88,runnerEnd-47],
    [clerk.x-66,clerk.seatY-10,132,64],
    ...deskXs.map(x=>[x-52,seatY-11,104,deskY-seatY+34])]
};
export const palaceFurnishings=["royalThrone","councilTable","archiveCase","stoneHearth",
  "wineBanner","leafBanner","floorCandles","archiveLectern"];
// The back wall is 54 units deep since 0.10.97: the Grünwald-style rooms show its face
// with the arched windows (art-tools/castle-rooms.py).
const {x:axis,y:sill,halfWidth}=castleEntrance;
const {x:east,width:wallWidth}=castleEastWall;
const gapLeft=axis-halfWidth,gapRight=axis+halfWidth;
const rim=[[-294,-204,588,54],[-294,-150,wallWidth,354],
  [-east,sill,east+gapLeft,17],[gapRight,sill,east-gapRight,17]];
export const castleWalls={
  hall:[...rim,[east,-150,wallWidth,archiveDoor.span[0]+150],[east,archiveDoor.span[1],wallWidth,204-archiveDoor.span[1]]],
  archives:[...rim,[east,-150,wallWidth,354]]
};
const council=(x,y,w=66)=>furniture("councilTable",x,y,w,Math.round(w*.23));
const shelf=(x,y,w=58)=>furniture("archiveCase",x,y,w,Math.round(w*.30));
const chair=(x,y)=>furniture("palaceChair",x,y,18,8);
const candle=(x,y)=>furniture("floorCandles",x,y,12,5,32,-31);

const {deskY:hallDeskY,seatY:hallSeatY}=castleStations.hall;
const archiveColumns=[112,172,232];
const archiveRow=(y,columns)=>columns.flatMap(x=>bilateral(x).map(at=>shelf(at,y,52)));

export const castleFurniture={
  hall:[
    furniture("royalThrone",axis,-106,43,15),
    ...bilateral(94).map(x=>furniture("wineBanner",x,-149,24)),
    ...bilateral(228).map(x=>furniture("stoneHearth",x,-118,46,14,48,-22)),
    ...bilateral(152).map(x=>furniture("palaceSconce",x,-146,17,0,46,-16)),
    ...hallDesks.flatMap(x=>[chair(x,hallSeatY),council(x,hallDeskY),furniture("bench",x,-1,34,8)]),
    ...bilateral(235).map(x=>candle(x,hallDeskY)),
    ...bilateral(140).map(x=>furniture("bench",x,141,35,8)),
    ...bilateral(219).map(x=>furniture("archiveLectern",x,-1,23,10))
  ],
  archives:[
    ...archiveRow(-117,archiveColumns),...archiveRow(-26,archiveColumns),
    ...bilateral(48).map(x=>furniture("leafBanner",x,-150,19)),
    furniture("stoneHearth",axis,-126,42,14,58,-21),
    ...bilateral(82).map(x=>furniture("palaceSconce",x,-147,16,0,54,-15)),
    chair(clerk.x,clerk.seatY),council(clerk.x,clerk.y,64),
    ...bilateral(54).map(x=>candle(x,clerk.y)),
    ...study.deskXs.flatMap(x=>[chair(x,study.seatY),council(x,study.deskY,64),
      furniture("archiveLectern",x,study.lecternY,24,10)]),
    ...bilateral(204).map(x=>candle(x,study.lecternY)),
    ...bilateral(236).map(x=>furniture("bench",x,150,35,8))
  ]
};
