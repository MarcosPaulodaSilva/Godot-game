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
