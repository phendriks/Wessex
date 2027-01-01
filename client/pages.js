// Each building has a fixed place so the village stays familiar as it grows.
const lots=[[19,27],[80,25],[27,71],[40,51],[10,54],[55,69],[91,48],[69,78],[79,57],
  [13,83],[54,48],[40,23],[66,36],[88,82],[25,45],[55,18],[42,84],[66,13],[15,11],[83,86]];
function settlement() {
  const [x,y]=slots[me];
  const plots=buildings.map((b,id)=>{
    const lv=game.level[id];
    if (!lv) return game.ruins?.[id]?rubble(id,'lot',lots[id]):'';
    const [u,v]=lots[id];
    return `<button data-do="${id===19?'estate':id===18?'sheriff':'detail:'+id}" class="lot" style="left:${u}%;top:${v}%" ${tip(benefit(id,lv))}>
      ${buildingArt(id)}${battery(game.hp?.[id])}<b class="rank">${roman[lv]}</b><span class="caption">${compactNames[id]} ${roman[lv]}</span></button>`;
  }).join('');
  return `<div class="villageMap" style="--x:${x/plane[0]*100}%;--y:${y/plane[1]*100}%">
    <svg viewBox="0 0 1000 550" preserveAspectRatio="none" aria-hidden="true">
      <path d="M-20 174 Q210 320 445 281 T1020 230 M205 -20 Q248 200 445 281 T824 580 M460 278 Q382 332 237 570 M470 275 Q623 195 782 -25" fill="none" stroke="#fff1cd" stroke-width="8" opacity=".8"/>
    </svg>${plots}${villageFinds()}</div>
    <div class="villageStats"><strong>${game.pop} inwoners</strong><span>${demand(world,game)} voedsel per beurt</span>
      <span>${game.hungry?'Voedseltekort · −15% productie':game.stock[2]&&game.stock[4]?'Gevarieerd eten · +25% groei':'Graan en wild versnellen groei'}</span>
      <span>Gunst +${fmt(game.favor/10)}%</span></div>
    <p>${sealLabel(game,game.seal)} · ${game.automatic} beurten door de rentmeester</p>
    ${game.hp?civicControls():''}${pilgrimage()}`;
}

// Prerequisites always point right. Longer edges run between the four rows.
const positions=[null,[0,0],[0,3],[1,0],[1,3],[1,2],[2,2],[1,1],[2,0],[3,1],[3,2],[2,3],[4,0],[4,2],[4,3],[5,2],[3,0],[2,1],[6,1]];
function researchProgress(){
  const job=game.academy?.active;
  if(!job)return '';
  return `<button class="studyProgress" data-do="study:${job.id}">${icon('book',15)} ${studies[job.id].name} · nog ${job.left} van ${job.duration} beurten</button>`;
}
const unlocks=id=>id===curriculum.finale?'Eenmalig +1 religie':buildings.filter(b=>b.study===id).map(b=>b.name).join(' en ');
const prerequisitesText=t=>t.requires.map(i=>studies[i].name).join(' en ')||'Geen';
function knowledge() {
  let edges='',nodes='';
  visibleStudies().forEach((t,id)=>{
    if (!id) return;
    const [col,row]=positions[id],x=col*174,y=row*97;
    const q=quote(world,game,'learn',id);
    const current=game.academy?.active?.id===id;
    const status=current?'current':!q?'done':q.ready&&!unavailable()?'available':'waiting';
    const label=current?'Nog '+game.academy.active.left+' beurten':!q?'Ontdekt':q.lock?icon('lock',12)+' Vereisten':q.ready&&!unavailable()?'Onderzoeken':'Kosten';
    for (const prior of t.requires) {
      const [a,b]=positions[prior];
      const start=a*174+146,top=b*97+40,end=y+40;
      // Long links run in the gutter between rows.
      const d=col-a>1?`M${start} ${top} h12 V${top+48} H${x-13} V${end} H${x}`:
        `M${start} ${top} H${start+14} V${end} H${x}`;
      edges+=`<path d="${d}" stroke="${game.learned.includes(prior)?'#577860':'#c6c3af'}"/>`;
    }
    const help=[t.name,'Opent '+unlocks(id),'Vereist · '+prerequisitesText(t),q?shortage(q):'Ontdekt',q?reason(q):''].filter(Boolean).join('\n');
    nodes+=`<button id="study-${id}" class="node ${status}" style="left:${x}px;top:${y}px" data-do="study:${id}" ${tip(help)}>
      <span>${glyph(id)} ${game.academy?curriculum.duration[id]+' beurten':roman[t.era+1]} ${!q?icon('check',14):''}</span><b>${t.name}</b><small>${label}</small></button>`;
  });
  return `${game.academy?researchProgress()||'<p>Kies een onderzoek. Je betaalt bij de start en kunt één onderwerp tegelijk onderzoeken.</p>':'<p>Onderzoek volgt de tijdperken van deze wereld.</p>'}
    <div id="branches" tabindex="0" aria-label="Technologieboom"><div class="tree"><svg width="1205" height="390" fill="none" stroke-width="2">${edges}</svg>${nodes}</div></div>
    <div class="key"><span>Ontdekt</span><span>Beschikbaar</span><span>Vergrendeld</span></div>`;
}
function researchDetail(id) {
  const t=studies[id], q=quote(world,game,'learn',id);
  const active=game.academy?.active;
  return `<section><h3>${t.name}</h3><p>${game.academy?curriculum.duration[id]+' beurten · ook bij afwezigheid':'Tijdperk '+roman[t.era+1]}</p>
    <p>${jump('book:'+id,'Bekijk in de kennisboom')}</p>
    <p>Voorkennis · ${t.requires.map(studyLink).join(' en ')||'Geen'}</p><p>Opent · ${id===curriculum.finale?unlocks(id):visibleBuildings().flatMap((b,i)=>b.study===id?[buildingLink(i)]:[]).join(' en ')}</p>
    ${active?.id===id?`<p>Betaald · nog ${active.left} ${active.left===1?'beurt':'beurten'}</p>`:q?`<p>${game.academy?"Bij de start · ":""}${listCost(q.cost)} · ${jump("stock","Voorraad")}</p><p>${active?'Er loopt al onderzoek naar '+studyLink(active.id)+'.':q.lock.startsWith('Eerst ')?'Onderzoek eerst de onderstreepte voorkennis.':reason(q)}</p>${btn('learn:'+id,'Onderzoeken · 1 actie','primary',!q.ready||unavailable())}`:
      '<p>Ontdekt</p>'+button('village','Naar Dorp')}</section>`;
}
function receipt(row) {
  if(!row.delta)return 'Voor deze oude melding is geen uitsplitsing opgeslagen.';
  const changes=Object.entries(row.delta).map(([id,n])=>
    (Math.abs(n)<.005?(n>0?'+':'−')+'<0,01':sign(n))+' '+goods[id]);
  return changes.join(' · ')||'Geen directe voorraadwijziging.';
}

let journalOpen=false;
function toggleJournal(){
  journalOpen=!journalOpen;
  drawJournal(true);
}
function drawJournal(same){
  const list=$('journalRows'),toggle=$('journalToggle');
  if(!same)journalOpen=matchMedia('(min-width:1051px)').matches;
  toggle.setAttribute('aria-expanded',String(journalOpen));
  toggle.innerHTML=icon('log',16)+' Kroniek <span>'+(journalOpen?'−':'+')+'</span>';
  list.hidden=!journalOpen;
  if(!journalOpen)return;
  const rows=game.log.map(row=>{
    const stamp=Math.floor(year(row.elapsed??Math.max(0,row.turn-1)));
    const note=receipt(row);
    const hint=row.message+'\\nBeurt '+row.turn+' · '+note;
    return `<details><summary ${tip(hint)}><time>${stamp}</time><span>${esc(row.message)}</span></summary><p>${esc(note)}</p></details>`;
  }).join('');
  if(same&&list.source===rows)return;
  const top=same?list.scrollTop:0;
  list.source=rows;
  list.innerHTML=rows||'<p>Nog geen gebeurtenissen.</p>';
  list.scrollTop=top;
}

function pilgrimage() {
  if (solo) return '';
  const churches=roster.filter(r=>r.id!==me&&(r.level[15]||r.level[17]));
  if (!churches.length) return '';
  return `<section><h3>Bedevaart</h3><p>Eens per tien beurten · twee beurten +10% productie. Het ontvangende dorp krijgt 2 religie en 0,2 aanzien.</p>
    ${churches.map(r=>button('visit:'+r.id,esc(r.name),unavailable()||game.turn-game.lastVisit<10)).join(' ')}</section>`;
}

const tradeFields=['give','amount','want','ask'];
const tradeDraft=()=>Object.fromEntries(tradeFields.map(k=>[k,$(k).value]));
// Keep the ledger mounted independently of the current page. Never carry
// a draft across worlds, even when both villages use the same name.
function drawTrade(same) {
  const box=$('market'), body=$('marketBody');
  if (same && $('give')) railState.draft=tradeDraft();
  box.hidden=!canTrade();
  if (box.hidden) {
    body.replaceChildren();
    body.hidden=true;
    return;
  }
  const open=railState.tradeOpen;
  body.hidden=box.hidden=!open;
  if (!open) { body.replaceChildren(); return }
  const active=same&&body.contains(document.activeElement)?document.activeElement.id:null;
  const scroll=same?body.scrollTop:0;
  body.innerHTML=marketView();
  const draft=railState.draft;
  if (draft) for(const [key,value] of Object.entries(draft)) $(key).value=value;
  tradeInput(draft?null:{target:$('give')});
  body.scrollTop=scroll;
  if(active&&body.contains($(active)))$(active).focus({preventScroll:true});
}

function toggleTrade(){
  if(!canTrade())return;
  pause();closeView();
  railState.tradeOpen=true;
  if($('rail').hidden)navigate('village');else drawLeftRail();
  $('market').scrollIntoView({block:'nearest'});
  $('give').focus({preventScroll:true});
}

function tradeInput(e) {
  if (!$('give') || (e && !tradeFields.includes(e.target.id))) return;
  const give=Number($('give').value),want=Number($('want').value),amount=Number($('amount').value);
  const rate=price(world,game,give),ratio=rate/price(world,game,want);
  if (e && ['give','amount','want'].includes(e.target.id)) {
    $('ask').value=Math.max(1,Math.round(amount*ratio));
  }
  const ask=Number($('ask').value);
  $('askLabel').textContent='Ik vraag in '+goods[want];
  const valid=Number.isInteger(amount)&&amount>0&&amount<=tradeMax(game)&&amount<=game.stock[give];
  const received=exchangeYield(world,game,give,want,amount);
  $('revenue').textContent=`Voorraad ${fmt(game.stock[give])} ${goods[give]} · Verkoopwaarde ${fmt(rate*amount)} rijkdom`;
  $('ratio').textContent=give===want?'Kies twee verschillende grondstoffen.':!received?'Bied meer aan voor minstens één stuk.':
    `Je ontvangt ${received} ${goods[want]} · 20% handelskosten, naar beneden afgerond.`;
  $('exchange').dataset.expected=received;
  $('exchange').disabled=marketBlocked()||!valid||give===want||!received;
  $('sell').disabled=marketBlocked()||!valid;
  $('offer').disabled=solo||marketBlocked()||!valid||give===want||!Number.isInteger(ask)||ask<1||ask>100000;
}
function marketView() {
  const partners=roster.filter(r=>!solo&&r.id!==me&&r.level[10]);
  const pick=(key,n)=>`<select aria-label="${key==='give'?'Aanbieden':'Ontvangen'}" id="${key}">${options(goods.slice(0,13),n)}</select>`;
  const number=key=>`<input aria-label="${key==='amount'?'Aantal aanbieden':'Aantal ontvangen'}" type="number" min="1" max="100000" id="${key}" value="10">`;
  const offers=session.offers.map(o=>{
    const paused=o.paused||o.ask>tradeMax(game);
    const disabled=marketBlocked()||paused||game.stock[o.want]<o.ask;
    const label=esc(roster.find(r=>r.id===o.from)?.name||'Dorp');
    return `<article><b>${label}</b>
      <p>${o.amount} ${goods[o.give]} voor ${o.ask} ${goods[o.want]}</p>
      ${o.from===me?'Jouw aanbod':`<button data-do="accept:${o.from}" data-offer="${o.id}" class="secondary" ${disabled?'disabled':''}>${paused?'Gepauzeerd':'Accepteren'}</button>`}</article>`;
  }).join('');
  return `<div class="exchange">
    <p>${game.hp?'Max. '+tradeMax(game)+' per partij · geen actie':'Handelen kost 1 actie'}</p>
    <div class="offerRow"><b>Ik bied</b>${pick('give',0)}${number('amount')}</div>
    <p id="revenue"></p>
    <button id="sell" data-do="sell" class="secondary">Verkopen</button>
    <div class="offerRow"><b>Ik ontvang</b>${pick('want',1)}</div>
    <p id="ratio" role="status"></p>
    <button id="exchange" class="primary" data-do="exchange">Direct ruilen</button>
    </div>
    <section class="exchange" ${solo?'hidden':''}><h3>Aanbiedingen</h3>
    <p>${partners.length?'Handelspartners · '+partners.map(r=>esc(r.name)).join(', '):'Nog geen andere handelsposten.'}</p>
    <p>Bied de partij hierboven aan voor een eigen prijs. Bekijk je ${jump('stock','voorraad')}.</p>
    <div class="offerRow"><label for="ask" id="askLabel"></label>${number('ask')}</div>
    <button id="offer" class="secondary" data-do="offer">Aanbieden</button>
    <small>Een nieuw aanbod vervangt je vorige. ${game.hp?'Plaatsen en accepteren kosten ieder één transactie voor wie klikt.':'Aanbieden of accepteren kost 1 actie.'}</small>
    ${offers||'<p>Er staan nog geen aanbiedingen open.</p>'}
    <small>${game.hp?'Bonus per dorpspaar eenmaal per tijdvak bij een waarde van minstens 5 per partij. De handelsteller stijgt maximaal eenmaal per beurt.':'Na een ruil ontvangen beide dorpen 5 rijkdom en 0,15 aanzien.'}</small></section>`;
}
