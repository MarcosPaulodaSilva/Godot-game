// Punhos do herói em cada quadro pintado (pixels do arquivo em assets/new-world/actor/),
// marcados à mão em 0.10.77 para a arma ficar presa na mão. main: a mão da arma, sempre a
// que se vê na frente do corpo; off: a outra (escudo ou segunda adaga).
export const heroHands={
  "hero-0":{main:[9,104],off:[59,104]},
  "hero-1":{main:[27,109],off:[22,103]},
  "hero-2":{main:[62,104],off:[8,104]},
  "hero-3":{main:[29,109],off:[34,103]},
  "hero-4":{main:[15,98],off:[64,96]},
  "hero-5":{main:[65,93],off:[13,103]},
  "hero-6":{main:[64,90],off:[6,102]},
  "hero-7":{main:[15,93],off:[66,96]},
  "hero-8":{main:[6,95],off:[60,101]},
  "hero-9":{main:[60,86],off:[10,103]},
  "hero-10":{main:[64,88],off:[6,102]},
  "hero-11":{main:[13,85],off:[73,103]},
  "hero-run-a-down":{main:[22,80],off:[74,70]},
  "hero-run-a-left":{main:[17,78],off:[78,95]},
  "hero-run-a-right":{main:[90,78],off:[21,97]},
  "hero-run-a-up":{main:[75,68],off:[5,92]},
  "hero-run-b-down":{main:[6,70],off:[61,78]},
  "hero-run-b-left":{main:[19,81],off:[90,90]},
  "hero-run-b-right":{main:[99,82],off:[21,80]},
  "hero-run-b-up":{main:[76,72],off:[10,102]},
  "hero-dash-down":{main:[41,80],off:[98,73]},
  "hero-dash-left":{main:[18,78],off:[44,78]},
  "hero-dash-right":{main:[109,78],off:[28,80]},
  "hero-dash-up":{main:[85,72],off:[5,81]},
  // Golpe (art-tools/hero-attack.py): a, preparo; b, golpe. angle é para onde o braço e a
  // arma apontam nesse quadro.
  "hero-attack-a-down":{main:[24,78],off:[93,144],angle:-2.15},
  "hero-attack-b-down":{main:[60,140],off:[93,144],angle:1.11},
  "hero-attack-a-up":{main:[130,114],off:[42,144],angle:0.16},
  "hero-attack-b-up":{main:[85,73],off:[42,144],angle:-1.82},
  "hero-attack-a-right":{main:[39,87],off:[56,143],angle:-2.25},
  "hero-attack-b-right":{main:[95,120],off:[56,143],angle:0.18},
  "hero-attack-a-left":{main:[87,87],off:[68,143],angle:-0.89},
  "hero-attack-b-left":{main:[30,120],off:[68,143],angle:2.96}
};

// Para onde a ponta da arma aponta em repouso, por direção (radianos na tela; 0 é a direita,
// -π/2 é para cima). De frente e de costas a lâmina sobe ao lado do corpo; de lado, à frente.
export const heroCarry={
  down:{main:-1.95,off:-1.2},
  up:{main:-1.2,off:-1.95},
  right:{main:-.62,off:-.95},
  left:{main:-2.52,off:-2.19}
};
