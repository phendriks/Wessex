// Node 20+ • lokaal integratieonderzoek met twee accounts en een gesimuleerde Supabase API
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let api,db,conflict=false;
const clone=x=>JSON.parse(JSON.stringify(x));
async function transport(url,options){
 const response=x=>Response.json(x);
 if(url.endsWith('/user')){
  const id=options.headers.Authorization.split(' ')[1];
  return id==='invalid'?new Response(null,{status:401}):response({id,email:id+'@example.com'});
 }
 if(options.method==='POST')db={...JSON.parse(options.body),rev:0,id:'12345678-1111-2222-3333-012345678900'};
 if(options.method==='PATCH'){
  if(conflict){conflict=false;return response([])}
  if(Number(new URL(url).searchParams.get('rev').slice(3))!==db.rev)return response([]);
  Object.assign(db,JSON.parse(options.body))
 }
 return response(db?[db]:[])
}
const context={fetch:transport,Response,Request,console,Deno:{serve:f=>api=f,env:{get:k=>k==='SUPABASE_SECRET_KEYS'?'{"default":"sb_secret_mock"}':'https://test.invalid'}}};
vm.runInNewContext(fs.readFileSync(__dirname+'/supabase/functions/wessex/index.ts','utf8'),context);
async function run(user,op,extra={}){
 let r=await api(new Request('https://test.invalid',{method:'POST',headers:{Authorization:'Bearer '+user},body:JSON.stringify({room:db?.id,op,...extra})}));
 return r.json()
}
(async()=>{
 assert((await run('invalid','create')).error);
 let a=await run('a','create',{name:'Avon'});assert.equal(a.me,0,JSON.stringify(a));
 assert((await run('b','sync')).error);
 assert((await run('b','join',{name:'avon'})).error);
 let b=await run('b','join',{name:'Oak'});assert.equal(b.roster.length,2);assert(!b.roster[0].state);
 assert((await run('a','next',{seq:0})).error);
 assert((await run('a','make',{seq:0,i:6})).error);
 assert((await run('a','learn',{seq:0,i:0})).error);
 conflict=true;
 a=await run('a','make',{seq:0,i:0});assert(a.state.build.opening);
 assert((await run('a','make',{seq:0,i:0})).error);
 db.world.start-=2*4*3600000;
 a=await run('a','sync');assert.equal(a.state.pop,12);
 a=await run('a','learn',{seq:1,i:0});assert.equal(a.state.study.id,0);
 db.world.start-=3*4*3600000;
 b=await run('b','sync');a=await run('a','sync');assert.equal(a.state.turn,5);assert.equal(b.state.turn,5);assert.equal(a.state.tech[0],1);assert.equal(a.roster[0].phase,2);assert.equal(b.state.pop,4);
 assert((await run('a','gift',{seq:2,i:1,resource:0})).error);
 for(let id=2;id<8;id++)assert.equal((await run('u'+id,'join',{name:'Dorp '+id})).me,id);
 assert((await run('ninth','join',{name:'Dorp 9'})).error);
 db.world.start-=160*4*3600000;a=await run('a','sync');assert.equal(a.state.turn,150);
 assert(db.world.players.every(p=>p.state.turn===150));
 assert((await run('a','less',{seq:2,i:0})).error);
 console.log('OK: authenticatie, privacy, 8 spelers, versieconflict, zelfstandige stammen, onderzoek, klok en einde.');
})().catch(e=>{console.error(e);process.exitCode=1});
