const titles={
  research:copy.ui.kennis,map:copy.ui.kaart,village:copy.ui.dorp,book:copy.ui.kennis,trade:copy.ui.handel,log:copy.ui.kroniek,
  detail:copy.ui.gebouwen,friends:copy.ui.ranglijst,bonus:copy.ui.aanHetHof,relics:copy.ui.verzamelingen,
  online:copy.ui.onlineSpelen,codes:copy.ui.wereldEnHerstel,settings:copy.ui.instellingen,account:copy.ui.kroniekEnCollectie,help:copy.ui.speluitleg
};
const button=(k,label,disabled=false)=>btn(k,label,'secondary',disabled);
const unavailable=()=>ended() || !balance() || !actionsLeft(game);
const listCost=c=>Object.entries(c).map(([k,n])=>`<span class="${game.stock[k]<n?'bad':''}">${fmt(n)} ${goods[k]}</span>`).join(' · ')||copy.ui.gratis;
const options=(names,selected=0)=>names.map((n,i)=>`<option value="${i}" ${i===selected?'selected':''}>${esc(n)}</option>`).join('');
const choices=(labels,key)=>'<div class="tabs">'+labels.map((v,i)=>btn(key+':'+i,v,i===sub?'chosen':'')).join('')+'</div>';
const thumb=id=>id?`<span class="relic" style="background-position:${(id-1)%10/9*100}% ${Math.floor((id-1)/10)/9*100}%" title="${esc(relics[id-1])}"></span>`:'';
const namesPopulation=copy.world.population;

function benefitDescription(i,n){
  const b=buildings[i], entry=b.levels[n-1]||b.levels[0], v=entry.value;
  const text=copy.buildings;
  const names=['wood','stone','fields','farms','hunting','housing','mine','clay',
    'bricks','cloth','trade','chapel','bronze','iron','abbey','church','manor','church','sheriff','steward'];
  if(i===18 && n>1)return n===2?copy.ui.afkopen:copy.ui.inhurenEnOpdrachtgeverHerkennen;
  if(i===16){
    const base=n>1||v!==1?words(text.castle,{bonus:sign((v-1)*100)}):text.manor;
    return game.expanded&&timing(game).turns>200?base+' · Automatische opbrengst bij deze speelduur × '+fmt(manorRate(game)):base;
  }
  const values=Array.isArray(v)?{first:fmt(v[0]),second:fmt(v[1]),third:fmt(v[2]??0)}:{value:fmt(v)};
  if(i===15||i===17)values.multiplier=fmt(entry.multiplier);
  if(i===21)return 'Tot '+v+' vlees van vee per beurt · 1 gerst per vlees';
  if(i===22)return 'Beschermt '+v+' per voedselsoort tegen roof';
  if(i===23)return 'Maak gereedschap voor +'+v+'% op akkers en mijn gedurende 12 oogsten';
  if(i>=20)values.resource=goods[b.produces].toLowerCase();
  const result=words(text[names[i]??'production'],values);
  return i===10&&game.hp ? result+' '+words(text.transactions,{level:n}) : result;
}

function benefit(i,n){
  return buildingTitle(i,n)+' · '+benefitDescription(i,n);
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
  const description=t.reward||game.expanded&&id===17?unlocks(id):id===16?copy.ui.opentHetGerechtshofEnDeSheriff:
    id===17?copy.ui.opentHetRentmeestershuisVoorAutomatischHerstel:(copy.ui.opent+' ')+unlocks(id)+'.';
  const q=quote(world,game,'learn',id);
  return jump('study:'+id,t.name,description+'\n'+(q?[shortage(q),q.lock].filter(Boolean).join(' · '):copy.ui.alOntdekt));
}
function buildingLink(id,n=0){
  const level=n||game.ruins?.[id]||game.level[id]||1;
  return jump('detail:'+id,buildings[id].name+(n?' '+roman[n]:''),benefit(id,level));
}
function requirements(id,n,links=false) {
  const b=buildings[id];
  const required=[(links?studyLink(b.study):studies[b.study].name)+(game.learned.includes(b.study)?' ✓':'')];
  if (n>1) required.push(b.name+' '+roman[n-1]);
  const other=b.levels[n-1].requiresStudy;
  if(other!=null)required.push(links?studyLink(other):studies[other].name);
  if(b.requiresBuilding!=null)required.push(links?buildingLink(b.requiresBuilding,1):buildings[b.requiresBuilding].name+' I');
  return required.join(' · ');
}

function outputText(id,n) {
  const description=k=>benefitDescription(id,k);
  return (n>1?description(n-1)+' → ':'')+description(n);
}

function buildTime(id,n){
  const turns=buildings[id].levels[n-1].duration;
  return game.academy&&turns?' · '+words(copy.buildings.duration,{turns}):'';
}

function buildCard(id,n,q,interactive=false) {
  const b=buildings[id];
  const target={...game,level:game.level.slice()};
  target.level[id]=n-1;
  const cost=(q||quote(world,target,'build',id)).cost;
  const action=!interactive?'':!q?'<strong class="prose">'+esc(copy.ui.hoogsteNiveau)+'</strong>':
    !game.learned.includes(b.study)?(copy.ui.onderzoek+' ')+studyLink(b.study)+' in de '+jump('book:'+b.study,'kennisboom')+'.':
    q.lock?esc(q.lock):btn('build:'+id,n>1?copy.ui.verbeteren1Actie:copy.ui.bouwen1Actie,'primary',!q.ready||unavailable());
  return '<section class="buildCard"><h3>'+buildingArt(id)+buildingTitle(id,n)+'</h3>'+
    '<p><b>'+copy.ui.opbrengst.replace(/ ·$/,'')+'</b>'+outputText(id,n)+'</p>'+
    '<p><b>'+copy.ui.bouwkosten.replace(/ ·$/,'')+'</b>'+listCost(cost)+buildTime(id,n)+' · '+jump('stock',copy.ui.voorraad)+'</p>'+
    '<p><b>'+copy.ui.vereisten.replace(/ ·$/,'')+'</b>'+requirements(id,n,true)+'</p>'+action+'</section>';
}

function detail(id) {
  const q=quote(world,game,'build',id);
  const repair=repairCard(id);
  if(game.hp?.[id]===0)return repair;
  return repair+buildCard(id,game.level[id]+Number(!!q),q,true)+(id===19?button('estate',copy.ui.herstelInstellen):id===18?button('sheriff',copy.ui.gerechtshofOpenen):'');
}

function rewards(){
  const blocked=occupied(game)||inLobby()||ended()||game.turn>=timing(game).turns;
  const taken=k=>game.days[k]===day();
  const limit=cap(world),step=hasMod(world,3)?5:1;
  const action=(op,title,hint,why='')=>{
    const help=[title,hint,why].filter(Boolean).join('\n');
    return '<span class="courtAction" '+tip(help)+(why||blocked?' tabindex="0"':'')+'>'+
      btn(op,title+(why?' · '+why:''),'secondary',blocked||!!why)+'</span>';
  };
  const gifts=action('favor',copy.ui.gunstVragen,'+'+fmt(Math.min(step,limit-game.favor)/10)+'% productie. Nu +'+fmt(game.favor/10)+'%, maximaal +'+fmt(limit/10)+'%.',game.favor>=limit?copy.ui.maximum:taken('favor')?copy.ui.ontvangen:'')+
    action('gift',copy.ui.geschenkOphalen,words(copy.help.gift,{min:balanceConfig.giftMin,max:balanceConfig.giftMax}),taken('gift')?copy.ui.ontvangen:'');
  const free=game.coupons||(!taken('free')&&age(turnNumber(game),game)>=2);
  const upgrades=free?game.level.map((level,i)=>level&&quote(world,game,'build',i)?.lock===''?
    action('free:'+i,(copy.ui.verbeter+' ')+compactNames[i]+' naar '+roman[level+1],outputText(i,level+1)+' · Gratis'):'').join(''):'';
  const why=free?copy.ui.geenVerbeteringMogelijk:taken('free')?copy.ui.vandaagGebruikt:copy.ui.vanafTijdperkIii;
  return '<p class="prose">'+esc(copy.ui.dagelijksGeenActieNodig)+'</p>'+gifts+'<h3>Bouwmeester'+(game.coupons?' · '+game.coupons+' extra':'')+'</h3>'+
    (upgrades||action('free',copy.ui.gratisVerbeteren,copy.ui.verhoogEenBestaandGebouwMetEen,why))+
    '<p>'+jump('buildings',copy.ui.gebouwen)+' · '+jump('relics',copy.ui.verzamelingen)+'</p>';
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
  const canReveal=!inLobby() && pending.length>0 && !ended() && game.turn<timing(game).turns && (game.history||game.finds).length<relics.length&&!occupied(game);
  const last=game.displays.at(-1);
  const progress=milestones.map(m=>`<li>${game.moments[m.key]===undefined?m.need:
    game.moments[m.key]===0?m.title+' · klaar':m.title+' · '+esc(relics[game.moments[m.key]-1])}</li>`).join('');
  return `<div><b>${owned.size} van ${relics.length} gevonden</b>${btn('unveil',copy.ui.onthulVoorwerp+(canReveal?' ('+pending.length+')':''),'primary',!canReveal)}</div>
    <p>${canReveal?pending[0].title:ended()?copy.ui.spelAfgelopen:pending.length||milestones.every(m=>game.moments[m.key])?copy.ui.alleBijzondereMomentenZijnVoorbij:copy.ui.wachtOpEenBijzonderMomentIn}</p>
    ${game.expanded?'<ul>'+game.displays.map(d=>{
      const b=bonusByItem.get(d.id);
      return '<li>'+esc(relics[d.id-1])+' · '+(b.once?(d.source==='roof'?'Geen tweede bonus':'Eenmalig +'+fmt(b.amount)+' '+goods[b.good]):'+'+(b.amount*d.hp/4).toLocaleString('nl-NL',{maximumFractionDigits:4})+' '+goods[b.good]+' per beurt')+'</li>';
    }).join('')+'</ul>':''}
    <div class="collection">${cells}</div>
    <details><summary>Bijzondere momenten · ${Object.keys(game.moments).length}/${milestones.length}</summary><ul>${progress}</ul></details>
    <p>${game.hp?words(copy.help.collection,{income:fmt(itemRate(game))}):copy.ui.elkNieuwVoorwerpGeeft1Aanzien} Grijze buren zijn nog niet gevonden.</p>
    ${last?jump('village',(copy.ui.bekijk+' ')+relics[last.id-1]+' in Dorp'):''}
    <p>✓ In dit dorp · Extra vondstkans per gespeelde beurt of hofgeschenk · 1 op 999.999. ${game.hp?copy.ui.vondstenBlijvenInDezeWereld:solo?copy.ui.vondstenBlijvenInDezeSimulatie:session.linked?copy.ui.ditDorpIsGekoppeld:copy.ui.koppelJeAccountOmJeVerzameling}</p>
    ${!solo&&!game.hp?button('account',copy.ui.mijnCollectie):''}`;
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
