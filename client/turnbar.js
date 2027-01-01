function opportunities() {
  const ready=(items,op)=>unavailable()?[]:items.map((_,id)=>id)
    .filter(id=>quote(world,game,op,id)?.ready);
  const build=ready(buildings,'build');
  const learn=ready(studies,'learn');
  const trade=!marketBlocked() && canTrade() && (game.stock.slice(0,13).some(n=>n>=1) ||
    session.offers.some(o=>o.from!==me && game.stock[o.want]>=o.ask));
  const visit=!solo && !unavailable() && game.turn-game.lastVisit>=10 &&
    roster.some(r=>r.id!==me&&(r.level[15]||r.level[17]));
  const gifts=inLobby()||ended()||game.turn>=rules.turns?0:[
    game.days.gift!==day(),
    game.days.favor!==day()&&game.favor<cap(world),
    (game.coupons>0||(age(turnNumber(game))>=2&&game.days.free!==day())) &&
      buildings.some((_,id)=>game.level[id]&&quote(world,game,'build',id)?.lock==='')
  ].filter(Boolean).length;
  return {build,learn,trade,visit,gifts};
}

function shortcut(action,symbol,label,count) {
  return `<button data-do="${action}" class="signal ${count?'lit':''}" ${tip(label)}>
    ${icon(symbol,19)}${count?'<b>'+count+'</b>':''}</button>`;
}

function turnBar() {
  const {build,learn,trade,visit,gifts}=opportunities();
  const waiting=ended()||game.turn>=rules.turns||(game.history||game.finds).length===99?0:pendingMoments(game).length;
  const next=suggest();
  const construction=next.op==='build'?next.id:build[0];
  const research=next.op==='learn'?next.id:learn[0];
  const toBuild='detail:'+construction, toLearn='study:'+research;
  const links=[shortcut('bonus','crown','Aan het hof'+(gifts?' · '+gifts+' beschikbaar':''),gifts)];
  if (game.hp&&!inLobby()) links.unshift(shortcut('sheriff','shield',game.level[18]?'Rovers en gerechtshof':'Sheriff nog niet beschikbaar · Bekijk de vereisten',game.raids.filter(o=>o.active).length));
  if (waiting) links.push(shortcut('relics','star','Onthul een voorwerp',waiting));
  if (build.length) links.push(shortcut('buildings','build','Gebouwen · '+build.length+' bouwmogelijkheden',build.length));
  if (learn.length) links.push(shortcut(toLearn,'book','Onderzoeken · '+studies[research].name,learn.length));
  if (trade) links.push(shortcut('trade','trade','Handel · verkopen of ruilen'));
  if (visit) links.push(shortcut('village','village','Bedevaart beschikbaar'));
  $('shortcuts').innerHTML=links.join('');

  let hint='',link='';
  const active=!ended()&&game.open;
  if (inLobby()) { hint=session.host===me?'Open de lobby om het spel te starten':'Wachten op de host · Dorp voorbereiden';link='friends' }
  else if (ended()) hint='Eindstand · '+world.end.reason;
  else if(occupied(game)){hint='Beantwoord de inval';link='defend'}
  else if (waiting) {
    hint='Onthul je voorwerp · '+pendingMoments(game)[0].title;
    link='relics';
  }
  else if (!balance()) hint=game.turn>=rules.turns?'Wachten op de andere dorpen':'Je volgende beurt komt vanzelf beschikbaar';
  else if (auto) hint='De simulatie speelt je beurten';
  else if (!actionsLeft(game)) hint='Alle acties gebruikt';
  else if (learn.length&&(next.op==='learn'||!build.length)) {
    hint='Onderzoek '+studies[research].name;
    link=toLearn;
  } else if (build.length) {
    hint=(game.level[construction]?'Verbeter ':'Bouw ')+buildingTitle(construction,game.level[construction]+1);
    link=toBuild;
  } else if (gifts) {
    hint='Haal je geschenken op aan het hof';
    link='bonus';
  } else if (visit) {
    hint='Maak een bedevaart';
    link='village';
  } else if (trade) {
    hint='Bekijk de handelspost';
    link='trade';
  } else hint='Spaar grondstoffen voor je volgende beurt';

  const event=eventAt(world,turnNumber(game));
  const note=inLobby()?'Deel de wereldcode vóór de start.':!solo&&!ended()?'Tijdvak van 8 uur · '+game.pace.strikes+'/5 strikes'+(game.hungry?' · Voedseltekort':event>=0?' · '+events[event]:''):game.hungry?'Voedseltekort · −15% productie':event>=0?events[event]:
    active?'Je ontvangt automatisch grondstoffen bij de beurtstart.':'';
  const empty=!waiting && !trade && (!actionsLeft(game)||!(build.length||learn.length||visit||gifts));
  const counter=`<div class="actionCount" aria-label="${actionsLeft(game)} acties over">
    <strong>${actionsLeft(game)}/${rules.actions}</strong> acties over</div>`;
  $('task').innerHTML=`<div class="advice"><small>${ended()?'Spel afgelopen':'Suggestie'}</small>
    ${link?btn(link,hint+' '+icon('arrow',15),'suggestion'):'<strong>'+esc(hint)+'</strong>'}
    ${note?'<p>'+note+'</p>':''}</div>
    ${active?counter:''}
    ${inLobby()?btn('friends','Lobby'):ended()?btn('friends','Eindstand'):auto?btn('auto','Pauzeren'):btn('next','Volgende beurt '+icon('next',16),'primary '+(empty&&active?'pulse':''),!active)}`;
}