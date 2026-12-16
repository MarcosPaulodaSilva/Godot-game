import test from "node:test";
import assert from "node:assert/strict";
import { Engine } from "../engine/engine.js";
import { FrameClock, logicStep } from "../engine/frame-clock.js";
import { SurfaceCache } from "../engine/surface-cache.js";
import { wrapText } from "../engine/text-layout.js";
import { FrameStats } from "../engine/frame-stats.js";
import { CollisionWorld, circleHitsCircle, circleHitsRect } from "../engine/collision.js";
import { route } from "../game/routes.js";
import { createGameControls } from "../game/controls.js";
import { createGameRuntime } from "../game/runtime.js";
import { drawMapHud } from "../game/map-art.js";
import { createEnemy } from "../game/combat.js";
import { MemoryStorage } from "../engine/save.js";

test("uma diagonal livre contorna o canto, mas o avanço direto para a mesma pedra para",()=>{
  const world=new CollisionWorld();
  world.addCircle(1,0,.15);
  const body={x:0,y:0,r:.35};
  world.move(body,1,0);
  assert.deepEqual([body.x,body.y],[0,0]);
  world.move(body,1,1);
  assert.deepEqual([body.x,body.y],[1,1]);
  assert.equal(world.blocked(body.x,body.y,body.r),false);
});

function canvasFixture() {
  const canvas=new EventTarget();
  const labels=[];
  const context={
    setTransform(){},fillRect(){},strokeRect(){},translate(){},rotate(){},scale(){},save(){},restore(){},beginPath(){},rect(){},clip(){},
    moveTo(){},lineTo(){},arc(){},stroke(){},fill(){},
    fillText(label,x,y){labels.push({label,x,y});},
    measureText(label){return {width:label.length*8};}
  };
  canvas.getContext=()=>context;
  canvas.getBoundingClientRect=()=>({left:12,top:34,width:480,height:270});
  return {canvas,labels,context};
}

test("preferências visuais separam o tremor do mundo, o HUD e a atmosfera",()=>{
  const hit=(preferences)=>{
    const {canvas,context}=canvasFixture();
    const storage=new MemoryStorage(),translations=[],stack=[];
    storage.setItem("projeto-r-js-preferences-v1",JSON.stringify(preferences));
    let world,atHud,translationX=0;
    context.save=()=>stack.push(translationX);
    context.restore=()=>{translationX=stack.pop();};
    context.setTransform=()=>{translationX=0;};
    context.translate=(x,y)=>{translations.push([x,y]);translationX+=x;};
    const game=createGameRuntime(canvas,{title:false,storage,slot:"laboratorio",
      drawWorld:(_ctx,_view,frame)=>{world={moves:[...translations],atmosphere:frame.atmosphere};},
      drawHud:()=>{atHud=translationX;}});
    const s=game.controls.session;
    s.lab.visit("crypt");game.advance(0);
    const enemy=createEnemy(["fixture","bandit",s.player.x+18,s.player.y]);
    enemy.windup=logicStep;
    s.enemies=[enemy];
    const hp=s.player.hp;
    translations.length=0;game.advance(logicStep);
    assert.ok(s.player.hp<hp);
    const damage=s.player.hp;
    const result={...world,atHud,damage};
    s.enemies=[];
    for(let i=0;i<9;i++) game.advance(logicStep);
    translations.length=0;game.advance(0);
    assert.equal(world.moves.length,1);
    game.dispose();
    return result;
  };
  const off=hit({atmosphere:false,shake:0}),on=hit({atmosphere:true,shake:1});
  assert.equal(off.atmosphere,false);
  assert.equal(on.atmosphere,true);
  assert.equal(off.moves.length,1);
  // The shake follows the blow: the bandit stands to the right, so the view jolts left.
  assert.equal(on.moves[0][1],0);
  assert.ok(on.moves[0][0]<=-2 && on.moves[0][0]>=-3,String(on.moves[0]));
  assert.equal(on.moves.length,2);
  assert.equal(on.atHud,0);
  assert.equal(off.damage,on.damage);
});

function fire(target,type,properties={}) {
  const event=Object.assign(new Event(type,{cancelable:true}),properties);
  target.dispatchEvent(event);
  return event;
}

test("a carta nova abre pelo HUD, fica no Diário e conserva a leitura ao carregar",()=>{
  const {canvas,labels}=canvasFixture(),storage=new MemoryStorage();
  const game=createGameRuntime(canvas,{title:false,storage,inputTarget:new EventTarget(),drawHud:drawMapHud});
  const controls=game.controls,s=controls.session;
  assert.equal(controls.worldView().letter,null);
  Object.assign(s.campaign.quests,{road:"done",forge:"done",herbs:"done",guardian:"done"});
  s.campaign.flags.guardian=true;
  game.advance(0);
  const label=labels.find(row=>row.label.includes("Carta de Beatrice"));
  assert.ok(label);
  fire(canvas,"pointerdown",{button:0,clientX:12+label.x/2,clientY:34+(label.y-3)/2});
  assert.equal(controls.view().page,"letter");
  assert.match(controls.view().text,/Brunna recebeu o convite selado/);
  assert.equal(s.player.swing,null);
  assert.equal(s.campaign.quests.invitation,undefined);
  s.save();
  s.campaign.flags.castleLetterRead=false;
  assert.ok(s.load());
  assert.equal(controls.worldView().letter,null);
  const key=code=>{controls.key(code,true);controls.key(code,false);};
  key("Escape");key("Escape");game.advance(0);
  key("Tab");key("Enter");
  assert.equal(controls.view().page,"journal");
  assert.deepEqual(controls.view().letters.map(l=>[l.id,l.unread]),[["castle",false]]);
  Object.assign(s.campaign.quests,{invitation:"done",audience:"done"});
  assert.equal(controls.worldView().letter.from,"Nicasia Morigan");
  game.advance(0);
  const archive=labels.findLast(row=>row.label==="Carta de Nicasia Morigan");
  assert.ok(archive);
  fire(canvas,"pointerdown",{button:0,clientX:12+archive.x/2,clientY:34+(archive.y-3)/2});
  assert.match(controls.view().text,/Venha ao Arquivo/);
  key("Escape");
  assert.equal(controls.view().page,"journal");
  assert.equal(controls.worldView().letter,null);
  game.dispose();
});

test("cadências de 144 Hz e 60 Hz percorrem a mesma distância, mesmo após uma entrada entre quadros",()=>{
  const play=rate=>{
    const game=createGameControls();
    game.key("KeyD",true);
    game.key("Space",true);
    const start=game.session.player.x;
    const first=game.advance(1/rate);
    if (rate>60) {
      assert.equal(first.steps,0);
      assert.equal(game.session.player.x,start);
    }
    for (let frame=1;frame<rate;frame++) game.advance(1/rate);
    return [game.session.player.x,game.session.player.stamina,game.session.seconds];
  };
  assert.deepEqual(play(144),play(60));
  const clock=new FrameClock();
  const ticks=[];
  assert.equal(clock.advance(logicStep/2,dt=>ticks.push(dt)).steps,0);
  const afterWait=clock.advance(5,dt=>ticks.push(dt));
  assert.deepEqual(ticks,Array(6).fill(logicStep));
  assert.equal(afterWait.dropped,4.9);
  assert.ok(Math.abs(afterWait.alpha-.5)<1e-9);
  assert.equal(clock.advance(logicStep/2,()=>{}).steps,1);
});

test("pausar e retomar o motor cancela quadros antigos e perder o foco limpa entradas",()=>{
  const {canvas}=canvasFixture(),target=new EventTarget();
  const requests=new Map(),canceled=[];
  let id=0,seconds=0;
  const scheduler={
    now:()=>10,
    request(cb){requests.set(++id,cb);return id;},
    cancel(frame){canceled.push(frame);}
  };
  const engine=new Engine(canvas,{scheduler});
  engine.onUpdate=dt=>seconds+=dt;
  assert.equal(engine.start(),true);
  assert.equal(engine.start(),false);
  engine.stop();
  assert.deepEqual(canceled,[1]);
  engine.start();
  requests.get(1)(28);
  assert.equal(seconds,0);
  requests.get(2)(28);
  assert.equal(seconds,logicStep);
  engine.dispose();
  assert.deepEqual(canceled,[1,3]);
  assert.equal(engine.start(),false);
});

test("a entrada do motor liga título, introdução, menus, movimento, clique dimensionado e pausa",()=>{
  const {canvas,labels}=canvasFixture(),target=new EventTarget();
  const buttons=Array.from({length:16},()=>({pressed:false}));
  let world;
  const runtime=createGameRuntime(canvas,{inputTarget:target,getGamepad:()=>({buttons,axes:[0,0]}),
    drawWorld(_context,view){world=view;}});
  const game=runtime.controls;
  const draw=()=>{labels.length=0;runtime.advance(0);};
  const click=label=>{
    const item=labels.find(item=>item.label===label);
    assert.ok(item,label);
    const properties={button:0,clientX:12+(item.x+2)/2,clientY:34+(item.y-7)/2};
    fire(canvas,"pointerdown",properties);
    fire(target,"pointerup",properties);
  };
  const button=(id,pressed)=>{buttons[id].pressed=pressed;runtime.advance(logicStep);};
  draw();
  button(0,true);
  assert.equal(game.view().page,"slots");
  button(0,false);
  draw();
  click("Começar jornada");
  assert.equal(game.view().page,"intro");
  draw();
  button(0,true);
  assert.equal(game.view().page,null);
  button(0,true);
  assert.equal(game.session.player.dodge,0);
  button(0,false);
  const start=game.session.player.x;
  fire(target,"keydown",{code:"KeyD"});
  runtime.advance(logicStep);
  assert.ok(game.session.player.x>start);
  assert.equal(world.player.x,game.session.player.x);
  world.player.x=-999;
  assert.ok(game.session.player.x>start);
  assert.equal("inventory" in world,false);
  fire(target,"blur");
  const pausedX=game.session.player.x;
  runtime.advance(logicStep);
  assert.equal(game.session.player.x,pausedX);
  fire(target,"focus");
  const right={button:2,clientX:12+300,clientY:34+135};
  fire(canvas,"pointerdown",right);
  runtime.advance(logicStep);
  assert.ok(game.session.player.guard>0);
  fire(target,"pointerup",right);
  runtime.advance(logicStep);
  assert.equal(game.session.player.guard,0);
  const left={button:0,clientX:12+300,clientY:34+135};
  fire(canvas,"pointerdown",left);
  fire(target,"pointerup",left);
  runtime.advance(logicStep);
  assert.ok(world.player.attack.aim.x>0);
  fire(target,"keydown",{code:"Escape"});
  draw();
  click("Salvar e carregar");
  assert.equal(game.view().page,"slots");
  runtime.dispose();
  fire(target,"keydown",{code:"KeyI"});
  assert.equal(game.view().page,"slots");
  assert.equal(runtime.advance(logicStep),null);
});

test("a grade espacial conserva as colisões exatas, incluindo células negativas e obstáculos grandes",()=>{
  const collision=new CollisionWorld();
  collision.bounds={x:-2048,y:-2048,w:4096,h:4096};
  let seed=1161;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for (let i=0;i<90;i++) {
    const x=rand()*680-340,y=rand()*680-340;
    if (i%2) collision.addRect(x,y,5+rand()*95,5+rand()*95);
    else collision.addCircle(x,y,3+rand()*40);
  }
  collision.addRect(-1800,350,3600,310);
  for (let i=0;i<2000;i++) {
    const x=rand()*1150-575,y=rand()*1150-575,r=i%11===0?270:rand()*36;
    const expected=collision.rects.some(shape=>circleHitsRect(x,y,r,shape)) ||
      collision.circles.some(shape=>circleHitsCircle(x,y,r,shape));
    assert.equal(collision.blocked(x,y,r),expected);
  }
  assert.equal(collision.blocked(-2046,-5,4),true);
  assert.equal(collision.blocked(1600,0,4),false);
  collision.addCircle(1600,0,10);
  assert.equal(collision.blocked(1600,0,4),true);
});

test("rotas em cache reagem imediatamente a um obstáculo novo",()=>{
  const collision=new CollisionWorld();
  collision.bounds={x:0,y:0,w:120,h:120};
  const from={x:15,y:36},to={x:105,y:36};
  collision.addRect(56,0,8,70);
  const first=route(collision,from,to,4);
  assert.ok(first.length>2 && first.some(p=>p.y>74));
  assert.deepEqual(route(collision,from,to,4),first);
  first[0].y=-10;
  assert.ok(route(collision,from,to,4)[0].y>0);
  collision.addRect(56,70,8,50);
  assert.deepEqual(route(collision,from,to,4),[]);
});

test("abrir e fechar um menu entre quadros não dispara golpes ou esquivas de dentro do menu",()=>{
  const {canvas,labels}=canvasFixture(),target=new EventTarget();
  const runtime=createGameRuntime(canvas,{inputTarget:target,title:false});
  const game=runtime.controls;
  fire(target,"keydown",{code:"Escape"});
  fire(target,"keyup",{code:"Escape"});
  runtime.advance(0);
  fire(target,"keydown",{code:"Space"});
  fire(target,"keyup",{code:"Space"});
  const resume=labels.find(x=>x.label==="Continuar");
  fire(canvas,"pointerdown",{button:0,clientX:12+(resume.x+2)/2,clientY:34+(resume.y-7)/2});
  assert.equal(game.view().page,null);
  runtime.advance(logicStep);
  assert.equal(game.session.player.dodge,0);
  assert.equal(game.session.player.swing,null);
  runtime.dispose();
});

test("perder o foco congela o jogo e exige soltar o controle antes de retomar ações",()=>{
  const {canvas}=canvasFixture(),target=new EventTarget();
  const pad={axes:[1,0],buttons:Array.from({length:16},()=>({pressed:false}))};
  const runtime=createGameRuntime(canvas,{inputTarget:target,title:false,getGamepad:()=>pad});
  const game=runtime.controls;
  runtime.advance(logicStep);
  const time=game.session.seconds,x=game.session.player.x;
  fire(target,"blur");
  pad.buttons[0].pressed=true;
  runtime.advance(.5);
  assert.equal(game.session.seconds,time);
  fire(target,"focus");
  runtime.advance(logicStep);
  assert.equal(game.session.player.x,x);
  assert.equal(game.session.player.dodge,0);
  pad.axes=[0,0];
  pad.buttons[0].pressed=false;
  runtime.advance(logicStep);
  pad.buttons[0].pressed=true;
  runtime.advance(logicStep);
  assert.ok(game.session.player.dodge>0);
  runtime.dispose();
});

test("o foco retoma só a faixa atual e descartar o runtime cancela a preparação de áudio",async()=>{
  const {canvas}=canvasFixture(),target=new EventTarget(),voices=[];
  const createVoice=path=>{
    const voice={path,currentTime:0,paused:true,plays:0,volume:1,
      play(){this.plays++;this.paused=false;},
      pause(){this.paused=true;}};
    voices.push(voice);
    return voice;
  };
  const runtime=createGameRuntime(canvas,{inputTarget:target,title:false,slot:"laboratorio",createVoice});
  runtime.advance(logicStep);
  const village=voices.find(v=>v.path.endsWith("/village.ogg"));
  village.currentTime=17;
  runtime.controls.session.lab.visit("crypt");
  runtime.advance(logicStep);
  const crypt=voices.find(v=>v.path.endsWith("/crypt.ogg"));
  crypt.currentTime=12;
  fire(target,"blur");
  assert.ok(voices.every(v=>v.paused));
  fire(target,"focus");
  runtime.advance(logicStep);
  assert.equal(crypt.currentTime,12);
  assert.equal(crypt.plays,2);
  assert.equal(village.currentTime,17);
  assert.equal(village.plays,1);
  runtime.dispose();
  const count=voices.length;
  await Promise.resolve();
  assert.equal(voices.length,count);
  assert.ok(voices.every(v=>v.paused));
});

test("retornar após uma janela em segundo plano só simula o tempo do próximo quadro",()=>{
  const {canvas}=canvasFixture(),target=new EventTarget();
  let now=0,frame;
  const scheduler={now:()=>now,request(fn){frame=fn;return 1;},cancel(){}};
  const runtime=createGameRuntime(canvas,{inputTarget:target,title:false,scheduler});
  const initial=runtime.controls.session.seconds;
  runtime.start();
  fire(target,"blur");
  now=120000;
  fire(target,"focus");
  now+=17;
  frame(now);
  assert.ok(Math.abs(runtime.controls.session.seconds-initial-logicStep)<1e-8);
  runtime.dispose();
});

test("um erro de desenho fecha o ciclo, preserva o Canvas e permite reiniciar",()=>{
  const {canvas}=canvasFixture(),ctx=canvas.getContext("2d");
  let callback,depth=0;
  ctx.save=()=>depth++;
  ctx.restore=()=>depth--;
  const engine=new Engine(canvas,{scheduler:{now:()=>0,request(fn){callback=fn;return 1;},cancel(){}}});
  engine.onDraw=()=>{throw Error("Falha de desenho");};
  engine.start();
  assert.throws(()=>callback(17),/Falha de desenho/);
  assert.equal(engine.running,false);
  assert.equal(depth,0);
  engine.onDraw=null;
  assert.equal(engine.start(),true);
  callback(17);
  engine.dispose();
  assert.equal(engine.start(),false);
});

test("a trilha inicial espera nova interação se o host bloquear reprodução automática",()=>{
  let gesture=false;
  const voices=[];
  const game=createGameControls({title:true,createVoice:path=>{
    const voice={path,paused:true,attempts:0,
      play(){
        this.attempts++;
        if (gesture) this.paused=false;
        else return Promise.reject(new Error("Interação necessária"));
      },
      pause(){this.paused=true;}
    };
    voices.push(voice);
    return voice;
  }});
  for (let frame=0;frame<60;frame++) game.advance(logicStep);
  assert.match(voices[0].path,/title\.ogg$/);
  assert.equal(voices[0].attempts,1);
  gesture=true;
  game.key("Enter",true);
  assert.equal(voices[0].attempts,2);
  assert.equal(voices[0].paused,false);
  game.stopAudio();
  assert.equal(voices[0].paused,true);
});

test("o cache de superfícies pinta uma vez, reaproveita pela chave e descarta a menos usada",()=>{
  const created=[];
  const surfaceContext=()=>({scale(){},fillRect(){}});
  const cache=new SurfaceCache((w,h)=>{const surface={w,h,ctx:surfaceContext(),getContext(){return this.ctx;}};created.push(surface);return surface;},{limit:2});
  const drawn=[];
  const ctx={drawImage:(...args)=>drawn.push(args)};
  let paints=0;
  const paint=g=>{paints++;g.fillRect(0,0,10,10);};
  cache.draw(ctx,"a",5,6,10,4,paint,1.5);
  cache.draw(ctx,"a",7,8,10,4,paint,1.5);
  assert.equal(paints,1);
  assert.deepEqual([created[0].w,created[0].h],[15,6]);
  assert.deepEqual(drawn.map(args=>args.slice(1)),[[5,6,10,4],[7,8,10,4]]);
  cache.draw(ctx,"a",0,0,10,4,paint,3);
  assert.equal(paints,2,"outra densidade de pixels pinta de novo, nítida");
  cache.draw(ctx,"b",0,0,10,4,paint,1.5);
  assert.equal(cache.size,2);
  cache.draw(ctx,"a",0,0,10,4,paint,3);
  assert.equal(paints,3,"a entrada mais antiga foi descartada");

  const direct=new SurfaceCache(null);
  const calls=[];
  const target={save:()=>calls.push("save"),restore:()=>calls.push("restore"),translate:(x,y)=>calls.push(["translate",x,y])};
  assert.equal(direct.draw(target,"c",3,4,10,10,()=>calls.push("paint")),false);
  assert.deepEqual(calls,["save",["translate",3,4],"paint","restore"]);
});

test("a quebra de texto do HUD mede cada texto uma vez por fonte e largura",()=>{
  let measured=0;
  const ctx={font:"13px test",measureText(text){measured++;return {width:text.length*6};}};
  const lines=wrapText(ctx,"Fale com Konrad perto do portão leste da vila",60);
  assert.deepEqual([...lines],["Fale com","Konrad","perto do","portão","leste da","vila"]);
  const first=measured;
  assert.equal(wrapText(ctx,"Fale com Konrad perto do portão leste da vila",60),lines);
  assert.equal(measured,first);
  ctx.font="14px test";
  wrapText(ctx,"Fale com Konrad perto do portão leste da vila",60);
  assert.ok(measured>first);
  assert.deepEqual([...wrapText(ctx,"  ",60)],[]);
});

test("as medidas do quadro acompanham FPS, lógica e desenho",()=>{
  const stats=new FrameStats();
  for (let i=0;i<40;i++) stats.record(1/60,1,2,1);
  assert.equal(stats.fps,60);
  assert.equal(stats.frameMs,3);
  stats.record(1/60,1,40,2);
  assert.ok(stats.drawMs>2 && stats.drawMs<10);
  assert.equal(stats.steps,2);
});

test("F1 liga o painel de depuração sem chegar aos controles do jogo",()=>{
  const {canvas,labels}=canvasFixture(),target=new EventTarget();
  const game=createGameRuntime(canvas,{title:false,inputTarget:target,slot:"laboratorio",storage:new MemoryStorage()});
  fire(target,"focus");
  game.advance(0);
  assert.equal(labels.some(({label})=>/FPS/.test(label)),false);
  fire(target,"keydown",{code:"F1"});
  assert.equal(game.debug,true);
  assert.equal(game.controls.panelOpen,false);
  game.advance(logicStep);
  assert.ok(labels.some(({label})=>/FPS/.test(label)));
  assert.ok(labels.some(({label})=>/obstáculos/.test(label)));
  fire(target,"keydown",{code:"F1"});
  assert.equal(game.debug,false);
  game.dispose();
});

test("portões e marcas da cripta passam pelo cache e repintam quando o portão abre",async ()=>{
  const {drawCryptGate,drawCryptFloorMarks}=await import("../game/crypt-art.js");
  const keys=[];
  const surfaces={draw:(ctx,key)=>{keys.push(key);return true;}};
  const ctx={};
  drawCryptGate(ctx,[-49,-326,98,29],false,2,{surfaces,scale:3});
  drawCryptGate(ctx,[-49,-326,98,29],true,2,{surfaces,scale:3});
  drawCryptFloorMarks(ctx,{surfaces,scale:3},[0,-440],0,1);
  assert.equal(new Set(keys).size,3,"aberto e fechado são pinturas diferentes");
  const calls=[];
  const direct=new Proxy({},{get:(_,name)=>(...args)=>calls.push(name),set:()=>true});
  drawCryptGate(direct,[0,0,40,10],false,0);
  assert.ok(calls.includes("fillRect"),"sem cache, desenha direto");
});

test("o cache limita bytes físicos, distingue dimensões e preserva as entradas menores",()=>{
  let paints=0;
  const ctx={drawImage(){},scale(){},save(){},restore(){},translate(){}};
  const cache=new SurfaceCache(()=>({getContext:()=>ctx}),{maxBytes:100});
  const draw=(key,w,h,scale=1)=>cache.draw(ctx,key,0,0,w,h,()=>paints++,scale);
  draw("bloco",3,3);
  draw("bloco",4,4);
  assert.equal(cache.bytes,100);
  draw("bloco",3,3);
  assert.equal(paints,2);
  draw("faísca",1,2,2);
  assert.equal(cache.bytes,68);
  assert.equal(draw("grande",6,6),false);
  draw("bloco",3,3);
  assert.equal(paints,4);
  assert.equal(cache.size,2);
  cache.clear();
  assert.equal(cache.bytes,0);
  assert.throws(()=>new SurfaceCache(null,{maxBytes:-1}),RangeError);
});

test("o mundo em pixels só repinta quando muda, preservando a simulação e os pedidos manuais",()=>{
  for (const hz of [60,120,144]) {
    const {canvas}=canvasFixture(),target=new EventTarget();
    let now=0,frame,draws=0;
    const scheduler={now:()=>now,request(fn){frame=fn;return 1;},cancel(){}};
    const game=createGameRuntime(canvas,{inputTarget:target,title:false,pixelWorld:true,scheduler,
      drawWorld(){draws++;}});
    try {
      const start=game.controls.session.seconds;
      game.start();
      for(let i=1;i<=hz;i++) frame(now=i*1000/hz);
      assert.ok(Math.abs(game.controls.session.seconds-start-1)<1e-6);
      assert.equal(draws,hz===60?60:61);
      assert.ok(Math.abs(game.engine.fps-60)<=2);
      fire(target,"blur");
      frame(now+=20);
      const paused=draws;
      for(let i=0;i<hz;i++) frame(now+=1000/hz);
      assert.equal(draws,paused);
      fire(target,"focus");
      frame(now+=1);
      game.advance(0);
      game.setPixelRatio(1.5);
      frame(now+=1);
      assert.equal(draws,paused+3);
    } finally {game.dispose();}
  }
});
