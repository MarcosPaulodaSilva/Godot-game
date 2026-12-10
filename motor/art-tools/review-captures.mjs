// Capturas para a revisão de arte: cada zona de dia, Grünwald e Vadronia às 22h,
// uma conversa com retrato e a tela de título, na câmera do jogo em 1920 × 1080.
// Uso: node motor/art-tools/review-captures.mjs <pasta-de-saída>
// Compare duas versões rodando o script em dois checkouts (por exemplo, o commit
// anterior num git worktree) e olhando as imagens lado a lado.
import { mkdir, writeFile } from "node:fs/promises";
import { createNodeGame } from "./node-host.mjs";

const out=process.argv[2]??"local-artifacts/revisao-arte";
await mkdir(out,{recursive:true});

async function runtime(title) {
  const {game,surface}=await createNodeGame({pixelRatio:2,title});
  const save=async name=>{
    game.advance(0);
    for (let i=0;i<60 && game.arrival>0;i++) game.advance(1/60);
    if (game.arrival>0) throw new Error(`A transição ainda cobre a captura ${name}`);
    game.impact.announcePlace(null);
    game.advance(0);
    await writeFile(`${out}/${name}.png`,surface.encodeSync("png"));
  };
  return {game,session:game.controls.session,save};
}
const near=(s,zone,x,y)=>{
  for (const [dx,dy] of [[24,4],[-24,4],[0,26],[0,-26],[40,0],[-40,0],[0,50]]) {
    try { s.place(zone,[x+dx,y+dy]); return true; } catch {}
  }
  return false;
};

{
  const {session:s,save}=await runtime(false);
  for (const zone of ["village","city","hall","archives","crypt"]) {
    if (zone==="crypt") s.beginExpedition();
    s.lab.visit(zone); s.lab.setHour(13);
    await save(`${zone}-dia`);
  }
  for (const zone of ["village","city"]) {
    s.lab.visit(zone); s.lab.setHour(22);
    await save(`${zone}-noite`);
  }
}
{
  const {game,session:s,save}=await runtime(false);
  s.lab.visit("village"); s.lab.setHour(13);
  const a=s.residents.eliza;
  if (a && near(s,"village",a.x,a.y)) {
    game.advance(0); game.controls.key("KeyE",true); game.controls.key("KeyE",false);
    await save("conversa");
  }
}
{
  const {game,save}=await runtime(true);
  game.controls.key("Escape",true);
  game.controls.key("Escape",false);
  for (let i=0;i<60;i++) game.advance(1/60);
  await save("titulo");
}
console.log("capturas em",out);
