const titles={
  restore:'Verder spelen',research:'Kennis',map:'Kaart',village:'Dorp',book:'Kennis',trade:'Handel',log:'Kroniek',
  detail:'Gebouwen',friends:'Ranglijst',bonus:'Aan het hof',relics:'Verzamelingen',
  online:'Online spelen',codes:'Wereld en herstel',settings:'Instellingen',account:'Kroniek en collectie',help:'Speluitleg'
};
const button=(k,label,disabled=false)=>btn(k,label,'secondary',disabled);
const unavailable=()=>ended() || !balance() || !actionsLeft(game);
const listCost=c=>Object.entries(c).map(([k,n])=>`<span class="${game.stock[k]<n?'bad':''}">${fmt(n)} ${goods[k]}</span>`).join(' · ')||'Gratis';
const options=(names,selected=0)=>names.map((n,i)=>`<option value="${i}" ${i===selected?'selected':''}>${esc(n)}</option>`).join('');
const choices=(labels,key)=>'<div class="tabs">'+labels.map((v,i)=>btn(key+':'+i,v,i===sub?'chosen':'')).join('')+'</div>';
const thumb=id=>id?`<span class="relic" style="background-position:${(id-1)%10/9*100}% ${Math.floor((id-1)/10)/9*100}%" title="${esc(relics[id-1])}"></span>`:'';
const namesPopulation=['Boeren','Burgers','Monniken','Nonnen','Sheriff'];

function benefit(i,n) {
  const b=buildings[i], entry=b.levels[n-1]||b.levels[0], v=entry.value;
  const benefits=[
    v+' hout',v+' steen',v[0]+' graan en '+v[1]+' gerst','ruimte voor '+v+' boeren',
    v+' wild vlees','ruimte voor '+v+' burgers',v[0]+' erts, '+v[1]+' koper en '+v[2]+' tin',
    v+' klei',v+' baksteen uit klei en hout',v+' wol/linnen','+'+v+'% verkoopprijs'+(game.hp?' en '+n+' transacties':''),
    v+' religie en een pastoor',v+' brons uit koper en tin',v+' smeedijzer uit erts',
    'ruimte voor '+v+' monniken en '+v+' nonnen',v+' religie × '+(n===2?'1,8':'1,5'),
    n===2?'+20% aanzien':'de heer verzamelt aanzien',v+' religie × '+(n===2?'3,2':'2,5'),
    ['','1 sheriff','Afkopen','Inhuren en opdrachtgever herkennen'][n],
    n+' herstelpunt(en) per beurt'
  ];
  return buildingTitle(i,n)+' · '+benefits[i];
}

function buildingTitle(id,n) {
  const b=buildings[id];
  return b.name+' '+roman[n]+' - '+b.levels[n-1].label;
}

// Inline references always point to a real page, detail card or overview.
function jump(action,label,hint=''){
  return '<button type="button" class="jump" data-do="'+action+'" '+
    (hint?tip(label+' · '+hint):'')+'>'+esc(label)+'</button>';
}
function studyLink(id){
  const t=studies[id];
  if(!id)return esc(t.name);
  const description=id===18?'Koorzang levert eenmalig 1 religie op.':id===16?'Opent het gerechtshof en de sheriff. Vanaf niveau II kun je invallen afkopen en vanaf III rovers inhuren en hun opdrachtgever herkennen.':
    id===17?'Opent het rentmeestershuis voor automatisch herstel.':'Opent '+unlocks(id)+'.';
  const q=quote(world,game,'learn',id);
  return jump('study:'+id,t.name,description+'\\n'+(q?[shortage(q),q.lock].filter(Boolean).join(' · '):'Al ontdekt'));
}
function buildingLink(id,n=0){
  const level=n||game.ruins?.[id]||game.level[id]||1;
  return jump('detail:'+id,buildings[id].name+(n?' '+roman[n]:''),benefit(id,level));
}
function requirements(id,n,links=false) {
  const b=buildings[id];
  const required=[(links?studyLink(b.study):studies[b.study].name)+(game.learned.includes(b.study)?' ✓':'')];
  if (n>1) required.push(b.name+' '+roman[n-1]);
  if (id===10&&n===4)required.push(links?studyLink(14):'Leenstelsel');
  if (id===15) required.push(links?buildingLink(11,1):'Kapel I');
  if (id===17) required.push(links?buildingLink(15,1):'Kerk I');
  return required.join(' · ');
}

function outputText(id,n) {
  const description=k=>benefit(id,k).split(' · ')[1];
  return (n>1?description(n-1)+' → ':'')+description(n);
}

function buildCard(id,n,q,interactive=false) {
  const b=buildings[id];
  const target={...game,level:game.level.slice()};
  target.level[id]=n-1;
  const cost=(q||quote(world,target,'build',id)).cost;
  const action=!interactive?'':!q?'<strong>Hoogste niveau</strong>':
    !game.learned.includes(b.study)?'Onderzoek '+studyLink(b.study)+' in de '+jump('book:'+b.study,'kennisboom')+'.':
    q.lock?esc(q.lock):btn('build:'+id,n>1?'Verbeteren · 1 actie':'Bouwen · 1 actie','primary',!q.ready||unavailable());
  return '<section class="buildCard"><h3>'+buildingArt(id)+buildingTitle(id,n)+'</h3>'+
    '<p><b>Opbrengst</b>'+outputText(id,n)+'</p>'+
    '<p><b>Bouwkosten</b>'+listCost(cost)+' · '+jump('stock','Voorraad')+'</p>'+
    '<p><b>Vereisten</b>'+requirements(id,n,true)+'</p>'+action+'</section>';
}

function detail(id) {
  const q=quote(world,game,'build',id);
  const repair=repairCard(id);
  if(game.hp?.[id]===0)return repair;
  return repair+buildCard(id,game.level[id]+Number(!!q),q,true)+(id===19?button('estate','Herstel instellen'):id===18?button('sheriff','Gerechtshof openen'):'');
}

function rewards(){
  const blocked=occupied(game)||inLobby()||ended()||game.turn>=rules.turns;
  const taken=k=>game.days[k]===day();
  const limit=cap(world),step=hasMod(world,3)?5:1;
  const action=(op,title,hint,why='')=>{
    const help=[title,hint,why].filter(Boolean).join('\\n');
    return '<span class="courtAction" '+tip(help)+(why||blocked?' tabindex="0"':'')+'>'+
      btn(op,title+(why?' · '+why:''),'secondary',blocked||!!why)+'</span>';
  };
  const gifts=action('favor','Gunst vragen','+'+fmt(Math.min(step,limit-game.favor)/10)+'% productie. Nu +'+fmt(game.favor/10)+'%, maximaal +'+fmt(limit/10)+'%.',game.favor>=limit?'Maximum':taken('favor')?'Ontvangen':'')+
    action('gift','Geschenk ophalen','Ontvang 15 tot 30 hout, steen, graan, gerst of wild vlees.',taken('gift')?'Ontvangen':'');
  const free=game.coupons||(!taken('free')&&age(turnNumber(game))>=2);
  const upgrades=free?game.level.map((level,i)=>level&&quote(world,game,'build',i)?.lock===''?
    action('free:'+i,'Verbeter '+compactNames[i]+' naar '+roman[level+1],outputText(i,level+1)+' · Gratis'):'').join(''):'';
  const why=free?'Geen verbetering mogelijk':taken('free')?'Vandaag gebruikt':'Vanaf tijdperk III';
  return '<p>Dagelijks · geen actie nodig</p>'+gifts+'<h3>Bouwmeester'+(game.coupons?' · '+game.coupons+' extra':'')+'</h3>'+
    (upgrades||action('free','Gratis verbeteren','Verhoog één bestaand gebouw met één niveau.',why))+
    '<p>'+jump('buildings','Gebouwen')+' · '+jump('relics','Verzamelingen')+'</p>';
}

function neighbours(id) {
  const adjacent=[id-10,id+10];
  if ((id-1)%10!==0) adjacent.push(id-1);
  if (id%10!==0) adjacent.push(id+1);
  return adjacent.filter(n=>n>0&&n<=relics.length);
}

function collectibles() {
  const pending=pendingMoments(game);
  const own=new Set(game.finds);
  const owned=new Set([...own,...session.items]);
  const known=new Set([...owned].flatMap(neighbours));
  const cells=relics.map((name,i)=>{
    const id=i+1;
    if(game.history?.includes(id)&&!own.has(id))return '<span class="nearby" title="'+esc(name)+(game.lost.includes(id)?' · Verloren':' · Gestolen')+'">'+thumb(id)+'<b>×</b></span>';
    if (owned.has(id)||known.has(id)) {
      const cls=own.has(id)?'owned':owned.has(id)?'archive':'nearby';
      return `<span class="${cls}" tabindex="0" title="${esc(name)}" aria-label="${esc(name)}">${thumb(id)}${own.has(id)?'<b>✓</b>':''}</span>`;
    }
    return `<span class="unknown" aria-label="Onbekend voorwerp ${id}">?</span>`;
  }).join('');
  const canReveal=!inLobby() && pending.length>0 && !ended() && game.turn<rules.turns && (game.history||game.finds).length<relics.length&&!occupied(game);
  const last=game.displays.at(-1);
  const progress=milestones.map(m=>`<li>${game.moments[m.key]===undefined?m.need:
    game.moments[m.key]===0?m.title+' · klaar':m.title+' · '+esc(relics[game.moments[m.key]-1])}</li>`).join('');
  return `<div><b>${owned.size} van ${relics.length} gevonden</b>${btn('unveil','Onthul voorwerp'+(canReveal?' ('+pending.length+')':''),'primary',!canReveal)}</div>
    <p>${canReveal?pending[0].title:ended()?'Spel afgelopen':pending.length||milestones.every(m=>game.moments[m.key])?'Alle bijzondere momenten zijn voorbij.':'Wacht op een bijzonder moment in je dorp.'}</p>
    <div class="collection">${cells}</div>
    <details><summary>Bijzondere momenten · ${Object.keys(game.moments).length}/${milestones.length}</summary><ul>${progress}</ul></details>
    <p>${game.hp?'Een intact voorwerp geeft 1 aanzien en 0,05 per beurt. Schade verlaagt beide. × betekent verloren of gestolen.':'Elk nieuw voorwerp geeft 1 aanzien.'} Grijze buren zijn nog niet gevonden.</p>
    ${last?jump('village','Bekijk '+relics[last.id-1]+' in Dorp'):''}
    <p>✓ In dit dorp · Extra vondstkans per gespeelde beurt of hofgeschenk · 1 op 999.999. ${game.hp?'Vondsten blijven in deze wereld.':solo?'Vondsten blijven in deze simulatie.':session.linked?'Dit dorp is gekoppeld.':'Koppel je account om je verzameling te bewaren.'}</p>
    ${!solo&&!game.hp?button('account','Mijn collectie'):''}`;
}

// Reserved spaces between buildings. The server selects a free spot once.
const displaySites=[[9,17],[29,10],[50,32],[91,14],[32,58],[59,88],[66,57],[9,70],[80,40],[93,66]];
function villageFinds() {
  return game.displays.map(({id,spot,source,hp})=>{
    const [x,y]=displaySites[spot]||[5+((spot-10)%18)*5.25,94-Math.floor((spot-10)/18)*3];
    const label=relics[id-1]+(hp?' · '+hp*25+'% · '+fmt(hp/4)+' aanzien':source==='legacy'?'':' · +1 aanzien');
    return `<button data-do="${hp<4?'item:'+id:'relics'}" class="keepsake" style="left:${x}%;top:${y}%" ${tip(label)}>${thumb(id)}${battery(hp)}</button>`;
  }).join('');
}

