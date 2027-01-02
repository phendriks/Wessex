function opportunities() {
  const ready=(items,op)=>unavailable()?[]:items.map((_,id)=>id)
    .filter(id=>quote(world,game,op,id)?.ready);
  const build=ready(buildings,'build');
  const learn=ready(studies,'learn');
  const trade=!marketBlocked() && canTrade() && (tradeGoods(game).some(i=>game.stock[i]>=1) ||
    session.offers.some(o=>o.from!==me && game.stock[o.want]>=o.ask));
  const visit=!solo && !unavailable() && game.turn-game.lastVisit>=10 &&
    roster.some(r=>r.id!==me&&(r.level[15]||r.level[17]));
  const gifts=inLobby()||ended()||game.turn>=timing(game).turns?0:[
    game.days.gift!==day(),
    game.days.favor!==day()&&game.favor<cap(world),
    (game.coupons>0||(age(turnNumber(game),game)>=2&&game.days.free!==day())) &&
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
  const waiting=ended()||game.turn>=timing(game).turns||(game.history||game.finds).length===99?0:pendingMoments(game).length;
  const next=suggest();
  const construction=next.op==='build'?next.id:build[0];
  const research=next.op==='learn'?next.id:learn[0];
  const toBuild='detail:'+construction, toLearn='study:'+research;
  const links=[shortcut('bonus','crown',copy.ui.aanHetHof+(gifts?' · '+gifts+' beschikbaar':''),gifts)];
  if (game.hp&&!inLobby()) links.unshift(shortcut('sheriff','shield',game.level[18]?copy.suggestions.roversEnGerechtshof:copy.suggestions.sheriffNogNietBeschikbaarBekijkDe,game.raids.filter(o=>o.active).length));
  if (waiting) links.push(shortcut('relics','star',copy.suggestions.onthulEenVoorwerp,waiting));
  if (build.length) links.push(shortcut('buildings','build',(copy.suggestions.gebouwen+' ')+build.length+' bouwmogelijkheden',build.length));
  if (learn.length) links.push(shortcut(toLearn,'book',(copy.suggestions.onderzoeken+' ')+studies[research].name,learn.length));
  if (trade) links.push(shortcut('trade','trade',copy.suggestions.handelVerkopenOfRuilen));
  if (visit) links.push(shortcut('village','village',copy.suggestions.bedevaartBeschikbaar));
  $('shortcuts').innerHTML=links.join('');

  let hint='',link='';
  const active=!ended()&&game.open;
  if (inLobby()) { hint=session.host===me?copy.suggestions.openDeLobbyOmHetSpel:copy.suggestions.wachtenOpDeHostDorpVoorbereiden;link='friends' }
  else if (ended()) hint=(copy.suggestions.eindstand+' ')+world.end.reason;
  else if(occupied(game)){hint=copy.suggestions.beantwoordDeInval;link='defend'}
  else if (waiting) {
    hint=(copy.suggestions.onthulJeVoorwerp+' ')+pendingMoments(game)[0].title;
    link='relics';
  }
  else if (!balance()) hint=game.turn>=timing(game).turns?copy.suggestions.wachtenOpDeAndereDorpen:copy.suggestions.jeVolgendeBeurtKomtVanzelfBeschikbaar;
  else if (auto) hint=copy.suggestions.deSimulatieSpeeltJeBeurten;
  else if (!actionsLeft(game)) hint=copy.suggestions.alleActiesGebruikt;
  else if(next.op==='project'){
    hint=next.id===-1?'Maak gereedschap':'Start '+expansion.projects[next.id].name;
    link='projects';
  }
  else if (learn.length&&(next.op==='learn'||!build.length)) {
    hint=(copy.ui.onderzoek+' ')+studies[research].name;
    link=toLearn;
  } else if (build.length) {
    hint=(game.level[construction]?(copy.ui.verbeter+' '):(copy.suggestions.bouw+' '))+buildingTitle(construction,game.level[construction]+1);
    link=toBuild;
  } else if (gifts) {
    hint=copy.suggestions.haalJeGeschenkenOpAanHet;
    link='bonus';
  } else if (visit) {
    hint=copy.suggestions.maakEenBedevaart;
    link='village';
  } else if (trade) {
    hint=copy.suggestions.bekijkDeHandelspost;
    link='trade';
  } else hint=copy.suggestions.spaarGrondstoffenVoorJeVolgendeBeurt;

  const event=eventAt(world,turnNumber(game));
  const note=inLobby()?copy.suggestions.deelDeWereldcodeVoorDeStart:!solo&&!ended()?(copy.suggestions.tijdvakVan+' ')+timing(game).windowHours+' uur · '+game.pace.strikes+'/'+timing(game).strikeLimit+' strikes'+(game.hungry?' · Voedseltekort':event>=0?' · '+events[event]:''):game.hungry?words(copy.help.shortage,{loss:fmt((1-balanceConfig.hungryProduction)*100)}):event>=0?events[event]:
    active?copy.suggestions.jeOntvangtAutomatischGrondstoffenBijDe:'';
  const empty=next.op!=='project'&&!waiting && !trade && (!actionsLeft(game)||!(build.length||learn.length||visit||gifts));
  const counter=`<div class="actionCount" aria-label="${actionsLeft(game)} acties over">
    <strong>${actionsLeft(game)}/${timing(game).actions}</strong> acties over</div>`;
  $('task').innerHTML=`<div class="advice"><small>${ended()?copy.ui.spelAfgelopen:copy.suggestions.suggestie}</small>
    ${link?btn(link,hint+' '+icon('arrow',15),'suggestion'):'<strong>'+esc(hint)+'</strong>'}
    ${note?'<p>'+note+'</p>':''}</div>
    ${active?counter:''}
    ${inLobby()?btn('friends',copy.ui.lobby):ended()?btn('friends',copy.suggestions.eindstand2):auto?btn('auto',copy.ui.pauzeren):btn('next',(copy.suggestions.volgendeBeurt+' ')+icon('next',16),'primary '+(empty&&active?'pulse':''),!active)}`;
}