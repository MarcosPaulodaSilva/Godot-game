// Ícones das habilidades (0.10.76), desenhados no Canvas: o Pulso é um anel de runas que se
// abre em volta de um ponto, a Ruptura um estilhaço que rasga para a frente. Antes, a caixa
// do R mostrava só as iniciais ("PA").

function star(ctx,x,y,r,points,inner) {
  ctx.beginPath();
  for (let i=0;i<points*2;i++) {
    const a=-Math.PI/2+i*Math.PI/points,d=i%2?r*inner:r;
    ctx.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d);
  }
  ctx.closePath();
}

// Desenha o ícone de `id` num quadrado de lado `size` com canto em (x, y). `dim` apaga as cores
// enquanto a habilidade recarrega.
export function drawSkillIcon(ctx,id,x,y,size,dim=false) {
  // Contextos simples (testes, ferramentas) sem caminhos: as iniciais de antes.
  if (![ctx.arc,ctx.lineTo,ctx.closePath,ctx.stroke,ctx.fill].every(f=>typeof f==="function")) {
    const initial=id==="rupture"?"RU":"PA";
    ctx.fillStyle=dim?"#8f86a0":"#e6d6f6";ctx.fillText?.(initial,x+size/2-8,y+size/2+5);
    return;
  }
  const cx=x+size/2,cy=y+size/2,r=size*.4;
  const light=dim?"#8f86a0":"#efe2ff",mid=dim?"#5c5370":"#a98be6",deep=dim?"#2f2b38":"#4a3478";
  ctx.save();
  if (ctx.createRadialGradient) {
    const glow=ctx.createRadialGradient(cx,cy,1,cx,cy,r*1.15);
    glow.addColorStop(0,dim?"rgba(120,110,140,.25)":"rgba(196,160,255,.55)");
    glow.addColorStop(1,"rgba(60,40,100,0)");
    ctx.fillStyle=glow;ctx.fillRect(x,y,size,size);
  }
  if (id==="rupture") {
    // Estilhaço diagonal com lascas que voam do golpe.
    ctx.translate(cx,cy);ctx.rotate(-Math.PI/4);
    ctx.beginPath();
    ctx.moveTo(r*1.05,0);ctx.lineTo(r*.15,-r*.34);ctx.lineTo(r*.3,-r*.08);ctx.lineTo(-r*.95,-r*.16);
    ctx.lineTo(-r*.55,0);ctx.lineTo(-r*.95,r*.16);ctx.lineTo(r*.3,r*.08);ctx.lineTo(r*.15,r*.34);ctx.closePath();
    ctx.fillStyle=mid;ctx.fill();
    ctx.lineWidth=1;ctx.strokeStyle=deep;ctx.stroke();
    ctx.beginPath();ctx.moveTo(r*.9,0);ctx.lineTo(-r*.5,0);ctx.strokeStyle=light;ctx.lineWidth=1.4;ctx.stroke();
    ctx.fillStyle=light;
    for (const [a,d] of [[-.9,.75],[.85,.7],[-.5,1.05],[.45,1.0]]) ctx.fillRect(Math.cos(a)*r*d-1,Math.sin(a)*r*d-1,2,2);
  } else {
    // Pulso: dois anéis e uma estrela de quatro pontas no centro.
    ctx.lineWidth=1.6;ctx.strokeStyle=mid;
    ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();
    ctx.lineWidth=1;ctx.strokeStyle=light;ctx.setLineDash?.([2.5,2.5]);
    ctx.beginPath();ctx.arc(cx,cy,r*.68,0,Math.PI*2);ctx.stroke();ctx.setLineDash?.([]);
    star(ctx,cx,cy,r*.5,4,.32);
    ctx.fillStyle=light;ctx.fill();
    ctx.strokeStyle=deep;ctx.lineWidth=.8;ctx.stroke();
    ctx.fillStyle=light;
    for (let i=0;i<4;i++) {
      const a=Math.PI/4+i*Math.PI/2;
      ctx.fillRect(cx+Math.cos(a)*r-1,cy+Math.sin(a)*r-1,2,2);
    }
  }
  ctx.restore();
}
