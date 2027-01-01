let solo=true, me=0, game, world, roster=[], session, credentials, auto, busy=false;
const startingScale=.78;
let scale=startingScale, dx=0, dy=0, pan=null, skipClick=false, preview=false;
let profile={xp:0,items:[]}, auth, view='', sub=0, timer;
const stages=copy.world.stages;
const phase=s=>s.level[17]?5:s.level[16]?4:s.level[10]?3:s.level[6]?2:s.level[2]?1:0;
const nowLocal=()=>world.start+game.turn*rules.interval;
const day=()=>solo?dayAt(world,nowLocal()):session.day;
const balance=()=>solo?1:session.balance;
const ended=()=>!!world.end;
const localKey='wessex-1300-v2';

function local(reset=false,seal=0) {
  page='village';
  if(reset){panelState.room='';railState.room=null;try{localStorage.removeItem('wx:cards:local-1150')}catch{}}
  solo=true;
  me=0;
  let save;
  try { save=JSON.parse(localStorage.getItem(localKey)) } catch {}
  world=(!reset && save) || createWorld(0,1150);
  if (!world.players.length) {world.version=4;join(world,'Dunmere',seal,0)}
  game=world.players[0].s;
  migrateTurns(world);
  beginTurn(world,game,nowLocal());
  persist();
  session={offers:world.offers,items:[]};
  paint();
  locate();
}

function persist() {
  if (solo) localStorage.setItem(localKey,JSON.stringify(world));
}

function notify(msg) {
  clearTimeout(timer);
  $('toast').hidden=false;
  $('toast').textContent=msg;
  timer=setTimeout(()=>$('toast').hidden=true,4200);
}

function report(msg) {
  if (!$('panel').open) return notify(msg);
  $('alert').textContent=msg;
  $('content').scrollTop=0;
}

async function remote(input) {
  const headers={'Content-Type':'application/json',apikey:ONLINE.key};
  const token=auth && (await auth.auth.getSession()).data.session?.access_token;
  if (token) headers.Authorization='Bearer '+token;
  const response=await fetch(ONLINE.url+'/functions/v1/wessex',{signal:AbortSignal.timeout(15000),method:'POST',headers,body:JSON.stringify({...input,configId:settings.configId})});
  const data=await response.json();
  if (data.error || !response.ok) throw Error(data.error||copy.lobby.deServerReageertNiet);
  return data;
}

function apply(data) {
  session=data;
  world=data.world;
  me=data.me;
  roster=data.roster;
  game=data.state;
  solo=false;
  offsetMs=data.now-Date.now();
  remember();
  paint();
}

function makeKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join('');
}

async function enter(op) {
  const create=op==='create';
  const room=create?crypto.randomUUID():$('room').value.trim().toLowerCase();
  let saved;
  try { saved=localStorage.getItem('wx:'+room) } catch {}
  const key=op==='resume'?($('recovery').value.trim().toLowerCase()||saved):makeKey();
  if (!key) throw Error(copy.lobby.vulDePrivecodeVanDitDorp);
  if (op==='join' && saved) throw Error(copy.lobby.hierStaatAlEenDorpOp);
  const mods=[...document.querySelectorAll('[name=mod]:checked')].map(e=>Number(e.value));
  const next={room,key};
  const name=$('tribe').value.trim(),seal=Number($('seal').value);
  if (op!=='resume' && !name) throw Error(copy.lobby.vulEerstJeDorpsnaamIn);
  let data;
  try { data=await remote({...next,version:4,op:op==='resume'?'sync':op,name,seal,mods}) }
  catch (error) {
    if (op==='resume' && saved===key && /verwijderd|niet gevonden|klopt niet/.test(error.message)) forget(room);
    throw error;
  }
  connect(data,next);
  if (op!=='resume' && !inLobby()) show('codes');
}

async function account(op) {
  if (!auth) {
    await new Promise((ok,fail)=>{
      const tag=document.createElement('script');
      tag.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
      tag.onload=ok;
      tag.onerror=()=>fail(Error(copy.lobby.aanmeldenNietBeschikbaar));
      document.head.appendChild(tag);
    });
    auth=window.supabase.createClient(ONLINE.url,ONLINE.key);
  }
  if (op==='signout') {
    await auth.auth.signOut({scope:'local'});
    profile={xp:0,items:[]};
    return show('account');
  }
  const input={email:$('email').value.trim(),password:$('password').value};
  const {data,error}=await (op==='register'?auth.auth.signUp(input):auth.auth.signInWithPassword(input));
  if (error) throw error;
  if (!data.session) return report(copy.lobby.bevestigJeEMailadresEnMeld);
  profile=await remote({op:'profile'});
  profile.active=true;
  if (!solo && session.linked) apply(await remote({...credentials,op:'sync'}));
  show('account');
}

function suggest() {
  if(game.academy){
    // Establish the production chain before spending construction materials on prestige.
    const order=[1,2,5,4,6,3,7,8,11,10,16,17,9,12,13,14,15,...studies.slice(19).map(t=>t.id),18];
    if(!game.academy.active){
      const id=order.find(k=>quote(world,game,'learn',k)?.ready);
      if(id)return {op:'learn',id};
    }
    const plan=[[2,1],[4,1],[0,2],[1,2],[7,1],[6,1],[8,1],[7,2],[8,2],
      [6,2],[9,1],[10,1],[13,1],[0,3],[12,1],[8,3],[7,3],[9,2],[3,2],[5,1],[4,2],[11,1],[14,1],[15,1],[16,1],[17,1],...buildings.slice(20).map(b=>[b.id,1])];
    for(const [id,n] of plan){
      if(game.level[id]>=n)continue;
      if([15,16,17].includes(id)&&!game.learned.includes(15))continue;
      if(quote(world,game,'build',id)?.ready)return {op:'build',id};
    }
    if(game.level[10]&&tradeLeft(game)&&game.stock[12]<190&&game.stock[10]>=85&&game.stock[13]>=600){
      const amount=Math.min(50,tradeMax(game));
      return {op:'exchange',give:10,want:12,amount,expected:exchangeYield(world,game,10,12,amount)};
    }
    if(game.level[10]&&tradeLeft(game)&&game.stock[9]<400){
      const give=[1,4,8].find(i=>game.stock[i]>350);
      const amount=tradeMax(game);
      if(give!==undefined)return {op:'exchange',give,want:9,amount,expected:exchangeYield(world,game,give,9,amount)};
    
    }
    if(game.level[10]&&tradeLeft(game)&&game.stock[10]>=80&&game.stock[13]>=650&&game.stock[9]<400){
      const amount=Math.min(50,tradeMax(game));
      return {op:'exchange',give:10,want:9,amount,expected:exchangeYield(world,game,10,9,amount)};
    }
    if(canSellWool())return {op:'sell',give:10,amount:Math.min(50,tradeMax(game))};
    return {op:'next'};
  }
  // Save construction materials for the foundry and the manor.
  const plan=[[2,1],[4,1],[0,2],[1,2],[3,2],[6,1],[5,1],
    [7,1],[8,2],[7,2],[10,1],[9,1],[11,1],[13,1],[12,1],
    [16,1],[14,1],[15,1],[17,1]];
  for (const [id,target] of plan) {
    if (game.level[id]>=target || (id===15 && !game.level[16])) continue;
    const tech=buildings[id].study;
    if (studies[tech].era>age(turnNumber(game),game) && !game.learned.includes(tech)) continue;
    const learn=!game.learned.includes(tech);
    const act={op:learn?'learn':'build',id:learn?tech:id};
    if (learn) {
      const first=nextRequirement(tech);
      if (first!==tech && quote(world,game,'learn',first)?.ready) return {op:'learn',id:first};
    }
    if (quote(world,game,act.op,act.id)?.ready) return act;
    if ([8,13,12,16].includes(id)) break;
  }
  if (game.level[10] && game.stock[10]>100 && game.stock[13]<2000) if(tradeLeft(game)>0)return {op:'sell',give:10,amount:Math.min(50,tradeMax(game))};
  return {op:'next'};
}

function canSellWool(){
  return game.level[10]&&game.stock[10]>70&&game.stock[13]<700&&tradeLeft(game)>0;
}
function nextRequirement(id) {
  const prior=studies[id].requires.find(key=>!game.learned.includes(key));
  return prior===undefined?id:nextRequirement(prior);
}

function simulateDay() {
  if (game.days.gift!==day()) {
    play(world,0,{op:'gift'},nowLocal());
    if (game.favor<cap(world) && game.days.favor!==day()) play(world,0,{op:'favor'},nowLocal());
  }
  if (age(turnNumber(game),game)>=2 && game.days.free!==day()) {
    const id=(game.academy?[0,8,7,13,12,6,1,2,10,9,11,15,16,3]:[13,8,12,6,7,16,15,11,10,9,2,0,1,3]).find(i=>
      game.level[i] && quote(world,game,'build',i)?.lock==='');
    if (id!==undefined) play(world,0,{op:'free',id},nowLocal());
  }
}


function simulateTurn(court=true) {
  if(game.hp){
    while(occupied(game)) play(world,0,{op:'answer',id:unresolved(game).id,pay:canPay(game,tribute(game))&&game.level[18]>=2},nowLocal());
    if(world.end)return;
    game.upkeep=!!game.level[19];
    for(const id of [2,0,1,7,8,4,19,18,16,6,13,12]){
      const q=repairQuote(game,id);
      if(q&&actionsLeft(game)&&canPay(game,q.cost)){play(world,0,{op:'repair',id},nowLocal());break}
    }
    for(const id of [18,19]){
      const k=buildings[id].study;
      const a=game.learned.includes(k)?{op:'build',id}:{op:'learn',id:k};
      if(game.academy&&game.level[id]>=1&&game.level[8]<2)continue;
      if((!game.academy||a.op==='build')&&actionsLeft(game)&&quote(world,game,a.op,a.id)?.ready)play(world,0,a,nowLocal());
    }
  }
  if(court)simulateDay();
  while (!world.end && pendingMoments(game).length && (game.history||game.finds).length<99) {
    play(world,0,{op:'unveil'},nowLocal());
  }
  while (!world.end && actionsLeft(game)>0) {
    const next=suggest();
    if (next.op==='next') break;
    play(world,0,next,nowLocal());
  }
  if(!world.end&&game.academy&&canSellWool())play(world,0,{op:'sell',give:10,amount:Math.min(50,tradeMax(game))},nowLocal());
  if (!world.end) play(world,0,{op:'next'},nowLocal()+rules.interval);
}

function simulate(n) {
  for (let i=0;i<n && !ended();i++) simulateTurn();
  persist();
  paint();
  if (ended()) { pause(); show('friends') }
}

async function command(a) {
  const old=game.turn;
  const previous=game.finds.length;
  if (solo) {
    play(world,0,a,nowLocal()+(['next','pass'].includes(a.op)?rules.interval:0));
    persist();
    paint();
  } else {
    apply(await remote({...credentials,...a,seq:session.seq,turn:old,period:game.pace.period}));
  }
  if(a.op==='guide')return;
  if (a.op==='start') { closeView(); notify(copy.lobby.hetSpelIsGestart); return }
  if (['prepare','kick'].includes(a.op)) { show('friends',0,true); return report(a.op==='kick'?copy.lobby.spelerVerwijderd:copy.lobby.dorpOpgeslagen) }
  if (['repair','restoreItem','hire','answer'].includes(a.op)) closeView();
  if (ended() && a.op!=='sync') return show('friends');
  if (a.op==='unveil' && game.finds.length>previous) {
    collapseCard('relics');
    navigate('village');
    notify(relics[game.finds.at(-1)-1]+' · +1 aanzien');
    return;
  }
  if (a.op==='next'||a.op==='pass') {
    notify(game.open?(copy.lobby.beurt+' ')+turnNumber(game)+' · Opbrengst automatisch ontvangen.':copy.lobby.beurtAfgerondDeVolgendeOpbrengstKomt);
    return;
  }
  if (view && a.op!=='sync') show(view,sub,true);
  if (a.op!=='sync' && game.log[0]?.turn>=old) report(game.log[0].message);
}

