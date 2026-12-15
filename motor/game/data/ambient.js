// Vida ambiente (game/ambient-life.js). Pontos marcados à mão na pintura de Grünwald
// (pixels do quadro 1672 × 941): topo das chaminés, fogueiras, água do lago, o córrego
// que desce para a ponte, canteiros onde voam borboletas e bordas de mata onde acendem
// vaga-lumes à noite. Vadronia usa o quadro 1920 × 1080.
export const paintedAmbient={
  city:{
    smoke:[[335,130],[464,176],[595,171],[1203,109],[1650,198],[1511,213],[581,529],[676,549],[1450,519],
      [281,719],[485,718],[650,726],[1518,731],[1734,718]],
    sparks:[[1213,311],[869,98],[1048,98]],
    moths:[[836,331],[835,598],[1087,598],[835,797],[1087,797],[1086,331]],
    flowers:[[493,379],[1450,625]]
  },
  village:{
    smoke:[[265,300],[440,300],[549,289],[676,232],[776,232],[947,200],[993,205],[866,273],[1143,300],
      [402,578],[549,632],[982,575],[1540,432]],
    sparks:[[440,454],[1540,436]],
    // Pontos sorteados onde a pintura é água funda (Python sobre village.png, semente 7).
    lake:[[37,134],[91,145],[108,91],[108,133],[111,226],[153,226],[155,70],[156,255],[158,210],[175,201],
      [191,71],[209,94],[221,184],[223,222],[238,239],[247,68],[257,73],[258,53],[258,222],[260,150],
      [274,147],[288,212],[292,66],[295,31],[306,182],[307,71],[308,104],[310,27],[312,148],[312,172],
      [327,130],[330,94],[330,195],[342,33],[347,58],[347,234],[357,130],[359,81],[374,234],[383,229],
      [391,108],[392,86],[411,83],[414,202],[415,46],[417,160],[428,122],[431,251],[443,200],[451,183],
      [458,118],[462,157],[467,67],[468,56],[468,186],[478,130],[479,94],[495,104],[498,78],[511,130],
      [516,123],[534,73],[543,56],[551,173],[570,162],[583,135],[596,120],[598,182],[600,161],[649,146]],
    creek:[[731,4],[740,45],[750,85],[772,130],[792,165],[801,200],[806,250],[808,292]],
    flowers:[[1133,478],[1100,440],[747,213],[880,200],[1413,650],[1253,690],[1300,560],[80,470],
      [250,540],[400,800],[1333,253],[620,520],[1000,760]],
    fireflies:[[60,640],[300,700],[560,860],[1180,790],[1530,560],[1200,330],[1067,190],[40,200],[640,200],
      [1600,200],[860,80]]
  }
};

// West-to-east routes in painting coordinates, over the lake, the roofs, and
// between the southern pastures and the forest. Start and end beyond the map edge.
export const villageFlights=[
  [[-56,245],[1728,162]],
  [[-56,406],[1728,302]],
  [[-56,613],[1728,449]]
];

// Peças do editor que soltam fumaça, faíscas ou atraem borboletas. Chaminés em frações do
// sprite (x a partir da esquerda, y a partir do topo); `ratio` = altura/largura do PNG.
export const pieceAmbient={
  cottage:{ratio:193/240,smoke:[[.21,.01]]},
  inn:{ratio:184/240,smoke:[[.19,.01],[.81,.01]]},
  forge:{ratio:187/240,smoke:[[.31,.0]],sparks:[[.31,.0]]},
  farm:{ratio:173/240,smoke:[[.74,.01]]},
  residence:{ratio:191/240,smoke:[[.52,.01]]},
  bakery:{ratio:169/240,smoke:[[.16,.01]]},
  brazier:{rise:20,sparks:true,smoke:true},
  stoneHearth:{rise:12,sparks:true},
  campfire:{rise:8,sparks:true,smoke:true},
  flowers:{butterflies:true},
  lantern:{rise:18,moths:true}
};
