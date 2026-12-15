import test from "node:test";
import assert from "node:assert/strict";
import { createNodeGame } from "../art-tools/node-host.mjs";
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

test("a câmera amplia cada pixel do mundo sem misturar cores em telas 1x e 2x",async()=>{
  for (const pixelRatio of [1,2]) {
    const {game,surface}=await createNodeGame({pixelRatio});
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
      for(let y=0;y<size;y++) for(let x=0;x<size;x++)
        assert.equal(pixels[y*size+x],pixels[(y-y%step)*size+x-x%step]);
    } finally {game.dispose();}
  }
});
