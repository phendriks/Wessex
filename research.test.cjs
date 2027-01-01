const assert=require('node:assert/strict');
const {handle}=require('./supabase/functions/wessex/service.mjs');
const {createWorld,join,play,migrateTurns}=require('./supabase/functions/wessex/world.mjs');
const {curriculum,rules}=require('./supabase/functions/wessex/catalog.mjs');
const {quote}=require('./supabase/functions/wessex/economy.mjs');
const {seat,manage}=require('./supabase/functions/wessex/online.mjs');
const {hirePrice,unresolved}=require('./supabase/functions/wessex/raids.mjs');
const {advanceFrontier}=require('./supabase/functions/wessex/calendar.mjs');

module.exports=async function researchTests(){
  const T=rules.windowMs;
  const quiet=()=>.98;
  for(let seal=0;seal<5;seal++){
    const local={...createWorld(0,20,[1],1),version:4};
    join(local,'Dunmere',seal,0);
    const s=local.players[0].s;
    assert.deepEqual(s.learned,[0]);
    assert(!s.academy.active);
    s.stock.fill(5000,0,14);
    assert(!quote(local,s,'learn',16).ready);
    s.learned.push(1,3);
    assert(quote(local,s,'learn',16).ready);
    assert(quote(local,s,'learn',8).ready);
    play(local,0,{op:'learn',id:16},0);
    const copy=JSON.parse(JSON.stringify(local));
    assert(!migrateTurns(copy));
    assert.deepEqual(copy.players[0].s.academy,s.academy);
    assert.throws(()=>play(local,0,{op:'learn',id:8},0));
    assert(!s.learned.includes(16));
  }

  // Persist only fields returned by the DB and round-trip each request as JSON.
  let saved;
  const rpc=async(name,{doc})=>{
    if(name==='wx_read')return {world:structuredClone(saved),items:[],xp:0};
    if(doc.rev!==saved?.rev)return false;
    saved=JSON.parse(JSON.stringify(doc));
    saved.rev=(saved.rev??-1)+1;
    delete saved.version;
    return true;
  };
  const room=crypto.randomUUID();
  const ask=(op,now=0,params={})=>handle({room,key:'c'.repeat(48),op,...params},null,rpc,now);
  let data=await ask('create',0,{version:4,seal:0,name:'Wye'});
  assert.equal(data.world.version,4);
  await ask('join',0,{key:'d'.repeat(48),seal:3,name:'Avon'});
  data=await ask('start',0,{seq:0});
  assert.equal(data.world.version,4);
  const act=(op,params={})=>ask(op,0,{seq:data.seq,period:0,...params});
  data=await act('next');data=await act('next');
  const wood=data.state.stock[0];
  data=await act('learn',{id:1});
  assert.equal(data.state.stock[0],wood-30);
  assert.equal(data.state.used,1);
  assert(!saved.players[1].s.academy.active);
  assert.deepEqual((await ask('sync')).state.academy,data.state.academy);
  await assert.rejects(act('learn',{id:2}));
  await ask('tick',T);
  const once=structuredClone(saved);
  await ask('tick',T);assert.deepEqual(saved,once);
  assert.equal(saved.players[0].s.academy.active.left,curriculum.duration[1]-1);
  await ask('tick',3*T);
  data=await ask('sync',3*T);
  assert.equal(data.state.academy.last,1);
  assert.deepEqual(data.state.learned,[0,1]);
  assert(!data.state.academy.active);
  assert.equal(data.state.raidGuide,'pending');
  await ask('guide',3*T,{seq:data.seq,period:3});
  await ask('tick',4*T);
  assert.equal((await ask('sync',4*T)).state.raidGuide,'seen');

  const w={...createWorld(0,99),version:4};
  for(let i=0;i<3;i++)seat(w,'k'+i,'Town '+i,0);
  manage(w,0,{op:'start'},0);
  const [victim,a,b]=w.players.map(p=>p.s);
  for(const s of [victim,a,b]){s.level[18]=3;s.stock[13]=200}
  const send=(i,action)=>play(w,i,action,0,quiet);
  for(const i of [1,2])send(i,{op:'hire',id:0,kind:0,cost:hirePrice(a,0)});
  assert(!unresolved(victim));
  const initial=victim.stock[0];
  send(0,{op:'next'});
  assert(!victim.open);assert.equal(victim.stock[0],initial);
  assert.equal(victim.raids.filter(o=>o.active).length,2);
  assert.equal(unresolved(victim).by,a.name);
  send(0,{op:'answer',id:unresolved(victim).id,pay:false});
  assert(!victim.open);assert.equal(victim.stock[0],initial);
  send(0,{op:'answer',id:unresolved(victim).id,pay:false});
  assert(victim.open);assert.equal(victim.stock[0],initial+12);
  assert.equal(victim.used,0);
  advanceFrontier(w,2*T,quiet);
  assert.equal(victim.turn,6);
  assert.equal(victim.automatic,5);
  console.log('OK · onderzoek, hervatten, automatische voortgang, eerste inval en productievolgorde');
};
