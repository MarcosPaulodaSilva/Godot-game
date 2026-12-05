// Quebra de texto em linhas com memória. Medir cada palavra com measureText a cada
// quadro custa caro; o HUD repete os mesmos textos por muitos segundos, então o resultado
// fica guardado pela combinação de fonte, largura e texto.

const limit=256;
const layouts=new Map();

/** Linhas de `text` que cabem em `maxWidth` com a fonte atual de `ctx`. */
export function wrapText(ctx,text,maxWidth) {
  const key=ctx.font+"\n"+maxWidth+"\n"+text;
  const cached=layouts.get(key);
  if (cached) return cached;
  const lines=[];
  let line="";
  for (const word of text.split(/\s+/)) {
    if (!word) continue;
    const next=line?line+" "+word:word;
    if (line && ctx.measureText(next).width>maxWidth) {lines.push(line);line=word;}
    else line=next;
  }
  if (line) lines.push(line);
  if (layouts.size>=limit) layouts.delete(layouts.keys().next().value);
  layouts.set(key,Object.freeze(lines));
  return layouts.get(key);
}

export function clearTextLayouts() {layouts.clear();}
