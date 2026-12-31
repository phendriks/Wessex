function paint() {
  game.pop=population(game);
  navigation();
  $('session').innerHTML=btn(solo?'online':'friends',icon('people',18)+(solo?' Online spelen':' '+roster.length+'/20'),'navbtn')+
    ib('help','help','Speluitleg','round')+ib('settings','settings','Instellingen','round');
  statusBar();
  $('zoom').innerHTML=ib('out','minus','Uitzoomen')+ib('in','plus','Inzoomen')+ib('center','center','Mijn dorp')+ib('overview','layers',solo?'Voorbeeld met 20 dorpen':'Wereldkaart');
  $('controls').innerHTML=ib('settings','settings','Instellingen')+
    (solo?btn('auto',auto?'Pauzeren':icon('next',16)+' Simuleren','go',ended()):
    btn('sync','Verversen','')+btn('pass','Overlaten','go',!game.open||ended()));
  turnBar();
  $('legend').innerHTML=[['village:1','layers','Voorraad'],['atlas','build','Gebouwen'],['bonus','crown','Aan het hof'],['relics','star','Verzamelingen']]
    .map(([k,symbol,label])=>btn(k,icon(symbol,17)+label,'')).join('');
  drawPage();
  clock();
}

function clock() {
  if (solo || ended()) return;
  const left=rules.interval-((Date.now()-world.start)%rules.interval);
  $('clock').textContent=balance()+'/8 · '+Math.floor(left/3600000)+'u '+Math.floor(left/60000%60)+'m';
}

function show(k,i=0,keep=false) {
  pause();
  const scroll=keep?$('content').scrollTop:0;
  view=k;
  sub=i;
  const render={
    research:()=>researchDetail(i),detail:()=>detail(i),bonus:rewards,
    online:lobbyView,codes:codeView,settings:settingsView,account:profileView,
    friends,relics:collectibles,
    atlas:()=>buildings.map((b,id)=>'<section><h3>'+b.name+'</h3>'+b.levels.map((v,n)=>'<p>'+benefit(id,n+1)+' · '+listCost(v.cost)+'</p>').join('')+'</section>').join(''),
    help:()=>'<h3>1050 – 1300 · Wessex</h3><p>Bereik als eerste 100 aanzien. Bouw een landhuis om rijkdom en religie te laten meetellen. Na 200 beurten wint de hoogste score.</p><p>Online krijg je direct een beurt en elke drie uur een nieuwe. Je spaart er acht. Bij het begin van de beurt ontvang je automatisch je opbrengst. Je mag '+rules.actions+' acties doen, zoals bouwen, onderzoeken, handelen of een bedevaart maken. Kies daarna Volgende beurt. Je kunt ook eerder stoppen. De rentmeester handelt verlopen beurten af en ontvangt bij ongeopende beurten 80% productie.</p><p>Het hof geeft elke speldag drie kansen, de bouwmeester vanaf tijdperk III. Je dorp blijft bestaan bij voedseltekort. Bekijk je voorraad bovenaan. Sleep en zoom op de kaart.</p>'+button('online','Online spelen')
  };
  const badge=({research:'book',atlas:'build',detail:'build',friends:'people',bonus:'crown',relics:'star',settings:'settings',help:'help',online:'people'})[k];
  $('heading').innerHTML='<h2>'+(badge?icon(badge,19)+' ':'')+titles[k]+'</h2>'+ib('close','close','Sluiten','round');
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
  if (op==='village' && id===1) return inspectStock();
  if (tabs.includes(op)) return navigate(op,id);
  if (op==='peek') return show('detail',id);
  if (op==='study') return show('research',id);
  if (op==='close') return closeView();
  if (op==='in'||op==='out') return zoom(op==='in'?1.25:0.8);
  if (op==='center') { navigate('map'); scale=1;preview=false;mapDraw();return locate() }
  if (op==='overview') { navigate('map');return overview() }
  if (op==='next' && auto) return pause();
  if (op==='auto') {
    if (auto) return pause();
    auto=setInterval(()=>simulate(1),450);
    return paint();
  }
  pause();
  if (Object.hasOwn(titles,op)) return show(op,id);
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
  if (op==='link') { await command({op:'sync'}); show('relics') }
}

document.addEventListener('click',async e=>{
  const target=e.target.closest('[data-do]');
  if (!target || busy) return;
  if (skipClick && target.closest('#map') && e.detail) { skipClick=false;return }
  const [op,n]=target.dataset.do.split(':');
  busy=true;
  try { await action(op,Number(n||0),target) }
  catch (error) { report(error.message) }
  finally { busy=false }
});
$('panel').addEventListener('cancel',()=>view='');
document.addEventListener('input',tradeInput);
local();
prepareTerrain().catch(()=>notify("Kaart in standaardresolutie."));
setInterval(clock,30000);
setInterval(async()=>{
  if (solo || busy || document.hidden || $('panel').open) return;
  busy=true;
  try { await command({op:'sync'}) } catch (error) { notify(error.message) }
  finally { busy=false }
},30000);

