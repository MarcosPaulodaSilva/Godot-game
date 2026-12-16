// Mediana de cinco rodadas após aquecimento. A assinatura permite detectar diferenças
// entre os quadros amostrados antes e depois de uma otimização da leitura da cena.
import { createHash } from "node:crypto";
import { Session } from "../game/session.js";

for (const zone of ["village","city","hall","crypt","archives","oficina"]) {
  const s=new Session({slot:"laboratorio"});
  if (zone==="crypt") s.beginExpedition();
  s.lab.visit(zone);
  const times=[],hash=createHash("sha256");
  for (let round=0;round<6;round++) {
    const start=performance.now();
    for (let i=0;i<3000;i++) {
      const view=s.worldView();
      if (i%1000===0) hash.update(JSON.stringify(view));
    }
    if (round) times.push(performance.now()-start);
  }
  console.log(zone,times.sort((a,b)=>a-b)[2].toFixed(2),hash.digest("hex").slice(0,10));
}
