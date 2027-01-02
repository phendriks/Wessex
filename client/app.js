function paint() {
  game.pop=population(game);
  navigation();
  $('session').innerHTML=btn('home',esc(m.menu),'returnHome',false,m.home)+btn(solo?'online':'friends',icon('people',18)+(solo?' '+copy.ui.onlineSpelen:(inLobby()?' Lobby · ':' ')+roster.length+'/'+rules.maxPlayers),'navbtn')+
    ib('help','help',copy.ui.speluitleg,'round')+ib('settings','settings',copy.ui.instellingen,'round');
  statusBar();
  $('zoom').innerHTML=ib('out','minus',copy.ui.uitzoomen)+ib('in','plus',copy.ui.inzoomen)+ib('center','center',copy.ui.mijnDorp)+ib('overview','layers',solo?copy.ui.voorbeeldMet20Dorpen:copy.ui.wereldkaart);
  $('controls').innerHTML=ib('settings','settings',copy.ui.instellingen)+
    (solo?btn('auto',auto?copy.ui.pauzeren:icon('next',16)+' '+copy.council.simuleren,'go',ended()):
    btn('sync',copy.ui.verversen,'')+btn('pass',copy.ui.overlaten,'go',!game.open||ended()));
  turnBar();
  $('legend').innerHTML=[['stock','layers',copy.ui.voorraad],['buildings','build',copy.ui.gebouwen],['bonus','crown',copy.ui.aanHetHof],['relics','star',copy.ui.verzamelingen]]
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

function helpView(){
  const h=copy.help;
  const paragraph=(template,values)=>'<p class="prose">'+esc(words(template,values))+'</p>';
  return '<h3>'+timing(game).firstYear+' – '+timing(game).lastYear+' · Wessex</h3>'+
    paragraph(h.goal,timing(game))+paragraph(h.clock,{turns:windowSize(game),hours:timing(game).windowHours})+
    paragraph(game.hp?h.steward:h.classic,{first:raidsConfig.firstTurn})+
    paragraph(h.actions,{strikes:timing(game).strikeLimit,actions:timing(game).actions})+
    (game.academy?paragraph(h.research):'')+paragraph(h.court)+
    '<p>'+jump('stock',copy.ui.voorraad)+' · '+jump('book',copy.ui.kennis)+' · '+jump('buildings',copy.ui.gebouwen)+' · '+jump('bonus',copy.ui.aanHetHof)+'</p>'+
    (game.expanded?paragraph('Graan, wild vlees, fruit en groenten en vlees van vee voeden je dorp. Twee soorten geven 25% extra groei. De veestal gebruikt gerst. Onder Dorp vind je projecten voor aanzien en gereedschap. Een landhuis laat ook rijkdom, religie en maximaal twintig handelsbeurten meetellen.'):'')+
    paragraph(h.map)+button('online',copy.ui.onlineSpelen);
}

function show(k,i=0,keep=false) {
  pause();
  const scroll=keep?$('content').scrollTop:0;
  view=k;
  sub=i;
  const render={...menuViews,
    research:()=>researchDetail(i),detail:()=>detail(i),
    online:lobbyView,codes:codeView,settings:settingsView,account:profileView,
    friends,
    help:helpView
  };
  const badge=({research:'book',detail:'build',friends:'people',settings:'settings',help:'help',online:'people'})[k];
  $('heading').innerHTML='<h2>'+(badge?icon(badge,19)+' ':'')+(k==='friends'&&inLobby()?copy.ui.lobby:titles[k])+'</h2>'+ib('close','close',copy.ui.sluiten,'round');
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
  if(Object.hasOwn(menuActions,op))return menuActions[op](id,target);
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
  if(op==='projects'){
    navigate('village');
    document.querySelector('.projects')?.scrollIntoView({block:'center'});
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
    auto=setInterval(()=>{
      try{simulate(1)}catch(err){pause();report(err.message)}
    },world.localSetup?.speed||pace.simulationMs);
    return paint();
  }
  pause();
  if (Object.hasOwn(titles,op)) return show(op,id);
  if (op==='kick') {
    const name=roster.find(r=>r.id===id)?.name;
    if (name && confirm(name+' uit deze wereld verwijderen?')) await command({op,id,name});
    return;
  }
  if (op==='prepare') return command({op,name:$('prepName').value.trim(),seal:Number($('prepSeal').value)});
  if (op==='local') return show('saves');
  if (op==='ten'||op==='finish') {
    closeView();
    return simulate(op==='ten'?10:timing(game).turns);
  }
  if (op==='copy') {
    await navigator.clipboard.writeText(id?credentials.key:credentials.room);
    return report(id?copy.ui.privecodeGekopieerdBewaarDezeVeilig:copy.ui.wereldcodeGekopieerd);
  }
  if (op==='reveal') {
    const field=$('privateCode');
    field.type=field.type==='text'?'password':'text';
    return;
  }
  if (['login','register','signout','reuseLogin'].includes(op)) return account(op);
  if (['create','join','resume'].includes(op)) return enter(op);
  const a={op,id};
  if (op==='exchange') a.expected=Number(target.dataset.expected);
  if (op==='accept') { a.from=id;a.id=Number(target.dataset.offer) }
  if (op==='offer'||op==='sell'||op==='exchange') for (const key of ['give','want','amount','ask']) a[key]=Number($(key).value);
  await command(a);
  if(op==='link'){await refreshProfile();show('account')}
}

document.addEventListener('click',async e=>{
  const target=e.target.closest('[data-do]');
  if (!target || busy) return;
  if (skipClick && target.closest('#map') && e.detail) { skipClick=false;return }
  const [op,n]=target.dataset.do.split(':');
  busy=true;
  try { await action(op,Number(n||0),target) }
  catch (error) { handleFailure(error,!atMenu&&!solo&&!['create','join','resume','openWorld','openCloud'].includes(op)?credentials?.room:null) }
  finally { busy=false }
});
$('panel').addEventListener('cancel',()=>view='');
document.addEventListener('input',tradeInput);
bootMenu();
prepareTerrain().catch(()=>{});
setInterval(()=>{if(!atMenu){clock();poll()}},1000);
