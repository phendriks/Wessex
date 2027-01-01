function paint() {
  game.pop=population(game);
  navigation();
  $('session').innerHTML=btn(solo?'online':'friends',icon('people',18)+(solo?' Online spelen':(inLobby()?' Lobby · ':' ')+roster.length+'/20'),'navbtn')+
    ib('help','help','Speluitleg','round')+ib('settings','settings','Instellingen','round');
  statusBar();
  $('zoom').innerHTML=ib('out','minus','Uitzoomen')+ib('in','plus','Inzoomen')+ib('center','center','Mijn dorp')+ib('overview','layers',solo?'Voorbeeld met 20 dorpen':'Wereldkaart');
  $('controls').innerHTML=ib('settings','settings','Instellingen')+
    (solo?btn('auto',auto?'Pauzeren':icon('next',16)+' Simuleren','go',ended()):
    btn('sync','Verversen','')+btn('pass','Overlaten','go',!game.open||ended()));
  turnBar();
  $('legend').innerHTML=[['stock','layers','Voorraad'],['buildings','build','Gebouwen'],['bonus','crown','Aan het hof'],['relics','star','Verzamelingen']]
    .map(([k,symbol,label])=>btn(k,icon(symbol,17)+label,'')).join('');
  drawPage();
  renderPanels();
  clock();
}

function clock() {
  $('clock').textContent=windowLabel();
  if (solo || ended() || inLobby()) return;
  document.querySelectorAll('.raidTime').forEach(el=>el.textContent=remainingTime());
  if (Date.now()+offsetMs>=session.reset && !failures) nextPoll=0;
}

function show(k,i=0,keep=false) {
  pause();
  const scroll=keep?$('content').scrollTop:0;
  view=k;
  sub=i;
  const render={
    research:()=>researchDetail(i),detail:()=>detail(i),
    online:lobbyView,codes:codeView,settings:settingsView,account:profileView,
    friends,restore:restoreView,
    help:()=>'<h3>1050 – 1300 · Wessex</h3><p>Bereik als eerste 100 aanzien. Bouw een landhuis om rijkdom en religie te laten meetellen. Na 200 beurten wint de hoogste score.</p><p>De host start het spel vanuit de lobby. Online heb je '+windowSize(game)+' beurten per acht uur. '+(game.hp?'De rentmeester rondt ongebruikte beurten af. Handel is apart begrensd. Hof en inhuur blijven handmatig. Rovers komen vanaf beurt 6. Open het schild voor de regels.':'Ongebruikte beurten vervallen.')+' Na vijf tijdvakken achter elkaar zonder afgeronde beurt word je verwijderd. Bij het begin van de beurt ontvang je automatisch je opbrengst. Je mag '+rules.actions+' acties doen, zoals bouwen, onderzoeken of een bedevaart maken. Kies daarna Volgende beurt. Je kunt ook eerder stoppen. Overlaten telt ook als afgeronde beurt en laat de rentmeester een keuze maken.</p><p>'+(game.academy?'Per dorp kun je één onderwerp tegelijk onderzoeken. Je betaalt bij de start. Elke afgeronde beurt telt mee, ook bij afwezigheid.</p><p>':'')+'Het hof geeft elke speldag drie kansen, de bouwmeester vanaf tijdperk III. Je dorp blijft bestaan bij voedseltekort. Bekijk je '+jump('stock','voorraad')+' of ga naar '+jump('book','Kennis')+', '+jump('buildings','Gebouwen')+' of '+jump('bonus','Aan het hof')+'. Sleep en zoom op de kaart.</p>'+button('online','Online spelen')
  };
  const badge=({research:'book',detail:'build',friends:'people',settings:'settings',help:'help',online:'people'})[k];
  $('heading').innerHTML='<h2>'+(badge?icon(badge,19)+' ':'')+(k==='friends'&&inLobby()?'Lobby':titles[k])+'</h2>'+ib('close','close','Sluiten','round');
  $('content').innerHTML='<p id="alert" role="status"></p>'+render[k]();
  if (!$('panel').open) $('panel').showModal();
  $('content').scrollTop=scroll;

}

function closeView() {
  $('panel').close();
  view='';
}

function pause() {
  if (auto) { clearInterval(auto); auto=null; paint() }
}

async function action(op,id,target) {
  if(await panelAction(op,id,target))return;
  if (op==='guide')return command({op:'guide'});
  if (op==='journal') return toggleJournal();
  if (op==='stock'||op==='buildings') return highlightOverview(op==='stock'?'stock':'buildingList');
  if (op==='toggleRank') {
    railState.expanded=!railState.expanded;
    drawStandings();
    $('ranking').querySelector('[data-do="toggleRank"]')?.focus({preventScroll:true});
    return;
  }
  if (op==='trade') return toggleTrade();
  if (tabs.includes(op)) return navigate(op,id);
  if (op==='peek') return show('detail',id);
  if (op==='study') return show('research',id);
  if (op==='close') return closeView();
  if (op==='in'||op==='out') return zoom(op==='in'?1.25:0.8);
  if (op==='center') { navigate('map'); scale=startingScale;preview=false;mapDraw();return locate() }
  if (op==='overview') { navigate('map');return overview() }
  if (op==='next' && auto) return pause();
  if (op==='auto') {
    if (auto) return pause();
    auto=setInterval(()=>simulate(1),450);
    return paint();
  }
  pause();
  if (Object.hasOwn(titles,op)) return show(op,id);
  if (op==='continue') return resumeSaved();
  if (op==='forget') { forget(offered.room); offered=null; return show('online') }
  if (op==='kick') {
    const name=roster.find(r=>r.id===id)?.name;
    if (name && confirm(name+' uit deze wereld verwijderen?')) await command({op,id,name});
    return;
  }
  if (op==='prepare') return command({op,name:$('prepName').value.trim(),seal:Number($('prepSeal').value)});
  if (op==='local') { closeView();return local() }
  if (op==='reset') {
    if (!confirm('Je lokale dorp opnieuw beginnen?')) return;
    const seal=Number($('seal').value);
    closeView();
    return local(true,seal);
  }
  if (op==='ten'||op==='finish') {
    closeView();
    return simulate(op==='ten'?10:200);
  }
  if (op==='copy') {
    await navigator.clipboard.writeText(id?credentials.key:credentials.room);
    return report(id?'Privécode gekopieerd. Bewaar deze veilig.':'Wereldcode gekopieerd.');
  }
  if (op==='reveal') {
    const field=$('privateCode');
    field.type=field.type==='text'?'password':'text';
    return;
  }
  if (['login','register','signout'].includes(op)) return account(op);
  if (['create','join','resume'].includes(op)) return enter(op);
  const a={op,id};
  if (op==='exchange') a.expected=Number(target.dataset.expected);
  if (op==='accept') { a.from=id;a.id=Number(target.dataset.offer) }
  if (op==='offer'||op==='sell'||op==='exchange') for (const key of ['give','want','amount','ask']) a[key]=Number($(key).value);
  await command(a);
  if (op==='link') { await command({op:'sync'}); openCard('relics') }
}

document.addEventListener('click',async e=>{
  const target=e.target.closest('[data-do]');
  if (!target || busy) return;
  if (skipClick && target.closest('#map') && e.detail) { skipClick=false;return }
  const [op,n]=target.dataset.do.split(':');
  busy=true;
  try { await action(op,Number(n||0),target) }
  catch (error) { handleFailure(error,!solo&&!['create','join','resume'].includes(op)?credentials.room:null) }
  finally { busy=false }
});
$('panel').addEventListener('cancel',()=>view='');
document.addEventListener('input',tradeInput);
local();
prepareTerrain().catch(()=>notify("Kaart in standaardresolutie."));
readSession();
setInterval(()=>{clock();poll()},1000);
