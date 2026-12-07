import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// The layering described in docs/project-state/MOTOR-E-VALIDACAO.md#organização, checked on
// every run so a shortcut import cannot slip in unnoticed.
const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const modules=["engine","game","game/data"].flatMap(dir=>readdirSync(join(root,dir))
  .filter(name=>name.endsWith(".js")).map(name=>`${dir}/${name}`));
const imports=Object.fromEntries(modules.map(file=>{
  const text=readFileSync(join(root,file),"utf8");
  const targets=[...text.matchAll(/^\s*import\s[^;]*?from\s+"([^"]+)"/gm)].map(m=>m[1]);
  return [file,targets.map(target=>target.startsWith(".")?relative(root,resolve(root,dirname(file),target)).replaceAll("\\","/"):target)];
}));

test("engine/ é independente das regras do jogo",()=>{
  for (const file of modules.filter(f=>f.startsWith("engine/")))
    for (const target of imports[file])
      assert.ok(target.startsWith("engine/") || target.startsWith("node:"),`${file} importa ${target}`);
});

test("game/data/ guarda só dados, sem regras nem serviços",()=>{
  for (const file of modules.filter(f=>f.startsWith("game/data/")))
    for (const target of imports[file])
      assert.ok(target.startsWith("game/data/"),`${file} importa ${target}`);
});

test("o jogo roda sem dependências externas nem módulos do Node",()=>{
  // Only the Node file storage may touch the disk; everything else also runs in the browser.
  // game/version.js reads the manifest as a JSON module, which the browser loads as well.
  for (const [file,targets] of Object.entries(imports))
    for (const target of targets)
      assert.ok(/^(engine|game)\//.test(target) || file==="engine/file-storage.js" ||
        file==="game/version.js" && target==="package.json",`${file} importa ${target}`);
});

test("os módulos não se importam em ciclo",()=>{
  const done=new Set(), path=[];
  const visit=file=>{
    assert.ok(!path.includes(file),`ciclo: ${[...path.slice(path.indexOf(file)),file].join(" → ")}`);
    if (done.has(file)) return;
    path.push(file);
    for (const target of imports[file]??[]) visit(target);
    path.pop();
    done.add(file);
  };
  for (const file of modules) visit(file);
});

test("todo import aponta para um módulo existente e é usado",()=>{
  for (const file of modules) {
    const text=readFileSync(join(root,file),"utf8");
    for (const target of imports[file].filter(t=>t.startsWith("engine/") || t.startsWith("game/")))
      assert.ok(modules.includes(target) || target.endsWith(".json"),`${file} importa ${target}`);
    const code=text.replace(/^\s*import\s[^;]*?from\s+"[^"]+";?/gm,"");
    for (const m of text.matchAll(/^\s*import\s*\{([^}]*)\}\s*from/gm))
      for (const name of m[1].split(",").map(part=>part.trim().split(/\s+as\s+/).pop()).filter(Boolean))
        assert.match(code,new RegExp(`(?<![\\w$])${name.replace(/\$/g,"\\$")}(?![\\w$])`),`${file}: import sem uso ${name}`);
  }
});
