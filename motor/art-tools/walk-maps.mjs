import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { createMapRuntime } from "../game/runtime.js";
import { cityAt, districts, villageAt } from "../game/data/districts.js";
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
const routes={
  village:[
    ["estrada sul e borda da praça",[[716,866],[719,763],[728,618],[701,543],[725,520]]],
    ["entrada e fundo da forja",[[621,551],[621,493],[602,484],[569,477],[552,451],[565,465]]],
    ["entrada e mesas da estalagem",[[302,562],[301,543],[289,526],[259,516],[245,518]]],
    ["margem e travessia da ponte",[[356,300],[442,274],[563,280],[650,219],[731,210],[753,190],[855,190]]],
    ["corredor longo da fazenda",[[1304,580],[1304,603],[1303,631],[1304,644],[1327,686],[1349,742],[1359,772],[1359,786]]],
    ["corredor transversal da fazenda",[[1206,679],[1340,679],[1469,679]]],
    ["quintal e porta da fazenda",[[1048,788],[1048,775],[1049,748],[1014,749]]],
    ["clareira, acampamento e ruína",[[1124,565],[1224,539],[1460,554],[1516,491],[1493,468],[1453,457],[1210,352],[1370,222],[1471,195]]],
    ["estrada real e corredor entre as casas",[[952,554],[629,554],[372,566],[356,371],[343,315],[71,572]]]
  ],
  city:[
    ["avenida, fonte do adro e escadaria",[[837,866],[837,781],[837,651],[837,522],[840,296],[845,223],[845,176]]],
    ["pátio e fachada da Guilda",[[739,530],[575,525],[491,471],[492,440],[379,461],[364,480]]],
    ["entrada e corredores do mercado oeste",[[743,550],[728,622],[714,639],[708,653],[708,661],[706,663]]],
    ["frestas entre as bancas do mercado",[[721,653],[704,665],[693,675],[671,675],[612,676],
      [541,675],[421,675],[420,638],[421,675],[548,714]]],
    ["rua residencial a oeste",[[205,535],[189,507],[185,480],[187,437],[190,397],[196,347],[198,322],[295,275]]],
    ["oficinas e canteiros da rua leste",[[934,529],[1002,523],[1182,519],[1279,530],[1460,520],[1510,535]]],
    ["armazém, cargas e volta na praça",[[1301,539],[1334,606],[1310,643],[1276,716],[1150,714],[1138,674],[1139,648]]],
    ["caminho junto às muralhas",[[1397,523],[1537,533],[1555,570],[1557,613],[1566,628],[1522,653],[1525,685]]]
  ]
};
const pressure={
  village:[
    ["poste e cerca da fazenda",[1304,585],[1283,600]],
    ["canteiro de trigo",[1449,679],[1449,715]],
    ["toras da forja",[616,519],[577,516]],
    ["lateral da barraca",[1453,459],[1453,430]],
    ["copa na curva da ruína",[1210,352],[1247,347]],
    ["paredão do portal",[1471,192],[1526,166]],
    ["base da pedra marcada",[356,300],[328,286]],
    ["beira da água",[441,269],[441,237]]
  ],
  city:[
    ["canteiro da avenida",[839,360],[778,360]],
    ["fachada da Guilda",[379,464],[378,424]],
    ["copa junto ao mercado",[710,647],[733,688]],
    ["telhado do armazém",[1161,517],[1161,562]],
    ["saída da travessa junto à muralha",[1558,619],[1564,674]],
    ["copas na rua lateral",[1525,685],[1561,671]]
  ]
};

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
        if (dx && dy && cell[to]!==2 && clearSegment(collision,a,b,body.r)) {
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
    s.lab.visit(zone);
    const report=mapMoves(s.collision,s.player);
    const trail=[],checks=[],barriers=[];
    let frames=0;
    const tick=(dx,dy)=>{
      const axis=Math.max(Math.abs(dx),Math.abs(dy))||1;
      game.controls.gamepad({axes:[dx/axis,dy/axis]});
      game.controls.tick(dt);
      frames++;
      assert.equal(s.collision.blocked(s.player.x,s.player.y,s.player.r),false);
      if (s.pendingTravel) {
        game.controls.key("Escape",true);
        game.controls.key("Escape",false);
      }
    };
    function walkTo(dest,track) {
      const path=clearSegment(s.collision,s.player,dest,s.player.r)
        ?[dest]:route(s.collision,s.player,dest,s.player.r);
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
      contacts:report.contacts,dashProbes:report.dashProbes,cornerStops:report.cornerStops,checks,barriers};
    await writeFile(new URL(zone+".json",output),JSON.stringify(summary,null,2));
    console.log(JSON.stringify(summary));
    game.dispose();
  }
  if(failed) process.exitCode=1;
} finally {window?.destroy();}
