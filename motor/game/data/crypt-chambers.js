export const cryptStages=[
  ["crypt-sentry","Sentinela dos Glifos","Derrote a Sentinela dos Glifos para abrir o primeiro portão."],
  ["crypt-captain","Colosso de Basalto","O Colosso de Basalto guarda a passagem para o altar."],
  ["crypt-guardian","Guardião Sem Nome","O Guardião Sem Nome protege o relicário e a saída ao norte."]
];

// Câmaras da Cripta do Marco Partido (desde a 0.10.96). Cada câmara é um mapa pequeno com
// muralhas próprias: a câmera fica presa nela e a próxima só aparece depois de atravessar a
// porta. As câmaras ficam afastadas no plano da cripta (rocha maciça entre elas), por isso
// as coordenadas do jogo continuam globais. Aqui tudo está em coordenadas locais, com a
// origem no centro da câmara; regions.js soma o centro.
//
// style: 0 terra e musgo (entrada), 1 pedra úmida (galerias), 2 nave rúnica (Guardião). O
// chão de cada câmara é terrain/crypt-<n>.png, gerado por art-tools/crypt-terrain.py com as
// mesmas espessuras de muralha (wall).
export const cryptWall={north:43,cap:14,side:20,south:28};

// door: {id, x (centro do vão), to (câmara de destino ou "village"), via (porta de chegada
// na câmara de destino), requires (inimigo que precisa cair antes)}. Portas ao norte usam a
// grade de ferro; portas ao sul são escadas abertas no centro da muralha.
export const cryptChambers=[
  {
    id:"entrada",name:"Escadaria do Marco",style:0,center:[0,110],size:[760,460],
    south:{id:"crypt_retreat",to:"village"},
    north:[{id:"crypt_door_1",x:[0,0,0],to:1,via:"south"}],
    sites:{crypt_inscription:[92,96]},
    enemies:[["crypt-vestige","rune_shard",-150,-50],["crypt-wisp","rune_wisp",170,-96]],
    // A partir da versão 3, o batedor ocupa o caminho antes da guarda da escada.
    reinforcements:[["crypt-scout","rune_shard",44,-4],["crypt-vanguard","rune_shard",-48,-96]],
    braziers:[[-334,40],[334,40],[-150,-166],[150,-166]],
    obstacles:[
      [[-236,-70,30,52],[206,-40,30,52]],
      [[-250,10,44,26],[120,-120,26,44],[220,60,34,26]],
      [[-200,-110,26,44],[-90,40,40,24],[236,-10,30,48]]
    ]
  },
  {
    id:"sentinela",name:"Salão da Sentinela",style:0,center:[0,-440],size:[880,540],
    south:{id:"crypt_up_1",to:0,via:"north:0"},
    north:[
      {id:"crypt_gate_1",x:[0,200,-200],to:3,via:"south",requires:"crypt-sentry"},
      {id:"crypt_side",x:[-300,-300,300],to:2,via:"south"}
    ],
    sites:{crypt_chest:[270,150]},
    // A Sentinela guarda a grade principal; o desvio fica livre desde a chegada.
    enemies:[["crypt-sentry","sentry","gate",-92],["crypt-keystone","rune_shard",-170,60]],
    reinforcements:[
      ["crypt-watch","rune_shard",168,54],["crypt-post","rune_shard",0,6],
      ["crypt-beacon","rune_wisp",-64,-148]
    ],
    braziers:[[-394,30],[394,30],[-394,180],[394,180]],
    obstacles:[
      [[-170,-110,30,60],[140,-110,30,60],[-120,110,46,26],[90,110,46,26]],
      [[-90,-120,30,60],[60,40,46,26],[-220,120,30,46],[250,-20,40,26]],
      [[90,-120,30,60],[-60,40,46,26],[220,120,30,46],[-250,-20,40,26]]
    ]
  },
  {
    id:"desvio",name:"Ossuário do Desvio",style:1,center:[-920,-440],size:[680,420],
    south:{id:"crypt_down_side",to:1,via:"north:1"},
    north:[],
    sites:{crypt_branch:[-200,-100]},
    enemies:[],
    // O vigia central (crypt-branch) muda de forma com a planta.
    reinforcements:[
      ["crypt-urn","rune_shard",-196,0],["crypt-bone","rune_shard",190,-20],
      ["crypt-ember","rune_wisp",-56,-112]
    ],
    braziers:[[-314,0],[314,0]],
    obstacles:[
      [[-110,-40,26,40],[100,-40,26,40]],
      [[-140,20,40,24],[120,-70,24,40]],
      [[140,20,40,24],[-120,-70,24,40]]
    ]
  },
  {
    id:"colosso",name:"Galeria do Colosso",style:1,center:[0,-1030],size:[900,540],
    south:{id:"crypt_up_2",to:1,via:"north:0"},
    north:[{id:"crypt_gate_2",x:[0,-200,200],to:4,via:"south",requires:"crypt-captain"}],
    sites:{crypt_altar:[-310,-120]},
    enemies:[["crypt-captain","captain","gate",-30],["crypt-lantern","rune_wisp",230,70]],
    reinforcements:[
      ["crypt-brazier","rune_wisp",-230,70],["crypt-flint","rune_shard",-105,20],
      ["crypt-slate","rune_shard",105,20],["crypt-basalt","rune_shard",0,-118]
    ],
    braziers:[[-404,20],[404,20],[-404,170],[404,170]],
    obstacles:[
      [[-190,40,30,58],[160,40,30,58],[-60,150,120,22]],
      [[-330,60,40,26],[60,100,30,58],[300,0,40,26]],
      [[290,60,40,26],[-90,100,30,58],[-340,0,40,26]]
    ]
  },
  {
    id:"guardiao",name:"Nave do Guardião",style:2,center:[0,-1660],size:[840,600],
    south:{id:"crypt_up_3",to:3,via:"north:0"},
    north:[{id:"crypt_exit",x:[0,0,0],to:"village",requires:"crypt-guardian"}],
    sites:{crypt_reliquary:[112,-200]},
    enemies:[["crypt-guardian","guardian",0,-90],["crypt-shard","rune_shard",-220,-40],["crypt-echo","rune_wisp",230,-150]],
    reinforcements:[
      ["crypt-oath","rune_shard",-86,64],["crypt-seal","rune_shard",104,36],
      ["crypt-chorus","rune_wisp",-100,-144]
    ],
    braziers:[[-384,40],[384,40],[-84,-236],[84,-236],[-384,200],[384,200]],
    obstacles:[
      [[-260,120,30,60],[230,120,30,60]],
      [[-300,90,30,60],[180,150,30,60]],
      [[-180,150,30,60],[270,90,30,60]]
    ]
  }
];

// Variantes da expedição: a semente escolhe a planta; cada planta muda o lado das grades
// principais, o lado do desvio e os blocos de cada câmara.
export const cryptPlans=["Nave do Marco","Passagens da Vigília","Claustro Partido"];
// Ordem em que o jogador avança; o desvio é opcional.
export const cryptPath=[0,1,3,4];
