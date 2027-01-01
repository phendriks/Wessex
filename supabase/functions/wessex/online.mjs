import { cancelOrders } from './raids.mjs';
import { timing, windowMs, rules, seals } from './catalog.mjs';
import { village } from './economy.mjs';
import { check, finish, integer, beginTurn } from './world.mjs';

export const hostId=w=>w.players.findIndex(p=>!p.s.pace.removed);
export const lobby=w=>w.players[0]?.s.pace.start===null;
const pace=start=>({start,period:0,played:0,strikes:0,removed:null});
const active=p=>!p.s.pace.removed;

function validate(w,name,seal,except=-1) {
  check(integer(seal,seals.length));
  check(typeof name==='string' && /^[^<>\x00-\x1f]{1,24}$/u.test(name.trim()),'Kies een dorpsnaam van 1 tot 24 tekens.');
  check(!w.players.some((p,id)=>id!==except && p.s.name.toLowerCase()===name.trim().toLowerCase()),'Deze naam bestaat al.');
}

// IDs are seats. Never renumber other players, even when a lobby seat is reused.
export function seat(w,key,name,seal) {
  check(!w.end && (!w.players.length || lobby(w)),'Deze wereld is al gestart.');
  let id=w.players.findIndex(p=>!active(p));
  if (id<0) id=w.players.length;
  check(id<rules.maxPlayers,'Deze wereld is vol.');
  validate(w,name,seal,id);
  const old=w.players[id];
  const s=village(w,name.trim(),seal,0);
  s.pace=pace(null);
  s.blocked=old?[...(old.s.blocked||[]),old.key]:[];
  w.players[id]={s,key,seq:0};
  return id;
}

export function remove(w,id,reason) {
  const p=w.players[id];
  p.s.pace.removed=reason;
  p.s.open=false;
  p.seq++;
  if(p.s.hp) cancelOrders(w,id);
  w.offers=w.offers.filter(o=>o.from!==id);
}

export function advance(w,now) {
  if (!w.players.length) return false;
  // Existing games get a fresh full window on their first request.
  if (!w.players[0].s.pace) {
    for (const {s} of w.players) s.pace=pace(now);
    return true;
  }
  if (lobby(w)||w.end) return false;
  let changed=false;
  for (const [id,{s}] of w.players.entries()) {
    const p=s.pace;
    if (p.removed || s.turn>=timing(s).turns) continue;
    const period=Math.floor((now-p.start)/windowMs(s));
    const gap=period-p.period;
    if (gap<=0) continue;
    p.strikes=Math.min(timing(s).strikeLimit,p.played?gap-1:p.strikes+gap);
    p.period=period;
    p.played=0;
    if (p.strikes>=timing(s).strikeLimit) remove(w,id,'idle');
    changed=true;
  }
  finish(w);
  return changed || !!w.end;
}

export function manage(w,me,a,now) {
  check(!w.end,'De wereld is afgelopen.');
  if (a.op==='prepare') {
    check(lobby(w),'Deze wereld is al gestart.');
    validate(w,a.name,a.seal,me);
    const p=w.players[me];
    p.s={...village(w,a.name.trim(),a.seal,0),pace:p.s.pace,blocked:p.s.blocked};
    return;
  }
  check(me===hostId(w),'Alleen de host mag dit doen.');
  if (a.op==='start') {
    check(lobby(w),'Deze wereld is al gestart.');
    w.start=now;
    for (const p of w.players) {
      p.s.pace.start=now;
      if (active(p)) beginTurn(w,p.s,now);
    }
    return;
  }
  check(a.op==='kick' && integer(a.id,w.players.length) && a.id!==me,'Kies een andere speler.');
  const target=w.players[a.id];
  check(active(target) && target.s.name===a.name,'De spelerslijst is gewijzigd.');
  remove(w,a.id,'host');
  finish(w);
}
