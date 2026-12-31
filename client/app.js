function paint() {
  game.pop=population(game);
  const items=[['map','Kaart'],['village','Dorp'],['book','Kennis'],['trade','Handel'],['log','Kroniek']];
  $('menu').innerHTML=items.map(([k,label])=>btn(k,icon(k,18)+label,'')).join('');
  $('session').innerHTML=btn(solo?'online':'friends',icon('people',18)+(solo?' Online spelen':' '+roster.length+'/20'),'navbtn')+
    ib('help','help','Speluitleg','round')+ib('settings','settings','Instellingen','round');
  $('date').innerHTML=`<div class="overline">${solo?'Simulatie':'Online'} · ${['I','II','III','IV'][age(game.turn)]}</div>
    <h1>${Math.floor(year(game.turn))} n.Chr.</h1><div class="code">Beurt ${game.turn} / 200</div><small id="clock"></small>`;
  $('stock').classList.add('filled');
  $('stock').innerHTML=[0,1,2,4,9,10,11,12,13,14,15].filter(i=>game.stock[i]||[0,1,2,15].includes(i)).map(i=>
    btn('village:1',({0:art(2),1:art(3),2:art(5),13:art(6),15:art(8)}[i]||glyph(({4:5,9:1,10:12,11:6,12:7,14:28})[i]))+Math.floor(game.stock[i]),'',false,goods[i]+' · '+fmt(game.stock[i]))).join('');
  $('zoom').innerHTML=ib('out','minus','Uitzoomen')+ib('in','plus','Inzoomen')+ib('center','center','Mijn dorp')+ib('overview','layers',solo?'Voorbeeld met 20 dorpen':'Wereldkaart');
  $('controls').innerHTML=ib('settings','settings','Spelopties')+
    (solo?btn('step','+1 beurt','',ended())+btn('auto',auto?'Pauzeren':'▶ Simuleren','go',ended()):
    btn('sync','Verversen','')+btn('pass','Overlaten','go',unavailable()));
  const next=suggest();
  const aim=next.op==='learn'||next.op==='build'?quote(world,game,next.op,next.id):null;
  const event=eventAt(world,game.turn);
  const hint=event>=0?events[event]:game.hungry?'Voedseltekort · productie −15%':ages[age(game.turn)]+' · '+fmt(game.stock[15])+' / 100 aanzien';
  $('task').innerHTML=`<div class="row">${town(phase(game))}<div><h2>${ended()?'Eindstand':unavailable()?'Je dorp spaart beurten':aim?.label||'Grondstoffen innen'}</h2><p>${hint}</p></div></div>
    ${ended()?btn('friends','Ranglijst'):unavailable()?btn('bonus','Aan het hof'):btn(aim?next.op+':'+next.id:'collect',aim?(next.op==='learn'?'Onderzoek':'Bouwen'):'Innen') }`;
  $('legend').innerHTML=[['village:1',5,'Voorraad'],['atlas',19,'Gebouwen'],['bonus',13,'Aan het hof'],['relics',11,'Verzamelingen'],['friends',9,'Ranglijst']].map(([k,i,label])=>btn(k,glyph(i)+label,'')).join('');
  mapDraw();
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
    village:settlement,book:knowledge,detail:()=>detail(i),bonus:rewards,trade:marketView,
    online:lobbyView,codes:codeView,settings:settingsView,account:profileView,
    log:()=>game.log.map(l=>'<section><small>Beurt '+l.turn+'</small><p>'+esc(l.message)+'</p></section>').join(''),
    friends,relics:collectibles,
    atlas:()=>buildings.map((b,id)=>'<section><h3>'+b.name+'</h3>'+b.levels.map((v,n)=>'<p>'+benefit(id,n+1)+' · '+listCost(v.cost)+'</p>').join('')+'</section>').join(''),
    help:()=>'<h3>1050 – 1300 · Wessex</h3><p>Bereik als eerste 100 aanzien. Bouw een landhuis om rijkdom en religie te laten meetellen. Na 200 beurten wint de hoogste score.</p><p>Online krijg je direct een beurt en elke drie uur een nieuwe. Je spaart er acht. Elke bouw, ontdekking, verkoop, aanbieding, ruil, bedevaart of inning gebruikt één beurt. Overlaten en verlopen beurten geven de rentmeester 80% productie en eenvoudige verbeteringen.</p><p>Het hof geeft elke speldag drie kansen, de bouwmeester vanaf tijdperk III. Je dorp blijft bestaan bij voedseltekort. Bekijk de voorraden via Dorp. Sleep en zoom op de kaart.</p>'+button('online','Online spelen')
  };
  $('heading').innerHTML='<h2>'+titles[k]+'</h2>'+ib('close','close','Sluiten','round');
  $('content').innerHTML='<p id="alert" role="status"></p>'+render[k]();
  if (!$('panel').open) $('panel').showModal();
  $('content').scrollTop=scroll;
  revenue();
}

function closeView() {
  $('panel').close();
  view='';
}

function pause() {
  if (auto) { clearInterval(auto); auto=null; paint() }
}

function revenue() {
  if (view!=='trade') return;
  const id=Number($('give').value);
  $('revenue').textContent='Voorraad '+fmt(game.stock[id])+' · verkoopwaarde '+fmt(price(world,game,id)*Number($('amount').value));
}

async function action(op,id) {
  if (op==='map'||op==='close') return closeView();
  if (op==='in'||op==='out') return zoom(op==='in'?1.25:0.8);
  if (op==='center') { scale=1;preview=false;mapDraw();return locate() }
  if (op==='overview') { closeView();return overview() }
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
  if (op==='step'||op==='ten'||op==='finish') {
    closeView();
    return simulate(op==='step'?1:op==='ten'?10:200);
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
  if (op==='place') a.slot=sub;
  if (op==='accept') { a.from=id;a.id=session.offers.find(o=>o.from===id).id }
  if (op==='offer'||op==='sell') for (const key of ['give','want','amount','ask']) a[key]=Number($(key).value);
  await command(a);
  if (op==='link') { await command({op:'sync'}); show('relics') }
}

document.addEventListener('click',async e=>{
  const target=e.target.closest('[data-do]');
  if (!target || busy) return;
  if (skipClick && target.closest('#map') && e.detail) { skipClick=false;return }
  const [op,n]=target.dataset.do.split(':');
  busy=true;
  try { await action(op,Number(n||0)) }
  catch (error) { report(error.message) }
  finally { busy=false }
});
$('panel').addEventListener('cancel',()=>view='');
document.addEventListener('input',revenue);
local();
setInterval(clock,30000);
setInterval(async()=>{
  if (solo || busy || document.hidden || $('panel').open) return;
  busy=true;
  try { await command({op:'sync'}) } catch (error) { notify(error.message) }
  finally { busy=false }
},30000);

