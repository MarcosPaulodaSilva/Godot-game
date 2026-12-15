// Coordinates are traced in pixels of each district painting. The engine applies
// the same uniform transform to the artwork and to every mark. Collision comes
// from the mask in docs/arte/novos-mapas/colisao (see regions.js). The outlines
// below are the contours of the map menu; they do not block movement.
// Grünwald is the approved 1672 × 941 painting. Vadronia (1920 × 1080) was repainted in
// 0.10.95 in Grünwald's style and scale (docs/arte/GUIA-DE-ESTILO.md): the same streets,
// with houses the size of the village's.
const sources={village:[1672,941],city:[1920,1080]};
const villageScale=.75;
const cityScale=.6;
const point=(source,scale,x,y)=>[Math.round((x-source[0]/2)*scale),Math.round((y-source[1]/2)*scale)];
export const villageAt=(x,y)=>point(sources.village,villageScale,x,y);
export const paintingSizes=sources;
export const districtScale={village:villageScale,city:cityScale};
export const cityAt=(x,y)=>point(sources.city,cityScale,x,y);
// World position back to painting pixels, for review tools and test messages.
export const toPainting=(zone,[x,y])=>[Math.round(x/districtScale[zone]+sources[zone][0]/2),Math.round(y/districtScale[zone]+sources[zone][1]/2)];
const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
const solid=(id,outline)=>({id,outline});
const roof=(y,contour)=>({y,contour});
const trunks=(coords)=>coords.map(([x,y,r=11])=>[x,y,r]);
const canopy=(id,x,y,rx,ry)=>solid(id,[
  [x-rx*.57,y-ry*.83],[x-rx*.11,y-ry],[x+rx*.48,y-ry*.91],[x+rx*.88,y-ry*.51],
  [x+rx,y+ry*.1],[x+rx*.68,y+ry*.65],[x+rx*.28,y+ry*.91],
  [x-rx*.28,y+ry],[x-rx*.78,y+ry*.59],[x-rx,y+ry*.13],[x-rx*.88,y-ry*.48]
]);
const crowns=(places)=>places.map(([x,y,rx,ry],i)=>canopy("copa-"+i,x,y,rx,ry));

export const villageArrival=villageAt(712,860);
export const markedStone={base:villageAt(331,291),approach:villageAt(356,300),width:26};
const cryptSill=[1443,1498];
export const cryptArch={
  outline:[[1448,152],[1449,116],[1459,102],[1472,91],[1487,104],[1497,119],[1498,152]].map(([x,y])=>villageAt(x,y)),
  rune:villageAt(1473,128)
};
export const crossingSite=Object.fromEntries(villageAt(731,210).map((n,i)=>[i?"y":"x",n]));
export const outdoorPassages={
  west: {position:villageAt(32,573),span:[villageAt(0,551)[1],villageAt(0,595)[1]],arrival:villageAt(73,572)},
  portal:{position:villageAt(1471,157),span:cryptSill.map(x=>villageAt(x,157)[0]),arrival:villageAt(1471,206)},
  city:  {position:cityAt(962,1000),span:[cityAt(918,0)[0],cityAt(1006,0)[0]],arrival:cityAt(962,850)},
  hall:  {position:cityAt(962,150),span:[cityAt(908,0)[0],cityAt(1016,0)[0]],arrival:cityAt(962,235)}
};

const village={
  scale:villageScale,actorScale:.8,
  water:[
    [[0,91],[99,57],[183,36],[256,14],[448,6],[513,40],[587,48],[644,83],[684,100],[712,126],
      [743,158],[747,176],[685,191],[625,208],[579,220],[543,229],[507,206],[485,242],
      [396,250],[360,261],[306,255],[237,254],[171,272],[117,271],[63,247],[28,212],[0,200]],
    [[684,0],[723,16],[731,52],[767,76],[793,116],[809,155],[816,169],[767,175],[755,143],
      [753,122],[728,94],[706,65],[693,28]],
    [[778,209],[811,207],[815,233],[825,260],[824,289],[817,322],[809,350],[797,344],[801,315],[799,280],[787,254]]
  ],
  solids:[
    solid("roof-inn",[[111,373],[150,336],[209,313],[290,300],[326,354],[332,386],[304,410],[138,435],[107,411]]),
    solid("roof-forge",[[374,362],[406,321],[431,299],[474,322],[518,366],[528,393],[505,423],[414,422]]),
    solid("roof-forge-shed",[[507,375],[551,384],[601,402],[604,424],[559,417],[513,409]]),
    solid("roof-west-cottage",[[362,351],[379,313],[408,297],[436,323],[419,366],[385,388]]),
    solid("roof-thatch-cottage",[[521,330],[538,302],[609,298],[625,326],[625,347],[528,351]]),
    solid("roof-north-house",[[641,281],[662,240],[783,235],[807,275],[806,316],[648,318]]),
    solid("roof-far-bank",[[889,273],[908,227],[959,205],[985,225],[1016,273],[1000,294],[930,292]]),
    solid("roof-east-store",[[829,320],[856,290],[906,284],[945,316],[944,339],[831,342]]),
    solid("roof-east-house",[[1040,342],[1063,290],[1099,315],[1131,309],[1175,311],[1185,353],[1091,367]]),
    solid("roof-herbalist",[[967,442],[978,404],[1022,379],[1057,407],[1092,430],[1094,449],[984,468]]),
    solid("roof-south-west",[[362,633],[372,594],[453,576],[481,588],[491,626],[485,657],[357,648]]),
    solid("roof-south-east",[[497,712],[518,649],[546,632],[590,665],[617,703],[627,727],[602,743],[505,744]]),
    solid("roof-farmhouse",[[919,662],[945,611],[994,576],[1063,587],[1097,634],[1101,672],[1084,697],[927,696]]),
    solid("roof-farm-shed",[[842,650],[867,625],[912,631],[918,654],[911,669],[843,669]]),
    solid("roof-camp-west",[[1410,418],[1422,393],[1446,408],[1459,435],[1425,441]]),
    solid("roof-camp-east",[[1589,419],[1618,385],[1645,412],[1647,432],[1600,435]]),
    solid("ruin-tower",[[1501,74],[1525,24],[1548,17],[1564,42],[1572,82],[1568,131],[1506,129]]),
    ...crowns([
      [34,341,43,43],[41,395,37,41],[623,276,25,22],[446,758,24,28],[649,744,21,21],
      [866,48,55,54],[914,94,59,43],[970,105,55,52],[1034,117,55,55],
      [1090,171,48,47],[1145,213,41,37],[1162,259,39,36],[1284,354,36,35],
      [1320,381,46,39],[1366,367,46,45],[1396,309,60,37],[1456,307,46,37],
      [1599,310,50,47],[1646,367,25,42],[1660,460,33,42],[1573,515,43,42],
      [1586,604,50,47],[1627,688,40,46],[1643,748,40,41],[1506,806,51,37],
      [1427,816,43,34],[1320,830,38,34],[1259,809,39,28],[1126,847,46,39],
      [1036,827,27,24],[982,849,41,36],[907,853,32,33],[834,891,28,35],
      [44,683,65,43],[122,776,58,44],[177,826,56,48],[236,691,49,46],
      [283,735,49,35],[335,718,41,34],[310,851,57,42],[386,849,51,46],
      [439,880,49,41],[515,897,49,40],[568,912,48,43]
    ]),
    solid("inn",[[103,401],[301,399],[334,438],[331,483],[246,487],[163,491],[103,476]]),
    solid("inn-wall-west",[[88,395],[99,401],[103,521],[91,517]]),
    solid("inn-wall-south-left",[[93,524],[162,543],[236,542],[272,537],[275,546],[234,555],[154,555],[91,536]]),
    solid("inn-wall-south-right",[[322,537],[347,525],[353,486],[365,485],[361,535],[324,550]]),
    solid("inn-tables",rect(168,513,54,12)),solid("inn-window-table",rect(298,497,38,12)),
    solid("forge-building",[[394,380],[501,393],[509,470],[496,500],[407,500],[400,464]]),
    solid("forge-stone-return",rect(495,425,25,17)),
    solid("forge-anvil",rect(506,487,27,13)),
    solid("forge-wood",[[548,512],[586,498],[606,509],[586,532],[550,537]]),
    solid("forge-fence",rect(414,524,63,9)),
    solid("cottage-west",[[362,348],[395,333],[402,385],[403,416],[367,402]]),
    solid("cottage-thatch",rect(532,341,90,38)),
    solid("north-house",rect(649,307,150,74)),
    solid("far-bank-cottage",[[900,255],[1000,262],[1016,319],[957,329],[901,302]]),
    solid("store-east",rect(834,317,106,54)),
    solid("east-house",[[1040,353],[1177,353],[1176,397],[1112,402],[1040,389]]),
    solid("well",rect(700,474,48,30)),
    solid("stalls",[[786,404],[841,389],[894,423],[938,451],[956,496],[925,500],[887,467],[840,441],[789,431]]),
    solid("herbalist",[[977,427],[1080,426],[1092,478],[1063,504],[1002,505],[978,479]]),
    solid("herb-patch",[[1093,423],[1179,424],[1200,455],[1194,508],[1129,514],[1095,499]]),
    solid("herb-yard-wall",[[950,471],[961,472],[965,514],[997,532],[991,543],[950,525]]),
    solid("herb-yard-front",[[1048,534],[1136,534],[1188,515],[1194,525],[1137,547],[1048,547]]),
    solid("south-west-cottage",[[370,642],[490,651],[493,698],[466,706],[372,704]]),
    solid("south-east-cottage",[[516,702],[612,699],[627,748],[604,772],[528,768]]),
    solid("cottage-yard-north",[[547,622],[641,660],[635,673],[548,633]]),
    solid("cottage-yard-front",rect(518,776,144,10)),
    solid("farmhouse",[[944,660],[1066,656],[1097,691],[1103,727],[1064,736],[943,730],[929,708]]),
    solid("farm-shed",rect(852,665,61,47)),solid("farm-cart",rect(856,727,45,21)),
    solid("yard-west-fence",[[784,662],[797,658],[796,772],[785,778]]),
    solid("yard-south-fence",[[787,771],[862,777],[941,758],[1003,761],[1002,771],[942,770],[860,787],[787,783]]),
    solid("farm-bottom-wall-left",rect(1097,767,230,9)),
    solid("farm-bottom-wall-right",rect(1387,766,149,8)),
    solid("farm-top-wall-left",[[1158,591],[1285,591],[1291,601],[1158,604]]),
    solid("farm-top-wall-right",[[1327,599],[1470,605],[1475,615],[1331,611]]),
    solid("field-upper-west",[[1164,610],[1273,610],[1295,656],[1185,667]]),
    solid("field-upper-east",[[1318,619],[1470,617],[1491,669],[1350,666]]),
    solid("field-lower-west",[[1186,691],[1305,691],[1336,754],[1198,754]]),
    solid("field-lower-east",[[1353,694],[1494,694],[1530,754],[1383,750]]),
    solid("field-west-fence",[[1158,602],[1168,603],[1198,754],[1187,759],[1179,712]]),
    solid("field-east-fence",[[1471,613],[1480,615],[1541,761],[1530,768]]),
    solid("ruin-west",[[1302,128],[1329,120],[1384,102],[1434,116],[1434,159],[1394,172],[1355,177],[1302,168]]),
    solid("ruin-east",[[1503,110],[1551,98],[1559,140],[1593,121],[1623,151],[1603,191],[1506,177]]),
    solid("ruin-back",rect(1436,84,74,29)),
    solid("camp-west-tent",rect(1409,414,48,25)),solid("camp-east-tent",rect(1594,420,50,26)),
    solid("camp-hearth",rect(1521,439,32,18)),solid("camp-awning-post",rect(1521,369,13,25)),
    solid("dock-casks",rect(545,235,31,27)),
    solid("shore-rock",[[317,285],[324,279],[340,280],[346,285],[344,292],[319,293]])
  ],
  trees:trunks([[43,364,16],[64,414],[102,333],[497,261],[613,272],[684,164],[858,72,15],[926,109,26],
    [964,147,23],[1017,169,18],[1097,211,19],[1152,252,15],[1248,348,16],[1295,374,19],[1348,325,18],
    [1390,310,19],[1452,347,17],[1550,320,16],[1650,345,15],[1660,477,15],[1610,529,24],[1575,566,16],
    [1538,636,22],[1602,680,25],[1655,747,22],[1503,823,24],[1426,847,23],[1346,889,18],[1295,838,25],
    [1204,846,22],[1110,863,23],[1048,831,15],[982,865,21],[894,864,19],[824,900,19],
    [35,714,22],[75,697,21],[216,701,23],[284,749,25],[318,759,19],[450,768,21],[646,765,18],
    [0,849,24],[65,875,20],[113,812,28],[171,869,23],[249,854,28],[311,896,22],[395,873,24],[465,911,22],[570,930,23]]),
  // No roof overlays: the traced collision closes all ground under roofs and canopies, so an
  // overlay could only hide the player on open ground (it hid him on the bridge deck).
  roofs:[],
  paths:[{width:52,points:[[0,574],[372,566],[683,562],[957,554],[1223,543],[1512,573]]},
    {width:46,points:[[712,931],[717,766],[727,621],[738,518],[733,400]]},
    {width:32,points:[[909,554],[716,555],[402,552],[371,494],[376,328],[514,281],[599,217],[733,190],[842,186],[912,193]]},
    {width:44,points:[[1223,543],[1234,451],[1200,363],[1219,281],[1271,243],[1372,220],[1471,189]]}]
};

const city={
  // Characters keep the Grünwald size: the town was painted at their scale.
  scale:cityScale,actorScale:.8,source:sources.city,water:[],solids:[],trees:[],roofs:[],
  paths:[{width:200,stone:true,points:[[962,1000],[962,540],[962,180]]},
    {width:130,stone:true,points:[[110,462],[962,462],[1820,462]]},
    {width:110,stone:true,points:[[160,462],[160,700]]},
    {width:110,stone:true,points:[[1060,735],[1270,800]]}]
};

function compile(plan) {
  const source=plan.source??sources.village;
  const convert=([x,y])=>point(source,plan.scale,x,y);
  const solids=plan.solids.map(({id,outline})=>({id,outline:outline.map(convert)}));
  const roofs=plan.roofs.map(({y,contour})=>{
    const outline=typeof contour==="string"?solids.find(s=>s.id===contour).outline:contour.map(convert);
    const xs=outline.map(([x])=>x),ys=outline.map(([,y])=>y);
    const left=Math.min(...xs),top=Math.min(...ys);
    return {y:convert([0,y])[1],outline,left,top,w:Math.max(...xs)-left,h:Math.max(...ys)-top};
  });
  return {
    scale:plan.scale,
    actorScale:plan.actorScale??plan.scale/villageScale,
    source,
    size:source.map(n=>Math.round(n*plan.scale)),
    water:plan.water.map(outline=>outline.map(convert)),
    solids,
    trees:plan.trees.map(([x,y,r])=>[...convert([x,y]),r*plan.scale]),
    roofs,
    paths:plan.paths.map(path=>({...path,width:path.width*plan.scale,points:path.points.map(convert)}))
  };
}

export const districts={village:compile(village),city:compile(city)};
