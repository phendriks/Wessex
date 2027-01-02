import assert from 'node:assert/strict';
import {handle} from '../supabase/functions/wessex/service.mjs';
import {createWorld,join,play,finish,beginTurn,migrateTurns} from '../supabase/functions/wessex/world.mjs';
import {actionsLeft,quote,prestige} from '../supabase/functions/wessex/economy.mjs';
import {rules,year,researchTurns,age,roundTiming,projectInterval} from '../supabase/functions/wessex/catalog.mjs';
import {advanceFrontier} from '../supabase/functions/wessex/calendar.mjs';

for(const turns of [180,210,220.1,410,500,'200',null])assert.throws(()=>roundTiming({turns}));
for(const actions of [1,6,2.5,'3',null])assert.throws(()=>roundTiming({actions}));
for(let turns=200;turns<=400;turns+=20){
  for(let actions=2;actions<=5;actions++){
    const w={...createWorld(0,0),version:5,localSetup:{turns,actions,production:1,supplies:1}};
    join(w,'Avon',1,0);
    const s=w.players[0].s;
    assert.equal(year(0,s),1050);
    if(turns===300){
      assert.equal(researchTurns(s,18),23);
      assert.equal(researchTurns(s,7),12);
    }
    assert.equal(year(turns/2,s),1175);
    assert.equal(Math.round(year(turns,s)),1300);
    assert.equal(s.timing.goal,turns/2);
    assert.equal(actionsLeft(s),actions);
    s.stock.fill(5000,0,14);
    for(let i=0;i<actions;i++)play(w,0,{op:'build',id:i%2},0);
    assert.throws(()=>play(w,0,{op:'learn',id:1},0));
    play(w,0,{op:'next'},rules.interval);
    assert.equal(actionsLeft(s),actions);
    play(w,0,{op:'learn',id:1},rules.interval);
    assert.equal(s.academy.active.left,researchTurns(s,1));
    const copy=JSON.parse(JSON.stringify(w));
    assert.equal(migrateTurns(copy),false);
    assert.equal(beginTurn(copy,copy.players[0].s,rules.interval),false);
    assert.deepEqual(copy.players[0].s.stock,s.stock);
    s.stock[15]=turns/2-0.1;
    finish(w);
    assert.equal(w.end,null);
    prestige(w,s,.2);
    finish(w);
    assert.equal(w.end.winner,0);
  }
}
const room=crypto.randomUUID();
let saved;
async function rpc(name,{doc}){
  if(name==='wx_read')return {world:structuredClone(saved),xp:0,items:[]};
  const {round,version,...persisted}=doc;
  saved=structuredClone({...persisted,rev:(doc.rev??-1)+1});
  return true;
}
const send=(n,a)=>handle({room,key:String(n).padStart(48,'0'),version:5,name:'Town '+n,seal:0,...a},null,rpc,0);
await assert.rejects(send(0,{op:'create',turns:420}));
assert.equal(saved,undefined);
await send(0,{op:'create',turns:400,actions:5});
await send(1,{op:'join',turns:200,actions:2});
await send(0,{op:'prepare',turns:240,actions:4,seq:0});
await send(0,{op:'start',seq:1});
for(const {s} of saved.players){
  assert.deepEqual([s.timing.turns,actionsLeft(s),s.timing.goal],[400,5,200]);
  assert.equal(researchTurns(s,18),25);
  assert.equal(projectInterval(s),13);
  assert.equal(age(303,s),2);
  assert.equal(age(304,s),3);
  assert.equal(s.nextRaid,6);
  s.learned.push(16);
  assert.match(quote(saved,s,'build',18).lock,/40/);
}
const a=saved.players[0].s;
a.stock[15]=99;
prestige(saved,a,.9);assert(!saved.sprint);
prestige(saved,a,.2);assert(saved.sprint);
for(const {s} of saved.players){
  s.turn=399;s.pace.period=133;s.nextRaid=401;
  s.stock[15]=120;
}
advanceFrontier(saved,134*rules.windowMs,()=>.95);
assert.deepEqual(saved.end.leaders,[0,1]);
assert(saved.players.every(p=>p.s.turn===400&&year(p.s.turn,p.s)===1300));
console.log('OK · 44 varianten, ongeldige invoer, host, hervatten, bouwgrens, tijdperk, sprint en laatste tijdvak');
