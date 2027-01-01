const assert = require('node:assert/strict');
const fs = require('node:fs');
const {handle} = require('./supabase/functions/wessex/service.mjs');
const {createWorld,join,play,migrateTurns,beginTurn,catchUp,available} = require('./supabase/functions/wessex/world.mjs');
const {rules,buildings} = require('./supabase/functions/wessex/catalog.mjs');

const {rollFind,markMoments,pendingMoments}=require('./supabase/functions/wessex/moments.mjs');

function checkBorders() {
  const {slots,territory,boundary,neutralTile,villageRadius}=require('./client/territory.mjs');
  const max=villageRadius({pop:100,level:buildings.map(b=>b.levels.length)},5);
  assert(max>200);
  assert.equal(slots.length,20);
  // Even the longest irregular ray must grow freely through radius 200.
  // Leave the hard clipping test below for fully grown settlements.
  const reserve=200*(1+.07+.04+.045/2);
  for (const [id,[x,y]] of slots.entries()) {
    const limit=territory(id,slots.map((_,id)=>({id})));
    for(let i=0;i<96;i++){
      const angle=i*Math.PI/48;
      assert.equal(limit(Math.cos(angle),Math.sin(angle),reserve),reserve);
    }
    for (const [u,v] of slots.slice(id+1)) assert(Math.hypot(u-x,v-y)>=508);
  }
  for (const count of [2,6,12,20]) {
    const towns=slots.slice(0,count).map((_,id)=>({id}));
    for (const {id} of towns) {
      const [x,y]=slots[id], limit=territory(id,towns);
      for (const seed of [0,77,999999]) {
        const {path}=boundary(id,x,y,max,limit,seed,1);
        for (const point of path.slice(1,-1).split('L')) {
          const [px,py]=point.split(',').map(Number);
          assert(Number.isFinite(px+py));
          for (const {id:other} of towns) {
            if (other===id) continue;
            const [u,v]=slots[other],d=Math.hypot(u-x,v-y);
            const projection=((px-x)*(u-x)+(py-y)*(v-y))/d;
            assert(projection+3<=(d-neutralTile)/2);
          }
        }
      }
    }
  }
}

async function test() {
  checkBorders();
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
  const fresh=await request(a,'create',{name:'Avon'});
  assert(fresh.lobby && !fresh.balance && !fresh.state.open);
  await assert.rejects(request(a,'next',{seq:0}),/host/);
  const other=await request(b,'join',{name:'Oak'});
  assert.equal(other.me,1);
  assert(!JSON.stringify(other).includes(saved.players[0].key));
  assert.equal((await request(a,'sync')).state.name,'Avon');
  await assert.rejects(request(key(),'sync'));
  await assert.rejects(request(b,'start',{seq:0}),/host/);
  await assert.rejects(request(b,'kick',{seq:0,id:0,name:'Avon'}),/host/);
  const c=key();
  await request(c,'join',{name:'Ash'});
  await request(a,'kick',{seq:0,id:2,name:'Ash'});
  await assert.rejects(request(c,'sync'),/verwijderd/);
  for (let i=2;i<20;i++) await request(key(),'join',{name:'Dorp '+i});
  await assert.rejects(request(c,'sync'),/verwijderd/);
  await assert.rejects(request(key(),'join',{name:'Vol'}),/vol/);
  const prepared=await request(b,'prepare',{seq:0,name:'Birch',seal:2});
  assert.equal(prepared.state.seal,2);
  assert(!prepared.state.blocked);
  const launched=await request(a,'start',{seq:1});
  assert.equal(launched.balance,4);
  assert.equal(launched.reset,1000+rules.windowMs);
  assert.equal(launched.roster.length,20);
  await assert.rejects(request(key(),'join',{name:'Laat'}),/gestart/);
  const commands=await Promise.allSettled([request(a,'gift',{seq:2}),request(a,'gift',{seq:2})]);
  assert.equal(commands.filter(x=>x.status==='fulfilled').length,1);
  await assert.rejects(request(a,'gift',{seq:3}));
  const before=await request(a,'sync');
  assert.equal(before.state.open,true);
  assert.deepEqual((await request(a,'sync')).state.stock,before.state.stock);
  for (let i=0;i<4;i++) {
    const data=await request(a,i===2?'pass':'next',{seq:3+i,turn:i});
    assert.equal(data.balance,3-i);
    assert.equal(data.state.open,i<3);
  }
  await assert.rejects(request(a,'next',{seq:7,turn:4}),/tijdvak/);
  const at=(key,n,op='sync',seq)=>handle({room,key,op,seq},null,rpc,1000+n*rules.windowMs);
  assert.equal((await at(a,0.999)).balance,0);
  assert.equal((await at(a,1)).balance,4);
  assert.equal((await at(b,1)).state.pace.strikes,1);
  assert.equal((await at(b,4)).state.pace.strikes,4);
  assert.equal((await at(b,4,'next',1)).state.pace.strikes,0);
  assert.equal((await at(a,5)).roster.length,2);
  await assert.rejects(at(c,5),/verwijderd/);
  await assert.rejects(at(a,6),/inactieve/);
  assert.equal((await at(b,6)).host,1);
  await assert.rejects(at(b,10),/inactieve/);
  // A pre-upgrade village gets exactly one harvest on its first available turn.
  const legacy=createWorld(0,0);
  join(legacy,'Ely',1,0);
  const old=legacy.players[0].s;
  delete old.open;
  delete old.used;
  old.turn=3;
  const wood=old.stock[0];
  assert(migrateTurns(legacy));
  assert(!migrateTurns(legacy));
  assert.equal(old.stock[0],wood);
  assert(!beginTurn(legacy,old,2*rules.interval));
  assert(beginTurn(legacy,old,3*rules.interval));
  assert(!beginTurn(legacy,old,3*rules.interval));
  assert.equal(old.stock[0],wood+12);

  const active=createWorld(0,0);
  join(active,'Ware',0,0);
  const village=active.players[0].s;
  assert.equal(village.stock[0],12);
  village.stock[0]=200;
  village.stock[1]=200;
  const grain=village.stock[2];
  play(active,0,{op:'learn',id:2},0);
  play(active,0,{op:'build',id:4},0);
  assert.equal(village.level[4],1);
  assert.equal(village.stock[2],grain);
  assert.equal(village.turn,0);
  assert.equal(village.used,2);
  play(active,0,{op:'learn',id:3},0);
  assert.throws(()=>play(active,0,{op:'build',id:0},0),/acties/);
  play(active,0,{op:'favor'},0);
  assert.equal(village.used,3);
  play(active,0,{op:'next'},0);
  assert(!village.open);
  assert.equal(village.turn,1);
  assert.throws(()=>play(active,0,{op:'next'},0));
  assert(beginTurn(active,village,rules.interval));
  assert.equal(village.used,0);
  assert(village.stock[4]>0);
  play(active,0,{op:'build',id:0},rules.interval);
  const stock=village.stock[0];
  catchUp(active,9*rules.interval);
  assert.equal(village.turn,2);
  assert.equal(village.automatic,1);
  assert(village.stock[0]<=stock);
  assert(!catchUp(active,9*rules.interval));
  const w=createWorld(0,0);
  join(w,'A',0,0);
  join(w,'B',1,0);
  const [x,y]=w.players.map(p=>p.s);
  const {quote,invest}=require('./supabase/functions/wessex/economy.mjs');
  const learner=structuredClone(y);
  learner.turn=152;
  learner.stock.fill(5000);
  assert(!invest(w,learner,'learn',6));
  assert(!invest(w,learner,'learn',15));
  for (const id of [1,5,6,9,2,4,10,13]) assert(invest(w,learner,'learn',id));
  assert.match(quote(w,learner,'learn',15).lock,/Leenstelsel/);
  for (const id of [11,14,15]) assert(invest(w,learner,'learn',id));
  assert.throws(()=>play(w,0,{op:'sell',give:2,amount:1},0));
  x.level[10]=y.level[10]=1;
  x.stock[11]=40;
  y.stock[10]=60;
  play(w,0,{op:'offer',give:11,amount:40,want:10,ask:60},0);
  const stale=w.offers[0].id;
  play(w,0,{op:'offer',give:11,amount:40,want:10,ask:60},0);
  assert.throws(()=>play(w,1,{op:'accept',from:0,id:stale},0),/verlopen/);
  play(w,1,{op:'accept',from:0,id:w.offers[0].id},0);
  assert.equal(x.stock[10],60);
  assert.equal(y.stock[11],40);
  assert.equal(x.stock[15],0.15);
  assert.equal(y.stock[13],5);
  rollFind(w,x,()=>0);
  assert.equal(x.stock[15],1.15);
  assert.equal(x.displays[0].source,'rare');
  assert.deepEqual(x.finds,[1]);
  assert.throws(()=>play(w,1,{op:'place',id:1,slot:0},0));

  const round=createWorld(0,0);
  join(round,'York',0,0);
  const city=round.players[0].s;
  const reveal=()=>play(round,0,{op:'unveil'},0,()=>0);
  assert.throws(reveal,/bijzonder moment/);
  city.people[1]=1;
  markMoments(city);
  reveal();
  assert.throws(reveal,/bijzonder moment/);
  assert.equal(city.stock[15],1);
  assert.deepEqual(city.log[0].delta,{15:1});
  assert.equal(city.used,0);
  city.people=[10,1,1,0];
  city.level[4]=city.level[16]=2;
  city.level[15]=1;
  markMoments(city);
  assert.equal(pendingMoments(city).length,4);
  for (let i=0;i<4;i++) reveal();
  markMoments(city);
  assert.throws(reveal,/bijzonder moment/);
  assert.equal(city.stock[15],5);
  assert.equal(new Set(city.displays.map(d=>d.spot)).size,5);
  assert.equal(new Set(city.finds).size,5);
  assert.throws(()=>play(round,0,{op:'place',id:1,slot:0},0));
  const reload=JSON.parse(JSON.stringify(round));
  assert.equal(migrateTurns(reload),false);
  assert.deepEqual(reload.players[0].s.displays,city.displays);
  delete old.moments;
  delete old.displays;
  old.finds=[23,46];
  old.people[1]=1;
  assert(migrateTurns(legacy));
  assert(!migrateTurns(legacy));
  assert.deepEqual(old.displays.map(d=>d.id),[23,46]);
  assert.equal(pendingMoments(old).length,1);
  assert.equal(old.stock[15],0);

  const swap={op:'exchange',give:0,want:1,amount:10,expected:8};
  assert.throws(()=>play(round,0,swap,0),/handelspost/);
  city.level[10]=1;
  const [logs,stone]=city.stock;
  assert.throws(()=>play(round,0,{...swap,want:0},0),/verschillende/);
  assert.throws(()=>play(round,0,{...swap,amount:logs+1},0),/voorraad/);
  assert.throws(()=>play(round,0,{...swap,expected:500},0),/koers/);
  assert.equal(city.used,0);
  play(round,0,swap,0);
  assert.deepEqual(city.log[0].delta,{0:-10,1:8});
  assert.equal(city.stock[0],logs-10);
  const receipts={...createWorld(0,20),version:3};
  join(receipts,'Avon',0,0);
  const town=receipts.players[0].s;
  assert.equal(town.log[0].delta[0],12);
  assert.equal(town.log[0].elapsed,0);
  play(receipts,0,{op:'gift'},0,()=>0);
  // A zero roll also triggers a collectible. It must have a separate receipt.
  assert.deepEqual(town.log[0].delta,{15:1});
  assert.deepEqual(town.log[1].delta,{0:15});
  town.stock.fill(200,0,14);
  play(receipts,0,{op:'learn',id:2},0);
  assert.deepEqual(town.log[0].delta,{0:-40,1:-15});
  assert.equal(city.stock[1],stone+8);
  assert.equal(city.used,1);
  assert.equal(buildings.length,20);
  await require('./frontier.test.cjs')();
  await require('./research.test.cjs')();
  console.log('OK · herstel, gelijktijdige acties, 20 spelers, klok, ruil en collectie');
}

test().catch(error=>{console.error(error);process.exitCode=1});

