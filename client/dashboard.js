const roman=['–','I','II','III','IV'];
const tabs=['village','map','book'];
const visibleBuildings=()=>buildings.slice(0,game.level.length);
const visibleStudies=()=>studies.slice(0,studyCount(game));
const marketBlocked=()=>ended()||!game.open||!tradeLeft(game)||occupied(game);
const canTrade=()=>game.level[10]>0;
let page='village';
const compactNames=buildings.map(b=>b.short||b.name);
const tip=text=>`data-tip="${esc(text)}" aria-label="${esc(text)}"`;
const shortage=q=>Object.entries(q.cost).map(([key,n])=>{
  const diff=n-game.stock[key];
  return n+' '+goods[key]+(diff>0?' (nog '+fmt(diff)+')':'');
}).join(' · ')||copy.ui.gratis;
function reason(q) {
  return [q.lock,ended()?copy.ui.spelAfgelopen:!balance()?copy.ui.geenBeurtBeschikbaar:!actionsLeft(game)?copy.ui.geenActiesMeer:''].filter(Boolean).join(' · ');
}

// The atlas is shared by the map, the building palette and the close-up.
function buildingArt(id) {
  if(id>=20)return buildingArt(buildings[id].sprite??5);
  if(id===18)return tile(1,3);
  if(id===19)return tile(2,2);
  const sprite=[2,3,5,1,0,0,4,7,8,10,11,0,0,0,0,0,0,0][id];
  if (id===12 || id===13) {
    const iron=id===13;
    return `<svg class="chapel" viewBox="0 0 48 48" aria-hidden="true">
      <g stroke="#402a1d" stroke-width="1.6" stroke-linejoin="round">
      <path fill="${iron?'#867c72':'#bd7140'}" d="M${iron?'16 5h16l1 14 6 8v14H9V27l6-8z':'6 40V24l8-10h20l8 10v16z'}"/>
      <path fill="#d2b391" d="M5 38h38v5H5zM10 24h28v4H10z"/>
      <path fill="#46332a" d="M16 39v-5q8-11 16 0v5z"/>
      <path fill="#ffb02e" stroke="none" d="M20 38l4-8 2 5 2-1v4z"/>
      ${iron?'<path fill="#554f4a" d="M14 4h20v5H14zM14 15h20v3H14z"/>':'<path fill="#e2a04b" d="M8 11h32l-7 9H15zM12 9h24l4 2H8z"/>'}
      </g></svg>`;
  }
  if (sprite) return outpost(sprite);
  if (id===4) return tile(1,0);
  if (id===5) return tile(1,2);
  if (id===16) return tile(1,4);
  const tower=(x,y,w,spire)=>`<g transform="translate(${x} ${y})">
    <path fill="#d0b694" d="M0 0h${w}v17H0z"/><path fill="#fff0bd" d="M0 0h${w-3}v17H0z" stroke="none"/>
    <path fill="#4a3728" d="M2 3h2v4H2zM${w-4} 3h2v4h-2z" stroke="none"/>
    <path fill="#586b76" d="M-1 0L${w/2} -${spire} ${w+1} 0z"/></g>`;
  const great=id===17, high=id===15||great;
  return `<svg class="chapel" viewBox="0 0 48 48" aria-hidden="true">
    <g stroke="#402a1d" stroke-width="1.5" stroke-linejoin="round">
    ${id===14?tower(31,20,10,7):high?tower(28,15,10,10):''}
    <path fill="#caad89" d="M7 25h34v15H7z"/>
    <path fill="#fff0cc" d="M5 26l10-11 10 11v14H5z"/>
    <path fill="${high?'#6c8191':'#b95131'}" d="M3 27l11-13h20l10 13H24l-10-10-8 10z"/>
    ${great?tower(3,14,9,10):id===15?tower(8,16,10,8):id===11?tower(11,14,7,6):''}
    <path fill="#735133" d="M12 40v-7q3-6 6 0v7zM29 30h2v5h-2zM35 30h2v5h-2z"/>
    <path d="M2 41h42M20 22v7m-3-4h6" fill="none"/></g></svg>`;
}

function navigation() {
  document.title='Wessex · '+titles[page];
  $('menu').innerHTML=tabs.map(k=>
    `<button data-do="${k}" ${k===page?'aria-current="page"':''}>${icon(k,17)}${titles[k]}</button>`).join('');
}

// Use a disposable snapshot so consumption, workshops, events and bonuses
// follow exactly the same order as the next manual turn.
function netForecast() {
  if (ended() || turnNumber(game)>=timing(game).turns) return game.stock.map(()=>0);
  const projected=structuredClone(game);
  projected.turn=turnNumber(game);
  projected.open=true;
  if(projected.hp)maintenance(projected);
  harvest({...world},projected,false);
  return projected.stock.map((v,i)=>Number((v-game.stock[i]).toFixed(10)));
}

function stockHint(i,amount) {
  const change=amount.toLocaleString('nl-NL',{maximumFractionDigits:2,signDisplay:'always'});
  return words(copy.help.stock,{name:goods[i],amount:fmt(game.stock[i]),change});
}

function statusBar() {
  const forecast=netForecast();
  $('date').classList.toggle('onlineDate',!solo);
  $('date').innerHTML=`<h1>${Math.floor(year(game.turn,game))} n.Chr.</h1>
    <div>${inLobby()?copy.ui.voorbereiding:(solo?copy.ui.simulatie:copy.ui.online)+' · Beurt '+turnNumber(game)+'/'+timing(game).turns}</div><small id="clock"></small>`;
  const resources=[0,1,2,3,4,16,17,5,6,7,8,9,10,11,12,13,14,15];
  $('stock').innerHTML=resources.filter(i=>game.stock[i]||[0,1,2,13,14,15].includes(i)).map(i=>{
    const signet=({0:art(2),1:art(3),2:art(5),13:art(6),15:art(8)})[i]||glyph([0,0,0,24,16,23,23,23,26,1,12,6,7,14,28,14,14,13][i]);
    return `<span tabindex="0" ${tip(stockHint(i,forecast[i]))}>${signet}<span><small>${goods[i]}</small><b>${fmt(game.stock[i])}</b></span></span>`;
  }).join('');
  $('stock').classList.toggle('many',$('stock').childElementCount>8);
  $('people').innerHTML=`<button data-do="village" ${tip((copy.ui.inwoners+' ')+demand(world,game)+' voedsel per beurt\n'+[...game.people,...(game.level[18]?[1]:[])].map((n,i)=>namesPopulation[i]+' '+n).join(' · '))}>
    ${icon('people',20)}<span><small>Inwoners</small><b>${game.pop}</b></span>
    <span class="classes">${[...game.people,...(game.level[18]?[1]:[])].map((n,i)=>`<span>${namesPopulation[i]} <b>${n}</b></span>`).join('')}</span></button>`;
}
function highlightOverview(id) {
  closeView();
  if (id==='buildingList'){
    railState.tradeOpen=false;
    if($('rail').hidden)navigate('village');else drawLeftRail();
  }
  const box=$(id);
  if (id==='stock') box.scrollLeft=0;
  else {
    const ready=box.querySelector('.ready')||box.querySelector('.plot');
    ready?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  box.focus({preventScroll:true});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const glow={backgroundColor:'#f6dea4',outline:'2px solid #bc812a'};
  box.animate(reduced?[glow,glow]:[glow,{backgroundColor:'transparent',outline:'2px solid transparent'}],700);
}

function buildTile(b,id) {
  const level=game.level[id], q=quote(world,game,'build',id);
  if (game.hp?.[id]===0) return rubble(id,'plot');
  const ready=q?.ready&&!unavailable();
  const n=level+Number(!!q);
  const displayed=level||1;
  const help=[(level&&q?(copy.ui.verbeterNaar+' '):'')+buildingTitle(id,n),(copy.ui.opbrengst+' ')+outputText(id,n),
    q?(copy.ui.bouwkosten+' ')+shortage(q)+buildTime(id,n):copy.ui.hoogsteNiveau,
    (copy.ui.vereisten+' ')+requirements(id,n),q?reason(q):''].filter(Boolean).join('\n');
  return `<button class="plot ${level?'built':''} ${ready?'ready':'blocked'}" data-do="${ready?'build':'peek'}:${id}" ${tip(help)}>
    ${buildingArt(id)}${battery(game.hp?.[id])}<small>${compactNames[id]} ${roman[displayed]} - ${b.levels[displayed-1].label}</small>
    ${level?'<b class="rank">'+roman[level]+'</b>':''}
    ${ready?'<i>+</i>':q?.lock?icon('lock',11):''}</button>`;
}

function studySummary() {
  const focus=visibleStudies().map((t,id)=>({t,id,q:quote(world,game,'learn',id)}))
    .filter(x=>x.q&&!x.t.requires.some(key=>!game.learned.includes(key)))
    .sort((a,b)=>Number(b.q.ready)-Number(a.q.ready)||a.id-b.id).slice(0,3);
  const known=game.learned.length-1,active=game.academy?.active;
  return `<div class="railTitle"><h2>${icon('book',18)} ${copy.ui.kennis}</h2><button data-do="book">${known}/${visibleStudies().length-1} ${icon('arrow',15)}</button></div>
    <div class="progress"><i style="width:${100*known/(visibleStudies().length-1)}%"></i></div>
    <div class="research">${active?researchProgress():focus.map(({t,id,q})=>`<button data-do="book:${id}" ${tip(t.name+'\n'+shortage(q)+'\n'+reason(q))}>
    ${glyph(id)}<span>${t.name}</span><small>${q.lock?(copy.ui.tijdperk+' ')+roman[t.era+1]:q.ready&&!unavailable()?copy.ui.klaar:copy.ui.bekijken}</small></button>`).join('')||copy.ui.alleKennisOntdekt}</div>`;
}
function sidebar(){
  return `<section id="buildingList" tabindex="-1" aria-label="Gebouwen">
    <div class="plots">${visibleBuildings().map(buildTile).join('')}</div>
    <div class="railNote">+ Bouwen of verbeteren · 1 actie</div></section>`;
}

const rankLimit=5;
const railState={room:null,expanded:false,tradeOpen:false,draft:null,right:'bonus',mobileOpen:false};
const railTab=(op,label,on)=>'<button data-do="'+op+'" aria-pressed="'+on+'">'+label+'</button>';
function drawLeftRail(same=true){
  if(!canTrade())railState.tradeOpen=false;
  const trade=railState.tradeOpen;
  $('studySummary').innerHTML=studySummary();
  $('leftTabs').innerHTML=railTab('buildings',icon('build',15)+' '+copy.ui.gebouwen,!trade)+
    (canTrade()?railTab('trade',icon('trade',15)+' '+copy.ui.handel,trade):'');
  $('buildPane').hidden=trade;
  if(!trade)$('buildPane').innerHTML=sidebar();
  drawTrade(same);
}
function drawCouncil(){
  const right=railState.right,box=$('councilBody');
  const top=box.dataset.tab===right?box.scrollTop:0;
  $('rightTabs').innerHTML=railTab('bonus',icon('crown',15)+' '+copy.ui.aanHetHof,right==='bonus')+
    (game.hp?railTab('sheriff',icon('shield',15)+' '+copy.ui.rovers,right==='sheriff'):'');
  box.dataset.tab=right;
  $('council').classList.toggle('expanded',railState.mobileOpen);
  box.innerHTML=right==='bonus'?rewards():sheriffPanel();
  box.scrollTop=top;
}
function drawStandings(){
  const rows=solo?[{name:game.name,fame:game.stock[15],id:0}]:[...roster];
  rows.sort((a,b)=>b.fame-a.fame||a.id-b.id);
  if(rows.length<=rankLimit)railState.expanded=false;
  const visible=railState.expanded?rows:rows.slice(0,rankLimit);
  const rank=$('ranking'), top=$('scores')?.scrollTop||0, left=$('scores')?.scrollLeft||0;
  const expand=rows.length>rankLimit?
    `<button data-do="toggleRank" aria-controls="scores" aria-expanded="${railState.expanded}">${railState.expanded?(copy.ui.toonTop+' ')+rankLimit:(copy.ui.toonAlle+' ')+rows.length}</button>`:'';
  rank.innerHTML=`<button class="spread" data-do="friends" title="Spelers bekijken"><strong>${esc(copy.ui.ranglijst)}</strong><small>${esc(copy.ui.aanzien)} / ${timing(game).goal}</small></button>
    <ol id="scores">${visible.map((r,i)=>
    `<li class="${r.id===me?'self':''}"><span>${i+1}</span><span title="${esc(r.name)}">${esc(r.name)}</span><b>${fmt(r.fame)}</b></li>`).join('')}</ol>${expand}`;
  $('scores').scrollTop=top;
  $('scores').scrollLeft=left;
}
function drawRightRail(){
  const room=windowKey();
  const same=room===railState.room;
  if(!same)Object.assign(railState,{room,expanded:false,tradeOpen:false,draft:null,right:"bonus",mobileOpen:false});
  drawStandings();
  drawLeftRail(same);
  drawCouncil();
  drawJournal(same);
}

function navigate(key,id=0) {
  pause();
  closeView();
  page=key;
  paint();
  $('screen').scrollTop=0;
  if(key==='book')id=id||game.academy?.last||game.learned.at(-1)||game.academy?.active?.id||1;
  if (key==='book' && id) {
    const node=$('study-'+id);
    node?.focus({preventScroll:true});
    node?.scrollIntoView({block:'nearest',inline:'center'});
    info.hidden=true;
  }
}

function drawPage() {
  const map=page==='map', village=page==='village';
  info.hidden=true;
  document.querySelector('main').dataset.page=page;
  $('screen').hidden=map;
  $('map').hidden=$('zoom').hidden=!map;
  $('rail').hidden=!(map||village);
  $('controls').hidden=!(map||village);
  drawRightRail();
  if (map) {
    const first=!$('land').style.width;
    mapDraw();
    if(first)locate();
    return;
  }
  const screen=$('screen'), scroll=screen.scrollTop, sideways=$('branches')?.scrollLeft||0;
  const active=document.activeElement?.id;
  screen.innerHTML=`<div class="pageHead"><h1>${icon(page,21)} ${titles[page]}</h1><span>${esc(game.name)} · ${stages[phase(game)]}</span></div>`+
    ({village:settlement,book:knowledge})[page]();
  if ($('branches')) $('branches').scrollLeft=sideways;
  screen.scrollTop=scroll;
  if (active && screen.contains($(active))) $(active).focus({preventScroll:true});
}
