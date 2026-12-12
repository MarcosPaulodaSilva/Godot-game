import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// The simulated player walks the whole campaign: a quest that stops answering, a passage that
// closes or a fight that can't be won shows up here as an "ERRO" label instead of a finished run.
test("a partida simulada termina os cinco capítulos",()=>{
  const script=fileURLToPath(new URL("../bench/playtest.mjs",import.meta.url));
  const run=JSON.parse(execFileSync(process.execPath,[script,"medio","1"],{encoding:"utf8"}));
  const labels=run.log.map(entry=>entry.label);
  assert.ok(!labels.some(label=>label.startsWith("ERRO")),labels.at(-1));
  for (const label of ["capítulo 2","capítulo 3","final","capítulo 4","emboscada","capítulo 4 concluído","capítulo 5","prova dos irmãos","capítulo 5 concluído"]) assert.ok(labels.includes(label),label);
  assert.ok(run.fights.some(fight=>fight.id.startsWith("ambush") && fight.won),"a emboscada é lutada");
});

test("o caminho da cripta sem compras nem pontos alcança Brunna e termina",()=>{
  const script=fileURLToPath(new URL("../bench/playtest.mjs",import.meta.url));
  const run=JSON.parse(execFileSync(process.execPath,[script,"medio","1","noshop","cripta","sempontos"],{encoding:"utf8"}));
  assert.equal(run.log.at(-1).label,"capítulo 5 concluído");
});

test("o simulador preserva o relatório e sinaliza a falha ao terminal",()=>{
  const script=fileURLToPath(new URL("../bench/playtest.mjs",import.meta.url));
  const run=spawnSync(process.execPath,[script,"invalido","1"],{encoding:"utf8"});
  assert.equal(run.status,1);
  assert.match(JSON.parse(run.stdout).log.at(-1).label,/^ERRO: Perfil/);
});
