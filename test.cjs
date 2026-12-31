const assert = require('node:assert/strict');
const fs = require('node:fs');
const {handle} = require('./supabase/functions/wessex/service.mjs');
const {createWorld,join,play,catchUp,available,rollFind} = require('./supabase/functions/wessex/world.mjs');
const {rules,buildings} = require('./supabase/functions/wessex/catalog.mjs');

async function test() {
  let saved=null;
  const rpc=async (fn,data)=>{
    if (fn==='wx_read') return {world:structuredClone(saved),xp:0,items:[]};
    if (data.doc.rev!==saved?.rev) return false;
    saved=structuredClone(data.doc);
    saved.rev=(saved.rev??-1)+1;
    return true;
  };
  const room=crypto.randomUUID();
  const key=()=>crypto.randomUUID().replaceAll('-','')+'a'.repeat(16);
  const a=key(),b=key();
  const request=(key,op,options={})=>handle({room,key,op,seal:0,...options},null,rpc,1000);
  await request(a,'create',{name:'Avon'});
  const other=await request(b,'join',{name:'Oak'});
  assert.equal(other.me,1);
  assert(!JSON.stringify(other).includes(saved.players[0].key));
  assert.equal((await request(a,'sync')).state.name,'Avon');
  await assert.rejects(request(key(),'sync'));
  const commands=await Promise.allSettled([request(a,'gift',{seq:0}),request(a,'gift',{seq:0})]);
  assert.equal(commands.filter(x=>x.status==='fulfilled').length,1);
  await assert.rejects(request(a,'gift',{seq:1}));
  await request(a,'collect',{seq:1});
  await assert.rejects(request(a,'collect',{seq:2}));
  for (let i=2;i<20;i++) await request(key(),'join',{name:'Dorp '+i});
  await assert.rejects(request(key(),'join',{name:'Vol'}));
  const later=1000+rules.interval*47;
  catchUp(saved,later);
  assert.equal(available(saved,saved.players[0].s,later),8);
  assert.equal(saved.players[0].s.automatic,39);
  assert(saved.players.every(({s})=>s.level.every(n=>n<=2)));
  assert(!catchUp(saved,later));
  catchUp(saved,1000+200*rules.interval);
  assert(saved.end && saved.players.every(p=>p.s.turn===200));
  const w=createWorld(0,0);
  join(w,'A',0,0);
  join(w,'B',1,0);
  const [x,y]=w.players.map(p=>p.s);
  x.level[10]=y.level[10]=1;
  x.stock[11]=40;
  y.stock[10]=60;
  play(w,0,{op:'offer',give:11,amount:40,want:10,ask:60},0);
  play(w,1,{op:'accept',from:0,id:0},0);
  assert.equal(x.stock[10],60);
  assert.equal(y.stock[11],40);
  assert.equal(x.stock[15],0.15);
  assert.equal(y.stock[13],5);
  rollFind(x,()=>0);
  assert.deepEqual(x.finds,[1]);
  assert.throws(()=>play(w,1,{op:'place',id:1,slot:0},0));
  assert.equal(buildings.length,18);
  console.log('OK · herstel, gelijktijdige acties, 20 spelers, klok, ruil en collectie');
}

test().catch(error=>{console.error(error);process.exitCode=1});

