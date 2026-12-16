import { MemoryStorage } from "../engine/save.js";
import test from "node:test";
import assert from "node:assert/strict";
import { createNodeGame } from "../art-tools/node-host.mjs";
import { createCanvas } from "@napi-rs/canvas";
import { heroAnchor } from "../game/map-art.js";
import { castleFurniture } from "../game/data/castle-interiors.js";
import { drawCaseContents } from "../game/interior-detail.js";
import { regions } from "../game/regions.js";

// Draws every region with the real paintings, at day and at night, through the same runtime
// the browser uses. Map and crypt art are otherwise only exercised by the art tools, so a
// drawing error in one region would reach the player before any test noticed it.
const zones=Object.keys(regions);
let host;
test.before(async()=>{host=await createNodeGame({width:640,height:360});});
test.after(()=>host?.game.dispose());

function frameSummary(surface) {
  const {data}=surface.getContext("2d").getImageData(0,0,surface.width,surface.height);
  const colors=new Set();
  let light=0;
  for (let i=0;i<data.length;i+=4*97) {
    colors.add((data[i]>>3)<<10|(data[i+1]>>3)<<5|data[i+2]>>3);
    light+=data[i]+data[i+1]+data[i+2];
  }
  return {colors:colors.size,light:light/(data.length/(4*97))/3};
}

for (const zone of zones) for (const hour of [10,23]) {
  test(`${zone} desenha às ${hour}h com a arte do jogo`,()=>{
    const {game,session,surface}=host;
    if (zone==="crypt") session.beginExpedition();
    session.lab.visit(zone);
    session.lab.setHour(hour);
    // Past the fade from black that opens a new place (runtime arrival).
    for (let i=0;i<30;i++) game.advance(1/60);
    const {colors,light}=frameSummary(surface);
    // A blank or single-colour frame means the painting or the scene failed to draw.
    assert.ok(colors>40,`${zone}: só ${colors} cores`);
    assert.ok(light>8,`${zone}: quadro escuro demais (${light.toFixed(1)})`);
  });
}

test("fachadas acompanham a caminhada sem repintar a cada passo ou alterar a imagem",async()=>{
  let paints=0;
  const {game,session,surface}=await createNodeGame({createSurface:(w,h)=>{
    const layer=createCanvas(w,h);
    if (w>=1100 && h>=600) {
      const ctx=layer.getContext("2d"),draw=ctx.drawImage.bind(ctx);
      ctx.drawImage=(image,...args)=>{
        if (args.length===4 && image.width>=1100 && image.height>=600) paints++;
        return draw(image,...args);
      };
    }
    return layer;
  }});
  const pixels=()=>Buffer.from(surface.getContext("2d").getImageData(0,0,960,540).data);
  try {
    for (const zone of ["village","city"]) {
      session.lab.visit(zone);
      for (let i=0;i<200;i++) game.engine.onUpdate(1/60);
      for (const x of [-300,0,300]) {
        game.engine.camera.follow({x,y:0},0,true);
        game.engine.surfaces.clear();
        paints=0;
        game.advance(0);
        assert.ok(paints>0);
        const first=pixels();
        game.advance(0);
        paints=0;
        game.advance(0);
        assert.equal(paints,0);
        assert.ok(first.equals(pixels()),zone+" em "+x);
        game.engine.camera.follow({x:x+12,y:7},0,true);
        game.advance(0);
        assert.equal(paints,0);
        const moved=pixels();
        assert.ok(!first.equals(moved));
        game.engine.camera.follow({x:x>0?-250:250,y:0},0,true);
        game.advance(0);
        assert.equal(paints,0);
        game.engine.surfaces.clear();
        game.engine.camera.follow({x:x+12,y:7},0,true);
        game.advance(0);
        assert.ok(moved.equals(pixels()),zone+" após retorno");
      }
    }
  } finally {game.dispose();}
});

test("a noite escurece os mapas externos",()=>{
  const {game,session,surface}=host;
  const brightness={};
  for (const hour of [12,0]) {
    session.lab.visit("village");
    session.lab.setHour(hour);
    for (let i=0;i<30;i++) game.advance(1/60);
    brightness[hour]=frameSummary(surface).light;
  }
  assert.ok(brightness[0]<brightness[12]*.85,JSON.stringify(brightness));
});

test("o piso conserva pixels inteiros e o herói tem detalhes mais finos em telas 1x e 2x",async()=>{
  for (const pixelRatio of [1,2]) {
    // Keep moving mist, birds and shadows out of the paving sample.
    const storage=new MemoryStorage();
    storage.setItem("projeto-r-js-preferences-v1",JSON.stringify({atmosphere:false}));
    const {game,surface}=await createNodeGame({pixelRatio,storage});
    try {
      for(let i=0;i<20;i++) game.engine.onUpdate(1/60);
      game.advance(0);
      const camera=game.engine.camera;
      assert.equal(camera.zoom,2);
      const step=2*pixelRatio;
      const size=64*step;
      const {data}=surface.getContext("2d").getImageData(320*pixelRatio,200*pixelRatio,size,size);
      const pixels=new Uint32Array(data.buffer,data.byteOffset,data.byteLength/4);
      assert.ok(new Set(pixels).size>10);
      const side=64*pixelRatio;
      const hero=surface.getContext("2d").getImageData(448*pixelRatio,208*pixelRatio,side,side);
      const body=new Uint32Array(hero.data.buffer);
      let fine=0;
      for(let y=0;y<side;y+=step) for(let x=0;x<side;x+=step)
        if(body[y*side+x]!==body[y*side+x+pixelRatio]) fine++;
      assert.ok(fine>60,"o corpo voltou a usar a grade do piso");
      for(let y=0;y<size;y++) for(let x=0;x<size;x++)
        assert.equal(pixels[y*size+x],pixels[(y-y%step)*size+x-x%step]);
    } finally {game.dispose();}
  }
});

test("cada estante mantém sua própria disposição de livros ao revisitar o arquivo",()=>{
  const shelves=castleFurniture.archives.filter(p=>p.sprite==="archiveCase");
  function render(p) {
    const canvas=createCanvas(p.w,p.w),g=canvas.getContext("2d");
    g.translate(p.w/2-p.x,p.w-p.y);
    drawCaseContents(g,p);
    return canvas.encodeSync("png").toString("base64");
  }
  const order=shelves.map(render);
  assert.equal(new Set(order).size,shelves.length);
  assert.deepEqual(shelves.map(render),order);
});

test("a câmera inclui o Guardião inteiro e deixa o herói acima do cinto",async()=>{
  const {game,session:s}=await createNodeGame();
  try {
    s.beginExpedition();
    s.place("crypt",[0,-1590]);
    game.advance(0);
    const boss=s.enemies.find(e=>e.kind==="guardian");
    const camera=game.engine.camera;
    const screenY=y=>(y+camera.offset().y)*camera.zoom;
    assert.ok(screenY(boss.y-60)>12);
    assert.ok(screenY(s.player.y)<camera.screenH-116);
  } finally {game.dispose();}
});

test("câmera e herói avançam no pixel físico sem passos para trás",async()=>{
  const {game,session:s}=await createNodeGame();
  try {
    const c=game.engine.camera;
    for(const ratio of [1,1.5,2]) {
      game.setPixelRatio(ratio);
      s.lab.visit("village");
      // Primeiro o personagem contorna o caixote da saída da vila.
      game.controls.key("KeyD",true);
      for(let i=0;i<12;i++) game.engine.onUpdate(1/60);
      c.follow(s.player,0,true);
      let last=-Infinity,steps=0;
      for(let i=0;i<65;i++) {
        game.engine.onUpdate(1/60);
        const unit=c.zoom*ratio,offset=c.offset().x;
        const screen=(heroAnchor(s.player,c).x+offset)*unit;
        assert.ok(Math.abs(screen-(s.player.x-c.x+c.viewW/2)*unit)<=.500001);
        assert.ok(Math.abs((offset-c.viewW/2+c.x)*unit)<=.500001);
        assert.ok(screen>=last-1e-6);
        if(screen>last+.1) steps++;
        last=screen;
      }
      assert.ok(steps>4);
      game.controls.key("KeyD",false);
    }
  } finally {game.dispose();}
});

test("sombras e recortes de luz reutilizam as máscaras sem mudar o quadro parado",async()=>{
  let created=0;
  const {game,surface,session:s}=await createNodeGame({createSurface:(w,h)=>{
    created++;
    return createCanvas(w,h);
  }});
  try {
    s.lab.visit("city");
    for(let i=0;i<180;i++)game.engine.onUpdate(1/60);
    for (const hour of [9,18,22]) {
      s.lab.setHour(hour);
      game.advance(0);
      game.advance(0);
      const count=created;
      const read=()=>Buffer.from(surface.getContext("2d").getImageData(0,0,960,540).data);
      const before=read();
      game.advance(0);
      assert.equal(created,count);
      assert.ok(before.equals(read()),"a luz não deve piscar às "+hour+"h");
    }
  } finally {game.dispose();}
});
