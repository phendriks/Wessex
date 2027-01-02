import assert from 'node:assert/strict';
import {createWorld,play,finish,available} from '../supabase/functions/wessex/world.mjs';
import {seat,manage} from '../supabase/functions/wessex/online.mjs';
import {advanceFrontier} from '../supabase/functions/wessex/calendar.mjs';
import {unresolved} from '../supabase/functions/wessex/raids.mjs';
import {windowMs,timing} from '../supabase/functions/wessex/catalog.mjs';
import {handle} from '../supabase/functions/wessex/service.mjs';

// The database only returns persisted fields. In particular w.version is gone after a read.
const room=crypto.randomUUID();
let saved;
async function rpc(name,{doc}){
  if(name==='wx_read')return {world:structuredClone(saved),items:[],xp:0};
  assert.equal(name,'wx_commit');
  assert.equal(doc.rev,saved?.rev);
  saved=JSON.parse(JSON.stringify(doc));
  delete saved.version;
  saved.rev=(saved.rev??-1)+1;
  return true;
}
const send=(n,body)=>handle({room,key:String(n).padStart(48,'0'),seal:n%5,name:'Dorp '+n,...body},null,rpc,0);
const first=await send(0,{op:'create',version:5});
assert.equal(first.state.stock.length,18);
const joined=await send(1,{op:'join',version:4});
assert.equal(joined.world.version,5);
const start=await send(0,{op:'start',seq:first.seq});
for(const p of saved.players){
  p.s.level[10]=1;
  p.s.stock[16]=100;p.s.stock[17]=80;
}
const offer=await send(0,{op:'offer',give:17,want:16,amount:20,ask:30,seq:start.seq,period:0});
const accept={op:'accept',id:offer.offers[0].id,from:0,seq:joined.seq,period:0};
const result=await send(1,accept);
assert.equal(result.state.stock[17],100);
assert.equal(result.state.stock[16],70);
await assert.rejects(send(1,accept));
assert.equal(saved.players[0].s.stock[16],130);
const w={...createWorld(0,55),version:5};
for(let i=0;i<20;i++)seat(w,String(i),'Town '+i,i%5);
manage(w,0,{op:'start'},0);
const tick=windowMs(w.players[0].s);
const limit=timing(w.players[0].s).turns;
let seed=19;
const random=()=> (seed=seed*16807%2147483647)/2147483647;
for(let period=0;!w.end;period++){
  assert(period<=Math.ceil(limit/3));
  const now=period*tick;
  for(const [id,{s}] of w.players.entries()){
    if(id===19||s.turn===limit)continue;
    const steps=1+(id+period)%3;
    for(let k=0;k<steps&&available(w,s,now)>0;k++){
      while(unresolved(s))play(w,id,{op:'answer',id:unresolved(s).id,pay:false},now,random);
      play(w,id,{op:'pass'},now,random);
    }
  }
  advanceFrontier(w,now+tick,random);
}
assert.equal(w.players[19].s.pace.removed,'idle');
assert(!w.end.leaders.includes(19));
assert(w.players.slice(0,19).every(p=>p.s.turn===limit&&p.s.stock.every(Number.isFinite)));
assert.equal(w.end.leaders.length,19);
w.end=null;
w.players[8].s.stock[15]=1;
finish(w);
assert.deepEqual(w.end.leaders,[8]);
console.log('OK · dienst, ruil na herladen, 20 dorpen, gemiste beurten, verwijdering en gedeelde eindstand');
