// Create one 2× terrain texture for both views. Keep map coordinates independent
// of image resolution so existing villages and travel distances stay fixed.
async function prepareTerrain() {
  const img=new Image();
  img.src=getComputedStyle(document.documentElement).getPropertyValue('--terrain').trim().slice(5,-2);
  await img.decode();
  const surface=document.createElement('canvas');
  surface.width=img.naturalWidth*2;
  surface.height=img.naturalHeight*2;
  const ctx=surface.getContext('2d',{alpha:false});
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(img,0,0,surface.width,surface.height);
  // A light unsharp mask makes the ink legible when zoomed into a village.
  const w=surface.width,h=surface.height;
  const pixels=ctx.getImageData(0,0,w,h);
  const bytes=pixels.data;
  const stride=w*4;
  const original=bytes.slice();
  for (let y=2;y<h-2;y++) {
    for (let i=y*stride+8;i<(y+1)*stride-8;i+=4) {
      const k=i+1;
      const edge=original[k]-(original[k-8]+original[k+8]+original[k-stride*2]+original[k+stride*2])/4;
      const detail=Math.max(-28,Math.min(28,edge*0.58));
      bytes[i]+=detail;
      bytes[k]+=detail;
      bytes[i+2]+=detail;
    }
  }
  ctx.putImageData(pixels,0,0);
  surface.toBlob(blob=>{
    if (!blob) return;
    const texture=URL.createObjectURL(blob);
    document.documentElement.style.setProperty('--terrain','url("'+texture+'")');
    $('land').dataset.resolution=w+'x'+h;
  },'image/jpeg',0.94);
}

// World seed + village id keep each irregular boundary and its guards in place.
function boundary(id,x,y,r) {
  const rng=stream(1979+id*1357+world.seed);
  const w=rng()*6,q=rng()*6;
  const points=Array.from({length:96},(_,i)=>{
    const a=i*Math.PI/48;
    const d=r*(1+.07*Math.sin(a*4+w)+.04*Math.sin(a*9+q)+.045*(rng()-.5));
    return [(x+Math.cos(a)*d).toFixed(1),(y+Math.sin(a)*d*.91).toFixed(1)];
  });
  const path='M'+points.join('L')+'Z';
  let walls='';
  if (scale>=.58) {
    const count=id===me?3:2;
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

function drawBorders(regions) {
  const [w,h]=plane;
  const defs=`<defs>
    <clipPath id="explored" clipPathUnits="objectBoundingBox">
      ${regions.map(r=>`<path transform="scale(${1/w} ${1/h})" d="${r.path}"/>`).join('')}
    </clipPath>
    <g id="sentry" stroke="#432f21" stroke-width="1.1" stroke-linejoin="round">
      <ellipse cx="1" cy="2" rx="8" ry="3" fill="#573e2855" stroke="none"/>
      <path d="M-5 2V-10H5V2Z" fill="#dfc499"/>
      <path d="M2 2V-9H5V2Z" fill="#a88a62" stroke="none"/>
      <path d="M-6-10V-13H-3V-11H-1V-13H1V-11H3V-13H6V-10Z" fill="#f3dbac"/>
      <path d="M-1 2V-2Q0-4 1-2V2ZM0-7V-5" fill="#543522"/>
      <path d="M0-13V-20L7-18L0-16" fill="#ad4529"/>
    </g></defs>`;
  $('fog').setAttribute('viewBox','0 0 '+plane.join(' '));
  $('fog').innerHTML=defs+`<g fill="none" stroke-linejoin="round">${regions.map(({path,walls})=>
    `<path d="${path}" stroke="#f8eaca" stroke-width="5"/><path d="${path}" stroke="#7b5030" stroke-width="1.75"/>${walls}`).join('')}</g>`;
}