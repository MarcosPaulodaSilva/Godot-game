// Moldura dos painéis (inventário, diário, conversa...): borda dupla com filete dourado,
// cantoneiras de metal trabalhado e uma faixa mais clara atrás do título. O fundo continua
// liso (#132225), porque o "mais abaixo" das colunas desbota para essa cor.
const gold="#d9b86c",goldDark="#8a6c34",rim="#070d0f";

function corner(ctx,x,y,sx,sy,size) {
  // Cantoneira em L com uma folha em losango: desenhada no canto (x, y), aberta para (sx, sy).
  ctx.fillStyle=goldDark;
  ctx.fillRect(x,y,sx*size,sy*3);ctx.fillRect(x,y,sx*3,sy*size);
  ctx.fillStyle=gold;
  ctx.fillRect(x+sx,y+sy,sx*(size-2),sy);ctx.fillRect(x+sx,y+sy,sx,sy*(size-2));
  // Losango em degraus (só retângulos: os testes usam um contexto mínimo).
  const cx=x+sx*7.5,cy=y+sy*7.5;
  ctx.fillStyle=gold;
  ctx.fillRect(cx-.5,cy-3.5,1,7);ctx.fillRect(cx-1.5,cy-2.5,3,5);ctx.fillRect(cx-2.5,cy-1.5,5,3);ctx.fillRect(cx-3.5,cy-.5,7,1);
  ctx.fillStyle=rim;ctx.fillRect(cx-.5,cy-.5,1,1);
}

/** Fundo e moldura de um painel em (x, y, w, h). `title`: altura da faixa do título (0 = sem). */
export function drawPanelFrame(ctx,x,y,w,h,{title=0,fill="#132225"}={}) {
  ctx.save();
  ctx.fillStyle=rim;ctx.fillRect(x-3,y-3,w+6,h+6);
  ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);
  // Luz de vela no alto do painel e bordas mais fundas, para não parecer uma chapa lisa.
  const glow=ctx.createRadialGradient?.(x+w/2,y+h*.18,0,x+w/2,y+h*.18,Math.max(w,h)*.75);
  if (glow) {
    glow.addColorStop(0,"rgba(232,191,120,.07)");glow.addColorStop(1,"rgba(232,191,120,0)");
    ctx.fillStyle=glow;ctx.fillRect(x,y,w,h);
  }
  for (let i=0;i<6;i++) {
    ctx.strokeStyle=`rgba(0,0,0,${.16-i*.025})`;ctx.lineWidth=1;ctx.strokeRect(x+i+.5,y+i+.5,w-2*i-1,h-2*i-1);
  }
  if (title>0) {
    const band=ctx.createLinearGradient?.(0,y,0,y+title);
    band?.addColorStop(0,"rgba(217,184,108,.10)");band?.addColorStop(1,"rgba(217,184,108,0)");
    ctx.fillStyle=band??"rgba(217,184,108,.05)";ctx.fillRect(x+2,y+2,w-4,title);
    // Filete sob o título, que some nas pontas.
    const line=ctx.createLinearGradient?.(x,0,x+w,0);
    line?.addColorStop(0,"rgba(217,184,108,0)");line?.addColorStop(.12,"rgba(217,184,108,.55)");
    line?.addColorStop(.88,"rgba(217,184,108,.55)");line?.addColorStop(1,"rgba(217,184,108,0)");
    ctx.fillStyle=line??"rgba(217,184,108,.35)";ctx.fillRect(x+10,y+title,w-20,1);
  }
  ctx.strokeStyle=goldDark;ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,w-1,h-1);
  ctx.strokeStyle="rgba(217,184,108,.28)";ctx.strokeRect(x+3.5,y+3.5,w-7,h-7);
  const size=Math.min(22,w/6,h/6);
  if (size>=8) {
    corner(ctx,x,y,1,1,size);corner(ctx,x+w,y,-1,1,size);
    corner(ctx,x,y+h,1,-1,size);corner(ctx,x+w,y+h,-1,-1,size);
  }
  ctx.restore();
}

/** Relevo de um botão: luz em cima, sombra embaixo. */
export function drawBevel(ctx,x,y,w,h) {
  ctx.fillStyle="rgba(255,240,200,.07)";ctx.fillRect(x,y,w,1);
  ctx.fillStyle="rgba(0,0,0,.28)";ctx.fillRect(x,y+h-1,w,1);
}

/**
 * Botão de lista (pausa, diário, opções, conversa): pedra escura com relevo. O escolhido
 * acende em âmbar, ganha filete dourado e um losango à esquerda que aponta o que Enter faz.
 * Devolve quanto o texto deve recuar para não cobrir o losango.
 */
export function drawListButton(ctx,x,y,w,h,{focused=false,accent=null}={}) {
  const fill=ctx.createLinearGradient?.(0,y,0,y+h);
  if (fill) {
    fill.addColorStop(0,focused?"#4d4532":"#233236");fill.addColorStop(1,focused?"#3a3527":"#1c292c");
    ctx.fillStyle=fill;
  } else ctx.fillStyle=focused?"#463f2e":"#203033";
  ctx.fillRect(x,y,w,h);
  drawBevel(ctx,x,y,w,h);
  ctx.strokeStyle=focused?"rgba(217,184,108,.85)":"rgba(217,184,108,.13)";ctx.lineWidth=1;
  ctx.strokeRect(x+.5,y+.5,w-1,h-1);
  if (accent) {ctx.fillStyle=accent;ctx.fillRect(x,y,3,h);}
  if (!focused) return 0;
  const cx=x+10,cy=y+h/2;
  ctx.fillStyle=gold;
  ctx.fillRect(cx-.5,cy-3.5,1,7);ctx.fillRect(cx-1.5,cy-2.5,3,5);ctx.fillRect(cx-2.5,cy-1.5,5,3);ctx.fillRect(cx-3.5,cy-.5,7,1);
  return 10;
}

/** Barra de medidor: canaleta escura com borda, enchimento com luz em cima e marcas. */
export function drawGauge(ctx,x,y,w,h,fraction,{fill,light,trough="#1b1416",ticks=0}) {
  const f=Math.max(0,Math.min(1,fraction));
  ctx.fillStyle="#050809";ctx.fillRect(x-1,y-1,w+2,h+2);
  ctx.fillStyle=trough;ctx.fillRect(x,y,w,h);
  if (f>0) {
    ctx.fillStyle=fill;ctx.fillRect(x,y,w*f,h);
    ctx.fillStyle=light;ctx.fillRect(x,y,w*f,Math.max(1,Math.round(h*.35)));
    ctx.fillStyle="rgba(0,0,0,.25)";ctx.fillRect(x,y+h-1,w*f,1);
  }
  ctx.fillStyle="rgba(0,0,0,.35)";
  for (let i=1;i<ticks;i++) ctx.fillRect(Math.round(x+w*i/ticks),y,1,h);
}

/** Placa do HUD: fundo translúcido, filete dourado e cantos marcados. */
export function drawHudPlate(ctx,x,y,w,h) {
  ctx.fillStyle="rgba(12,17,19,.84)";ctx.fillRect(x,y,w,h);
  ctx.strokeStyle="rgba(217,184,108,.45)";ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,w-1,h-1);
  ctx.fillStyle=gold;
  for (const [cx,cy,sx,sy] of [[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]]) {
    ctx.fillRect(cx,cy,sx*5,sy*2);ctx.fillRect(cx,cy,sx*2,sy*5);
  }
}
