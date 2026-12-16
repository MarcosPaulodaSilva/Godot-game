// Escuridão e luz da cripta (0.10.99). Antes cada câmara era iluminada por igual, como um
// pátio ao meio-dia, e o chão repetido ficava à mostra de parede a parede. Agora a câmara fica
// no escuro e só se vê o que alguma luz alcança: a tocha do herói, os braseiros, as velas, as
// portas, as criaturas rúnicas, as esferas e os itens no chão. É um mapa de luz em baixa
// resolução (meia unidade do mundo por pixel) pintado numa tela auxiliar: escuridão por cima
// de tudo, com furos de luz recortados por "destination-out". Referência: a luz por mapa de
// sombras de jogos de masmorra 2D (por exemplo o "light map" do Flare e do Stardew Valley,
// que pintam uma camada escura e apagam círculos onde há luz).
//
// Nada disto entra no save nem na colisão; é só desenho.

// Quanto escuro fica fora da luz em cada estilo de câmara (0 entrada, 1 galerias, 2 nave).
export const cryptDarkness=[.56,.62,.66];
// Raio de cada tipo de luz, em unidades do mundo.
export const cryptLightRadius={hero:128,brazier:132,candles:62,altar:70,gate:100,gateShut:50,rune:58,boss:86,orb:34,pile:26,site:40,sconce:96};

const scratch=new WeakMap();
const lightResolution=.5;

function scratchFor(surfaces,w,h) {
  const create=surfaces?.create;
  if (!create) return null;
  let entry=scratch.get(surfaces);
  if (!entry || entry.w<w || entry.h<h) {
    const width=Math.max(w,entry?.w??0),height=Math.max(h,entry?.h??0);
    const map=create(width,height),stamp=create(64,64);
    if (!map?.getContext || !stamp?.getContext) return null;
    // One soft white disc, stretched to each light's size: full light in the middle,
    // a long falloff to the edge.
    const s=stamp.getContext("2d"),g=s.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,"rgba(255,255,255,1)");
    g.addColorStop(.35,"rgba(255,255,255,.9)");
    g.addColorStop(.7,"rgba(255,255,255,.4)");
    g.addColorStop(1,"rgba(255,255,255,0)");
    s.fillStyle=g;s.fillRect(0,0,64,64);
    const fire=create(128,128),f=fire.getContext("2d");
    const glow=f.createRadialGradient(64,64,0,64,64,64);
    glow.addColorStop(0,"rgba(255,150,60,.16)");
    glow.addColorStop(1,"rgba(255,120,40,0)");
    f.fillStyle=glow;f.fillRect(0,0,128,128);
    entry={w:width,h:height,map,stamp,fire};
    scratch.set(surfaces,entry);
  }
  return entry;
}

/**
 * As luzes da câmara no quadro atual: {x, y, r, warm}. `r` em unidades do mundo; `warm`
 * pede também um halo alaranjado por cima (fogo).
 */
export function cryptLights(view,props,sceneLights=[],{seconds=0,flicker=true}={}) {
  const lights=[];
  const wave=(seed,speed=7.1)=>flicker?1+.06*Math.sin(seconds*speed+seed)+.03*Math.sin(seconds*speed*2.3+seed*1.7):1;
  const p=view.player;
  if (p) lights.push({x:p.x,y:p.y-10,r:cryptLightRadius.hero*wave(.3,5.3),warm:false});
  for (const prop of props) {
    if (prop.sconce) lights.push({x:prop.x,y:prop.y-14,r:cryptLightRadius.sconce*wave(prop.x*.05,8.2),warm:true});
    else if (prop.sprite==="brazier") lights.push({x:prop.x,y:prop.y-14,r:cryptLightRadius.brazier*wave(prop.x*.07),warm:true});
    else if (prop.sprite==="stoneAltar" && !view.progress?.opened?.crypt_altar) lights.push({x:prop.x,y:prop.y-8,r:cryptLightRadius.altar,warm:false});
    else if (prop.sprite==="chest" || prop.sprite==="chestOpen" || prop.sprite==="stone")
      lights.push({x:prop.x,y:prop.y-6,r:cryptLightRadius.site,warm:false});
  }
  for (const l of sceneLights) lights.push({x:l.x,y:l.y,r:cryptLightRadius.candles*wave(l.x*.13+l.y*.07,9.3),warm:true});
  for (const gate of view.progress?.gates??[]) {
    const [x,y,w,h]=gate.span;
    lights.push({x:x+w/2,y:y+h,r:gate.open?cryptLightRadius.gate:cryptLightRadius.gateShut,warm:false});
  }
  for (const e of view.enemies??[]) {
    if (e.fading || e.hp<=0) continue;
    if (e.kind==="rune_wisp" || e.kind==="rune_shard") lights.push({x:e.x,y:e.y-12,r:cryptLightRadius.rune*wave(e.x*.11,4.1),warm:false});
    else if (e.kind==="guardian" || e.kind==="captain" || e.kind==="sentry") lights.push({x:e.x,y:e.y-20,r:cryptLightRadius.boss,warm:false});
  }
  for (const shot of view.projectiles??[]) if (shot.type==="orb") lights.push({x:shot.x,y:shot.y,r:cryptLightRadius.orb,warm:false});
  for (const pile of view.ground??[]) lights.push({x:pile.x,y:pile.y,r:cryptLightRadius.pile,warm:false});
  return lights;
}

/**
 * Pinta a escuridão da câmara por cima da cena já desenhada, em coordenadas do mundo.
 * Sem tela auxiliar (alguns testes no Node), escurece em volta do herói com um só degradê.
 */
export function drawCryptDarkness(ctx,camera,lights,{style=0,surfaces,seconds=0,effects=true}={}) {
  if (!camera) return;
  const shade=cryptDarkness[style]??cryptDarkness[0];
  const left=camera.x-camera.viewW/2-2,top=camera.y-camera.viewH/2-2;
  const viewW=camera.viewW+4,viewH=camera.viewH+4;
  const w=Math.ceil(viewW*lightResolution),h=Math.ceil(viewH*lightResolution);
  const layer=scratchFor(surfaces,w,h);
  if (!layer) {
    const hero=lights[0];
    if (!hero) return;
    const g=ctx.createRadialGradient(hero.x,hero.y,hero.r*.3,hero.x,hero.y,hero.r*1.6);
    g.addColorStop(0,"rgba(7,6,14,0)");
    g.addColorStop(1,`rgba(7,6,14,${shade})`);
    ctx.fillStyle=g;ctx.fillRect(left,top,viewW,viewH);
    return;
  }
  const visible=lights.filter(({x,y,r})=>x+r>=left && x-r<=left+viewW && y+r>=top && y-r<=top+viewH);
  const l=layer.map.getContext("2d");
  l.setTransform(1,0,0,1,0,0);
  l.globalCompositeOperation="source-over";
  l.clearRect(0,0,layer.w,layer.h);
  l.fillStyle=`rgba(7,6,14,${shade})`;
  l.fillRect(0,0,w,h);
  l.globalCompositeOperation="destination-out";
  for (const {x,y,r} of visible) {
    const sx=(x-left)*lightResolution,sy=(y-top)*lightResolution,sr=r*lightResolution;
    // Lights are a little wider than tall: the camera looks down at the floor at an angle.
    l.drawImage(layer.stamp,sx-sr,sy-sr*.82,sr*2,sr*1.64);
  }
  l.globalCompositeOperation="source-over";
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  ctx.drawImage(layer.map,0,0,w,h,left,top,viewW,viewH);
  // Fire tints the floor around it orange; the rest of the light stays the stone's colour.
  ctx.globalCompositeOperation="lighter";
  for (const {x,y,r,warm} of visible) {
    if (warm) ctx.drawImage(layer.fire,x-r*.7,y-r*.7,r*1.4,r*1.4);
  }
  ctx.restore();
  if (effects) drawCryptDust(ctx,left,top,viewW,viewH,visible,seconds);
}

// Poeira suspensa: grãos claros que sobem devagar e só aparecem perto de alguma luz.
function drawCryptDust(ctx,left,top,w,h,lights,seconds) {
  const step=90;
  ctx.save();
  for (let ty=Math.floor(top/step)*step;ty<top+h;ty+=step) {
    for (let tx=Math.floor(left/step)*step;tx<left+w;tx+=step) {
      for (let i=0;i<3;i++) {
        const seed=(tx*.013+ty*.029+i*1.71)%1;
        const x=tx+((i*37.3+tx*.61+Math.sin(seconds*.4+i+ty)*9)%step+step)%step;
        const y=ty+((i*53.9+ty*.37-seconds*(4+i*1.3))%step+step)%step;
        if (x<left-2 || y<top-2 || x>left+w || y>top+h) continue;
        let nearest=.95*.95;
        for (const l of lights) {
          const dx=l.x-x,dy=l.y-y;
          nearest=Math.min(nearest,(dx*dx+dy*dy)/(l.r*l.r));
        }
        if (nearest>=.95*.95) continue;
        const light=1-Math.sqrt(nearest);
        ctx.fillStyle=`rgba(255,236,200,${(.25+.35*Math.abs(Math.sin(seconds*1.3+seed*9)))*light})`;
        ctx.fillRect(Math.round(x),Math.round(y),1.2,1.2);
      }
    }
  }
  ctx.restore();
}
