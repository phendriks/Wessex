// One complete snapshot per slot. Never overwrite the legacy source.
const localKey='wessex-1300-v2';
const slotPrefix='wx:solo:';
const worldPrefix='wx:known:';
const menuText=copy.menu;
let slotId=null,slotRevision=null;
const storageKeys=prefix=>Object.keys(localStorage).filter(k=>k.startsWith(prefix));
function readSlot(id){
  const entry=JSON.parse(localStorage.getItem(slotPrefix+id));
  if(!entry||entry.version!==1||!entry.world?.players?.[0]?.s)throw Error(menuText.bad);
  return entry;
}
function importLegacy(){
  const raw=localStorage.getItem(localKey);
  if(!raw||localStorage.getItem('wx:imported'))return;
  const prior=JSON.parse(raw);
  if(!prior?.players?.[0]?.s)throw Error(menuText.bad);
  if(!localStorage.getItem(slotPrefix+'legacy')){
    localStorage.setItem(slotPrefix+'legacy',JSON.stringify({version:1,revision:1,world:prior,updated:Date.now()}));
  }
  localStorage.setItem('wx:imported','1');
}
function writeSlot(id,w,revision){
  const current=localStorage.getItem(slotPrefix+id);
  if((current?JSON.parse(current).revision:null)!==revision)throw Error(menuText.conflict);
  const next=(revision||0)+1;
  try {
    localStorage.setItem(slotPrefix+id,JSON.stringify({version:1,revision:next,updated:Date.now(),world:w}));
  } catch {throw Error(menuText.saveError)}
  return next;
}
function persist(){
  if(solo&&slotId)slotRevision=writeSlot(slotId,world,slotRevision);
}
function local(reset=false,seal=0,setup=null,id=slotId){
  const saved=!reset&&id?readSlot(id):null;
  const next=saved?.world||createWorld(0,1150);
  if(!saved){
    id=crypto.randomUUID();
    next.version=5;
    next.localSetup=setup||{name:'Dunmere',seal,study:0,production:1,supplies:1,speed:pace.simulationMs};
    join(next,next.localSetup.name,next.localSetup.seal,0);
  }
  const state=next.players[0].s;
  migrateTurns(next);
  beginTurn(next,state,next.start+state.turn*rules.interval);
  const version=saved?.revision??writeSlot(id,next,null);
  closeView();
  leaveMenu();
  slotId=id;slotRevision=version;
  solo=true;credentials=null;me=0;page='village';world=next;game=state;roster=[];
  session={offers:world.offers,items:[]};
  paint();locate();
}
function worldSummary(){
  return {room:credentials.room,id:me,name:game.name,updated:Date.now(),
    turn:turnNumber(game),state:ended()?'finished':inLobby()?'lobby':'playing',
    players:roster.map(r=>r.name)};
}
function rememberWorld(){
  if(credentials.key)localStorage.setItem(worldPrefix+credentials.room,JSON.stringify(worldSummary()));
}
function knownWorlds(){
  const rows=[];
  let old;
  try {old=JSON.parse(localStorage.getItem('wx:active'))}catch{}
  for(const key of storageKeys('wx:')){
    const room=key.slice(3);
    if(!/^[a-f0-9-]{36}$/.test(room)||!localStorage.getItem(key))continue;
    let entry;
    try{entry=JSON.parse(localStorage.getItem(worldPrefix+room))}catch{}
    rows.push({...entry,name:entry?.name||(old?.room===room?old.name:null),room});
  }
  return rows.sort((a,b)=>(b.updated||0)-(a.updated||0));
}
function localGames(){
  const rows=[];
  for(const key of storageKeys(slotPrefix)){
    const id=key.slice(slotPrefix.length);
    try{
      const {world:w,updated,revision}=readSlot(id);
      const s=w.players[0].s;
      rows.push({id,updated,revision,name:s.name,turn:turnNumber(s),state:w.end?'finished':'playing',setup:w.localSetup});
    }catch{rows.push({id,name:menuText.bad,broken:true})}
  }
  return rows.sort((a,b)=>(b.updated||0)-(a.updated||0));
}
