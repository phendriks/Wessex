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
 assert.equal(a.state.level.length,13);
 assert((await run('a','make',{seq:2,i:13})).error);
 assert((await run('a','make',{seq:2,i:8})).error);
 assert.equal((await run('a','make',{seq:2,i:7})).state.build.id,7);
 for(let id=2;id<20;id++)assert.equal((await run('u'+id,'join',{name:'Dorp '+id})).me,id);
 assert((await run('overflow','join',{name:'Dorp 21'})).error);
 db.world.start-=160*4*3600000;a=await run('a','sync');assert.equal(a.state.turn,150);
 assert(a.state.stock[7]>0);assert(db.world.players.every(p=>p.state.turn===150));
 assert((await run('a','less',{seq:2,i:0})).error);
 console.log('OK: authenticatie, privacy, 20 spelers, versieconflict, zelfstandige stammen, onderzoek, klok en einde.');
})().catch(e=>{console.error(e);process.exitCode=1});


// Use the exact game code shipped to GitHub Pages.
function testGame(){
 const html=fs.readFileSync(__dirname+'/docs/index.html','utf8');
 const js=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]).join('\n');
 const part=(from,to)=>js.slice(js.indexOf(from),js.indexOf(to,js.indexOf(from)));
 const model=js.slice(0,js.indexOf('let view='))+part('let solo=','Object.assign(headings')+part('let strategy=','const localKey=');
 const apiSource=fs.readFileSync(__dirname+'/supabase/functions/wessex/index.ts','utf8').replace(/\r/g,'');
 const shared=part('const branches=','let view=').replace(/\r/g,'').trim();
 assert(apiSource.replace('const esc=String;\n','').includes(shared),'Server and browser rules differ');
 vm.runInNewContext(model+`
 assert.equal(slots.length,20);
 for(let [i,[x,y]] of slots.entries())for(let [x2,y2] of slots.slice(i+1))assert(Math.hypot(x-x2,y-y2)>=254);
 assert.equal(events.length,20);
 assert.equal(buildings.length,13);
 game.stock.length=7;game.level.length=7;upgrade(game);
 assert.equal(game.stock[9],0);assert.equal(game.level[12],0);
 game.camp=false;game.tech[0]=1;game.pop=12;game.jobs=[0,0,0,12];game.stock[5]=10;game.stock[3]=0;game.eventAt=500;
 for(let i=0;i<15;i++)tick();
 assert(game.stock[3]>0&&!game.hungry);
 assert(needs(32).food>2*needs(16).food&&needs(32).money>2*needs(16).money);
 game.level[7]=game.level[8]=game.level[9]=game.level[10]=game.level[11]=1;
 assert.equal(rates()[4],10);assert.equal(rates()[7],1);assert.equal(rates()[8],0);assert.equal(rates()[9],2);
 if(batch)for(strategy=0;strategy<plans.length;strategy++){
  let completed=0,poor=0,doubt=0,prestige=0;
  for(let j=0;j<150;j++){
   seed=82+j*12347;Math.random=randomTurn;game=fresh();
   while(!done()){
    choose();tick();poor+=+game.poor;doubt+=+game.doubt;
    assert(game.stock.every(n=>n>=0&&Number.isFinite(n))&&free()>=0&&game.pop<=space())
   }
   completed+=game.level[6];prestige+=game.stock[6]
  }
  console.log(planNames[strategy],{completed,poorTurns:poor/150,doubtTurns:doubt/150,meanPrestige:prestige/150})
 }
 `,{assert,console,batch:process.argv.includes('--simulate')})
}
testGame();

