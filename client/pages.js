// Each building has a fixed place so the village stays familiar as it grows.
const lots=buildings.map(b=>b.lot);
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
      <span>${game.hungry?words(copy.help.shortage,{loss:fmt((1-balanceConfig.hungryProduction)*100)}):(game.expanded?game.mixed:game.stock[2]&&game.stock[4])?words(copy.help.growth,{bonus:fmt((balanceConfig.mixedGrowth-1)*100)}):game.expanded?'Twee soorten voedsel versnellen de groei':copy.pages.graanEnWildVersnellenGroei}</span>
      <span>Gunst +${fmt(game.favor/10)}%</span></div>
    <p>${sealLabel(game,game.seal)} · ${game.automatic} beurten door de rentmeester</p>
    ${game.hp?civicControls():''}${pilgrimage()}
    ${game.expanded?projectBoard():''}`;
}

// Prerequisites always point right. Longer edges run between the four rows.
const positions=studies.map(t=>t.position);
function researchProgress(){
  const job=game.academy?.active;
  if(!job)return '';
  return `<button class="studyProgress" data-do="study:${job.id}">${icon('book',15)} ${studies[job.id].name} · nog ${job.left} van ${job.duration} beurten</button>`;
}
function studyEffects(id,links=false){
  const reward=Object.entries(studies[id].reward||{}).map(([k,n])=>copy.pages.eenmalig+n+' '+goods[k].toLowerCase());
  const opens=visibleBuildings().flatMap((b,i)=>b.study===id?[links?buildingLink(i):b.name]:[]);
  return [...reward,...opens].join(' en ')||copy.pages.vervolgonderzoek;
}
const unlocks=id=>studyEffects(id);
const prerequisitesText=t=>t.requires.map(i=>studies[i].name).join(' en ')||copy.pages.geen;
function knowledge() {
  const width=Math.max(...visibleStudies().slice(1).map(t=>t.position[0]))*174+161;
  let edges='',nodes='';
  visibleStudies().forEach((t,id)=>{
    if (!id) return;
    const [col,row]=positions[id],x=col*174,y=row*97;
    const q=quote(world,game,'learn',id);
    const current=game.academy?.active?.id===id;
    const status=current?'current':!q?'done':q.ready&&!unavailable()?'available':'waiting';
    const label=current?(copy.pages.nog+' ')+game.academy.active.left+' beurten':!q?copy.pages.ontdekt:q.lock?icon('lock',12)+' Vereisten':q.ready&&!unavailable()?copy.pages.onderzoeken:copy.pages.kosten;
    for (const prior of t.requires) {
      const [a,b]=positions[prior];
      const start=a*174+146,top=b*97+40,end=y+40;
      // Long links run in the gutter between rows.
      const d=col-a>1?`M${start} ${top} h12 V${top+48} H${x-13} V${end} H${x}`:
        `M${start} ${top} H${start+14} V${end} H${x}`;
      edges+=`<path d="${d}" stroke="${game.learned.includes(prior)?'#577860':'#c6c3af'}"/>`;
    }
    const help=[t.name,(copy.ui.opent+' ')+unlocks(id),(copy.pages.vereist+' ')+prerequisitesText(t),q?shortage(q):copy.pages.ontdekt,q?reason(q):''].filter(Boolean).join('\n');
    nodes+=`<button id="study-${id}" class="node ${status}" style="left:${x}px;top:${y}px" data-do="study:${id}" ${tip(help)}>
      <span>${glyph(id)} ${game.academy?researchTurns(game,id)+' beurten':roman[t.era+1]} ${!q?icon('check',14):''}</span><b>${t.name}</b><small>${label}</small></button>`;
  });
  return `${game.academy?researchProgress()||'<p class="prose">'+esc(copy.pages.kiesEenOnderzoekJeBetaaltBij)+'</p>':'<p class="prose">'+esc(copy.pages.onderzoekVolgtDeTijdperkenVanDeze)+'</p>'}
    <div id="branches" tabindex="0" aria-label="Technologieboom"><div class="tree" style="width:${width}px"><svg width="${width}" height="390" fill="none" stroke-width="2">${edges}</svg>${nodes}</div></div>
    <div class="key"><span>${esc(copy.pages.ontdekt)}</span><span>${esc(copy.pages.beschikbaar)}</span><span>${esc(copy.pages.vergrendeld)}</span></div>`;
}
function researchDetail(id) {
  const t=studies[id], q=quote(world,game,'learn',id);
  const active=game.academy?.active;
  return `<section><h3>${t.name}</h3><p>${game.academy?researchTurns(game,id)+' beurten · ook bij afwezigheid':(copy.ui.tijdperk+' ')+roman[t.era+1]}</p>
    <p>${jump('book:'+id,copy.pages.bekijkInDeKennisboom)}</p>
    <p>Voorkennis · ${t.requires.map(studyLink).join(' en ')||copy.pages.geen}</p><p>Opent · ${studyEffects(id,true)}</p>
    ${active?.id===id?`<p>Betaald · nog ${active.left} ${active.left===1?'beurt':'beurten'}</p>`:q?`<p>${game.academy?"Bij de start · ":""}${listCost(q.cost)} · ${jump("stock","Voorraad")}</p><p>${active?(copy.pages.erLooptAlOnderzoekNaar+' ')+studyLink(active.id)+'.':t.requires.some(i=>!game.learned.includes(i))?copy.pages.onderzoekEerstDeOnderstreepteVoorkennis:reason(q)}</p>${btn('learn:'+id,copy.pages.onderzoeken1Actie,'primary',!q.ready||unavailable())}`:
      '<p class="prose">'+esc(copy.pages.ontdekt)+'</p>'+button('village',copy.pages.naarDorp)}</section>`;
}
function receipt(row) {
  if(!row.delta)return copy.pages.voorDezeOudeMeldingIsGeen;
  const changes=Object.entries(row.delta).map(([id,n])=>
    (Math.abs(n)<.005?(n>0?'+':'−')+'<0,01':sign(n))+' '+goods[id]);
  return changes.join(' · ')||copy.pages.geenDirecteVoorraadwijziging;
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
  toggle.innerHTML=icon('log',16)+' '+copy.ui.kroniek+' <span>'+(journalOpen?'−':'+')+'</span>';
  list.hidden=!journalOpen;
  if(!journalOpen)return;
  const rows=game.log.map(row=>{
    const stamp=Math.floor(year(row.elapsed??Math.max(0,row.turn-1),game));
    const note=receipt(row);
    const hint=words(copy.help.journal,{event:row.message,turn:row.turn,receipt:note});
    return `<details><summary ${tip(hint)}><time>${stamp}</time><span>${esc(row.message)}</span></summary><p>${esc(note)}</p></details>`;
  }).join('');
  if(same&&list.source===rows)return;
  const top=same?list.scrollTop:0;
  list.source=rows;
  list.innerHTML=rows||'<p class="prose">'+esc(copy.pages.nogGeenGebeurtenissen)+'</p>';
  list.scrollTop=top;
}

function pilgrimage() {
  if (solo) return '';
  const churches=roster.filter(r=>r.id!==me&&(r.level[15]||r.level[17]));
  if (!churches.length) return '';
  return `<section><h3>${esc(copy.pages.bedevaart)}</h3><p>${esc(copy.pages.eensPerTienBeurtenTweeBeurten)}</p>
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
  $('askLabel').textContent=(copy.pages.ikVraagIn+' ')+goods[want];
  const valid=Number.isInteger(amount)&&amount>0&&amount<=tradeMax(game)&&amount<=game.stock[give];
  const received=exchangeYield(world,game,give,want,amount);
  $('revenue').textContent=`Voorraad ${fmt(game.stock[give])} ${goods[give]} · Verkoopwaarde ${fmt(rate*amount)} rijkdom`;
  $('ratio').textContent=give===want?copy.pages.kiesTweeVerschillendeGrondstoffen:!received?copy.pages.biedMeerAanVoorMinstensEen:
    words(copy.help.trade,{received,resource:goods[want],fee:balanceConfig.tradeFeePercent});
  $('exchange').dataset.expected=received;
  $('exchange').disabled=marketBlocked()||!valid||give===want||!received;
  $('sell').disabled=marketBlocked()||!valid;
  $('offer').disabled=solo||marketBlocked()||!valid||give===want||!Number.isInteger(ask)||ask<1||ask>100000;
}
function marketView() {
  const partners=roster.filter(r=>!solo&&r.id!==me&&r.level[10]);
  const pick=(key,n)=>`<select aria-label="${key==='give'?copy.pages.aanbieden:copy.ui.ontvangen}" id="${key}">${tradeGoods(game).map(i=>'<option value="'+i+'" '+(n===i?'selected':'')+'>'+esc(goods[i])+'</option>').join('')}</select>`;
  const number=key=>`<input aria-label="${key==='amount'?copy.pages.aantalAanbieden:copy.pages.aantalOntvangen}" type="number" min="1" max="100000" id="${key}" value="10">`;
  const offers=session.offers.map(o=>{
    const paused=o.paused||o.ask>tradeMax(game);
    const disabled=marketBlocked()||paused||game.stock[o.want]<o.ask;
    const label=esc(roster.find(r=>r.id===o.from)?.name||copy.ui.dorp);
    return `<article><b>${label}</b>
      <p>${o.amount} ${goods[o.give]} voor ${o.ask} ${goods[o.want]}</p>
      ${o.from===me?copy.pages.jouwAanbod:`<button data-do="accept:${o.from}" data-offer="${o.id}" class="secondary" ${disabled?'disabled':''}>${paused?copy.pages.gepauzeerd:copy.pages.accepteren}</button>`}</article>`;
  }).join('');
  return `<div class="exchange">
    <p>${game.hp?(copy.pages.max+' ')+tradeMax(game)+' per partij · geen actie':copy.pages.handelenKost1Actie}</p>
    <div class="offerRow"><b>${esc(copy.pages.ikBied)}</b>${pick('give',0)}${number('amount')}</div>
    <p id="revenue"></p>
    <button id="sell" data-do="sell" class="secondary">${esc(copy.pages.verkopen)}</button>
    <div class="offerRow"><b>${esc(copy.pages.ikOntvang)}</b>${pick('want',1)}</div>
    <p id="ratio" role="status"></p>
    <button id="exchange" class="primary" data-do="exchange">${esc(copy.pages.directRuilen)}</button>
    </div>
    <section class="exchange" ${solo?'hidden':''}><h3>Aanbiedingen</h3>
    <p>${partners.length?(copy.pages.handelspartners+' ')+partners.map(r=>esc(r.name)).join(', '):copy.pages.nogGeenAndereHandelsposten}</p>
    <p>Bied de partij hierboven aan voor een eigen prijs. Bekijk je ${jump('stock','voorraad')}.</p>
    <div class="offerRow"><label for="ask" id="askLabel"></label>${number('ask')}</div>
    <button id="offer" class="secondary" data-do="offer">${esc(copy.pages.aanbieden)}</button>
    <small>Een nieuw aanbod vervangt je vorige. ${game.hp?copy.pages.plaatsenEnAccepterenKostenIederEen:copy.pages.aanbiedenOfAccepterenKost1Actie}</small>
    ${offers||'<p class="prose">'+esc(copy.pages.erStaanNogGeenAanbiedingenOpen)+'</p>'}
    <small>${game.hp?copy.pages.bonusPerDorpspaarEenmaalPerTijdvak:words(copy.help.tradeBonus,{wealth:fmt(balanceConfig.tradeBonus),prestige:fmt(balanceConfig.tradePrestige)})}</small></section>`;
}

function projectBoard(){
  const blocked=unavailable()||!game.open||occupied(game);
  const projects=expansion.projects.map((p,id)=>{
    const q=projectQuote(game,id);
    return '<article><strong>'+esc(p.name)+' · +'+fmt(p.points)+' basisaanzien</strong><p>'+
      listCost(p.cost)+'</p>'+button('project:'+id,q.lock||'Uitvoeren · 1 actie',blocked||!q.ready)+'</article>';
  });
  const tools=game.level[23]?'<article><strong>Gereedschap · +'+fmt(value(game,23))+'% akkers en mijn</strong><p>'+
    listCost(toolCost)+'</p>'+button('project:-1',game.toolTurns?'Nog '+game.toolTurns+' oogsten':'12 oogsten · 1 actie',
    blocked||!!game.toolTurns||!canPay(game,toolCost))+'</article>':'';
  return '<section class="projects"><h2>Dorpsprojecten · '+(game.projects||0)+' voltooid</h2>'+
    '<p>Kies elke '+projectInterval(game)+' beurten één project. Herstel het gebouw eerst volledig. Gereedschap maak je apart.</p>'+
    '<div>'+projects.join('')+tools+'</div></section>';
}
