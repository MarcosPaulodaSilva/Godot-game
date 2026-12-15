// Shared ramps for masonry, timber, cloth, foliage, metal and magic.
// Quantize once per source size, before lighting. Never read back a live frame.
const ramps=[
  "15131b 24232c 35323b 47444a 5d595a 787272 938d86 b6aea0 d6ccba f4efdc",
  "20171a 342121 482e26 603c2d 774b35 915f40 ad7851 ca9266 e5ae7b fbd49e",
  "2d2423 42312a 564035 6b5141 81634d 98765c b18e70 caa788 e4c3a0 ffe3bc",
  "282324 39302b 4a3f36 5e5042 766452 8d7963 a68e74 bfa589 d8bfa0 efdabd",
  "392921 573a23 78502c 996935 be863d dca44c f3c867 ffe8a3",
  "321e24 552a2a 763631 994434 bc563a d9744e ec9b73 f9c29b",
  "261d2b 482539 71324a 94445b ba6070 d98b93 f3c0b4",
  "20241e 303624 474b2a 60602d 7c7836 989042 b7ac58 d7c874 eae39f",
  "182521 253a2a 364f2b 4b672f 63833b 84a449 abc55d d2e58c",
  "192328 253838 35534b 497061 63927a 8eb597 c0dbc0",
  "1e202c 293445 394b60 506781 6988a3 8da9be b1d0d6 dcf3eb",
  "282033 443451 5d4771 876994 b28ec1 d8b7e2"
];
const colors=ramps.join(" ").split(" ").map(hex=>parseInt(hex,16));
const lookup=new Uint32Array(32768);
function nearest(key) {
  const r=(key>>10)*8+4,g=((key>>5)&31)*8+4,b=(key&31)*8+4;
  let best=Infinity,match;
  for (const color of colors) {
    const d=2*(r-(color>>16))**2+3*(g-((color>>8)&255))**2+(b-(color&255))**2;
    if (d<best) {best=d;match=color;}
  }
  return lookup[key]=match;
}

const cache=new WeakMap();
export function pixelArt(image,width,height,surfaces) {
  return prepare(image,width,height,surfaces,cache,mapPalette);
}

function prepare(image,width,height,surfaces,sizesByImage,finish) {
  if (!surfaces?.create || !image) return image;
  const w=Math.max(1,Math.round(width)),h=Math.max(1,Math.round(height));
  let sizes=sizesByImage.get(image);
  if (!sizes) sizesByImage.set(image,sizes=new Map());
  const key=w+"x"+h;
  if (sizes.has(key)) return sizes.get(key);
  const canvas=surfaces.create(w,h),g=canvas.getContext("2d");
  g.imageSmoothingEnabled=true;
  g.imageSmoothingQuality="high";
  g.drawImage(image,0,0,w,h);
  finish(g,w,h);
  sizes.set(key,canvas);
  return canvas;
}

export function mapPalette(g,w,h) {
  const frame=g.getImageData(0,0,w,h),p=frame.data;
  for (let i=0;i<p.length;i+=4) {
    if (p[i+3]<100) {p[i+3]=0;continue;}
    const k=((p[i]>>3)<<10)|((p[i+1]>>3)<<5)|(p[i+2]>>3);
    const rgb=lookup[k]||nearest(k);
    p[i]=rgb>>16;p[i+1]=(rgb>>8)&255;p[i+2]=rgb&255;p[i+3]=255;
  }
  g.putImageData(frame,0,0);
}

// Keep original skin, hair and fabric tones. At 2x zoom a face has twice
// the linear resolution of the floor. Cache by pose, independent of screen DPI.
const actors=new WeakMap();
export function actorArt(image,width,height,paint) {
  const scale=paint?.detail??1;
  return prepare(image,width*scale,height*scale,paint?.surfaces,actors,defineSilhouette);
}

function defineSilhouette(g,w,h) {
  const frame=g.getImageData(0,0,w,h),p=frame.data;
  const alpha=new Uint8Array(w*h);
  for (let i=0;i<alpha.length;i++) alpha[i]=p[4*i+3];
  for (let i=0;i<alpha.length;i++) {
    const j=i*4;
    if (alpha[i]<96) {
      // One dark contour against bright paving, without a glowing halo.
      const neighbor=Math.max(i%w?alpha[i-1]:0,(i+1)%w?alpha[i+1]:0,alpha[i-w]??0,alpha[i+w]??0);
      p[j]=26;p[j+1]=19;p[j+2]=27;p[j+3]=neighbor>155?210:0;
      continue;
    }
    const luma=.30*p[j]+.59*p[j+1]+.11*p[j+2];
    const rim=(alpha[i-w]??0)<96 ? 24 : 0;
    for (let c=j;c<j+3;c++) p[c]=(p[c]-luma)*1.32+luma*1.13+rim-3;
    p[j+3]=255;
  }
  g.putImageData(frame,0,0);
}
