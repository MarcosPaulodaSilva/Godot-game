import test from "node:test";
import assert from "node:assert/strict";
import { createNodeGame } from "../art-tools/node-host.mjs";
import { drawMapHud, edgeGuidePoint, residentVisibility } from "../game/map-art.js";
import { crossingArt, cryptScenery, regions } from "../game/regions.js";

// What the screen has to say without the player reading the manual: where the objective
// is, what E would use, which figures are foes, and that a column continues below.
let host;
test.before(async()=>{host=await createNodeGame({width:640,height:360});});
test.after(()=>host?.game.dispose());

function textCanvas() {
  const drawn=[];
  return {drawn,fillText(text){drawn.push(String(text));},measureText:text=>({width:String(text).length*7}),
    translate(){},scale(){},ellipse(){},createLinearGradient(){return {addColorStop(){}};},
    save(){},restore(){},fillRect(){},strokeRect(){},beginPath(){},rect(){},clip(){},drawImage(){},
    moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},arc(){}};
}

test("a câmera preenche as salas e recupera o zoom da estrada na saída",async()=>{
  const {game,session:s}=await createNodeGame({width:960,height:540});
  try {
    const camera=game.engine.camera,initial=camera.zoom;
    for (const zone of ["hall","archives","city","village"]) {
      s.lab.visit(zone);game.advance(1/60);
      assert.ok(camera.viewW<=s.collision.bounds.w+.001);
      assert.ok(camera.viewH<=s.collision.bounds.h+.001);
      if (zone==="city" || zone==="village") assert.equal(camera.zoom,initial);
    }
  } finally {game.dispose();}
});

test("os avisos deixam a faixa do título livre e o objetivo reaparece após a entrada",()=>{
  const {game,session:s}=host;
  s.lab.visit("city");
  game.advance(1/60);
  assert.ok(game.impact.place);
  const view=game.controls.worldView(),hud=textCanvas(),lines=[];
  hud.fillText=(label,x,y)=>lines.push({label,y});
  view.announcing=true;
  view.notices=[{text:"A passagem está aberta para viajantes.",tone:"warn",age:.3,life:3}];
  drawMapHud(hud,view,960,540,new Map());
  assert.ok(lines.some(l=>l.label===view.notices[0].text && l.y>400));
  assert.ok(!lines.some(l=>l.label===view.objective.title));
  for(let i=0;i<200;i++) game.engine.onUpdate(1/60);
  assert.ok(!game.impact.place);
  drawMapHud(hud,game.controls.worldView(),960,540,new Map());
  assert.ok(lines.some(l=>l.label===view.objective.title));
  s.lab.visit("village");
});

test("a tecla de interação acompanha a obra e os objetos da cripta",()=>{
  const {session:s}=host;
  s.lab.visit("village","crossing");
  for (const [work,point] of [["abrigo",crossingArt.shelter],["lanterna",crossingArt.lamp]]) {
    s.campaign.flags.work=work;
    const {x,y,lift}=s.interactionPoint("crossing");
    assert.deepEqual([x,y],point);
    assert.ok(lift>38);
  }
  delete s.campaign.flags.work;
  s.lab.visit("crypt");
  for (const {id,x,y} of cryptScenery) assert.deepEqual(s.interactionPoint(id),{x,y});
  s.lab.visit("village");
});

test("o objetivo rastreado e o alvo da tecla E chegam à tela",()=>{
  const {game,session:s}=host;
  s.lab.visit("village","village_crate");s.lab.setHour(13);
  const view=game.controls.worldView();
  assert.ok(view.guide.length>0,"Fale com Konrad aponta para algum lugar");
  assert.ok(view.interaction);
  assert.ok(view.interactionPoint && Number.isFinite(view.interactionPoint.x));
  assert.equal(view.panel,false);
  game.controls.key("Escape",true);game.controls.key("Escape",false);
  assert.equal(game.controls.worldView().panel,true,"com um painel aberto o mundo é só fundo");
  game.controls.key("Escape",true);game.controls.key("Escape",false);
  game.advance(0);
});

test("a seta mantém a direção quando a borda ocupada pelo HUD cobre o destino",()=>{
  for (const [w,h] of [[960,540],[640,360]]) {
    const prompt={x:w/2-90,y:h-52,w:180,h:30};
    const south=edgeGuidePoint({x:w/2,y:h+300},w,h,[prompt]);
    assert.equal(south.x,w/2);
    assert.ok(south.y+18<prompt.y);
    assert.equal(south.angle,Math.PI/2);
    const objective={x:17,y:17,w:240,h:92};
    const northwest=edgeGuidePoint({x:-w/2,y:-h/2},w,h,[objective]);
    assert.ok(northwest.y-18>objective.y+objective.h || northwest.x-18>objective.x+objective.w);
    assert.ok(northwest.angle< -Math.PI/2);
    assert.equal(edgeGuidePoint({x:w/2,y:h/2},w,h,[prompt]),null);
  }
});

test("a moldura de vida acomoda o texto completo dos valores maiores",()=>{
  const view=host.game.controls.worldView();
  view.player={...view.player,hp:192,maxHp:204};
  const hud=textCanvas();
  let lastHP;
  const plates=[];
  hud.fillText=(label,x)=>{if (label==="192/204") lastHP=x+hud.measureText(label).width;};
  hud.fillRect=(x,y,w,h)=>plates.push({x,y,w,h});
  drawMapHud(hud,view,960,540,new Map());
  const status=plates.find(box=>box.x===17 && box.y===17 && box.h===34);
  assert.ok(status);
  assert.ok(lastHP<=status.x+status.w-6);
});

test("os inimigos da cripta têm nome e o Guardião ganha barra própria no HUD",()=>{
  const {game,session:s}=host;
  s.beginExpedition();s.lab.visit("crypt","crypt_reliquary");
  const view=game.controls.worldView();
  const guardian=view.enemies.find(e=>e.kind==="guardian");
  assert.equal(guardian.name,"Guardião Sem Nome");
  view.player={...view.player,x:guardian.x,y:guardian.y+80};
  const hud=textCanvas();
  drawMapHud(hud,view,960,540,new Map());
  assert.ok(hud.drawn.includes("Guardião Sem Nome"));
  assert.ok(hud.drawn.includes(`${guardian.hp}/${guardian.maxHp}`));
  assert.ok(hud.drawn.includes(view.player.skill.name),"a habilidade do R aparece pelo nome");
  game.advance(0);
  s.lab.visit("village");
  assert.ok(game.controls.worldView().enemies.every(e=>e.name===null));
});

test("em 640 × 360 o cinto e o resumo do inventário continuam alcançáveis",()=>{
  const {game}=host;
  const panel=game.controls.panel;
  game.controls.key("KeyI",true);game.controls.key("KeyI",false);
  game.advance(0);
  const max=panel.limits.get("inventory:doll");
  assert.ok(max>0,"a coluna do equipamento rola numa janela baixa");
  assert.ok(!panel.hit.some(h=>h.action==="beltSlot"));
  panel.scroll("inventory:doll",max);
  game.advance(0);
  assert.equal(panel.hit.filter(h=>h.action==="beltSlot").length,3);
  game.controls.key("KeyI",true);game.controls.key("KeyI",false);
});

test("o desenho do mundo aguenta seta, marcas e barras em todas as regiões",()=>{
  const {game,session:s}=host;
  for (const zone of Object.keys(regions)) {
    if (zone==="crypt") s.beginExpedition();
    s.lab.visit(zone);
    assert.doesNotThrow(()=>game.advance(0));
  }
});

test("pontos de atributo ou habilidade por gastar ficam marcados no nível do HUD",()=>{
  const {game,session:s}=host;
  s.lab.visit("village");
  const fresh=game.controls.worldView();
  assert.equal(fresh.player.unspent,s.points+s.skillPoints);
  const draw=view=>{const hud=textCanvas();drawMapHud(hud,view,960,540,new Map());return hud.drawn;};
  assert.ok(!draw({...fresh,player:{...fresh.player,unspent:0}}).some(t=>/^\+\d+$/.test(t)),"sem pontos, sem marca");
  assert.ok(draw({...fresh,player:{...fresh.player,unspent:3}}).includes("+3"));
});

test("o HUD informa o relógio e a recarga sem encobrir uma carta",()=>{
  const v=host.game.controls.worldView(),ctx=textCanvas();
  v.environment={...v.environment,day:3,hour:20.5,night:true};
  v.player.skill={...v.player.skill,ready:.3,remaining:2.3};
  v.letter=null;v.panel=false;v.interaction=null;
  drawMapHud(ctx,v,640,360,new Map());
  assert.ok(ctx.drawn.some(l=>l.includes("20:30")));
  assert.ok(ctx.drawn.some(l=>l.includes("3 s")));
  ctx.drawn.length=0;v.letter={id:"crown",from:"Beatrice"};
  drawMapHud(ctx,v,640,360,new Map());
  assert.ok(!ctx.drawn.some(l=>l.includes("20:30")));
  assert.ok(ctx.drawn.some(l=>l.includes("Beatrice")));
});

test("mapa compacto mantém a legenda e explica o caminho bloqueado ao passar o mouse",async()=>{
  const {game}=await createNodeGame({width:640,height:360});
  try {
    const controls=game.controls,ctx=textCanvas();
    const draw=()=>controls.drawPanel(ctx,640,360);
    controls.key("KeyM",true);controls.key("KeyM",false);
    draw();
    assert.ok(!controls.panel.scrollable);
    assert.ok(ctx.drawn.some(l=>l.includes("Passagem bloqueada")));
    const m=controls.view(),exit=m.passages.find(p=>!p.allowed);
    assert.match(exit.restriction,/convite/);
    const [ww,wh]=m.size,scale=Math.min((576-Math.round(576*.36)-22-18)/ww,165/wh);
    const x=32+(576-Math.round(576*.36)-22)/2+exit.x*scale;
    controls.hover({x,y:73+9+165/2+exit.y*scale});
    ctx.drawn.length=0;
    draw();
    assert.match(ctx.drawn.join(" "),/convite dos Morigan/);
  } finally {game.dispose();}
});

test("só moradores em primeiro plano sobre o herói perdem opacidade",()=>{
  const hero={x:100,y:70};
  for (const point of [{x:100,y:69},{x:122,y:75},{x:100,y:105}])
    assert.equal(residentVisibility(hero,point,34),1);
  const front=residentVisibility(hero,{x:100,y:76},34);
  assert.ok(front>.2 && front<.4);
  assert.ok(residentVisibility(hero,{x:115,y:76},34)>front);
});

test("a barra do contra-ataque usa a janela real e desaparece ao atacar",()=>{
  const {game,session:s}=host;
  s.lab.visit("crypt");s.enemies=[];
  s.player.counter=.55;
  const view=game.controls.worldView(),hud=textCanvas();
  assert.equal(view.player.counterFraction,.5);
  drawMapHud(hud,view,640,360,new Map());
  assert.ok(hud.drawn.includes("Contra-ataque"));
  s.step(1/60,{attack:true});
  assert.ok(s.player.swing.counter);
  const next=game.controls.worldView(),after=textCanvas();
  drawMapHud(after,next,640,360,new Map());
  assert.equal(next.player.counterFraction,0);
  assert.ok(!after.drawn.includes("Contra-ataque"));
});
