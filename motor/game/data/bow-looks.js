// Cores dos arcos quando o herói puxa a corda (map-art.js desenha o arco curvado e a corda
// puxada em vez do ícone, que tem a corda reta). São as mesmas rampas de material dos
// ícones (art-tools/item-looks.mjs): madeira escura e clara, empunhadura, pontas e corda.
export const bowLooks={
  shortbow:{dark:"#70543a",light:"#cbae86",grip:"#7a5230",tips:"#947250",string:"#e9e1c8",recurve:0,size:.85},
  yew_bow:{dark:"#7f5128",light:"#d6a86a",grip:"#4d3626",tips:"#a36f38",string:"#e9e1c8",recurve:0,size:1},
  cargo_bow:{dark:"#6b4629",light:"#c2945f",grip:"#a19074",tips:"#7e8a8f",string:"#e9e1c8",recurve:2,size:1},
  blackwood_bow:{dark:"#3c2e24",light:"#86705d",grip:"#88282c",tips:"#7e8a8f",string:"#e9e1c8",recurve:3,size:1.05,arrow:"#4e3d30"},
  dawn_bow:{dark:"#a77937",light:"#f4dc9f",grip:"#328279",tips:"#c79e37",string:"#fff6d8",recurve:3,size:1,arrow:"#c5974b"}
};
