import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { createMapRuntime } from "../game/runtime.js";
import { cityAt, districtScale, districts, villageAt } from "../game/data/districts.js";
import { clearSegment, route } from "../game/routes.js";

const output=new URL("../../local-artifacts/collision-walk/",import.meta.url);
await mkdir(output,{recursive:true});
const windowPath=process.argv[2];
const sdl=windowPath?(await import(pathToFileURL(windowPath).href)).default:null;
const window=sdl?.video.createWindow({title:"Projeto R · Verificação de caminhada",width:960,height:540,visible:false});
const dt=1/60;
const dirs=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]];
const points=([x,y])=>({x,y});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// Percursos e contatos em pixels das pinturas (1672 × 941), sobre a malha
// traçada em docs/arte/novos-mapas/colisao.
const routes={
  village:[
    ["estrada sul e borda da praça",[[712,860],[719,763],[728,618],[701,560],[725,540]]],
    ["pátio da forja diante da bigorna",[[520,570],[500,530],[493,521]]],
    ["pátio da estalagem pelo portão",[[300,582],[313,576],[313,545],[250,530],[150,484],[260,486]]],
    ["viela da estalagem até a margem",[[378,548],[378,450],[352,395],[345,320],[353,298]]],
    ["margem, ancoradouro e ponte",[[353,298],[450,280],[522,262],[522,215],[600,208],[700,200],[731,210],[760,180],[844,179],[868,190]]],
    ["margem oeste do riacho",[[731,210],[748,186],[742,160],[736,140],[728,122],[720,106],[712,94],[680,70],[650,50],[680,70],[712,94],[720,106],[728,122],[736,140],[742,160],[748,186],[731,210]]],
    ["caminho atrás das bancas do mercado",[[795,395],[900,372],[985,345],[1003,280]]],
    ["faixa a leste do trigal",[[1440,797],[1548,770],[1566,730],[1514,612]]],
    ["campo florido ao norte da ponte",[[868,190],[862,150],[840,120],[812,104],[860,110],[900,140]]],
    ["corredores da lavoura",[[1266,580],[1266,595],[1289,640],[1301,686],[1327,728],[1355,786]]],
    ["corredor transversal da lavoura",[[1301,686],[1180,686],[1450,686]]],
    ["quintal da fazenda e faixa sul",[[1355,790],[1200,790],[1080,784],[1050,768],[1030,750],[1080,784],[800,797],[712,797]]],
    ["quintal de terra da fazenda",[[1050,768],[1030,745],[1000,728],[930,728]]],
    ["acampamento",[[1480,540],[1490,472],[1506,440],[1545,412]]],
    ["clareira, ruína e portal",[[1224,543],[1230,451],[1200,363],[1219,281],[1271,243],[1370,248],[1430,222],[1471,190],[1471,165]]],
    ["estrada real",[[952,554],[629,554],[372,566],[73,572]]]
  ],
  city:[
    ["avenida, adro e escadaria",[[837,866],[837,781],[837,651],[837,522],[840,296],[845,223],[845,176]]],
    ["pátio e fonte da Guilda",[[740,535],[575,525],[491,471],[488,447]]],
    ["praça da esquina do mercado",[[752,600],[725,664],[686,678],[690,665]]],
    ["rua leste até o pátio de cargas",[[900,500],[1228,500],[1228,545],[1205,615],[1130,660],[1100,682]]],
    ["travessa leste do guindaste",[[1130,660],[1305,640],[1342,560],[1342,515],[1500,502]]],
    ["rua oeste",[[740,535],[306,526],[160,520]]],
    ["rua diagonal do bairro nordeste",[[1548,520],[1540,490],[1478,380],[1440,308],[1405,215]]],
    ["escadaria do bairro noroeste",[[170,505],[192,440],[222,345],[268,300],[300,205]]],
    ["rua leste até a torre",[[1570,622],[1580,780]]]
  ]
};
const pressure={
  village:[
    ["canteiro de trigo",[1400,686],[1400,650]],
    ["muro baixo do pátio",[250,575],[250,540]],
    ["mesa leste do pátio",[313,548],[313,500]],
    ["bigorna",[493,521],[522,495]],
    ["toras da forja",[535,565],[570,525]],
    ["poço",[720,540],[720,480]],
    ["guarda-corpo da ponte",[800,179],[800,210]],
    ["água do lago",[441,282],[441,237]],
    ["barraca do acampamento",[1478,500],[1440,430]],
    ["fogueira",[1506,440],[1540,442]],
    ["base da pedra marcada",[356,300],[328,286]]
  ],
  city:[
    ["canteiro da avenida",[839,360],[778,360]],
    ["bancas do mercado",[686,678],[640,690]],
    ["casa da esquina do mercado",[725,664],[725,620]],
    ["muralha ao lado do portão",[837,860],[760,860]],
    ["armazém do pátio de cargas",[1130,660],[1100,600]]
  ]
};

// clearSegment samples every 2 px; a diagonal that grazes a 1 px corner can
// fall between two samples. The corner audit samples every half pixel.
function clearFine(collision,a,b,r) {
  const steps=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)*2);
  for (let i=1;i<=steps;i++) if (collision.blocked(a.x+(b.x-a.x)*i/steps,a.y+(b.y-a.y)*i/steps,r)) return false;
  return true;
}

function mapMoves(collision,player) {
  const spacing=4;
  const {x,y,w,h}=collision.bounds;
  const cols=Math.floor(w/spacing)+1,rows=Math.floor(h/spacing)+1;
  const cell=new Uint8Array(cols*rows);
  const at=id=>({x:x+id%cols*spacing,y:y+Math.floor(id/cols)*spacing,r:player.r});
  for (let id=0;id<cell.length;id++) {
    const body=at(id);
    if (collision.blocked(body.x,body.y,body.r)) cell[id]=2;
  }
  const start=Math.round((player.x-x)/spacing)+Math.round((player.y-y)/spacing)*cols;
  assert.equal(cell[start],0,"Chegada deve ter espaço ao redor.");
  const queue=[start];
  cell[start]=1;
  let moves=0,contacts=0,dashProbes=0,cornerStops=0;
  const corners=[];
  for(let index=0;index<queue.length;index++){
    const from=queue[index],row=Math.floor(from/cols),col=from%cols;
    for (const [dx,dy] of dirs) {
      const xx=col+dx,yy=row+dy;
      if (xx<0 || yy<0 || xx>=cols || yy>=rows) continue;
      const to=yy*cols+xx;
      const a=at(from),b=at(to),body={...a};
      collision.move(body,dx*spacing/2,dy*spacing/2);
      collision.move(body,dx*spacing/2,dy*spacing/2);
      moves++;
      if (cell[to]===2) {
        contacts++;
        const dash={...a},length=Math.hypot(dx,dy);
        collision.move(dash,dx/length*(385*dt),dy/length*(385*dt));
        dashProbes++;
        assert.equal(collision.blocked(dash.x,dash.y,dash.r),false,"O dash invadiu um obstáculo.");
      }
      assert.equal(collision.blocked(body.x,body.y,body.r),false,"O corpo invadiu um obstáculo.");
      if (distance(body,b)>1e-6) {
        if (dx && dy && cell[to]!==2 && clearFine(collision,a,b,body.r)) {
          cornerStops++;
          if(corners.length<1200) corners.push(a);
        }
        continue;
      }
      if(cell[to]===0){cell[to]=1;queue.push(to);}
    }
  }
  return {spacing,cell,cols,rows,x,y,seen:queue.length,moves,contacts,dashProbes,cornerStops,corners};
}

function annotate(surface,report,session,width,height,trail) {
  const ctx=surface.getContext("2d");
  ctx.save();
  ctx.translate(width/2,height/2);
  ctx.fillStyle="rgba(247,177,50,.40)";
  for (let id=0;id<report.cell.length;id++) {
    if (report.cell[id]!==0) continue;
    const x=report.x+id%report.cols*report.spacing,y=report.y+Math.floor(id/report.cols)*report.spacing;
    if (!session.collision.blocked(x,y,session.player.r)) ctx.fillRect(x,y,report.spacing,report.spacing);
  }
  ctx.fillStyle="#f17274";
  for (const p of report.corners) ctx.fillRect(p.x-1,p.y-1,2,2);
  for (const line of trail) {
    if (!line.length) continue;
    ctx.beginPath();ctx.moveTo(line[0].x,line[0].y);
    for (const p of line.slice(1)) ctx.lineTo(p.x,p.y);
    ctx.strokeStyle="rgba(107,241,215,.75)";ctx.lineWidth=1.6;ctx.stroke();
  }
  ctx.restore();
}

try {
  let failed=false;
  for (const [zone,entries] of Object.entries(routes)) {
    const [width,height]=districts[zone].size;
    const surface=createCanvas(width,height);
    const canvas=new EventTarget();
    canvas.getContext=()=>surface.getContext("2d");
    canvas.getBoundingClientRect=()=>({left:0,top:0,width,height});
    const game=await createMapRuntime(canvas,{width,height,title:false,slot:"laboratorio",
      loadImage:url=>loadImage(fileURLToPath(url))});
    const s=game.controls.session;
    const at=zone==="city"?cityAt:villageAt;
    const scale=districtScale[zone];
    s.lab.visit(zone);
    const report=mapMoves(s.collision,s.player);
    const trail=[],checks=[],barriers=[];
    let frames=0,steer=0;
    const tick=(dx,dy)=>{
      const axis=Math.max(Math.abs(dx),Math.abs(dy))||1;
      let ax=dx/axis,ay=dy/axis;
      // Small angles fall inside the stick dead zone. Alternate full and
      // diagonal input, as a player correcting the course would.
      const minor=Math.abs(ax)<Math.abs(ay)?"x":"y",value=minor==="x"?ax:ay;
      if (value && Math.abs(value)<.21) {
        steer+=Math.abs(value);
        const send=steer>=1?Math.sign(value):0;
        if (send) steer-=1;
        if (minor==="x") ax=send; else ay=send;
      }
      game.controls.gamepad({axes:[ax,ay]});
      game.controls.tick(dt);
      frames++;
      assert.equal(s.collision.blocked(s.player.x,s.player.y,s.player.r),false);
      if (s.pendingTravel) {
        game.controls.key("Escape",true);
        game.controls.key("Escape",false);
      }
    };
    function walkTo(dest,track) {
      let path=clearSegment(s.collision,s.player,dest,s.player.r)
        ?[dest]:route(s.collision,s.player,dest,s.player.r);
      // Passages as narrow as the body (stepping stones) are too tight for the route grid;
      // the player still crosses them by holding the direction, so steer straight there.
      if (!path.length && distance(s.player,dest)<40) path=[dest];
      if (!path.length) return "sem caminho";
      for (const p of path) {
        for (let step=0;step<180 && distance(s.player,p)>1.64;step++) {
          tick(p.x-s.player.x,p.y-s.player.y);
          if (frames%12===0) track.push({x:s.player.x,y:s.player.y});
        }
        if (distance(s.player,p)>1.64) return "travou";
      }
      return null;
    }
    for (const [label,places] of entries) {
      s.lab.setHour(8);
      s.enemies=[];
      const track=[{x:s.player.x,y:s.player.y}];
      const failures=[];
      for (const source of places) {
        const reason=walkTo(points(at(...source)),track);
        if (reason) failures.push({source,reason,near:[Math.round(s.player.x),Math.round(s.player.y)]});
      }
      trail.push(track);
      checks.push({label,passed:places.length-failures.length,failures});
      game.advance(0);
      if (window) window.render(width,height,width*4,"rgba32",surface.data(),{scaling:"nearest"});
    }
    for (const [label,start,obstacle] of pressure[zone]) {
      const track=[{x:s.player.x,y:s.player.y}];
      const from=points(at(...start)),target=points(at(...obstacle));
      const reason=walkTo(from,track);
      if (reason) {barriers.push({label,passed:false,reason});continue;}
      const isSolid=s.collision.blocked(target.x,target.y,1);
      for(let step=0;step<50;step++) tick(target.x-s.player.x,target.y-s.player.y);
      track.push({x:s.player.x,y:s.player.y});
      const stopped=isSolid&&distance(s.player,target)>=s.player.r*.5;
      const retreat=walkTo(from,track);
      trail.push(track);
      barriers.push({label,passed:stopped&&!retreat,stopped,retreat});
    }
    failed||=checks.some(row=>row.failures.length)||barriers.some(row=>!row.passed)||report.cornerStops>0;
    game.advance(0);
    annotate(surface,report,s,width,height,trail);
    await writeFile(new URL(zone+".png",output),surface.encodeSync("png"));
    const summary={zone,nativeWindow:!!window,frames,seen:report.seen,moves:report.moves,
      contacts:report.contacts,dashProbes:report.dashProbes,cornerStops:report.cornerStops,
      cornerPoints:report.corners.slice(0,20).map(p=>[Math.round(p.x/scale+836),Math.round(p.y/scale+470.5)]),checks,barriers};
    await writeFile(new URL(zone+".json",output),JSON.stringify(summary,null,2));
    console.log(JSON.stringify(summary));
    game.dispose();
  }
  if(failed) process.exitCode=1;
} finally {window?.destroy();}
