// Non-modal cards. Only the server owns unresolved decisions. Closing or
// minimising a card changes the layout, never the game or the deadline.
const deck=document.createElement('div'), dock=document.createElement('div');
deck.id='decisionDeck';dock.id='decisionDock';
document.body.append(deck);
$('legend').before(dock);
const toolKeys=['item','estate','relics','guideInfo'];
const panelState={room:'',open:[],tools:[],pins:[],known:[],target:-1};
const windowKey=()=>solo?'local-'+world.seed:'online-'+session.room+'-'+me;
function remainingTime(){
  if(solo)return 'Lokale simulatie';
  const ms=session.reset-Date.now()-offsetMs;
  if(ms<=0)return 'Vernieuwen…';
  if(ms<60000)return '< 1 min';
  return Math.floor(ms/3600000)+'u '+Math.floor(ms/60000%60)+'m';
}
function battery(h){
  if(!(h>0&&h<4))return '';
  return '<span class="battery" role="img" aria-label="Gezondheid '+h*25+'%" style="--cells:'+h+'"></span>';
}
function rubbleArt(){return '<span class="rubble">'+outpost(3)+'</span>'}
function rubble(id,cls,pos){
  const n=game.ruins[id];
  const style=pos?'style="left:'+pos[0]+'%;top:'+pos[1]+'%"':'';
  return '<button class="'+cls+' wreck" '+style+' data-do="detail:'+id+'" '+tip(buildingTitle(id,n)+' · puin · herbouw op '+roman[n])+'>'+rubbleArt()+'<small>'+compactNames[id]+' · puin</small></button>';
}
function repairCard(id,item=false){
  if(!game.hp)return '';
  const q=repairQuote(game,id,item);
  if(!q)return '';
  const h=item?q.d.hp:game.hp[id];
  const label=item?relics[id-1]:buildingTitle(id,q.n);
  return '<section><h3>'+esc(label)+'</h3><p>Gezondheid '+h*25+'% → '+(q.ruined?100:(h+1)*25)+'%</p>'+
    (item?'':('<p>Na herstel · '+outputText(id,q.n)+'</p>'))+
    '<p>'+listCost(q.cost)+'</p>'+btn((item?'restoreItem:':'repair:')+id,(q.ruined?'Herbouwen':'Herstellen')+' · 1 actie','primary',unavailable()||!canPay(game,q.cost))+'</section>';
}
function civicControls(){
  return '<div class="civic">'+(game.level[19]?button('estate','Automatisch herstel'):'')+'</div>';
}
function drawGangs(){
  const [tx,ty]=slots[me];
  const bases=[[340,215],[1540,400],[1830,710]];
  const routes=frontier.gangs.map((name,i)=>{
    const [x,y]=mapPoint(bases[i]);
    const approaching=game.routes?.includes(i)||game.raids.some(o=>o.active&&o.gang===i);
    const d='M'+x+' '+y+' Q'+(x+tx)/2+' '+Math.min(y,ty)+' '+tx+' '+ty;
    return '<g fill="#803823"><title>'+name+'</title><path d="M'+x+' '+y+'v-19l16 5-16 5" stroke="#542f21"/><text x="'+(x+4)+'" y="'+(y+12)+'" font-size="12">'+name+'</text>'+
      (approaching?'<path d="'+d+'" stroke="#82391c" stroke-width="2" fill="none" stroke-dasharray="4 6"/><circle r="5"><animateMotion dur="8s" repeatCount="indefinite" path="'+d+'"/></circle>':'')+'</g>';
  }).join('');
  $('fog').insertAdjacentHTML('beforeend',routes);
}
function sheriffPanel(){
  const n=game.level[18];
  const others=roster.filter(r=>r.id!==me);
  if(!others.some(r=>r.id===panelState.target))panelState.target=others[0]?.id??-1;
  let html='';
  if(!n){
    const knows=game.learned.includes(16);
    const reason=game.ruins?.[18]?'Herbouw het '+buildingLink(18)+'.':
      game.academy?.active?.id===16?'Je onderzoekt '+studyLink(16)+'. Nog '+game.academy.active.left+' beurten.':
      knows?'Bouw het '+buildingLink(18)+' via '+jump('buildings','Gebouwen')+'.':
      'Ontwikkel eerst '+studyLink(16)+' in de '+jump('book:16','kennisboom')+'. Bouw daarna het '+buildingLink(18)+'.';
    html='<p class="locked">'+icon('lock',14)+' Sheriff nog niet beschikbaar</p><p>'+reason+'</p>';
  }
  if(n)html+=button('detail:18','Gerechtshof '+roman[n]);
  if(n&&n<3){
    const q=quote(world,game,'build',18);
    html+='<p>Voor '+(n===1?'afkopen':'inhuren')+' heb je '+buildingLink(18,n+1)+' nodig.'+(q?.lock?' '+esc(q.lock):'')+'</p>';
  }
  if(n>=3&&!solo&&others.length){
    html+='<p>Doel <select aria-label="Doeldorp" id="raidTarget">'+others.map(r=>'<option value="'+r.id+'" '+(panelState.target===r.id?'selected':'')+'>'+esc(r.name)+'</option>').join('')+'</select></p>';
    const spent=game.hired===raidPeriod(game);
    html+='<small>'+(spent?'Al ingehuurd in dit tijdvak.':'Eén per tijdvak · prijs in rijkdom. Kans na afkoopkeuze.')+'</small>';
    html+=frontier.jobs.map((name,i)=>btn('order:'+i,name+' · '+Math.round(frontier.chances[i]*100)+'% · '+hirePrice(game,i),'secondary',spent||!game.open||ended()||occupied(game)||game.stock[13]<hirePrice(game,i))).join('');
  }else if(n>=3)html+='<p>Inhuren vereist een ander online dorp.</p>';
  return html+jump('guideInfo','Uitleg over overvallen');
}
function raidGuide(){
  return '<p>Vanaf beurt 6 kunnen Wolf, Raaf en Everzwijn je dorp overvallen. Elke groep mag je dorp één keer per 24 uur treffen.</p>'+
    '<p>Een inval begint vóór de opbrengst van je beurt. Bekijk de gevolgen in de kroniek.</p>'+
    '<p>Onderzoek '+studyLink(16)+' en bouw het '+buildingLink(18)+'.</p>'+
    '<p>I · Eén sheriff woont in je dorp.<br>II · Koop invallen af. Bij afwezigheid betaal je automatisch als je genoeg voorraad hebt.<br>III · Huur rovers in en herken opdrachtgevers.</p>';
}
function decisionCards(){
  const cards=[];
  // Common tools also work in older worlds and after the final turn.
  for(const [key,render] of [['relics',collectibles]]){
    if(panelState.tools.includes(key))cards.push({
      key,title:titles[key],body:panelState.open.includes(key)?render():'',optional:true
    });
  }
  if(game.raidGuide==='pending'){
    cards.push({key:'intro',title:'Je eerste overval',body:raidGuide()+button('guide','Begrepen')});
  }else if(panelState.tools.includes('guideInfo')){
    cards.push({key:'guideInfo',title:'Overvallen',body:raidGuide(),optional:true});
  }
  if(!game.hp||inLobby() || ended())return cards;
  const attacks=game.raids.filter(o=>o.active);
  attacks.forEach((o,i)=>{
    const cost=tribute(game);
    const body='<p>'+esc(frontier.jobs[o.k])+(o.by?' · '+esc(o.by):'')+'</p>'+
      '<p class="raidTime">'+esc(remainingTime())+'</p>'+
      (i?'<p>Beantwoord eerst de vorige inval.</p>':
      (game.level[18]>=2?'<p>Afkoop · '+listCost(cost)+'</p><small>Zonder antwoord betaal je als er voldoende voorraad is.</small>'+btn('pay','Afkopen','primary',!canPay(game,cost)):'')+
      button('allow','Laten doorgaan'));
    cards.push({key:'attack'+o.id,title:frontier.gangs[o.gang]+' · inval '+(i+1)+'/'+attacks.length,body});
  });
  const utility=(key,title,body)=>cards.push({key,title,body,optional:true});
  if(panelState.tools.includes('estate')&&game.level[19]){
    const repairs=game.hp.flatMap((h,id)=>h>0&&h<4?[compactNames[id]+' · '+h*25+'%']:[]);
    utility('estate','Rentmeester','<p>'+Math.floor(game.level[19]*health(game,19))+' herstelpunt(en) per beurt · 25% per punt</p><label><input id="upkeep" type="checkbox" '+(game.upkeep?'checked':'')+'> Automatisch herstellen</label><p>'+esc(repairs.join(' · ')||'Geen beschadigde gebouwen')+'</p><small>Vanaf de volgende beurt. Herbouw puin zelf via '+jump('buildings','Gebouwen')+'.</small>'+button('detail:19','Gebouw bekijken'));
  }
  if(panelState.tools.includes('item')&&panelState.item)utility('item','Voorwerp',repairCard(panelState.item,true)||'Volledig hersteld');
  return cards;
}
function saveDeck(){
  try{localStorage.setItem('wx:cards:'+panelState.room,JSON.stringify({tools:panelState.tools,item:panelState.item,pins:panelState.pins,open:panelState.open,known:panelState.known,hidden:panelState.hidden}))}catch{}
}
function renderPanels(){
  const p=panelState;
  const previous=new Map();
  if(p.room===windowKey()){
    for(const node of deck.children){
      previous.set(node.dataset.card,{
        scroll:node.querySelector('.choiceBody').scrollTop,
        details:node.querySelector('details')?.open
      });
    }
  }
  if(p.room!==windowKey()){
    let saved;
    try{saved=JSON.parse(localStorage.getItem('wx:cards:'+windowKey()))}catch{}
    Object.assign(p,{room:windowKey(),known:[],pins:[],open:[],tools:[],hidden:[],target:-1,item:null},saved||{});
  }
  const cards=decisionCards(),keys=cards.map(c=>c.key);
  const old=p.known;
  p.known=keys;
  p.open=p.open.filter(k=>keys.includes(k));
  p.hidden=p.hidden.filter(k=>keys.includes(k));
  p.pins=p.pins.filter(k=>keys.includes(k));
  const first=cards.find(c=>!c.optional&&!old.includes(c.key)&&!p.open.includes(c.key));
  if(first&&(!auto||first.key==='intro')&&!p.open.some(k=>k.startsWith('attack')))p.open.unshift(first.key);
  if(keys.includes('intro')&&!old.includes('intro')&&auto){clearInterval(auto);auto=null;turnBar();$('controls').querySelector('[data-do=auto]').textContent='Simuleren'}
  const card=k=>cards.find(c=>c.key===k);
  dock.innerHTML=cards.filter(c=>!p.hidden.includes(c.key)&&!p.open.includes(c.key)).map(c=>
    '<button data-window="open" data-key="'+c.key+'">'+esc(c.title)+'</button>').join('');
  deck.innerHTML=p.open.map(k=>{
    const c=card(k);
    return '<section class="choice" role="dialog" aria-label="'+esc(c.title)+'" data-card="'+k+'" tabindex="-1"><div class="choiceTitle"><strong>'+esc(c.title)+'</strong><button data-window="pin" aria-pressed="'+p.pins.includes(k)+'" aria-label="Vastzetten">◆</button><button data-window="min" aria-label="Minimaliseren">−</button>'+(c.optional?'<button data-window="hide" aria-label="Sluiten">×</button>':'')+'</div><div class="choiceBody">'+c.body+'</div></section>';
  }).join('');
  for(const node of deck.children){
    const state=previous.get(node.dataset.card);
    if(!state)continue;
    const details=node.querySelector('details');
    if(details)details.open=!!state.details;
    node.querySelector('.choiceBody').scrollTop=state.scroll;
  }
  saveDeck();
}
function openCard(key){
  closeView();
  if(toolKeys.includes(key)&&!panelState.tools.includes(key))panelState.tools.push(key);
  panelState.open=[key,...panelState.open.filter(k=>k!==key)];
  renderPanels();
  deck.scrollLeft=0;
  deck.firstElementChild?.focus({preventScroll:true});
}
function collapseCard(k){
  panelState.open=panelState.open.filter(x=>x!==k);
  panelState.pins=panelState.pins.filter(x=>x!==k);
  renderPanels();
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-window]');
  if(b){
    const k=b.dataset.key||b.closest('[data-card]').dataset.card;
    if(b.dataset.window==='open')return openCard(k);
    if(b.dataset.window==='pin'){
      panelState.pins=panelState.pins.includes(k)?panelState.pins.filter(x=>x!==k):[...panelState.pins,k];
      return renderPanels();
    }
    if(b.dataset.window==='hide'){panelState.hidden.push(k);panelState.tools=panelState.tools.filter(t=>t!==k)}
    return collapseCard(k);
  }
  const tool=e.target.closest('[data-do]')?.dataset.do.split(':')[0];
  if(e.target.closest('#decisionDeck .jump')&&!toolKeys.includes(tool)&&!['study','detail'].includes(tool)){
    const card=e.target.closest('[data-card]');
    if(card&&!panelState.pins.includes(card.dataset.card))collapseCard(card.dataset.card);
  }
  if(!toolKeys.includes(tool)&&!e.target.closest('#decisionDeck,#panel')&&panelState.open.length){
    panelState.open=panelState.open.filter(k=>panelState.pins.includes(k));
    renderPanels();
  }
},true);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('panel').open&&panelState.open.length)collapseCard(e.target.closest('[data-card]')?.dataset.card||panelState.open[0]);
});
document.addEventListener('change',async e=>{
  if(e.target.id==='raidTarget')panelState.target=Number(e.target.value);
  if(e.target.id!=='upkeep'||busy)return;
  busy=true;
  try{await command({op:'upkeep',enabled:e.target.checked})}
  catch(error){report(error.message);renderPanels()}
  finally{busy=false}
});
async function panelAction(op,id){
  if(op==='guideInfo'&&game.raidGuide==='pending'){openCard('intro');return true}
  if(op==='bonus'||op==='sheriff'){
    pause();closeView();
    railState.mobileOpen=!(railState.mobileOpen&&railState.right===op&&document.activeElement?.closest('#rightTabs'));
    railState.right=op;drawCouncil();
    $('councilBody').scrollTop=0;
    return true;
  }
  if(toolKeys.includes(op)){
    pause();
    if(op==='item')panelState.item=id;
    openCard(op);return true;
  }
  if(op==='defend'){openCard('attack'+unresolved(game).id);return true}
  if(op==='allow'||op==='pay'){
    const pending=unresolved(game);
    if(pending)await command({op:'answer',id:pending.id,pay:op==='pay'});
    if(occupied(game))openCard('attack'+unresolved(game).id);
    return true;
  }
  if(op==='order'){
    const cost=hirePrice(game,id),target=roster.find(r=>r.id===panelState.target);
    const warning=!game.level[16]&&game.stock[13]-cost<250?' Je houdt minder dan 250 rijkdom over voor je landhuis.':'';
    const effect=['Je krijgt de helft van de buit.','Een voorwerp wisselt van dorp.','Tot 90 rijkdom. Falen kost 1 aanzien.','Eén dode. Falen kost 1 aanzien.'][id];
    if(target&&confirm(frontier.jobs[id]+' · '+target.name+' voor '+cost+' rijkdom? '+effect+warning+' De inzet blijft betaald bij falen of afkoop.')){
      await command({op:'hire',id:target.id,kind:id,cost});
    }
    return true;
  }
  return false;
}
