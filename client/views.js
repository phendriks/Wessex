const titles={
  research:'Kennis',map:'Kaart',village:'Dorp',book:'Kennis',trade:'Handel',log:'Kroniek',atlas:'Gebouwen',
  detail:'Gebouwen',friends:'Ranglijst',bonus:'Aan het hof',relics:'Verzamelingen',
  online:'Online spelen',codes:'Wereld en herstel',settings:'Instellingen',account:'Kroniek en collectie',help:'Speluitleg'
};
const button=(k,label,disabled=false)=>btn(k,label,'secondary',disabled);
const unavailable=()=>ended() || !balance() || !actionsLeft(game);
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
      (q.lock?(game.learned.includes(b.study)?esc(q.lock):button('book:'+b.study,'Kennis · '+q.lock)):btn('build:'+id,lv?'Verbeteren · 1 actie':'Bouwen · 1 actie','primary',!q.ready||unavailable())):'Voltooid'}
    </section>`;
}

function rewards() {
  const used=k=>game.days[k]===day() || ended() || game.turn>=rules.turns;
  const free=(!used('free') && age(turnNumber(game))>=2) || game.coupons;
  return `<p>Iedere speldag van 24 uur krijg je nieuwe geschenken. Deze kosten geen actie.</p>
    <section><h3>Gunst van de koning · +${fmt(game.favor/10)}%</h3>
    <p>+${hasMod(world,3)?'0,5':'0,1'}% productie per dag tot ${cap(world)/10}%.</p>
    ${button('favor',used('favor')?'Vandaag ontvangen':'Gunst vragen',used('favor')||game.favor>=cap(world))}</section>
    <section><h3>Koninklijke voorraad</h3><p>15 tot 30 stuks van één basisgoed.</p>
    ${button('gift',used('gift')?'Vandaag ontvangen':'Geschenk ophalen',used('gift'))}</section>
    <section><h3>Vrije bouwmeester</h3><p>Vanaf tijdperk III dagelijks één bestaand gebouw gratis verbeteren. Extra tegoed · ${game.coupons}</p>
    ${free?buildings.map((b,i)=>game.level[i]&&quote(world,game,'build',i)?.lock===''?button('free:'+i,benefit(i,game.level[i]+1),ended()):'').join(''):''}</section>${button('relics','Verzamelingen')}`;
}

// A preview never changes ownership, placements, discovery odds or account XP.
let previewItem=0;
function unveil() {
  const options=relics.map((_,i)=>i+1).filter(id=>id!==previewItem&&!game.finds.includes(id)&&!session.items.includes(id));
  previewItem=options[Math.floor(Math.random()*options.length)]||previewItem;
  show('relics',sub);
  $('content').querySelector('.sample')?.scrollIntoView({block:'nearest'});
}
function neighbours(id) {
  const adjacent=[id-10,id+10];
  if ((id-1)%10!==0) adjacent.push(id-1);
  if (id%10!==0) adjacent.push(id+1);
  return adjacent.filter(n=>n>0&&n<=relics.length);
}
function collectibles() {
  const owned=new Set([...game.finds,...session.items]);
  const sample=owned.has(previewItem)?0:previewItem;
  const known=new Set([...owned,...(sample?[sample]:[])].flatMap(neighbours));
  const cells=relics.map((name,i)=>{
    const id=i+1;
    if (owned.has(id)) return btn('place:'+id,thumb(id)+'<b>✓</b>','owned',false,esc(name)+' plaatsen');
    if (id===sample || known.has(id)) {
      return `<span class="${id===sample?'sample':'nearby'}" tabindex="0" title="${esc(name)}" aria-label="${esc(name)}">${thumb(id)}</span>`;
    }
    return `<span class="unknown" aria-label="Onbekend voorwerp ${id}">?</span>`;
  }).join('');
  return `<div class="spread"><b>${owned.size} van ${relics.length} gevonden</b>${button('unveil',sample?'Ander voorbeeld':'Onthul een voorwerp',owned.size===relics.length)}</div>
    <p>${sample?'<b>Voorbeeld · '+esc(relics[sample-1])+'</b>. De grijze buren zijn nog niet gevonden.':'Onthul één voorbeeld in kleur en de aangrenzende voorwerpen in grijs.'} Alleen vondsten met een vinkje kun je plaatsen.</p>
    <div class="collection">${cells}</div>
    <p>Kans per gespeelde beurt of hofgeschenk · 1 op 999.999. ${solo?'Vondsten blijven in deze simulatie.':session.linked?'Dit dorp is gekoppeld.':'Koppel je e-mailadres voor blijvend bezit in andere werelden.'}</p>
    ${!solo?button('account','Mijn collectie'):''}
    ${choices(['NW','NO','ZO','ZW',...(me===0?['Werelderfgoed']:[])],'relics')}
    ${button('place:0','Vak leegmaken')}`;
}

function friends() {
  const rows=solo?[{name:game.name,fame:game.stock[15],pop:population(game),id:0,turn:turnNumber(game)}]:roster;
  return (ended()?'<section><h3>'+esc(rows[world.end.winner].name)+' wint</h3>'+world.end.reason+'</section>':'')+
    (solo?button('online','Online spelen'):button('codes','Wereldcode en herstel'))+
    '<p>'+world.mods.map(i=>modifiers[i-1]).join(' · ')+'</p>'+
    [...rows].sort((a,b)=>b.fame-a.fame).map(r=>`<section class="spread"><b>${esc(r.name)}${r.id===me?' · jij':''}</b><span>${r.pop} inwoners · beurt ${r.turn} · ${fmt(r.fame)} aanzien</span></section>`).join('');
}

