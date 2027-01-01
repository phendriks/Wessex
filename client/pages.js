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
    <p>${seals[game.seal]} · ${game.automatic} beurten door de rentmeester</p>
    ${game.hp?civicControls():''}${pilgrimage()}`;
}

const positions=[null,[0,1],[0,4],[1,0],[1,4],[1,2],[2,2],[1,1],[2,0],[3,2],[3,3],[3,4],[4,1],[4,2.4],[4,4],[5,3.2],[2,0.95],[3,1]];
const unlocks=id=>buildings.filter(b=>b.study===id).map(b=>b.name).join(' en ');
const prerequisitesText=t=>t.requires.map(i=>studies[i].name).join(' en ')||'Geen';
function knowledge() {
  let edges='',nodes='';
  visibleStudies().forEach((t,id)=>{
    if (!id) return;
    const [col,row]=positions[id],x=col*174,y=row*97;
    const q=quote(world,game,'learn',id);
    const status=!q?'done':q.ready&&!unavailable()?'available':'waiting';
    const label=!q?'Ontdekt':q.lock?icon('lock',12)+' Vereisten':q.ready&&!unavailable()?'Onderzoeken':'Kosten';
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
      <span>${glyph(id)} ${roman[t.era+1]} ${!q?icon('check',14):''}</span><b>${t.name}</b><small>${label}</small></button>`;
  });
  return `<div class="epochs">${(game.hp?frontier.phases:ages).map((name,i)=>`<div class="${age(turnNumber(game))===i?'current':''}"><b>${roman[i+1]} · ${name}</b><small>Vanaf beurt ${[1,48,100,152][i]}</small></div>`).join('')}</div>
    <p>Volg de lijnen van links naar rechts. Kies een technologie voor de kosten en de gebouwen die je vrijspeelt.</p>
    <div id="branches" tabindex="0" aria-label="Technologieboom"><div class="tree"><svg width="1016" height="470" fill="none" stroke-width="2">${edges}</svg>${nodes}</div></div>
    <div class="key"><span>Ontdekt</span><span>Beschikbaar</span><span>Vergrendeld</span></div>`;
}
function researchDetail(id) {
  const t=studies[id], q=quote(world,game,'learn',id);
  return `<section><h3>${t.name}</h3><p>Tijdperk ${roman[t.era+1]} · ${(game.hp?frontier.phases:ages)[t.era]}</p>
    <p>Voorkennis · ${prerequisitesText(t)}</p><p>Opent · ${unlocks(id)}</p>
    ${q?`<p>${listCost(q.cost)}</p><p>${reason(q)}</p>${btn('learn:'+id,'Onderzoeken · 1 actie','primary',!q.ready||unavailable())}`:
      '<p>Ontdekt</p>'+button('village','Naar Dorp')}</section>`;
}
function chronicle() {
  return game.log.map(l=>`<section class="entry"><small>Beurt ${l.turn}</small><p>${esc(l.message)}</p></section>`).join('')||'<p>Nog geen gebeurtenissen.</p>';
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
function tradeInput(e) {
  if (page!=='trade'||!$('give')) return;
  const give=Number($('give').value),want=Number($('want').value),amount=Number($('amount').value);
  const rate=price(world,game,give),ratio=rate/price(world,game,want);
  if (e && ['give','amount','want'].includes(e.target.id)) {
    $('ask').value=Math.max(1,Math.round(amount*ratio));
  }
  const ask=Number($('ask').value);
  const valid=Number.isInteger(amount)&&amount>0&&amount<=tradeMax(game)&&amount<=game.stock[give];
  const received=exchangeYield(world,game,give,want,amount);
  $('revenue').textContent=`Voorraad ${fmt(game.stock[give])} ${goods[give]} · Verkoopwaarde ${fmt(rate*amount)} rijkdom`;
  $('ratio').textContent=give===want?'Kies twee verschillende grondstoffen.':!received?'Bied meer aan voor minstens één stuk.':
    `Je ontvangt ${received} ${goods[want]} · 20% handelskosten, naar beneden afgerond.`;
  $('exchange').dataset.expected=received;
  $('exchange').disabled=marketBlocked()||!valid||!received;
  $('sell').disabled=marketBlocked()||!valid;
  $('offer').disabled=solo||marketBlocked()||!valid||give===want||!Number.isInteger(ask)||ask<1||ask>100000;
}
function marketView() {
  const partners=roster.filter(r=>!solo&&r.id!==me&&r.level[10]);
  const pick=(key,n)=>`<select aria-label="${key==='give'?'Aanbieden':'Ontvangen'}" id="${key}">${options(goods.slice(0,13),n)}</select>`;
  const number=key=>`<input aria-label="${key==='amount'?'Aantal aanbieden':'Aantal ontvangen'}" type="number" min="1" max="100000" id="${key}" value="10">`;
  return `<section class="exchange"><h2>${icon('trade',18)} Handelspost · ${roman[game.level[10]]}</h2>
    <p>${game.hp?tradeLeft(game)+' van '+game.level[10]+' transacties over · maximaal '+tradeMax(game)+' eenheden per partij · geen gewone actie.':'Verkoop en ruil kosten 1 actie.'}</p>
    <div class="offerRow"><b>Ik bied</b>${pick('give',0)}${number('amount')}<button id="sell" data-do="sell" class="secondary">Verkopen</button></div>
    <p id="revenue"></p>
    <div class="offerRow"><b>Ik ontvang</b>${pick('want',1)}<button id="exchange" class="primary" data-do="exchange">Direct ruilen</button></div>
    <p id="ratio" role="status"></p></section>
    <section class="exchange" ${solo?'hidden':''}><h2>Aanbiedingen</h2>
    <p>${partners.length?'Handelspartners · '+partners.map(r=>esc(r.name)).join(', '):'Er zijn nog geen andere dorpen met een handelspost.'}</p>
    <p>Gebruik de twee grondstoffen en je inzet van hierboven. Kies zelf hoeveel je terugvraagt.</p>
    <div class="offerRow"><b>Ik vraag</b>${number('ask')}<button id="offer" class="secondary" data-do="offer">Aanbieden</button></div>
    <small>Een nieuw aanbod vervangt je vorige. ${game.hp?'Plaatsen en accepteren kosten ieder één transactie voor wie klikt.':'Aanbieden of accepteren kost 1 actie.'}</small>

    ${session.offers.length?`<table><thead><tr><th>Dorp</th><th>Biedt</th><th>Vraagt</th><th></th></tr></thead><tbody>
    ${session.offers.map(o=>`<tr><td>${esc(roster.find(r=>r.id===o.from)?.name)}</td><td>${o.amount} ${goods[o.give]}</td><td>${o.ask} ${goods[o.want]}</td>
      <td>${o.from===me?'Jouw aanbod':`<button data-do="accept:${o.from}" data-offer="${o.id}" class="secondary" ${marketBlocked()||o.paused||o.ask>tradeMax(game)||game.stock[o.want]<o.ask?'disabled':''}>${o.paused||o.ask>tradeMax(game)?'Gepauzeerd':'Accepteren'}</button>`}</td></tr>`).join('')}</tbody></table>`:'<p>Er staan nog geen aanbiedingen open.</p>'}
    <small>${game.hp?'Bonus per dorpspaar eenmaal per tijdvak bij een waarde van minstens 5 per partij. De handelsteller stijgt maximaal eenmaal per beurt.':'Na een ruil ontvangen beide dorpen 5 rijkdom en 0,15 aanzien.'}</small></section>`;
}
