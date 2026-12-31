const titles={
  research:'Kennis',map:'Kaart',village:'Dorp',book:'Kennis',trade:'Handel',log:'Kroniek',atlas:'Gebouwen',
  detail:'Gebouwen',friends:'Ranglijst',bonus:'Aan het hof',relics:'Verzamelingen',
  online:'Online spelen',codes:'Wereld en herstel',settings:'Instellingen',account:'Kroniek en collectie',help:'Speluitleg'
};
const button=(k,label,disabled=false)=>btn(k,label,'secondary',disabled);
const unavailable=()=>ended() || !balance();
const listCost=c=>Object.entries(c).map(([k,n])=>`<span class="${game.stock[k]<n?'bad':''}">${fmt(n)} ${goods[k]}</span>`).join(' · ')||'Gratis';
const options=(names,selected=0)=>names.map((n,i)=>`<option value="${i}" ${i===selected?'selected':''}>${esc(n)}</option>`).join('');
const choices=(labels,key)=>'<div class="tabs">'+labels.map((v,i)=>btn(key+':'+i,v,i===sub?'chosen':'')).join('')+'</div>';
const thumb=id=>id?`<span class="relic" style="background-position:${(id-1)%10/9*100}% ${Math.floor((id-1)/10)/9*100}%" title="${esc(relics[id-1])}"></span>`:'';
const namesPopulation=['Boeren','Burgers','Monniken','Nonnen'];

function ornaments(s,x,y,mine) {
  if (scale<0.72) return '';
  const offsets=[[-73,-62],[76,-53],[81,53],[-80,46],[22,-23]];
  return [...(s.slots||[0,0,0,0]),world.heritage].map((id,i)=>{
    const [u,v]=offsets[i];
    return id?`<button class="sat" data-do="relics" style="${where(x+u,y+v)};--size:${24*scale}px" title="${esc(relics[id-1])}">${thumb(id)}</button>`:'';
  }).join('');
}

function benefit(i,n) {
  const b=buildings[i], entry=b.levels[n-1]||b.levels[0], v=entry.value;
  const benefits=[
    v+' hout',v+' steen',v[0]+' graan en '+v[1]+' gerst','ruimte voor '+v+' boeren',
    v+' wild vlees','ruimte voor '+v+' burgers',v[0]+' erts, '+v[1]+' koper en '+v[2]+' tin',
    v+' klei',v+' baksteen uit klei en hout',v+' wol/linnen','+'+v+'% verkoopprijs',
    v+' religie en een pastoor',v+' brons uit koper en tin',v+' smeedijzer uit erts',
    'ruimte voor '+v+' monniken en '+v+' nonnen',v+' religie × '+(n===2?'1,8':'1,5'),
    n===2?'+20% aanzien':'de heer verzamelt aanzien',v+' religie × '+(n===2?'3,2':'2,5')
  ];
  return entry.label+' · '+benefits[i];
}

function detail(id) {
  const b=buildings[id],lv=game.level[id],q=quote(world,game,'build',id);
  return `<section><div class="spread"><h3>${buildingArt(id)} ${b.name}</h3><small>${roman[lv]} / ${roman[b.levels.length]}</small></div>
    ${lv?'<p>'+benefit(id,lv)+'</p>':''}
    ${q?'<p>'+benefit(id,lv+1)+'</p><p>'+listCost(q.cost)+'</p>'+
      (q.lock?(game.learned.includes(b.study)?esc(q.lock):button('book:'+b.study,'Kennis · '+q.lock)):btn('build:'+id,lv?'Verbeteren · 1 beurt':'Bouwen · 1 beurt','primary',!q.ready||unavailable())):'Voltooid'}
    </section>`;
}

function rewards() {
  const used=k=>game.days[k]===day() || ended();
  const free=(!used('free') && age(game.turn)>=2) || game.coupons;
  return `<p>Iedere speldag van 24 uur krijg je nieuwe geschenken. Deze kosten geen beurt.</p>
    <section><h3>Gunst van de koning · +${fmt(game.favor/10)}%</h3>
    <p>+${hasMod(world,3)?'0,5':'0,1'}% productie per dag tot ${cap(world)/10}%.</p>
    ${button('favor',used('favor')?'Vandaag ontvangen':'Gunst vragen',used('favor')||game.favor>=cap(world))}</section>
    <section><h3>Koninklijke voorraad</h3><p>15 tot 30 stuks van één basisgoed.</p>
    ${button('gift',used('gift')?'Vandaag ontvangen':'Geschenk ophalen',used('gift'))}</section>
    <section><h3>Vrije bouwmeester</h3><p>Vanaf tijdperk III dagelijks één bestaand gebouw gratis verbeteren. Extra tegoed · ${game.coupons}</p>
    ${free?buildings.map((b,i)=>game.level[i]&&quote(world,game,'build',i)?.lock===''?button('free:'+i,benefit(i,game.level[i]+1),ended()):'').join(''):''}</section>${button('relics','Verzamelingen')}`;
}

function collectibles() {
  const owned=[...new Set([...game.finds,...session.items])];
  return `<p>${owned.length} van 99 · kans van 1 op 999.999 per actieve beurt en handmatig hofgeschenk. ${solo?'Lokale vondsten blijven in deze simulatie.':session.linked?'Dit dorp is gekoppeld.':'Koppel je e-mailadres voor blijvend bezit in andere werelden.'}</p>
  ${!solo?button('account','Mijn collectie'):''}
  <p>${choices(['NW','NO','ZO','ZW',...(me===0?['Werelderfgoed']:[])],'relics')}</p>
  ${button('place:0','Vak leegmaken')}
  <div class="collection">${relics.map((name,i)=>btn('place:'+(i+1),thumb(i+1)+'<small>'+name+'</small>','',!owned.includes(i+1),name)).join('')}</div>
  <a download="fluff_spritesheet.png" href="@fluff_spritesheet.png@">Spriteblad opslaan</a>`;
}

function friends() {
  const rows=solo?[{name:game.name,fame:game.stock[15],pop:population(game),id:0,turn:game.turn}]:roster;
  return (ended()?'<section><h3>'+esc(rows[world.end.winner].name)+' wint</h3>'+world.end.reason+'</section>':'')+
    (solo?button('online','Online spelen'):button('codes','Wereldcode en herstel'))+
    '<p>'+world.mods.map(i=>modifiers[i-1]).join(' · ')+'</p>'+
    [...rows].sort((a,b)=>b.fame-a.fame).map(r=>`<section class="spread"><b>${esc(r.name)}${r.id===me?' · jij':''}</b><span>${r.pop} inwoners · beurt ${r.turn} · ${fmt(r.fame)} aanzien</span></section>`).join('');
}

