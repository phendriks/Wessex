import { advanceFrontier } from './calendar.mjs';
import { timing, windowMs, tradeMax } from './catalog.mjs';
import { occupied } from './raids.mjs';
import { check, createWorld, migrateTurns, beginTurn, play, available, dayAt } from './world.mjs';
import { hostId, lobby, advance, seat, manage } from './online.mjs';
import { settings } from './settings.mjs';
import { population, turnNumber } from './economy.mjs';

export function publicView(w,me,room,now,account) {
  const {s,seq,uid}=w.players[me];
  const {blocked,...state}=s;
  const {start,period}=s.pace;
  if(s.hp){
    state.raids=s.raids.filter(o=>o.active).map(({id,gang,k,by,active})=>({id,gang,k,by,active}));
    state.routes=s.raids.map(o=>o.gang);
    delete state.visits;
  }
  return {
    host:hostId(w),lobby:lobby(w),revision:w.rev??0,
    reset:start===null?null:start+(period+1)*windowMs(s),
    room,me,seq,now,state,linked:!!uid, ...account,
    world:{version:s.expanded?5:s.academy?4:s.hp?3:2,start:w.start,seed:w.seed,mods:w.mods,sprint:w.sprint,end:w.end,heritage:w.heritage},
    balance:available(w,s,now),day:dayAt(w,start===null?0:now),offers:w.offers.map(o=>({...o,paused:occupied(w.players[o.from].s)||o.amount>tradeMax(w.players[o.from].s)})),
    roster:w.players.map(({s},id)=>({
      id,hp:s.hp,ruins:s.ruins,strikes:s.pace.strikes,removed:!!s.pace.removed,name:s.name,pop:population(s),turn:turnNumber(s),level:s.level,slots:s.slots,fame:s.stock[15]
    })).filter(r=>!r.removed)
  };
}

async function digest(key) {
  const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key));
  return Array.from(new Uint8Array(buf),n=>n.toString(16).padStart(2,'0')).join('');
}

function random() {
  return crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;
}

export async function handle(a,uid,rpc,now=Date.now()) {
  if(a.configId!==undefined && a.configId!==settings.configId)
    throw Error('De spelregels zijn bijgewerkt. Ververs de pagina om verder te spelen.');
  if (a.op==='profile') {
    check(uid,'Bevestig eerst je e-mailadres.');
    const {xp,items}=await rpc('wx_read',{code_in:null,user_in:uid});
    const worlds=await rpc('wx_library',{user_in:uid});
    return {xp,items,worlds};
  }
  const room=a.room;
  check(typeof room==='string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(room),'Controleer de wereldcode.');
  // Public wake-up only advances a due clock. No caller-supplied time or game data is returned.
  if(a.op==='tick'){
    const {world}=await rpc('wx_read',{code_in:room,user_in:null});
    if(world?.players[0]?.s.hp){
      const migrated=migrateTurns(world);
      if(!advanceFrontier(world,now,random)&&!migrated)return {ok:true};
      await rpc('wx_commit',{code_in:room,doc:world});
    }
    return {ok:true};
  }
  // uid is supplied by the Edge Function after verifying the bearer token.
  // Never resolve an absent key to an empty seat.
  const byAccount=a.viaAccount===true;
  const entering=['create','join'].includes(a.op);
  if(byAccount){
    check(uid && !entering && a.op!=='link' && Number.isInteger(a.seat) && !a.key,
      'Meld je opnieuw aan om dit dorp te openen.');
  }else{
    check(typeof a.key==='string' && /^[a-f0-9]{48}$/.test(a.key),'Controleer je privécode.');
  }
  const key=byAccount?null:await digest(room+'|'+a.key);
  for (let retry=0;retry<5;retry++) {
    const data=await rpc('wx_read',{code_in:room,user_in:uid});
    const {items,xp}=data;
    let w=data.world;
    if (!w) {
      check(a.op==='create','Wereld niet gevonden.');
      w=createWorld(now,Math.floor(random()*1000000),a.mods,xp);
      if(a.version===5)w.round={turns:a.turns,actions:a.actions};
    }
    w.version=data.world?(w.players[0].s.expanded?5:w.players[0].s.academy?4:w.players[0].s.hp?3:2):
      a.version===5?5:a.version===4?4:a.version===3?3:2;
    let me=byAccount?w.players.findIndex((p,i)=>i===a.seat&&p.uid===uid):w.players.findIndex(p=>p.key===key);
    if(byAccount)check(me>=0,'Dit dorp is niet aan je account gekoppeld.');
    if (w.players.some(p=>p.s.blocked?.includes(key))) throw Error('Je bent door de host verwijderd.');
    check(me>=0 || (entering && (a.op==='join' || !data.world)),'Wereldcode of privécode klopt niet.');
    const migrated=migrateTurns(w);
    let changed=(w.version>=3?advanceFrontier(w,now,random):advance(w,now))||migrated;
    const commit=async()=>{
      if (!await rpc('wx_commit',{code_in:room,doc:w})) return false;
      w.rev=(w.rev??-1)+1;
      return true;
    };
    if (changed && w.players.length) {
      if (!await commit()) continue;
      changed=false;
    }
    if (me<0) {
      me=seat(w,key,a.name,a.seal);
      if (a.op==='create' && w.mods.length) w.players[me].uid=uid;
      changed=true;
    }
    const p=w.players[me];
    if (p.s.pace.removed) throw Error(p.s.pace.removed==='idle'?
      'Je bent na '+timing(p.s).strikeLimit+' inactieve tijdvakken verwijderd.':'Je bent door de host verwijderd.');
    if (!lobby(w) && !w.end && beginTurn(w,p.s,now,false,random)) changed=true;
    if (!changed && a.op==='sync' && a.revision===w.rev && a.day===dayAt(w,now)) return {unchanged:true,now};
    if (!entering && a.op!=='sync') {
      check((a.turn===undefined || a.turn===p.s.turn) && a.seq===p.seq,'Dit dorp is al bijgewerkt. Ververs je kaart.');
      if(p.s.hp && !['start','prepare','kick','link'].includes(a.op))
        check(a.period===p.s.pace.period,'Nieuw tijdvak. Ververs je dorp.');
      if (['start','prepare','kick'].includes(a.op)) {
        manage(w,me,a,now);
      } else if (a.op==='link') {
        check(uid && !p.uid && !w.players.some(other=>other.uid===uid),'Koppeling niet mogelijk.');
        p.uid=uid;
      } else {
        check(!lobby(w),'Wacht tot de host de wereld start.');
        play(w,me,a,now,random);
      }
      p.seq++;
      changed=true;
    }
    if (changed && !await commit()) continue;
    const account=uid && p.uid===uid ? {items:p.s.hp?[]:items,xp,mine:true} : {items:[],xp:0};
    return publicView(w,me,room,now,account);
  }
  throw new Error('Andere spelers zijn bezig. Probeer opnieuw.');
}
