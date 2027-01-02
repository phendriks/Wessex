// Read and validate all editable data before writing either release file.
const fs = require('node:fs');
const path = require('node:path');
const resourceIds = 'hout steen graan gerst vlees ijzererts koper tin klei baksteen linnen brons smeedijzer rijkdom religie aanzien fruit veevlees'.split(' ');
const verify = (ok, where, reason) => {
  if (!ok) throw Error(where+' — '+reason);
};
function number(n, where, min=0, max=1e9, whole=true) {
  verify(Number.isFinite(n) && (!whole || Number.isSafeInteger(n)) && n>=min && n<=max,
    where, (whole?'geheel getal':'getal')+' verwacht tussen '+min+' en '+max);
}
function label(value, where) {
  verify(typeof value==='string' && value.trim() && !value.includes('<'), where, 'gebruik gewone tekst zonder HTML of <');
}
function list(values, where, length) {
  verify(Array.isArray(values) && (length===undefined || values.length===length),
    where, length===undefined?'lijst verwacht':'verwacht '+length+' waarden');
}
function object(v, where) {
  verify(v && typeof v==='object' && !Array.isArray(v),where,'object verwacht');
}
function slots(rows, where, minimum) {
  list(rows,where);
  verify(rows.length>=minimum,where,'bestaande ID’s behouden, minimaal '+minimum+' items');
  const seen=new Set();
  for(const [index,row] of rows.entries()){
    object(row,where+' rij '+index);
    number(row.id,where+' rij '+index+' · id',0,rows.length-1);
    verify(!seen.has(row.id),where+' #'+row.id,'dubbel ID');
    seen.add(row.id);
    label(row.name,where+' #'+row.id+' · name');
  }
  rows.sort((a,b)=>a.id-b.id);
}
function amounts(obj,where){
  object(obj,where);
  const out={};
  for(const [key,n] of Object.entries(obj)){
    const index=resourceIds.indexOf(key);
    verify(index>=0,where,'onbekende grondstof '+key);
    number(n,where+' · '+key,0,1e8,false);
    out[index]=n;
  }
  return out;
}
function acyclic(rows, deps, file){
  const done=new Set(), active=new Set();
  function visit(id){
    if(done.has(id))return;
    verify(!active.has(id),file+' #'+id,'cirkel in vereisten via '+[...active,id].join(' → '));
    active.add(id);
    for(const k of deps(rows[id]))visit(k);
    active.delete(id);
    done.add(id);
  }
  rows.forEach(row=>visit(row.id));
}
function validateCatalog(buildings,studies){
  const bFile='config/buildings.json',tFile='config/technology.json';
  slots(studies,tFile,19);
  slots(buildings,bFile,20);
  number(buildings.length,bFile,20,1000);
  const cells=new Set();
  for(const t of studies){
    const p=tFile+' #'+t.id;
    t.cost=amounts(t.cost,p+' cost');
    if(t.reward!==undefined)t.reward=amounts(t.reward,p+' reward');
    number(t.duration,p+' duration',t.id?1:0,t.id?100000:0);
    number(t.era,p+' era',0,3);
    list(t.requires,p+' requires');
    for(const id of t.requires)number(id,p+' requires',1,studies.length-1);
    verify(t.id||!t.requires.length,p,'Start kan geen voorkennis hebben');
    if(!t.id)continue;
    list(t.position,p+' position',2);
    number(t.position[0],p+' kolom',0,999);
    number(t.position[1],p+' rij',0,3);
    verify(!cells.has(String(t.position)),p,'dubbele positie in de kennisboom');
    cells.add(String(t.position));
  }
  acyclic(studies,t=>t.requires,tFile);
  for(const t of studies)for(const id of t.requires){
    verify(t.position[0]>studies[id].position[0],tFile+' #'+t.id,'plaats rechts van voorkennis #'+id);
  }
  const sites=new Set();
  const minimumLevels=[4,4,4,4,3,3,3,3,3,3,4,2,2,2,2,2,2,2,3,3];
  for(const b of buildings){
    const p=bFile+' #'+b.id;
    number(b.study,p+' study',0,studies.length-1);
    if(b.short!==undefined)label(b.short,p+' short');
    if(b.requiresBuilding!=null)number(b.requiresBuilding,p+' requiresBuilding',0,buildings.length-1);
    list(b.lot,p+' lot',2);
    b.lot.forEach(v=>number(v,p+' lot',0,100,false));
    verify(!sites.has(String(b.lot)),p,'dubbele positie in Dorp');
    sites.add(String(b.lot));
    if(b.id>=20 && ![22,23].includes(b.id)){
      const index=resourceIds.indexOf(b.produces);
      verify(index>=0 && index!==15,p+' produces','onbekende grondstof of direct aanzien');
      b.produces=index;
      if(b.sprite!=null)number(b.sprite,p+' sprite',0,19);
    }
    list(b.levels,p+' levels');
    const min=minimumLevels[b.id]||1;
    number(b.levels.length,p+' aantal niveaus',min,[15,17,18,19].includes(b.id)?min:4);
    for(const [i,level] of b.levels.entries()){
      const q=p+' niveau '+(i+1);
      object(level,q);
      label(level.label,q+' label');
      level.cost=amounts(level.cost,q+' cost');
      level.duration??=0;
      number(level.duration,q+' duration',0,100000);
      if(level.requiresStudy!=null)number(level.requiresStudy,q+' requiresStudy',1,studies.length-1);
      if(level.fromTurn!=null)number(level.fromTurn,q+' fromTurn',1);
      if(b.id===15||b.id===17)number(level.multiplier,q+' multiplier',0,100,false);
      else verify(level.multiplier===undefined,q,'multiplier geldt alleen voor kerk en kathedraal');
      if(b.id===18)verify(level.value===i+1,q,'het sheriffniveau volgt het gebouwniveau');
      if(b.id===2||b.id===6)list(level.value,q+' value',b.id===2?2:3);
      else number(level.value,q+' value',0,1e7,false);
      if(Array.isArray(level.value))level.value.forEach(v=>number(v,q+' value',0,1e7,false));
    }
  }
  acyclic(buildings,b=>b.requiresBuilding==null?[]:[b.requiresBuilding],bFile);
}
function validateStarts(starts,buildings,studies){
  const p='config/starts.json';
  object(starts,p);
  object(starts.base,p+' base');
  list(starts.base.people,p+' people',4);
  starts.base.people.forEach(v=>number(v,p+' people'));
  slots(starts.profiles,p+' profiles',5);
  for(const part of [starts.base,...starts.profiles]){
    const q=p+' #'+(part.id??'base');
    if(part.legacyName!=null)label(part.legacyName,q+' legacyName');
    part.stock=amounts(part.stock,q+' stock');
    object(part.buildings,q+' buildings');
    for(const [k,n] of Object.entries(part.buildings)){
      verify(String(Number(k))===k&&Number.isInteger(+k)&&buildings[k],q,'onbekend gebouw '+k);
      number(n,q+' gebouw '+k,1,buildings[k].levels.length);
    }
    list(part.studies,q+' studies');
    if(part.legacyStudies!=null)list(part.legacyStudies,q+' legacyStudies');
    for(const id of part.legacyStudies||[])number(id,q+' legacyStudies',1,15);
    for(const id of part.studies)number(id,q+' studies',1,studies.length-1);
  }
}
function validateRaids(r){
  const p='config/raiders.json';
  object(r,p);
  slots(r.groups,p+' groups',3);
  slots(r.jobs,p+' jobs',4);
  list(r.jobs,p+' jobs',4);
  for(const g of r.groups){
    const q=p+' group #'+g.id;
    list(g.base,q+' base',2);
    g.base.forEach((v,i)=>number(v,q+' base',0,i?1110:2440));
    number(g.cooldownWindows,q+' cooldownWindows',1);
    for(const field of ['canRaid','canHire'])verify(typeof g[field]==='boolean',q+' '+field,'true of false verwacht');
  }
  for(const job of r.jobs){
    number(job.fee,p+' job #'+job.id+' fee');
    number(job.chance,p+' job #'+job.id+' chance',0,1,false);
  }
  list(r.gap,p+' gap',2);
  number(r.gap[0],p+' gap min',1);
  number(r.gap[1],p+' gap max',r.gap[0]);
  for(const k of ['firstTurn','earlyUntil','ransom'])number(r[k],p+' '+k,1);
  for(const k of ['damageChance','casualtyChance'])number(r[k],p+' '+k,0,1,false);
  number(r.earlyPrice,p+' earlyPrice',0,100,false);
  for(const k of ['loot','tribute']){
    list(r[k],p+' '+k,4);
    r[k].forEach(v=>number(v,p+' '+k));
  }
}

function validatePace(pace,b){
  const p='config/pace.json ',q='config/balance.json ';
  object(pace,p);
  object(pace.legacy,p+'legacy');
  for(const key of ['turns','actions','turnsPerWindow','strikeLimit','firstYear','lastYear'])number(pace[key],p+key,1,100000);
  for(const key of ['windowTurns','interval','bank'])number(pace.legacy[key],p+'legacy.'+key,1);
  // Online offer IDs are 3000 + turn*4 + transaction in a smallint column.
  number(pace.turns,p+'turns',1,7442);
  number(pace.actions,p+'actions',1,100);
  number(pace.simulationMs,p+'simulationMs',10,60000);
  number(pace.goal,p+'goal',0.01,1e9,false);
  number(pace.windowHours,p+'windowHours',1/60,8760,false);
  number(pace.maxPlayers,p+'maxPlayers',1,20);
  verify(pace.lastYear>pace.firstYear,p,'lastYear moet na firstYear liggen');
  list(pace.eraTurns,p+'eraTurns',3);
  pace.eraTurns.forEach((v,i)=>number(v,p+'eraTurns',i?pace.eraTurns[i-1]+1:1));
  object(b,q);
  for(const key of ['rareOdds','peoplePerFood','growthPoints'])number(b[key],q+key,1);
  for(const key of ['repairPercent','rebuildPercent','rebuildProductionPercent','itemIncome',
    'researchFactor','hungryProduction','blessingProduction','mixedGrowth','tradeBonus','tradePrestige']){
    number(b[key],q+key,0,10000,false);
  }
  number(b.tradeFeePercent,q+'tradeFeePercent',0,100,false);
  number(b.giftMin,q+'giftMin');
  number(b.giftMax,q+'giftMax',b.giftMin);
  for(const [key,n] of [['tradeLimits',5],['tradePrices',13],['legacyResearch',2]]){
    list(b[key],q+key,n);
    b[key].forEach(v=>number(v,q+key,key==='tradePrices'?0.00001:0,1e8,key!=='tradePrices'));
  }
}

const buildingParameters = {
  "wood": "value",
  "stone": "value",
  "fields": "first second",
  "farms": "value",
  "hunting": "value",
  "housing": "value",
  "mine": "first second third",
  "clay": "value",
  "bricks": "value",
  "cloth": "value",
  "trade": "value",
  "transactions": "level",
  "chapel": "value",
  "bronze": "value",
  "iron": "value",
  "abbey": "value",
  "church": "value multiplier",
  "manor": "",
  "castle": "bonus",
  "sheriff": "",
  "steward": "value",
  "production": "value resource",
  "duration": "turns"
};
const parameters = {
  "goal": "goal turns",
  "clock": "turns hours",
  "steward": "first",
  "classic": "",
  "actions": "strikes actions",
  "research": "",
  "court": "",
  "map": "",
  "gift": "min max",
  "raids": "first groups",
  "raidTiming": "",
  "sheriff": "",
  "journal": "event turn receipt",
  "stock": "name amount change",
  "trade": "received resource fee",
  "lobby": "turns hours strikes",
  "collection": "income",
  "shortage": "loss",
  "growth": "bonus",
  "ransom": "amount",
  "tradeBonus": "wealth prestige"
};
function validateTexts(copy,root){
  for(const [file,group] of Object.entries(copy)){
    const p='texts/'+file+'.json';
    if(file==='collection')list(group,p,99);
    else object(group,p);
    if(file!=='world')for(const [k,v] of Object.entries(group))label(v,p+' · '+k);
  }
  const p='texts/world.json ';
  const w=copy.world;
  object(w.goods,p+'goods');
  for(const k of resourceIds)label(w.goods[k],p+k);
  // Reordering resource names must not change the meaning of economy slots.
  w.goods=Object.fromEntries(resourceIds.map(k=>[k,w.goods[k]]));
  for(const [k,size] of Object.entries({modifiers:10,events:4,ages:4,phases:4,population:5,stages:6})){
    list(w[k],p+k,size);
    w[k].forEach((v,i)=>label(v,p+k+' #'+i));
  }
  for(const [group,schema] of Object.entries({help:parameters,buildings:buildingParameters})){
    for(const [k,keys] of Object.entries(schema)){
    const source=copy[group][k];
    label(source,'texts/'+group+'.json '+k);
    const used=new Set([...source.matchAll(/\{(\w+)\}/g)].map(m=>m[1]));
    verify([...used].sort().join(' ')===keys.split(' ').sort().join(' ')&&!/[{}]/.test(source.replace(/\{\w+\}/g,'')),
      'texts/'+group+'.json '+k,'verwachte invulvelden: '+keys);
    }
  }
  for(const dir of ['client','supabase/functions/wessex']){
    for(const file of fs.readdirSync(path.join(root,dir))){
      if(!/\.m?js$/.test(file)||file==='settings.mjs')continue;
      const source=fs.readFileSync(path.join(root,dir,file),'utf8');
      for(const [,group,k] of source.matchAll(/\bcopy\.(\w+)\.(\w+)/g)){
        verify(Object.hasOwn(copy[group]||{},k),'texts/'+group+'.json','ontbrekende tekst '+k+' in '+file);
      }
    }
  }
}

function compile(root=__dirname, changes={}){
  function read(file){
    if(Object.hasOwn(changes,file))return structuredClone(changes[file]);
    try{return JSON.parse(fs.readFileSync(path.join(root,file+'.json'),'utf8').replace(/^\uFEFF/,''))}
    catch(error){throw Error(file+'.json — '+error.message)}
  }
  const buildings=read('config/buildings'),studies=read('config/technology');
  const pace=read('config/pace'),balanceConfig=read('config/balance');
  const starts=read('config/starts'),raidsConfig=read('config/raiders');
  const groups=['menu','ui','pages','lobby','council','suggestions','world','events','log','raids','collection','help','buildings'];
  const copy=Object.fromEntries(groups.map(k=>[k,read('texts/'+k)]));
  validateCatalog(buildings,studies);
  validatePace(pace,balanceConfig);
  validateStarts(starts,buildings,studies);
  validateRaids(raidsConfig);
  validateTexts(copy,root);
  // Text-only changes can be published independently of gameplay changes.
  const expansion=read('config/expansion');
  const range=expansion.round;
  for(const key of ['min','max','step','minActions','maxActions'])number(range[key],'round.'+key,1,7442);
  verify(range.min<=pace.turns&&pace.turns<=range.max&&(pace.turns-range.min)%range.step===0&&
    (range.max-range.min)%range.step===0&&range.minActions<=pace.actions&&pace.actions<=range.maxActions,
    'config/pace.json','standaard buiten de toegestane wereldinstellingen');
  const assigned=new Set();
  for(const bonus of expansion.bonuses){
    bonus.good=resourceIds.indexOf(bonus.good);
    number(bonus.good,'bonus',0,17);
    verify(bonus.good!==15 && typeof bonus.once==='boolean','bonus','ongeldige beloning');
    number(bonus.amount,'bonus',0,1000,false);
    for(const id of bonus.items){
      number(id,'voorwerp',1,99);
      verify(!assigned.has(id),'voorwerp '+id,'dubbele bonus');
      assigned.add(id);
    }
  }
  verify(assigned.size===99,'voorwerpen','ontbrekende bonus');
  for(const project of expansion.projects){
    label(project.name,'project');
    project.cost=amounts(project.cost,project.name);
    number(project.building,project.name,0,buildings.length-1);
    number(project.points,project.name,0,100,false);
  }
  number(expansion.cooldown,'projecten',1);
  number(expansion.itemIncome,'voorwerpen',0,1,false);
  const rules={pace,balanceConfig,buildings,studies,starts,raidsConfig,expansion};
  const configId=require('node:crypto').createHash('sha256').update(JSON.stringify(rules)).digest('hex').slice(0,20);
  const soloOptions=read('config/solo');
  for(const key of ['production','supplies','speed']){
    const values=soloOptions[key],speed=key==='speed';
    verify(Array.isArray(values)&&values.includes(speed?0:1)&&values.every(v=>
      Number.isFinite(v)&&(speed?(v===0||Number.isInteger(v)&&v>=50&&v<=60000):v>=0.1&&v<=10)
    ),'config/solo.json',key);
  }
  return {...rules,configId,copy,soloOptions};
}

module.exports={compile};
if(require.main===module){
  const data=compile();
  console.log('OK · '+data.buildings.length+' gebouwen · '+(data.studies.length-1)+' onderzoeken · '+
    data.starts.profiles.length+' startprofielen · '+data.raidsConfig.groups.length+' roversgroepen');
}
