// Material ramps (dark to light) and the look of each piece of equipment.
// Painted pieces name a base icon from the atlas; weapons and shields name a vector shape.
export const materials={
  linen:["#3f362c","#7d6d56","#c4b391","#efe4c8"],
  leather:["#22150d","#5a3a22","#9a6a3e","#d8ab72"],
  darkLeather:["#161009","#36251a","#634632","#9a7a5c"],
  moss:["#161d10","#36481f","#6c8640","#bfd08a"],
  iron:["#1c2124","#4a5459","#8b979c","#d6dfe2"],
  steel:["#20262c","#5c6b76","#a9bac4","#f1f8fb"],
  rust:["#24170f","#5d3f2b","#957461","#cfbfb0"],
  bronze:["#2e1a0c","#704219","#bd7d3b","#f2c88a"],
  gold:["#33220a","#83601a","#d8ad3e","#fff2b0"],
  rune:["#0b1c24","#1d5164","#4aaec2","#d0fbff"],
  shadow:["#110d18","#2c2240","#584a7c","#b0a2d8"],
  crimson:["#220a0d","#651a21","#ab3636","#f3a08c"],
  stone:["#202220","#4f544f","#8c9189","#d2d6cb"],
  ash:["#2a1f14","#5f4630","#a17d58","#e2c9a0"],
  yew:["#2d1a0c","#6d4220","#b17a3e","#ebc283"],
  blackwood:["#120d0a","#30241c","#5e4a3a","#9c8670"],
  dawn:["#3b260f","#93652a","#e0b25c","#fff4c4"],
  teal:["#0c2422","#1f5b55","#45a99c","#c3f2e6"],
  ruby:["#2b070a","#741620","#d23a40","#ffb0a0"],
  darkSteel:["#0f1214","#2b3236","#5a666c","#a9b7bc"]
};

const sword=(blade,guard,grip,extra={})=>({draw:"blade",blade,guard,grip,...extra,
  shape:{length:40,width:6,guard:18,grip:11,...extra.shape}});
const great=(blade,guard,grip,extra={})=>({draw:"blade",blade,guard,grip,...extra,
  shape:{length:46,width:9,guard:26,grip:18,guardHeight:4,gripWidth:4,pommel:3.6,...extra.shape}});
// Daggers point the other way and use a short, broad blade, so they never read as swords.
const dagger=(blade,guard,grip,extra={})=>({draw:"blade",blade,guard,grip,mirror:true,...extra,
  shape:{length:24,width:8,guard:12,grip:10,taper:.55,pommel:2.4,...extra.shape}});
const bow=(wood,grip,extra={})=>({draw:"bow",wood,grip,...extra,shape:{height:54,depth:15,thickness:3.2,...extra.shape}});
const shield=(kind,wood,rim,extra={})=>({draw:"shield",wood,rim,face:"planks",...extra,shape:{kind}});
const worn=(base,material,extra={})=>({base,material,...extra});

export const itemLooks={
  // Swords
  rusty_sword:sword("rust","iron","leather",{rust:true}),
  iron_sword:sword("iron","iron","leather"),
  road_sabre:sword("steel","bronze","darkLeather",{shape:{curve:5,width:5,guard:15}}),
  rune_blade:sword("darkSteel","iron","darkLeather",{runes:"rune",shape:{width:6.5}}),
  warden_blade:sword("steel","gold","crimson",{gem:"rune",shape:{flare:true}}),
  morigan_blade:sword("steel","crimson","darkLeather",{pommel:"gold",gem:"ruby",shape:{guard:24,flare:true,guardHeight:4}}),
  river_oath:sword("rune","gold","teal",{gem:"teal",shape:{width:7,guard:22,flare:true,guardHeight:4}}),
  // Greatswords
  woodland_claymore:great("iron","ash","ash"),
  forge_claymore:great("iron","bronze","darkLeather",{shape:{width:10}}),
  watch_claymore:great("steel","iron","leather",{pommel:"bronze",shape:{flare:true}}),
  gatebreaker:great("iron","crimson","darkLeather",{shape:{width:12,taper:.72,guard:26}}),
  stonewake:great("stone","gold","darkLeather",{runes:"rune",gem:"rune",shape:{width:11,flare:true}}),
  // Daggers
  trail_knives:dagger("iron","iron","leather"),
  smith_knives:dagger("steel","bronze","leather"),
  market_knives:dagger("steel","gold","crimson",{shape:{curve:3}}),
  shade_knives:dagger("shadow","shadow","darkLeather",{shape:{curve:4,width:6}}),
  echo_knives:dagger("rune","steel","teal",{runes:"rune",gem:"rune"}),
  // Bows
  shortbow:bow("ash","leather",{shape:{height:46,depth:12}}),
  yew_bow:bow("yew","darkLeather"),
  cargo_bow:bow("leather","linen",{tips:"iron",shape:{recurve:2}}),
  blackwood_bow:bow("blackwood","crimson",{tips:"iron",arrow:"blackwood",shape:{recurve:3,thickness:3.6}}),
  dawn_bow:bow("dawn","teal",{tips:"gold",arrow:"dawn",string:"#fff6d8",shape:{recurve:3}}),
  // Shields
  round_shield:shield("round","ash","iron",{boss:"iron"}),
  tower_shield:shield("tower","yew","iron",{boss:"iron"}),
  scout_shield:shield("buckler","leather","bronze",{face:"plain",boss:"bronze"}),
  castle_shield:shield("heater","steel","gold",{face:"plain",emblem:"chevron",emblemColor:"crimson"}),
  stone_shield:shield("heater","stone","iron",{face:"plain",emblem:"rune",emblemColor:"rune",boss:"stone"}),
  // Head
  hood:{draw:"hood",material:"moss"},
  crypt_coif:worn("head","stone"),
  watch_helm:worn("head","steel",{strength:.5}),
  sentry_helm:worn("head","bronze",{strength:.8}),
  warden_helm:worn("head","gold",{strength:.85}),
  // Torso
  linen_vest:worn("torso","linen",{gem:"linen"}),
  leather_torso:worn("torso","leather",{strength:.15}),
  road_mail:worn("torso","iron",{gem:"iron"}),
  tide_coat:worn("torso","teal",{strength:.8}),
  morigan_mail:worn("torso","crimson",{gem:"gold"}),
  // Hands
  work_gloves:worn("hands","ash",{strength:.6}),
  reinforced_gloves:worn("hands","darkLeather"),
  grave_gloves:worn("hands","stone",{strength:.75}),
  rune_gloves:worn("hands","rune",{strength:.8}),
  keeper_gloves:worn("hands","gold",{strength:.8}),
  // Legs
  linen_legs:worn("legs","linen"),
  travel_legs:worn("legs","moss",{strength:.25}),
  stone_leggings:worn("legs","stone"),
  captain_legs:worn("legs","darkSteel",{strength:.92,gamma:.85}),
  warden_legs:worn("legs","bronze",{strength:.8}),
  // Boots
  worn_boots:worn("boots","ash",{strength:.75}),
  hunter_boots:worn("boots","moss",{strength:.7}),
  caravan_boots:worn("boots","leather",{strength:.3}),
  shadow_boots:worn("boots","shadow"),
  royal_boots:worn("boots","crimson",{strength:.8}),
  // Necklaces
  old_amulet:worn("amulet","stone",{strength:.7}),
  guardian_clasp:worn("ancient_shard","rune",{strength:.65}),
  traveller_charm:worn("amulet","leather",{strength:.45}),
  river_pendant:worn("amulet","teal",{strength:.75}),
  stone_necklace:worn("amulet","stone",{strength:.9}),
  morigan_pendant:worn("amulet","gold",{strength:.7}),
  // Rings
  copper_ring:worn("ring","bronze",{strength:.35,gem:"bronze"}),
  trail_ring:worn("ring","iron",{strength:.85,gem:"moss"}),
  forge_ring:worn("ring","iron",{strength:.75,gem:"ruby"}),
  sentry_ring:worn("ring","shadow",{strength:.75,gem:"rune"}),
  river_ring:worn("ring","gold",{strength:.8,gem:"rune"})
};
