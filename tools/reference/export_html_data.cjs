const fs = require('node:fs');
const vm = require('node:vm');
if(!process.argv[2] || !process.argv[3]) throw new Error('Usage: node export_html_data.cjs ORIGINAL.html OUTPUT.json');
const original = fs.readFileSync(process.argv[2], 'utf8');
const sources = [...original.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const nodes = new Map();
const context2d = new Proxy({createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}})}, {get: (obj, key) => obj[key] || (()=>{})});
function node(id='') {
  if(nodes.has(id)) return nodes.get(id);
  const n={id,style:{},dataset:{},value:0,checked:false,children:[],classList:{add(){},remove(){},toggle(){},contains(){return false}},getContext(){return context2d},addEventListener(){},removeEventListener(){},insertAdjacentHTML(){},appendChild(c){this.children.push(c);return c},querySelector(){return node('anonymous')},querySelectorAll(){return []},getBoundingClientRect(){return {left:0,top:0,width:480,height:270}},setAttribute(){},remove(){}};
  n.firstElementChild=n;n.lastElementChild=n;n.parentNode=n;
  nodes.set(id,n);return n;
}
const document={getElementById:node,createElement:()=>node('created-'+nodes.size),head:node('head'),body:node('body'),querySelector:()=>node('query'),querySelectorAll:()=>[],addEventListener(){}};
const sandbox={document,console,Math,Date,JSON,Uint8Array,performance:{now:()=>0},innerWidth:960,innerHeight:540,localStorage:{getItem(){return null},setItem(){}},navigator:{getGamepads:()=>[]},addEventListener(){},requestAnimationFrame(){},setTimeout(){},setInterval(){},clearTimeout(){},clearInterval(){}};
sandbox.window=sandbox;
vm.createContext(sandbox);
const second=sources[1];
const close=second.lastIndexOf('})();',second.indexOf('Projeto R v0.25.3'));
sources[1]=second.slice(0,close)+"window.NATIVE_PORT_DATA={items:ITEMS,quests:QUESTS,shops:SHOP,chat:POST_QUEST_CHAT,projects:VILLAGE_PROJECTS};\n"+second.slice(close);
for(const source of sources) {
  try { vm.runInContext(source,sandbox,{timeout:10000}); }
  catch(error) { if(!sandbox.NATIVE_PORT_DATA) throw error; console.log('Original later-extension scope failure: '+error.message); }
}
const data = sandbox.NATIVE_PORT_DATA;
const memories = original.match(/const VILLAGE_LORE_ENTRIES=(\{[\s\S]*?\n\});/)[1];
data.memories = vm.runInNewContext('('+memories+')', {}, {timeout:1000});
data.source = {filename:require('node:path').basename(process.argv[2]),sha256:require('node:crypto').createHash('sha256').update(original).digest('hex'),observed_build:sandbox.PROJETO_R_BUILD,scope_error:'showDialogue is not defined after closing the private content scope'};
const extracted=JSON.stringify(data,null,2)+'\n';
fs.writeFileSync(process.argv[3],extracted);
console.log('Extracted native-port data: '+extracted.length+' bytes');
