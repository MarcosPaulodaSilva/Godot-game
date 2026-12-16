// Draw on the original wooden frame. The books stay put when the camera moves.
const bindings=[
  ["#682e23","#a44c32"],["#4a342c","#855136"],["#334136","#556947"],
  ["#293345","#49516a"],["#744122","#b77639"],["#512430","#853942"]
];
function books(g,index) {
  let seed=index+51;
  const pick=n=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)%n;
  for (let row=0;row<4;row++) {
    const bottom=15+row*8;
    g.fillStyle="#301f1d";g.fillRect(5,bottom-6,42,6);
    let x=5;
    const bundle=(row+index)%3===0 ? 7+pick(27) : -1;
    while (x<46) {
      if (x>=bundle && x<bundle+4 && x<=38) {
        for (let j=0;j<3;j++) {
          g.fillStyle="#8b5a32";g.fillRect(x,bottom-j*2-2,8,2);
          g.fillStyle=j===1?"#b9905d":"#d5b37c";g.fillRect(x+1,bottom-j*2-1,6-j%2,1);
        }
        x+=9;
      } else {
        const [edge,cover]=bindings[pick(bindings.length)];
        const w=Math.min(47-x,2+pick(2)),h=4+pick(3);
        g.fillStyle=edge;g.fillRect(x,bottom-h,w,h);
        g.fillStyle=cover;g.fillRect(x,bottom-h+1,w-1,h-1);
        if (pick(3)) {g.fillStyle="#bc8d53";g.fillRect(x,bottom-2,w-1,1);}
        x+=w;
      }
    }
  }
}

export function drawCaseContents(ctx,p,surfaces) {
  const index=(p.y===-117?0:6)+(p.x>0?3:0)+(Math.abs(p.x)-112)/60;
  const paint=g=>books(g,index);
  if (surfaces) surfaces.draw(ctx,"case-books:"+index,p.x-26,p.y-52,52,52,paint,1);
  else {
    ctx.save();ctx.translate(p.x-26,p.y-52);paint(ctx);ctx.restore();
  }
}

export function wallLamp(ctx,x,y) {
  const rect=(color,a,b,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x+a,y+b,w,h);};
  rect("#3d2920",-3,-8,6,16);
  rect("#92603b",-2,-7,4,14);
  rect("#382421",-5,-4,10,9);
  rect("#ce8737",-4,-3,8,6);
  rect("#ffcd61",-3,-2,6,5);
  rect("#fff3b8",-2,-1,4,3);
  rect("#694324",-1,-4,1,8);
  for(const dy of [-5,4]) {
    rect("#422a1b",-6,dy,12,2);
    rect("#c79447",-5,dy,9,1);
  }
  rect("#66452d",-4,-6,8,1);
  rect("#d19d59",-2,-7,3,1);
}

// Terracotta with a recessed lip, two handles and a foot, shared by palace and crypt.
const vessel=[
  "...######...","..#bgggbr#..","..#rdddbr#..","...#brrs#...",
  ".###grrb###.","#b#gbrrrs#b#","#r#gbrrrs#r#","#sbbrrrrbsr#",
  ".#bgggggrs#.",".#brrbrbrs#.",".#bgggggrs#.",".#grrrrbss#.",
  ".#brrrbsds#.","..#rrrssd#..","..#brrssd#..","...#brss#...",
  "...######...","..#bggbrs#..","..########.."
];
const clay={"#":"#372421",b:"#bf7542",g:"#efb867",r:"#914728",s:"#633426",d:"#442921"};
export function drawUrn(ctx,w,surfaces) {
  ctx.scale(w/12,w/12);
  if (surfaces?.create) {
    surfaces.draw(ctx,"urn:clay",-6,-vessel.length,12,vessel.length,g=>{
      g.translate(6,vessel.length);
      paintUrn(g);
    });
  } else paintUrn(ctx);
}
function paintUrn(ctx) {
  for (const [y,row] of vessel.entries()) for (let x=0;x<row.length;x++) {
    if (row[x]===".") continue;
    ctx.fillStyle=clay[row[x]];
    ctx.fillRect(x-6,y-vessel.length,1,1);
  }
}
