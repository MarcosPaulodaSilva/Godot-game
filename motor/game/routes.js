const grids=new WeakMap();
const unknown=255;

function routeGrid(collision) {
  const b=collision.bounds;
  const size=collision.navigationStep??12;
  const key=`${b.x},${b.y},${b.w},${b.h},${size},${collision.revision}`;
  const cached=grids.get(collision);
  if (cached?.key===key) return cached;
  const width=Math.ceil(b.w/size),height=Math.ceil(b.h/size);
  const layout={
    key,width,height,size,
    points:Array.from({length:width*height},(_,i)=>({
      x:b.x+(i%width+.5)*size,y:b.y+(Math.floor(i/width)+.5)*size
    })),
    radii:new Map(),
    previous:new Int32Array(width*height),
    queue:new Int32Array(width*height)
  };
  grids.set(collision,layout);
  return layout;
}

function openNear(collision,p,grid,radius) {
  const {width,height,points,size}=grid,b=collision.bounds;
  const row=Math.floor((p.y-b.y)/size),col=Math.floor((p.x-b.x)/size);
  let nearest=-1,best=Infinity;
  for (let y=Math.max(0,row-2);y<=Math.min(height-1,row+2);y++)
    for (let x=Math.max(0,col-2);x<=Math.min(width-1,col+2);x++) {
      const id=y*width+x,q=points[id],d=Math.hypot(q.x-p.x,q.y-p.y);
      if (d<best && !collision.blocked(q.x,q.y,radius+1) && clearSegment(collision,p,q,radius)) {
        nearest=id;best=d;
      }
    }
  return nearest;
}

function linksAt(collision,grid,id,radius,links) {
  const saved=links[id];
  if (saved!==unknown) return saved;
  const {width,height,points}=grid;
  const col=id%width,row=Math.floor(id/width),from=points[id];
  let mask=0;
  if (col>0 && clearSegment(collision,from,points[id-1],radius)) mask|=1;
  if (col+1<width && clearSegment(collision,from,points[id+1],radius)) mask|=2;
  if (row>0 && clearSegment(collision,from,points[id-width],radius)) mask|=4;
  if (row+1<height && clearSegment(collision,from,points[id+width],radius)) mask|=8;
  links[id]=mask;
  return mask;
}

export function route(collision, from, to, radius) {
  if (!collision.bounds || collision.blocked(to.x,to.y,radius)) return [];
  const grid=routeGrid(collision);
  const {width,points,radii,previous,queue}=grid;
  const start=openNear(collision,from,grid,radius),end=openNear(collision,to,grid,radius);
  if (start<0 || end<0) return [];
  const clearance=radius+.75;
  let links=radii.get(clearance);
  if (!links) radii.set(clearance,links=new Uint8Array(points.length).fill(unknown));
  previous.fill(-1);
  queue[0]=start;
  let length=1;
  const directions=[-1,1,-width,width];
  previous[start]=start;
  for (let cursor=0;cursor<length && previous[end]<0;cursor++) {
    const id=queue[cursor];
    const mask=linksAt(collision,grid,id,clearance,links);
    for (let direction=0;direction<directions.length;direction++) {
      if (!(mask & (1<<direction))) continue;
      const next=id+directions[direction];
      if (previous[next]>=0) continue;
      previous[next]=id;
      queue[length++]=next;
    }
  }
  if (previous[end]<0) return [];
  const steps=[{...to}];
  for (let id=end;;id=previous[id]) {
    steps.push({...points[id]});
    if (id===start) break;
  }
  return steps.reverse();
}

export function clearSegment(collision,a,b,radius) {
  const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/2));
  for(let i=1;i<=steps;i++)
    if(collision.blocked(a.x+(b.x-a.x)*i/steps,a.y+(b.y-a.y)*i/steps,radius)) return false;
  return true;
}
