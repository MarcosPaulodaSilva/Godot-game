// Captures journeys saved by an older checkout of the engine, so the current version can be
// tested against real files instead of hand-written approximations.
//   git worktree add --detach ../antigo <commit>
//   node tests/fixtures/saves/capture.mjs ../antigo/motor 0.9.0
// Writes <version>-<scene>.json next to this script. The files are the exact slot contents.
import { writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const [root,version]=process.argv.slice(2);
if (!root || !version) throw new Error("Uso: capture.mjs <pasta motor antiga> <versão>");
const here=dirname(fileURLToPath(import.meta.url));
const load=file=>import(pathToFileURL(resolve(root,file)).href);
const {Session}=await load("game/session.js");
const {MemoryStorage}=await load("engine/save.js");

function run(s,seconds,input={}) {
  for (let i=0;i<seconds*60;i++) s.step(1/60,input);
}
const scenes={
  // A fresh journey after walking a little and buying the first supplies.
  inicio(s) {
    run(s,2,{x:1,y:0});
    s.campaign.coins+=40;
    for (const id of Object.keys(s.campaign.bag)) s.campaign.bag[id]+=1;
  },
  // Vadronia during the day, with Konrad's escort recorded if the version has it.
  vadronia(s) {
    s.place("city");
    run(s,1,{x:0,y:1});
  },
  // Inside the crypt with the expedition open and the enemies awake.
  cripta(s) {
    if (s.beginExpedition) s.beginExpedition();
    if (s.zone!=="crypt") s.place("crypt");
    run(s,1.5,{x:0,y:-1});
  }
};
for (const [scene,act] of Object.entries(scenes)) {
  const storage=new MemoryStorage();
  const s=new Session({slot:"jornada-1",storage});
  act(s);
  s.save();
  const raw=storage.getItem("projeto-r-js-v1-jornada-1");
  const file=join(here,`${version}-${scene}.json`);
  writeFileSync(file,JSON.stringify(JSON.parse(raw))+"\n");
  console.log(file,raw.length);
}
