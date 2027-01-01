// The private code stays separate from the public resume prompt.
const activeKey='wx:active';
const inLobby=()=>!solo && session.lobby;
let offered=null, nextPoll=0, polling=false, failures=0, offsetMs=0;

function remember() {
  try {
    localStorage.setItem('wx:'+credentials.room,credentials.key);
    localStorage.setItem('wx:last',credentials.room);
    localStorage.setItem(activeKey,JSON.stringify({room:credentials.room,id:me,name:game.name}));
  } catch {
    notify(copy.lobby.opslaanInDezeBrowserLuktNiet);
  }
}

function forget(room) {
  try {
    if (JSON.parse(localStorage.getItem(activeKey))?.room===room) localStorage.removeItem(activeKey);
    if (localStorage.getItem('wx:last')===room) localStorage.removeItem('wx:last');
    localStorage.removeItem('wx:'+room);
  } catch {}
}

function restoreView() {
  return `<p>${esc(copy.lobby.verderSpelenOpWereld)}<strong class="hash">${esc(offered.room)}</strong> met dorp <strong>${esc(offered.name)}</strong>?</p>
    <p>${esc(copy.lobby.neeWistOokDePrivecodeOp)}</p>
    ${btn('continue','Ja')} ${button('forget',copy.lobby.nee)}`;
}

function readSession() {
  try {
    const data=JSON.parse(localStorage.getItem(activeKey));
    if (!data) return;
    if (!/^[0-9a-f-]{36}$/.test(data.room)||!Number.isInteger(data.id)||typeof data.name!=='string'||
        !localStorage.getItem('wx:'+data.room)) throw Error();
    offered=data;
    show('restore');
  } catch {
    try { localStorage.removeItem(activeKey) } catch {}
    notify(copy.lobby.gebruikJeWereldcodeEnPrivecodeOm);
  }
}

function handleFailure(error,room) {
  if (room && /^(Wereld niet gevonden|Je bent .*verwijderd|Wereldcode of privécode klopt niet)/.test(error.message)) {
    forget(room);
    offered=null;
    credentials=null;
    closeView();
    local();
    show('online');
  }
  report(error.message || copy.lobby.geenVerbindingProbeerHetOpnieuw);
}

async function resumeSaved() {
  const {room}=offered;
  const key=localStorage.getItem('wx:'+room);
  try {
    const data=await remote({op:'sync',room,key});
    if (data.me!==offered.id) throw Error('Wereldcode of privécode klopt niet.');
    connect(data,{room,key});
    offered=null;
  } catch (error) { handleFailure(error,room) }
}

function connect(data,next) {
  closeView();
  credentials=next;
  page='village';
  failures=0;
  apply(data);
  locate();
  if (inLobby()) show('friends');
  nextPoll=0;
}

function playerRows() {
  const list=solo?[{name:game.name,fame:game.stock[15],pop:population(game),id:0,turn:turnNumber(game)}]:[...roster];
  return list.sort((a,b)=>b.fame-a.fame||a.id-b.id).map(r=>{
    const host=!solo && session.host===r.id;
    const kick=!solo && !ended() && session.host===me && r.id!==me;
    return `<div class="playerLine"><div><strong>${esc(r.name)}</strong>${host?' · host':''}${r.id===me?' · jij':''}
      <small>${inLobby()?copy.lobby.inDeLobby:r.pop+' inwoners · beurt '+r.turn+' · '+fmt(r.fame)+' aanzien'}${!solo&&!inLobby()?' · '+r.strikes+'/'+timing(game).strikeLimit+' strikes':''}</small></div>
      ${kick?button('kick:'+r.id,copy.lobby.verwijderen):''}</div>`;
  }).join('');
}

function friends() {
  const winner=solo?game:roster.find(r=>r.id===world.end?.winner);
  const shared=world.end?.leaders?.length>1?world.end.leaders.map(id=>esc(roster.find(r=>r.id===id)?.name)).join(' en '):'';
  const end=shared?'<h3>Gedeelde winst · '+shared+'</h3>':ended()?'<section><h3>'+esc(winner?.name||copy.ui.dorp)+' wint</h3>'+esc(world.end.reason)+'</section>':'';
  const lobbyPanel=inLobby()?`<section><div class="spread"><b>${session.host===me?copy.lobby.jijBentDeHost:copy.lobby.wachtenOpDeHost}</b>
    ${session.host===me?btn('start',copy.lobby.startGame):''}</div>
    <p class="prose">${esc(words(copy.help.lobby,{turns:windowSize(game),hours:timing(game).windowHours,strikes:timing(game).strikeLimit}))}</p>
    <label>${esc(copy.lobby.wereldcode)}<input readonly value="${esc(credentials.room)}"></label>
    <small>${esc(copy.lobby.deelDezeCodeMetJeVrienden)}</small><br>${button('copy:0',copy.lobby.wereldcodeKopieren)} ${button('codes',copy.lobby.privecodeBewaren)}</section>
    <details><summary>Dorp voorbereiden · ${esc(game.name)}</summary>
    <label>${esc(copy.lobby.dorpsnaam)}<input id="prepName" maxlength="24" value="${esc(game.name)}"></label>
    <label>${esc(copy.lobby.dorpszegel)}<select id="prepSeal">${options(seals.map((_,i)=>sealLabel(game,i)),game.seal)}</select></label>
    ${btn('prepare',copy.lobby.dorpOpslaan)}</details>`:'';
  return end+lobbyPanel+(solo?button('online',copy.ui.onlineSpelen):inLobby()?'':button('codes',copy.lobby.wereldcodeEnHerstel))+
    '<p>'+world.mods.map(i=>game.academy?modifiers[i-1].replace(' en handelskennis',''):modifiers[i-1]).join(' · ')+'</p>'+
    '<div id="playerList">'+playerRows()+'</div>';
}

function windowLabel() {
  if (solo || ended()) return '';
  if (inLobby()) return (copy.lobby.lobby+' ')+roster.length+'/'+rules.maxPlayers;
  const reset=new Date(session.reset);
  const time=reset.toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'});
  return balance()+'/'+windowSize(game)+' beurten · '+remainingTime()+' · '+time;
}

// Poll even inside open dialogs. A matching revision avoids repainting forms.
// Discard responses overtaken by a click, a world switch or another command.
async function poll() {
  if (solo || busy || polling || document.hidden || ended() || Date.now()<nextPoll) return;
  const snapshot=session, current=credentials;
  polling=true;
  try {
    const data=await remote({...current,op:'sync',revision:snapshot.revision,day:snapshot.day});
    if (busy || solo || credentials!==current || session!==snapshot) return;
    failures=0;
    if (data.unchanged) { offsetMs=data.now-Date.now(); return }
    const started=inLobby()&&!data.lobby;
    apply(data);
    if (started) {
      closeView();
      notify(copy.lobby.hetSpelIsGestartJeEerste);
    } else if (view==='friends' && $('playerList') && !ended()) {
      $('playerList').innerHTML=playerRows();
    } else if (['friends','detail','research'].includes(view)) show(view,sub,true);
    if (ended()) show('friends');
  } catch (error) {
    if (!busy && !solo && credentials===current && session===snapshot) {
      failures++;
      if (failures===1 || /verwijderd|niet gevonden|klopt niet/.test(error.message)) handleFailure(error,current.room);
    }
  } finally {
    polling=false;
    nextPoll=Date.now()+Math.min(30000,(inLobby()?2000:5000)*2**Math.min(4,failures));
  }
}
document.addEventListener('visibilitychange',()=>{nextPoll=0;poll()});
