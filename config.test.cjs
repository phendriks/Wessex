// Exercise a JSON-only extension in a disposable copy. The real release is untouched.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {execFileSync}=require('node:child_process');
const {compile}=require('./compile.cjs');
const source=file=>JSON.parse(fs.readFileSync(path.join(__dirname,file+'.json'),'utf8'));
const baseline=compile();
assert.deepEqual(require('./supabase/functions/wessex/settings.mjs').settings,baseline,'Voer eerst node build.cjs uit.');
const reject=(file,change,pattern)=>{
  const data=source(file);
  change(data);
  assert.throws(()=>compile(__dirname,{[file]:data}),pattern);
};
reject('config/buildings',rows=>rows[0].id=1,/dubbel ID/);
reject('config/buildings',rows=>rows[0].levels[0].cost.houtt=1,/houtt/);
reject('config/buildings',rows=>rows[1].study=99999,/study/);
reject('config/technology',rows=>rows.find(r=>r.id===1).requires=[3],/cirkel/);
reject('config/technology',rows=>rows.find(r=>r.id===1).duration=0,/duration/);
reject('config/raiders',r=>r.jobs[0].chance=1.1,/chance/);
reject('config/starts',r=>r.base.buildings[99999]=1,/gebouw/);
reject('config/pace',p=>p.windowHours=0,/windowHours/);
reject('texts/ui',t=>delete t.kennis,/kennis/);
reject('texts/help',t=>t.goal='{typo}',/invulvelden/);
reject('texts/ui',t=>t.kennis='<img onerror=alert(1)>',/HTML/);
for(const file of ['config/buildings','config/technology']){
  assert.deepEqual(compile(__dirname,{[file]:source(file).reverse()}),baseline);
}
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'wessex-edit-'));
try{
  for(const name of ['client','docs','config','texts','supabase/functions','build.cjs','compile.cjs']){
    fs.cpSync(path.join(__dirname,name),path.join(temp,name),{recursive:true});
  }
  const update=(file,fn)=>{
    const data=source(file);
    fn(data);
    fs.writeFileSync(path.join(temp,file+'.json'),JSON.stringify(data));
  };
  const study=baseline.studies.length, building=baseline.buildings.length;
  const seal=baseline.starts.profiles.length, group=baseline.raidsConfig.groups.length;
  update('texts/ui',t=>t.kennis='Dorpsschool');
  update('config/technology',rows=>rows.push({
    id:study,name:'Bijenteelt',requires:[],era:0,position:[Math.max(...rows.map(t=>t.position?.[0]??0))+1,0],
    duration:2,cost:{hout:1},reward:{religie:2}
  }));
  update('config/buildings',rows=>rows.push({
    id:building,name:'Bijenstal',study,lot:[32,35],produces:'rijkdom',
    levels:[{label:'Bijenkorven',cost:{hout:2},duration:2,value:3}]
  }));
  update('config/starts',r=>r.profiles.push({
    id:seal,name:'Heide',stock:{hout:50},buildings:{},studies:[]
  }));
  update('config/raiders',r=>{
    r.groups.push({id:group,name:'Das',base:[600,400],canRaid:true,canHire:false,cooldownWindows:2});
    r.groups.slice(0,group).forEach(g=>g.canRaid=false);
    r.firstTurn=6;
  });
  update('config/pace',p=>Object.assign(p,{windowHours:2,turnsPerWindow:2,turns:250,actions:4,goal:500}));
  execFileSync(process.execPath,['build.cjs'],{cwd:temp});
  const mod=name=>require(path.join(temp,'supabase/functions/wessex',name+'.mjs'));
  const {createWorld,join,play,migrateTurns}=mod('world');
  const {seat,manage}=mod('online');
  const {advanceFrontier}=mod('calendar');
  const {publicView}=mod('service');
  const {settings}=mod('settings');
  const html=fs.readFileSync(path.join(temp,'docs/index.html'),'utf8');
  assert(html.includes(JSON.stringify(settings)));
  assert.equal(settings.copy.ui.kennis,'Dorpsschool');
  assert.notEqual(settings.configId,baseline.configId);
  const local={...createWorld(0,77),version:4};
  join(local,'Imker',seal,0);
  const s=local.players[0].s;
  const act=(op,id)=>play(local,0,{op,id},(s.turn+Number(op==='next'))*mod('catalog').rules.interval,()=>0.99);
  assert(s.stock[0]>=50);
  act('learn',study);
  act('next');
  assert.equal(s.academy.active.left,1);
  act('next');
  assert.equal(s.stock[14],2);
  act('build',building);
  assert.throws(()=>act('build',building));
  act('next');
  assert.equal(s.level[building],0);
  act('next');
  assert.equal(s.level[building],1);
  assert.equal(s.stock[13],3);
  act('next');
  assert.equal(s.visits[group],2);
  const online={...createWorld(0,40),version:4};
  seat(online,'a','Stad',seal);
  manage(online,0,{op:'start'},0);
  const period=7200000;
  assert.equal(publicView(online,0,'test',0,{}).reset,period);
  advanceFrontier(online,period,()=>0.99);
  assert.equal(online.players[0].s.turn,2);
  const old=structuredClone(online),v=old.players[0].s;
  delete v.timing;
  v.level.pop();v.hp.pop();v.visits.pop();
  assert(migrateTurns(old));
  assert.equal(v.level[building],0);
  assert.equal(v.hp[building],4);
  assert.equal(v.visits[group],-2);
  assert.equal(publicView(old,0,'test',period,{}).reset,57600000);
  assert(!migrateTurns(old));
  console.log('OK · invoercontrole, volgorde, proefbuild, bouwtijd, dorp, rover, klok en oude opslag');
}finally{
  fs.rmSync(temp,{recursive:true,force:true});
}
