// Rejection sampling for a fixed Poisson disk layout. Keep the coast free.
function stream(seed){return ()=>((seed=seed*16807%2147483647)/2147483647)}
// The terrain is drawn in artwork coordinates. Only distances between
// landmarks scale up. Village radii and the neutral tile stay in world units.
const mapSpacing=2;
export const mapPoint=([x,y])=>[x*mapSpacing,y*mapSpacing];
export const plane=mapPoint([2440,1110]);
const origin=[945,505];
export const home=mapPoint(origin);
function scatter(){
 let rng=stream(2275),pts=[origin];
 for(let k=0;k<20000&&pts.length<20;k++){
  let x=135+rng()*2170,y=120+rng()*825;
  if(y>Math.min(945,1170-.205*x)||pts.some(([a,b])=>Math.hypot(a-x,b-y)<254))continue;
  pts.push([x,y])
 }
 if(pts.length<20)throw Error('Kaart is te klein');
 return pts.map(mapPoint).sort(([a,b],[x,y])=>Math.hypot(a-home[0],b-home[1])-Math.hypot(x-home[0],y-home[1]))
}
export const slots=scatter();


// World seed + village id keep each irregular boundary and its guards in place.
// One tile is 24 world units, independent of camera zoom. Clip each ray
// against the same inset perpendicular bisectors used by its neighbours.
// A 3-unit margin on each side also covers the wall and outline strokes.
export const neutralTile=24;
export function territory(id,settlements) {
  const [x,y]=slots[id];
  const limits=[[1,0,plane[0]-x-6],[-1,0,x-6],[0,1,plane[1]-y-6],[0,-1,y-6]];
  for (const other of settlements) {
    if (other.id===id) continue;
    const [u,v]=slots[other.id],d=Math.hypot(u-x,v-y);
    limits.push([(u-x)/d,(v-y)/d,(d-neutralTile)/2-3.1]);
  }
  return (a,b,r)=>{
    for (const [nx,ny,max] of limits) {
      const projection=nx*a+ny*b;
      if (projection>0) r=Math.min(r,max/projection);
    }
    return r;
  };
}

export function boundary(id,x,y,r,limit,seed,scale) {
  const rng=stream(1979+id*1357+seed);
  const w=rng()*6,q=rng()*6;
  const points=Array.from({length:96},(_,i)=>{
    const a=i*Math.PI/48;
    const d=limit(Math.cos(a),Math.sin(a)*.91,r*(1+.07*Math.sin(a*4+w)+.04*Math.sin(a*9+q)+.045*(rng()-.5)));
    return [(x+Math.cos(a)*d).toFixed(1),(y+Math.sin(a)*d*.91).toFixed(1)];
  });
  const path='M'+points.join('L')+'Z';
  let walls='';
  if (scale>=.58) {
    const count=r>=145?3:2;
    for (let k=0;k<count;k++) {
      const start=Math.floor((k+.12+rng()*.58)*96/count);
      const section=points.slice(start,start+7);
      const [u,v]=section[3];
      const line='M'+section.join('L');
      walls+=`<g class="rampart"><path d="${line}" stroke="#513c2b" stroke-width="6"/>
        <path d="${line}" stroke="#ddc59b" stroke-width="4"/>
        <path d="${line}" stroke="#89714e" stroke-width="4" stroke-dasharray="1 3"/>
        <use href="#sentry" x="${u}" y="${v}"/></g>`;
    }
  }
  return {path,walls};
}

export function villageRadius(s,stage) {
  const levels=s.level.reduce((sum,v)=>sum+v,0);
  return 96+12*stage+Math.min(96,levels*2+Math.max(0,(s.pop||4)-4)*1.5);
}
