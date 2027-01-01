const ONLINE = {url:"https://dedfhfymsmzpgzsnxlof.supabase.co",key:"sb_publishable_cGKrPuUpgBzpCTlQ67pdBw_s9rbRz3E"}; // Project URL zonder afsluitende slash en publishable key
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const glyphs={
 crown:'M3 6l5 4 4-7 4 7 5-4-2 12H5z M5 21h14',
 map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3z M9 2v17m6-14v17',
 village:'M2 12l10-9 10 9M5 10v10h14V10M10 20v-6h4v6M2 20h20M12 3V1',
 book:'M12 6Q8 2 2 4v15q6-2 10 2 4-4 10-2V4q-6-2-10 2v15M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1',
 trade:'M12 2v19M6 22h12M2 6l20-2M5 6l-4 9h8L5 6m14-1-4 9h8l-4-9M1 15q4 6 8 0m6-1q4 6 8 0',
 log:'M19 17V5a3 3 0 0 1 3-3H7Q4 2 4 5v13M19 6h4q1-4-2-4M2 17h14q-1 5 3 5t2-5h-2M2 17q-1 5 3 5h14M8 7h7m-7 4h6',
 help:'M9 8a3.1 3.1 0 1 1 4.7 2.7Q12 12 12 14m0 4v.2',
 settings:'M9 4l1-2h4l1 2 2 1 3-.1 2 3.5-2 2v3l2 2-2 3.5-3-.2-2 1-1 2.3h-4l-1-2.3-2-1-3 .2-2-3.5 2-2v-3l-2-2 2-3.5 3 .1z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 edit:'M3 21l5-1L21 7l-4-4L4 16zM14 6l4 4M4 16l4 4',
 close:'M5 5l14 14m0-14L5 19',clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 next:'M2 5l10 7-10 7zM12 5l10 7-10 7z',plus:'M4 12h16M12 4v16',minus:'M4 12h16',
 center:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v6m0 10v6M1 12h6m10 0h6M12 12h.1',
 layers:'M1 7l11-5 11 5-11 5zM2 12l10 5 10-5M2 17l10 5 10-5',arrow:'M3 12h18m-7-7 7 7-7 7',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',check:'M3 12l6 6L21 5',
 build:'M14 3l7 7-3 3-7-7-4 1 4-5zM13 9L2 20l2 2L15 11',
 flag:'M5 22V2m0 2c5-6 10 5 16-1v11c-6 6-11-5-16 1',
 star:'M12 2l3 7 7 .5-5 5 1 7-6-4-6 4 1-7-5-5L9 9z',
 people:'M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M2 21v-2a7 6 0 0 1 14 0v2zM17 4q6 4 0 7m1 3q5 1 4 7h-3',
 shield:'M12 2l9 4v6q-1 7-9 10-8-3-9-10V6zM12 3v18'
};
function icon(k,n=21){return `<svg class="ico" data-icon="${k}" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[k]}"/></svg>`}
function art(i,cls=''){return `<span class="art ${cls}" style="background-position:${i%3*50}% ${Math.floor(i/3)*50}%"></span>`}
const fmt=x=>Number(x.toFixed(2)).toLocaleString('nl-NL');
const sign=x=>x>0?'+'+fmt(x):fmt(x);
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function btn(action,label,cls='primary',disable=false,title=''){return `<button type="button" class="${cls}" data-do="${action}" ${disable?'disabled':''} ${title?`title="${esc(title)}" aria-label="${esc(title)}"`:''}>${label}</button>`}
const ib=(cmd,g,title,cls='')=>btn(cmd,icon(g),cls,false,title);

const colors=['#864e29','#99552b','#426b47','#526279','#996725'];
// 19 kennisstappen en 13 gebouwen. Het nummer bij een gebouw is het niveau.
const pictos=[
'M2 11L10 3L18 11M5 10V17H15V10M10 17V13',
'M2 17H18V11H2ZM5 11V5H15V11M10 11V17',
'M2 16V9Q10 1 18 9V16M5 16V11Q10 6 15 11V16M1 17H6M14 17H19',
'M2 16V5H5V9H9V5H12V9H16V5H18V16ZM9 16V13H12V16',
'M3 17V6H7V17M13 17V6H17V17M1 6V3H19V6Z',
'M2 7H17L13 3M18 13H3L7 17',
'M10 2Q17 10 16 13A6 5 0 1 1 4 12L8 7V11Z',
'M2 5H18L14 10H11V14H15V17H5V14H8V10H6Z',
'M3 4H14V16H3ZM14 6H18V12H14M7 8V13M10 8V13',
'M2 8L4 3H16L18 8ZM4 8V17H16V8M8 17V11H12V17',
'M5 17L11 3L16 17M3 17H18M5 10H15',
'M6 17L13 3L17 5L10 18M6 17C0 18 1 10 8 11M12 7L16 9',
'M3 17Q4 5 17 3Q18 15 3 17ZM4 16L13 8',
'M10 2V18M2 10H18M4 4L16 16M4 16L16 4M6 10A4 4 0 1 0 14 10A4 4 0 1 0 6 10',
'M3 15L2 5L7 9L10 3L13 9L18 5L17 15ZM4 18H16',
'M3 5L10 2L17 5V11L10 18L3 11Z',
'M4 17L14 6M12 5L18 2L16 9ZM3 3L17 17',
'M3 17V4H7V7H13V4H17V17M7 17V12H13V17',
'M4 16L17 3M4 4L17 17M2 12L8 18M12 18L18 12',
'M2 16V9L7 4L12 9V16ZM10 7L14 4L18 8V16H12',
'M3 16H17V8L10 3L3 8ZM6 16L14 9M6 9L14 16',
'M4 18L15 3M4 5L10 2L17 7L13 12Z',
'M3 17L14 5M6 4Q15 1 18 12',
'M2 13L7 5L14 4L18 12L12 17L5 16ZM7 5L9 12L14 4M9 12L12 17',
'M10 18V4M10 7L6 3M10 11L4 7M10 15L5 12M10 6L14 2M10 10L16 6M10 14L15 11',
'M2 14V8M6 12V4M14 12V4M18 14V8M4 4H16M6 17V14M14 17V14'
];
const cat=i=>i<5?0:i<10?1:i<15?2:i<19?3:4;
function glyph(i){return `<svg class="glyph" viewBox="0 0 20 20" fill="none" stroke="${colors[cat(i)]}" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${pictos[i]||pictos[0]}"/></svg>`}
pictos.push('M2 9H18L15 16H5ZM5 6L10 3L15 6','M4 17V9L8 4H12L16 9V17ZM8 17V13L10 10L12 13V17','M3 16H17M6 16V7H14V16M4 7V4H16V7Z','M2 14L8 5L12 11L15 8L19 14ZM3 17H17','M3 8L5 3H15L17 8ZM5 9V17H15V9M5 13H15','M3 7L10 2L17 7ZM5 7V17H15V7M5 12H15M10 7V10');
function tile(row,col){return `<span class="town" style="background-position:${col*20}% ${row*25}%" aria-hidden="true"></span>`}
function town(n,id=me){return tile(id%3,n)}
function outpost(i){return i?tile(i>6?4:3,(i-1)%6):town(1)}
let width,height,ox,oy;
const camps=['Caerwyn','Brynford','Durnov','Calleva','Ebor','Marsham','Tamar','Sarum','Ander','Wylia','Brig','Duro','Kern','Wen','Badu','Tern','Neth','Hengist','Calne'];
function point(x,y){return [scale*x,scale*y]}
function where(x,y){return 'left:'+x*scale+'px;top:'+y*scale+'px'}
// Fixed offsets per slot and building type keep existing buildings in place.
function district(id){
 const rng=stream(164+id*9581),plots=[];
 for(let i=0;i<buildings.length;i++){
  const angle=((i*7+id*3)%20+rng()*.23)*2*Math.PI/20,r=(i<20?60:43)+rng()*10;
  plots.push([Math.cos(angle)*r,Math.sin(angle)*r])
 }
 return plots
}
function mapDraw(){
 [width,height]=point(...plane);ox=width/2;oy=height/2;
 Object.assign($('land').style,{width:width+'px',height:height+'px'});
 const stage=phase(game),all=solo?[{...game,id:0,phase:stage},...camps.slice(0,preview?19:6).map((name,i)=>{
  const n=Math.min(5,Math.floor(game.turn*(.65+(i%6)/10)/21));
  return {id:i+1,name,phase:n,level:buildings.map((b,k)=>k!==6&&n>1&&(k*5+i)%13<n*2?1:0)}
 })]:roster;
 const regions=[];
 let pins='';
 for(const s of all){
  let [x,y]=slots[s.id],mine=s.id===me,n=s.phase??phase(s);
  const r=villageRadius(s,n);
  const limit=territory(s.id,all);
  regions.push(boundary(s.id,x,y,r,limit,world.seed,scale));
  const title=esc(s.name)+' · '+esc(stages[n])+(s.pop?' · '+s.pop+' bewoners':'');
  pins+=`<button class="pin ${mine?'mine':'neighbour'}" data-do="${mine?'village':solo?'buildings':'friends'}" style="${where(x,y)};--size:${Math.max(scale<.155?14:20,32*scale)}px" title="${title}" aria-label="${title}">${town(n,s.id)}<span class="label"><strong>${esc(s.name)}</strong></span></button>`;
  if(scale>=.72){
   let plots=district(s.id);
   s.level.forEach((v,i)=>{
    if(!v&&!s.ruins?.[i])return;
    let [a,b]=plots[i];
    const radius=Math.hypot(a,b);
    const reach=limit(a/radius,b/radius,r)*.67;
    a*=reach/radius;
    b*=reach/radius;
    pins+=`<button class="sat" data-do="${mine?'detail:'+i:solo?'buildings':'friends'}" title="${esc(v?benefit(i,v):buildings[i].name+' · puin')}" style="${where(x+a,y+b)};--size:${20*scale}px">${v?buildingArt(i):rubbleArt()}${battery(s.hp?.[i])}${v>1?'<sup>'+roman[v]+'</sup>':''}</button>`
   })
  }
  if(scale>=.72)[[-94,-22],[96,12],[39,-86],[-47,82]].forEach(([a,b],i)=>{
    const id=[0,1,6,2][i];if(!s.level[id])return;
    const length=Math.hypot(a,b);
    const reach=limit(a/length,b/length,r)*.82;
    a*=reach/length;
    b*=reach/length;
    pins+=`<button class="token" style="${where(x+a,y+b)};--res:${17*scale}px" data-do="${mine?'detail:'+id:solo?'buildings':'friends'}" title="${esc(benefit(id,s.level[id]))}">${art(i+2)}</button>`
  });
 }
 $('pins').classList.toggle('distant',scale<.46);
 $('pins').classList.toggle('tiny',scale<.155);
 $('pins').innerHTML=pins;
 drawBorders(regions);
 if(game.hp) drawGangs();
 position()
}
function position(){
 let w=$('map').clientWidth,h=$('map').clientHeight;
 const a=Math.max(0,(width-w)/2)+w*.36,b=Math.max(0,(height-h)/2)+h*.4;
 dx=clamp(dx,-a,a);dy=clamp(dy,-b,b);
 Object.assign($('land').style,{marginLeft:dx+'px',marginTop:dy+'px'});
}
function sideSpace(){
 return matchMedia('(min-width:1051px)').matches ? $('rightRail').offsetWidth+24 : 0;
}
function locate(){
 const [x,y]=point(...slots[me]);
 dx=ox-x-sideSpace()/2;dy=oy-y;
 position();
}
function zoom(f){let k=scale;scale=clamp(k*f,Math.min(.08,$('map').clientWidth/plane[0]),3);dx*=scale/k;dy*=scale/k;mapDraw()}
function overview(){
 if(solo)preview=true;
 const side=sideSpace();
 scale=Math.min(($('map').clientWidth-side)/plane[0],Math.max(80,$('map').clientHeight-100)/plane[1]);
 dx=-side/2;dy=-17;mapDraw();
 if(solo)notify('Voorbeeld · jouw dorp en 19 gesimuleerde buren')
}


$('map').onpointerdown=e=>{skipClick=false;if(e.button===0)pan=[e.clientX,e.clientY,dx,dy]};
window.addEventListener('pointermove',e=>{if(!pan)return;let x=e.clientX-pan[0],y=e.clientY-pan[1];if(Math.abs(x)+Math.abs(y)>5)skipClick=true;if(skipClick){dx=pan[2]+x;dy=pan[3]+y;position()}});
for(let k of ['pointerup','pointercancel','blur'])window.addEventListener(k,()=>{pan=null});
$('map').onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.12:1/1.12)};
window.addEventListener('resize',()=>{if(page!=='map')return;mapDraw();if(preview&&scale<.5)overview();else if(scale>.6)locate()});
const info=document.createElement('div');
info.id='mapInfo';info.hidden=true;document.body.appendChild(info);
function describe(e){
 const target=e.target.closest('#legend button[title],#pins button[title],[data-tip]');
 if(!target||pan||e.pointerType==='touch'||($('panel').open&&!$('panel').contains(target))){info.hidden=true;return}
 const host=$('panel').open?$('panel'):document.body;
 if(info.parentElement!==host)host.append(info);
 info.textContent=target.dataset.tip||target.title;info.hidden=false;
 const box=target.getBoundingClientRect();
 info.style.left=clamp(box.x+(box.width-info.offsetWidth)/2,8,innerWidth-info.offsetWidth-8)+'px';
 info.style.top=(box.bottom+info.offsetHeight+12<innerHeight?box.bottom+8:Math.max(4,box.top-info.offsetHeight-8))+'px'
}
for(let event of ['pointerover','focusin'])document.addEventListener(event,describe);
for(let event of ['pointerout','focusout','pointerdown','wheel','click'])document.addEventListener(event,()=>info.hidden=true);


