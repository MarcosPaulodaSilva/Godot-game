import {readFileSync,writeFileSync,mkdirSync,existsSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";

process.chdir(fileURLToPath(new URL(".",import.meta.url)));
const [command,...args]=process.argv.slice(2);
const normalize=s=>s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
const guide="docs/START_HERE.md";
const rows=()=>readFileSync(guide,"utf8").split(/\r?\n/).filter(s=>s.startsWith("| "))
  .slice(1).map(line=>line.split("|").slice(1,-1).map(cell=>cell.trim()));

function locate() {
  const term=normalize(args.join(" ").trim());
  const areas=rows();
  if(!term) return console.log(areas.map(([name])=>name.split(",")[0]).join(" · "));
  const hits=areas.map(row=>({row,score:row.map(normalize).findIndex(s=>s.includes(term))}))
    .filter(x=>x.score>=0).sort((a,b)=>a.score-b.score);
  if(!hits.length) return console.log("Sem área correspondente. Use node r.mjs busca <termo>.");
  const ranked=hits.filter(x=>x.score===hits[0].score);
  for(const {row:[area,code,docs,tests]} of ranked.slice(0,2)) {
    console.log(area+"\n"+code.replace(/\bG\//g,"motor/game/").replace(/\bE\//g,"motor/engine/"));
    console.log([...docs.matchAll(/\]\(([^)]+)\)/g)].map(m=>m[1].startsWith("../")?m[1].slice(3):"docs/"+m[1]).join(" "));
    if(tests && tests!=="—") console.log("node r.mjs teste "+tests);
  }
  if(ranked.length>2) console.log("Mais áreas em "+guide);
}

function search() {
  const term=args.join(" ").trim();
  if(!term) throw Error("Informe um termo de busca.");
  let total=0;
  for(const dir of ["motor/game","motor/engine","motor/editor","motor/tests"]) {
    const result=spawnSync("git",["grep","-n","-i","-F","-e",term,"--",dir+"/*.js",dir+"/*.mjs"],
      {encoding:"utf8",maxBuffer:16*1024*1024});
    if(result.error || result.status>1) throw result.error??Error(result.stderr);
    const matches=result.stdout.trimEnd().split("\n").filter(Boolean);
    total+=matches.length;
    for(const line of matches.slice(0,4)) console.log(line.slice(0,165));
    if(matches.length>4) console.log(dir+" +"+(matches.length-4));
  }
  if(!total) console.log("Nada em JS/MJS rastreado. Confira dados e arquivos novos com rg.");
}

function run(label,program,params=[],shell=false) {
  const folder="local-artifacts/resumos",file=folder+"/"+label+".log";
  mkdirSync(folder,{recursive:true});
  const r=spawnSync(program,params,{cwd:"motor",encoding:"utf8",shell,maxBuffer:16*1024*1024,
    env:{...process.env,NO_COLOR:"1"}});
  const log=[r.stdout,r.stderr,r.error?.message].filter(Boolean).join("\n");
  writeFileSync(file,log);
  const lines=log.split(/\r?\n/);
  const counts=lines.filter(s=>/^(?:ℹ|#) (tests|pass|fail|cancelled|skipped|todo|duration_ms) /.test(s));
  console.log(label,r.status===0?"OK":"FALHA",counts.join(" ").slice(0,160),file);
  if(label==="mapas") for(const line of lines.filter(s=>s.startsWith('{"zone"'))) {
    const {zone,moves,cornerStops}=JSON.parse(line);
    console.log(zone,moves,"movimentos,",cornerStops,"paradas em cantos");
  }
  if(r.status!==0) {
    process.exitCode=r.status||1;
    const failures=lines.filter(s=>/✖|not ok|Error:|error:|^npm error/i.test(s));
    console.error((failures.length?failures.slice(0,6):lines.slice(-8)).map(s=>s.slice(0,180)).join("\n"));
    return false;
  }
  return true;
}

function test() {
  if(!args.length) return run("suite","npm test",[],true);
  const paths=args.map(name=>{
    if(!/^[a-z0-9-]+$/.test(name)||!existsSync("motor/tests/"+name+".mjs")) throw Error("Teste desconhecido: "+name);
    return "tests/"+name+".mjs";
  });
  return run("foco",process.execPath,["--test","--test-reporter=spec",...paths]);
}

try {
  switch(command) {
    case "area": locate();break;
    case "busca": search();break;
    case "teste": test();break;
    case "mapas":
      if(args.length) throw Error("Use node r.mjs mapas sem argumentos.");
      if(run("dependencias","npm ci",[],true) && run("suite","npm test",[],true))
        run("mapas","npm run art:walk",[],true);
      break;
    default:
      console.log("node r.mjs area [tema] | busca <texto> | teste [nomes] | mapas");
      if(command) process.exitCode=1;
  }
} catch(error) {console.error(error.message);process.exitCode=1;}
