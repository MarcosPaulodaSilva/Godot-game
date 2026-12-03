export function route(collision, from, to, radius) {
  const size=12;
  const b=collision.bounds;
  const width=Math.ceil(b.w/size);
  const height=Math.ceil(b.h/size);
  const position=i=>({ x:b.x+(i%width+.5)*size, y:b.y+(Math.floor(i/width)+.5)*size });
  const index=p=>Math.floor((p.y-b.y)/size)*width+Math.floor((p.x-b.x)/size);
  function openNear(p) {
    const start=index(p);
    const row=Math.floor(start/width), col=start%width;
    let nearest=-1, best=Infinity;
    for(let y=Math.max(0,row-2);y<=Math.min(height-1,row+2);y++)
      for(let x=Math.max(0,col-2);x<=Math.min(width-1,col+2);x++) {
        const id=y*width+x, q=position(id), d=Math.hypot(q.x-p.x,q.y-p.y);
        if(d<best && !collision.blocked(q.x,q.y,radius+1) && clearSegment(collision,p,q,radius)) {nearest=id;best=d;}
      }
    return nearest;
  }
  const start=openNear(from), end=openNear(to);
  if(start<0 || end<0) return [];
  const previous=new Int32Array(width*height).fill(-1);
  const queue=[start];
  previous[start]=start;
  for(let cursor=0;cursor<queue.length && previous[end]<0;cursor++) {
    const id=queue[cursor], col=id%width, row=Math.floor(id/width);
    for(const [x,y] of [[col-1,row],[col+1,row],[col,row-1],[col,row+1]]) {
      if(x<0||y<0||x>=width||y>=height) continue;
      const next=y*width+x;
      if(previous[next]>=0 || !clearSegment(collision,position(id),position(next),radius)) continue;
      previous[next]=id;
      queue.push(next);
    }
  }
  if(previous[end]<0) return [];
  const steps=[to];
  for(let id=end;;id=previous[id]) {
    steps.push(position(id));
    if(id===start) break;
  }
  return steps.reverse();
}

export function clearSegment(collision,a,b,radius) {
  const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/4));
  for(let i=1;i<=steps;i++)
    if(collision.blocked(a.x+(b.x-a.x)*i/steps,a.y+(b.y-a.y)*i/steps,radius)) return false;
  return true;
}
