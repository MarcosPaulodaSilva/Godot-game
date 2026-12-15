// Centres on the district pixel grid. Width and height refer to the opening,
// leaving the original timber beams, shutters and stone arches outside it.
const windows={
  village:[
    // Inn, forge and lane behind the well
    [148,309,14,14],[148,342,14,14,2],[183,303],[204,300],[226,297],[201,275,9,8],
    [376,320,13,12,2],[427,270,9,9],[510,241],[540,242],[575,240,13,11],
    [510,262,12,10,2],[565,264],[580,264],[510,221,9,8],[576,225,8,8],
    [656,265,9,9],[669,266,8,8],[691,260,9,9],[710,222,8,10],[740,200,9,10],
    [741,222,10,8,2],[810,264,9,9],[811,285,9,10],[856,283,11,10],
    [787,327,11,11],[797,355,10,10],
    // Farmhouse and cottages
    [723,507,13,10,2],[751,508,13,10],[794,502,11,10],[794,530,15,12,2],
    [292,500],[314,500],[352,490,10,9],[352,515,11,10,2],[445,538],[445,562]
  ],
  city:[
    // Western arcade
    [139,167,14,14],[139,202,14,14,2],[175,164],[196,160],[218,155],[194,132,9,8],
    [287,155,8,8],[352,155,8,8],[287,174],[317,174,12,10],[352,172],[287,197,12,10,2],[340,199,8,10],[356,198],
    [426,183,10,11],[428,213,9,10],[474,204,9,10],
    // Forge and east wall
    [770,160,12,11,2],[933,185,8,10],[932,207,9,9,2],
    [977,181,12,10],[1005,181,12,10],[1045,175],[1044,204,12,11,2],
    // Market and south wall
    [343,367,11,11],[354,395,10,11],[420,395,9,10,2],[449,380,8,8],
    [219,493,10,9],[219,519,10,11,2],[324,494],[324,519],[396,486],[385,514],[411,514],
    [689,379,8,9],[706,380,9,9],[718,381,8,9],[741,376,9,9,2],[800,379],[836,380,13,10],[866,380,12,10],
    [797,404],[812,404,9,10],[866,402,12,10,2],[973,398],[1012,400,12,10,2],[1038,400],
    [859,498],[859,524,11,10,2],[898,508],[920,508],[1006,496],[1006,520]
  ]
};

const glass=[
  ["#90552f","#d98a42","#ffe29a","#ffcb65"],
  ["#825032","#b5723c","#e1ab65","#edbe7c"],
  ["#372a29","#58403a","#a0744e","#7c5535"]
];

function casement(ctx,x,y,w=10,h=10,tone) {
  const left=x-Math.floor(w/2),top=y-Math.floor(h/2);
  const [shade,mid,light,glint]=glass[tone??(x+y)%2];
  const rect=(color,dx,dy,a,b)=>{ctx.fillStyle=color;ctx.fillRect(left+dx,top+dy,a,b);};
  ctx.globalAlpha=.84;
  rect("#35231f",-1,0,w+2,h+1);
  rect("#603c29",0,0,w,h);
  rect("#92613b",0,1,1,h-2);
  rect("#291e1c",1,1,w-2,h-2);
  const bar=Math.floor(w/2),cross=Math.floor(h*.44);
  for (const [start,end] of [[2,bar],[bar+1,w-1]]) {
    const width=end-start;
    rect(shade,start,2,width,h-3);
    rect(mid,start,3,width,h-5);
    rect(light,start,cross+1,width-1,h-cross-3);
    rect(glint,start,h-3,width-1,1);
    if (width>=4) rect(shade,start+2,2,1,h-3);
    rect(glint,start,2,1,cross-2);
    rect("#452b21",start,cross,width,1);
  }
  rect("#493022",bar,1,1,h-2);
  rect("#36231d",-2,h,w+4,2);
  rect("#97704a",-1,h,w+1,1);
  rect("#bf9258",0,h,2,1);
  ctx.globalAlpha=1;
}

// Signs use silhouettes, so even a small shield reads without lettering.
const symbols={
  inn:["..####..",".######.",".#....##",".#.#.#.#",".#.#.#.#",".#....##",".#####..","........"],
  forge:[".....#..","########",".######.","..###...","...##...","..####..",".######.","........"],
  trade:["...##...","..####..",".#.##.#.","#..##..#","########","...##...","..####..","........"]
};
function sign(ctx,x,y,kind,cloth) {
  const box=(color,dx,dy,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x+dx,y+dy,w,h);};
  box("#30201d",-9,-11,18,2);
  box("#b58b51",-9,-11,17,1);
  box("#30201d",-7,-9,14,18);
  box(cloth,-6,-8,12,16);
  box("#bd8644",-6,-7,12,1);
  box("#bd8644",-6,6,12,1);
  symbols[kind].forEach((row,j)=>{
    for (let i=0;i<row.length;i++) if (row[i]==="#") box(j<3?"#ffe09a":"#d69a4d",i-4,j-4,1,1);
  });
}

export function drawFacades(ctx,zone,visible) {
  for (const window of windows[zone]) if (visible(window[0],window[1],14)) casement(ctx,...window);
  if (zone==="village") sign(ctx,263,328,"inn","#73372b");
  else {
    sign(ctx,802,159,"forge","#34495a");
    sign(ctx,218,193,"trade","#365342");
  }
}
