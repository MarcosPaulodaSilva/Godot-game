import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { EffectTrail, drawSlash, drawDust } from "../game/effects-art.js";
import { ImpactFeedback } from "../game/impact.js";
import { sceneCreatures } from "../game/data/scene-pieces.js";

test("a esquiva deixa fantasmas e a corrida levanta poeira, que somem sozinhos",()=>{
  const trail=new EffectTrail();
  const hero={x:0,y:0,animation:"dodge"};
  trail.frame("village",0,hero,{sprite:"hero-dash-right",height:30});
  for (let i=1;i<=6;i++) {hero.x+=8;trail.frame("village",i/60,hero,{sprite:"hero-dash-right",height:30});}
  assert.ok(trail.ghosts.length>=3,"fantasmas da esquiva");
  assert.ok(trail.dust.length>=1,"poeira da esquiva");
  hero.animation="idle";
  for (let i=1;i<=40;i++) trail.frame("village",.1+i/60,hero,{sprite:"hero-0",height:36});
  assert.equal(trail.ghosts.length,0);
  assert.equal(trail.dust.length,0);
  hero.animation="run";
  for (let i=0;i<40;i++) trail.frame("village",1+i/60,hero,{});
  assert.ok(trail.dust.length>=2,"passos de corrida levantam poeira");
  trail.frame("city",2,hero,{});
  assert.equal(trail.dust.length,0,"trocar de região limpa o rastro");
});

test("abate, golpe forte e aparo abrem um anel de choque que some",()=>{
  const fx=new ImpactFeedback();
  fx.take([{type:"strike",id:"a",x:0,y:0,dx:1,dy:0,amount:20,killed:true},{type:"parry",x:0,y:0,dx:1,dy:0}]);
  assert.equal(fx.rings.length,2);
  fx.update(.5);
  assert.equal(fx.rings.length,0);
});

test("esquiva respeita o piso e não deixa fantasmas depois de atravessar a câmara",()=>{
  const trail=new EffectTrail(),p={x:0,y:15,animation:"dodge"};
  trail.frame("crypt",0,p);
  p.x=8;trail.frame("crypt",.05,p,{sprite:"dash",height:30});
  const dots=[],ctx={save(){},restore(){},fillRect(...pt){dots.push(pt);}};
  drawDust(ctx,trail);
  assert.equal(dots.length,3);
  assert.ok(dots.flat().every(Number.isInteger));
  trail.zone="hall";drawDust(ctx,trail);
  assert.equal(dots.length,3);
  trail.zone="crypt";p.y=-600;p.animation="idle";trail.frame("crypt",.07,p);
  assert.equal(trail.ghosts.length+trail.dust.length,0);
});

test("pulso e ruptura atingem o alcance no quadro do dano, sem ultrapassá-lo",()=>{
  for (const mode of ["pulse","rupture"]) {
    const arcs=[],ctx={save(){},restore(){},beginPath(){},lineTo(){},closePath(){},fill(){},stroke(){},
      fillRect(){},arc(x,y,r){arcs.push([x,y,r]);}};
    for (const time of [.08,0,-.06,-.23]) drawSlash(ctx,{x:12,y:17,attack:{mode,time,aim:{x:1,y:0},reach:68,cone:mode==="pulse"?-1:.64}});
    assert.ok(arcs[0][2]<68);
    assert.deepEqual(arcs.slice(1),[[12,17,68],[12,17,68]]);
  }
});

test("bloqueio mostra o lado de contato e aparo ganha arco duplo mesmo sem texto",()=>{
  const fx=new ImpactFeedback(),arcs=[];
  fx.take([{type:"block",x:4,y:5,dx:-1,dy:0},{type:"parry",x:10,y:5,dx:1,dy:0}],{numbers:false});
  fx.gentle=true;
  fx.drawWorld({save(){},restore(){},beginPath(){},stroke(){},fillText(){},fillRect(){},arc(x,y,r,a,b){arcs.push(Math.sign(Math.cos((a+b)/2)));}});
  assert.deepEqual(arcs,[1,-1,-1]);
});

test("veterano e casca têm figura própria",()=>{
  for (const id of ["veteran","husk"]) {
    const creature=sceneCreatures.find(c=>c.id===id);
    assert.equal(creature.sprite,id);
    assert.ok(existsSync(new URL(`../assets/new-world/actor/${id}.png`,import.meta.url)),id);
  }
});
