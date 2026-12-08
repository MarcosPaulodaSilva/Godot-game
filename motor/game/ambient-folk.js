// Gente andando nas ruas de Vadronia (0.10.104). A capital tinha avenidas largas quase
// vazias; agora figurantes vão e voltam pelas calçadas, contornando a fonte. Como a vida
// ambiente de Grünwald (ambient-life.js), tudo sai do relógio: a posição de cada um é uma
// função do tempo, sem estado, sem colisão e fora do save. De noite sobram os guardas.

// Rotas em coordenadas do mundo de Vadronia (districts.city), longe das casas e da fonte.
const routes={
  westLane:[[-38,210],[-38,4],[-62,-22],[-490,-22]],
  eastLane:[[38,190],[52,150],[54,-185]],
  north:[[-500,-72],[-50,-72],[-42,-92],[42,-92],[60,-72],[500,-72]],
  south:[[500,-22],[62,-22],[45,-2],[-45,-2],[-62,-22],[-500,-22]],
  westStreet:[[-470,-20],[-470,85]],
  stairs:[[-40,-110],[-40,-205]]
};

// sprite, rota, velocidade (unidades/s), fase inicial (0..1), quando aparece.
const folk=[
  ["worker","westLane",21,.1,"day"],["carrier","eastLane",18,.55,"day"],
  ["noble","north",16,.3,"day"],["courier","south",30,.7,"day"],
  ["clerk","north",19,.85,"day"],["adela","south",20,.15,"day"],
  ["maren","westStreet",17,.4,"day"],["tobias","eastLane",22,.05,"day"],
  ["worker","south",16,.6,"day"],["noble","stairs",14,.2,"day"],
  ["guard","westLane",15,.45,"always"],["guard","north",15,.9,"always"]
];

function measure(points) {
  const lengths=[];let total=0;
  for (let i=1;i<points.length;i++) {
    const l=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
    lengths.push(l);total+=l;
  }
  return {lengths,total};
}
const measured=Object.fromEntries(Object.entries(routes).map(([id,points])=>[id,{points,...measure(points)}]));

function along({points,lengths,total},distance) {
  // Back and forth: 0..total out, total..2*total back.
  const span=total*2,d=((distance%span)+span)%span,back=d>total;
  let rest=back?span-d:d;
  for (let i=0;i<lengths.length;i++) {
    if (rest<=lengths[i] || i===lengths.length-1) {
      const [ax,ay]=points[i],[bx,by]=points[i+1],k=lengths[i]?Math.min(1,rest/lengths[i]):0;
      let dx=bx-ax,dy=by-ay;
      if (back) {dx=-dx;dy=-dy;}
      const facing=Math.abs(dx)>=Math.abs(dy)?dx<0?"left":"right":dy<0?"up":"down";
      return {x:ax+(bx-ax)*k,y:ay+(by-ay)*k,facing};
    }
    rest-=lengths[i];
  }
  return {x:points[0][0],y:points[0][1],facing:"down"};
}

/** Quem anda pelas ruas agora: [{id, sprite, x, y, facing}]. */
export function ambientFolk(zone,seconds=0,hour=12,weather="limpo") {
  if (zone!=="city") return [];
  const day=hour>=7 && hour<20.5,rain=weather==="chuva";
  return folk.flatMap(([sprite,route,speed,phase,when],i)=>{
    if (when==="day" && (!day || rain && i%2)) return [];
    const r=measured[route];
    return [{id:"folk-"+i,sprite,...along(r,seconds*speed+phase*r.total*2)}];
  });
}
export const folkRoutes=routes;
