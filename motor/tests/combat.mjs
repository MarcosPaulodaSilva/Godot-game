import test from "node:test";
import assert from "node:assert/strict";
import { Session } from "../game/session.js";
import { createEnemy } from "../game/combat.js";
import { villageAt } from "../game/data/districts.js";

test("a passada acompanha o movimento e a esquiva termina visualmente diante da parede",()=>{
  const g=new Session({slot:"laboratorio"});
  g.lab.visit("crypt");g.enemies=[];
  const {player:p,collision}=g;
  collision.addRect(p.x+p.r,p.y-20,12,40);
  g.step(1/60,{x:1,run:true});
  assert.equal(p.animation,"idle");
  assert.equal(p.frame,0);
  assert.equal(p.elapsed,0);
  g.step(1/60,{x:1,dash:true});
  assert.ok(p.dodge>0);
  assert.equal(p.animation,"idle");
  for (let i=0;i<12;i++) g.step(1/60);
  g.step(1/60,{x:-1,dash:true});
  assert.equal(p.facing,"left");
  assert.equal(p.animation,"dodge");
  for (let i=0;i<12;i++) g.step(1/60);
  g.step(1/60,{x:-1,run:true});
  assert.equal(p.animation,"run");
  assert.ok(p.elapsed>0);
});

test("arco equipado alterna com a espada, atinge à distância e respeita paredes",()=>{
  const g=new Session({slot:"laboratorio"});
  g.lab.visit("crypt");
  g.campaign.bag.shortbow=1;
  assert.ok(g.equip("shortbow"));
  g.step(1/60,{swap:true});
  assert.equal(g.player.weapon,"bow");
  g.enemies=[createEnemy(["target","guardian",0,225]),createEnemy(["other","guardian",52,246])];
  g.step(1/60,{attack:true,aim:g.enemies[0]});
  for(let i=0;i<18;i++) g.step(1/60);
  assert.equal(g.enemies[0].hp,g.enemies[0].maxHp-20);
  assert.equal(g.enemies[1].hp,g.enemies[1].maxHp);
  g.enemies[0].y=220;
  g.collision.addRect(-30,251,60,10);
  for(let i=0;i<20;i++) g.step(1/60);
  g.step(1/60,{attack:true,aim:g.enemies[0]});
  for(let i=0;i<18;i++) g.step(1/60);
  assert.equal(g.enemies[0].hp,g.enemies[0].maxHp-20);
});
test("recuperação e laboratório restrito ao slot de testes",()=>{
  const personal=new Session();
  assert.throws(()=>personal.lab.visit("hall"));
  assert.throws(()=>personal.lab.mark());
  const g=new Session({slot:"laboratorio"});
  g.lab.visit("crypt");
  g.player.hp=0;
  g.step();
  assert.equal(g.zone,"village");
  assert.equal(g.player.hp,g.player.maxHp);
  assert.equal(g.campaign.coins,26);
  g.lab.visit("village","old_stone");
  g.lab.setHour(18);
  g.lab.mark();
  g.lab.advance(1);
  g.lab.repeat();
  assert.equal(g.hour,18);
});


test("a lanterna da travessia desacelera uma sombra em perseguição",()=>{
  const go = work => {
    const g=new Session({slot:"laboratorio"});
    g.lab.visit("village","crossing");
    g.campaign.flags.work=work;
    g.campaign.quests.inspect="done";
    const [x,y]=villageAt(695,230);
    const shadow=createEnemy(["fixture-shadow","shadow",x,y]);
    g.enemies=[shadow];
    g.step();
    return Math.hypot(x-shadow.x,y-shadow.y);
  };
  const unlit=go("abrigo"), lit=go("lanterna");
  assert.ok(unlit>0);
  assert.ok(Math.abs(unlit/2-lit)<1e-8);
});

test("a lâmina acerta o corpo desenhado do Guardião, não só o ponto dos pés",()=>{
  const g=new Session({slot:"laboratorio"});
  g.lab.visit("crypt");
  const {x,y}=g.player;
  const reach=g.view().character?.attack?.reach;
  // Sword reach is about 55: the Guardian's center sits beyond it, its body does not.
  const guardian=createEnemy(["target","guardian",x,y-62]);
  guardian.recovery=5;
  g.enemies=[guardian];
  g.step(1/60,{attack:true,aim:guardian});
  for(let i=0;i<24;i++) g.step(1/60);
  assert.ok(guardian.hp<guardian.maxHp,"o golpe deveria alcançar o corpo do Guardião "+reach);
  const wolf=createEnemy(["small","wolf",x,y-62]);
  wolf.recovery=5;
  g.enemies=[wolf];
  for(let i=0;i<30;i++) g.step(1/60);
  g.step(1/60,{attack:true,aim:wolf});
  for(let i=0;i<24;i++) g.step(1/60);
  assert.equal(wolf.hp,wolf.maxHp,"um lobo à mesma distância continua fora do alcance");
});

test("corpos não se sobrepõem: lobos se afastam e o herói não atravessa o Colosso",()=>{
  const g=new Session({slot:"laboratorio"});
  g.lab.visit("crypt");
  const {x,y}=g.player;
  const a=createEnemy(["a","wolf",x+40,y-40]),b=createEnemy(["b","wolf",x+40,y-40]);
  a.recovery=b.recovery=2;
  g.enemies=[a,b];
  for(let i=0;i<20;i++) g.step(1/60);
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=8,"dois lobos no mesmo ponto se separam");
  const colossus=createEnemy(["c","captain",x,y-30]);
  colossus.recovery=5;
  g.enemies=[colossus];
  for(let i=0;i<40;i++) g.step(1/60,{y:-1});
  assert.ok(Math.hypot(g.player.x-colossus.x,g.player.y-colossus.y)>=14,"o herói para diante do Colosso");
  const before={x:colossus.x,y:colossus.y};
  assert.ok(Math.hypot(before.x-colossus.spawnX,before.y-colossus.spawnY)<1,"o Colosso não é empurrado pelo herói");
});

test("a arqueira recua quando o herói chega perto e atira quando encurralada",()=>{
  const g=new Session({slot:"laboratorio"});
  g.lab.visit("crypt");
  g.enemies=[];g.player.x=0;g.player.y=40;
  const archer=createEnemy(["arq","archer",0,10]);
  archer.engaged=true;
  g.enemies=[archer];
  g.step(1/60);
  for(let i=0;i<20;i++) g.step(1/60);
  assert.ok(Math.hypot(archer.x-g.player.x,archer.y-g.player.y)>32,"a arqueira abriu distância");
  for(let i=0;i<120;i++) g.step(1/60);
  assert.ok(g.projectiles.length>0 || archer.windup>0 || archer.recovery>0,"depois do recuo ela atira");
});

test("cada nova expedição desperta a cripta um pouco mais",async ()=>{
  const {cryptWake}=await import("../game/combat.js");
  assert.equal(cryptWake(1),1);
  assert.equal(cryptWake(3),1.24);
  assert.equal(cryptWake(40),1.48);
  const tough=createEnemy(["g","guardian",0,0],cryptWake(3));
  assert.equal(tough.maxHp,Math.round(280*1.24));
});

test("inimigos corpo a corpo se revezam: no máximo dois preparam golpe ao mesmo tempo",()=>{
  const g=new Session({slot:"laboratorio"});
  g.lab.visit("crypt");
  const {x,y}=g.player;
  g.enemies=[[24,0],[-24,0],[0,24],[0,-24]].map(([dx,dy],i)=>createEnemy([`ring-${i}`,"bandit",x+dx,y+dy]));
  let most=0,waited=0;
  for (let i=0;i<120;i++) {
    g.player.hp=g.player.maxHp;
    g.step(1/60);
    const winding=g.enemies.filter(e=>e.hp>0 && e.windup>0).length;
    most=Math.max(most,winding);
    waited+=g.enemies.some(e=>e.windup<=0 && e.recovery>0 && e.recovery<=.3)?1:0;
  }
  assert.equal(most,2,"quatro bandidos colados: dois atacam, os outros esperam a vez");
  assert.ok(waited>0);
});

test("o inimigo que perde o herói se recupera no caminho de volta ao posto",()=>{
  const g=new Session({slot:"laboratorio"});
  g.lab.visit("crypt");
  const {x,y}=g.player;
  const far=createEnemy(["far","bandit",x+400,y]);
  far.hp=10;
  const near=createEnemy(["near","bandit",x+40,y]);
  near.hp=20;near.engaged=true;near.lastSeen={x,y};near.searchTime=2.2;
  g.enemies=[far,near];
  for (let i=0;i<60;i++) {g.player.hp=g.player.maxHp;g.step(1/60);}
  assert.ok(far.hp>=10+far.maxHp*.2*.9,"longe do herói, recupera um quinto da vida por segundo");
  assert.ok(near.hp<=20,"quem está lutando não se recupera");
  for (let i=0;i<300;i++) g.step(1/60);
  assert.equal(far.hp,far.maxHp);
});

test("o tônico apertado no meio do golpe espera as mãos livres e é bebido logo depois",()=>{
  const g=new Session({slot:"laboratorio"});
  g.lab.visit("crypt");g.enemies=[];
  g.player.hp=40;
  const before=g.campaign.bag.red_tonic;
  g.step(1/60,{attack:true});
  assert.ok(g.player.swing,"o golpe começou");
  g.step(1/60,{belt:0});
  assert.equal(g.campaign.bag.red_tonic,before,"com as mãos ocupadas, o gole espera");
  let frames=0;
  while (g.campaign.bag.red_tonic===before && frames++<40) g.step(1/60);
  assert.equal(g.campaign.bag.red_tonic,before-1,"bebe assim que o golpe termina");
  assert.ok(g.player.hp>40);
  g.step(1/60,{attack:true});g.step(1/60,{belt:0});
  for (let i=0;i<120;i++) g.step(1/60);
  assert.equal(g.campaign.bag.red_tonic,before-1,"durante o intervalo do cinto o pedido expira em vez de gastar outro");
});

test("esquiva sem fôlego avisa: a barra pisca e toca o som de recusa, uma vez por aperto",()=>{
  const g=new Session({slot:"laboratorio"});
  g.lab.visit("crypt");g.enemies=[];
  g.drainFeedback?.();
  g.player.stamina=2;
  g.step(1/60,{dash:true,x:1});
  assert.equal(g.player.dodge,0,"sem fôlego, não esquiva");
  assert.ok(g.worldView().player.winded,"o HUD recebe o aviso");
  g.step(1/60,{dash:true,x:1});
  const cues=(g.drainFeedback?.()??[]).filter(c=>c.type==="winded");
  assert.equal(cues.length,1,"o aperto segurado não repete o aviso");
  for (let i=0;i<40;i++) g.step(1/60);
  assert.ok(!g.worldView().player.winded);
});

test("o inimigo que avista o herói avisa uma vez, não a cada quadro",()=>{
  const g=new Session({slot:"laboratorio"});
  g.lab.visit("crypt");
  const {x,y}=g.player;
  g.enemies=[createEnemy(["watcher","bandit",x+90,y])];
  g.drainFeedback();
  for (let i=0;i<30;i++) {g.player.hp=g.player.maxHp;g.step(1/60);}
  const alerts=g.drainFeedback().filter(c=>c.type==="alert");
  assert.equal(alerts.length,1);
  assert.equal(alerts[0].id,"watcher");
});

test("sem mouse, o arco mira no inimigo à frente mesmo fora das quatro direções",()=>{
  const g=new Session({slot:"laboratorio"});
  g.lab.visit("crypt");
  g.campaign.bag.shortbow=1;
  assert.ok(g.equip("shortbow"));
  g.step(1/60,{swap:true});
  const {x,y}=g.player;
  g.player.facing="up";
  const target=createEnemy(["target","wolf",x+75,y-110]);
  g.enemies=[target];
  g.step(1/60,{attack:true});
  for(let i=0;i<60;i++) g.step(1/60);
  assert.ok(target.hp<target.maxHp,"a flecha foi no lobo a uns 34° da frente");
});
