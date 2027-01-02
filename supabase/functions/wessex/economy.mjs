import { projectInterval, manorRate, roundTiming, scaledTurn, researchTurns, sprintGoal, tradeGoods, expansion, bonusByItem, itemRate, timing, copy, balanceConfig, starts, raidsConfig, curriculum, studyCount, sealLabel, frontier, health, rules, buildings, studies, age, goods, seals } from './catalog.mjs';

// turn counts completed turns. Old saves have no open turn yet.
export const turnNumber = s => s.turn + Number(!!s.open);
export const actionsLeft = s => s.open ? timing(s).actions - s.used : 0;
export const population = s => s.people.reduce((a,b)=>a+b,0)+Number(!!s.level[18]);
export function value(s,i) {
  const v=buildings[i].levels[s.level[i]-1]?.value??0;
  if (!s.hp || [3,5,14,16].includes(i)) return v;
  const h=health(s,i);
  return Array.isArray(v)?v.map(n=>n*h):v*h;
}
export const hasMod = (w,id) => w.mods.includes(id);
export const cap = w => hasMod(w,3) ? 100 : 20; // thousandths
export const canPay = (s,cost) => Object.entries(cost).every(([i,n])=>s.stock[i]>=n);
export const eventAt = (w,t) => t>=12 && t%12<3 ? (w.seed+Math.floor(t/12))%4 : -1;
export const tax = w => hasMod(w,5) ? 0.75 : 1;

export function record(s,message,before) {
  // A sparse signed receipt per event, in the village's own currency and goods.
  // Never infer historical costs from today's prices or from translated prose.
  const delta={};
  if(before) s.stock.forEach((value,i)=>{
    const change=value-before[i];
    if(Math.abs(change)>1e-9) delta[i]=Number(change.toFixed(8));
  });
  s.log.unshift({turn:turnNumber(s),elapsed:s.turn,message,delta});
  s.log.length = Math.min(60,s.log.length);
}

export function village(w,name,seal,turn) {
  const s = {
    name, seal, turn, open:false, used:0, stock:Array(w.version>=5?goods.length:16).fill(0), people:starts.base.people.slice(), growth:0,
    level:Array(w.version>=5?buildings.length:w.version>=3?20:18).fill(0), learned:[0], favor:0, days:{}, coupons:0,
    hungry:false, blessing:0, lastVisit:-10, trades:0, log:[], finds:[], moments:{}, displays:[], slots:[0,0,0,0],
    automatic:0
  };
  if (w.version>=3) Object.assign(s,{
    hp:s.level.map(()=>4),ruins:{},hit:{},traded:0,bonusPairs:{},history:[],lost:[],replacements:[],
    upkeep:false,notices:[],noticeSeq:0,raids:[],raidGuide:"waiting",nextRaid:raidsConfig.firstTurn,visits:raidsConfig.groups.map(g=>-g.cooldownWindows),hired:-1
  });
  if(w.version>=5)s.expanded=true;
  const profile=starts.profiles[seal];
  for (const part of [starts.base,profile]) {
    for(const [id,n] of Object.entries(part.buildings)) if(id<s.level.length)s.level[id]=n;
    for(const [id,n] of Object.entries(part.stock))s.stock[id]+=n;
    const known=w.version>=4?part.studies:part.legacyStudies||[];
    for(const id of known)if(!s.learned.includes(id))s.learned.push(id);
  }
  // Solo options are supplied only by the local launcher.
  if(w.localSetup){
    const {study,supplies}=w.localSetup;
    if(study&&!s.learned.includes(study))s.learned.push(study);
    s.stock=s.stock.map(n=>n*supplies);
  }
  if (hasMod(w,1)) {
    s.stock[0]+=100;
    s.stock[1]+=100;
    s.stock[2]+=50;
    if (w.version<4 && !s.learned.includes(8)) s.learned.push(8);
  }
  if(w.version>=4){
    const { legacy, maxPlayers, simulationMs, ...current }=timing(w.players[0]?.s);
    s.timing={...current,eraTurns:current.eraTurns.slice()};
    if(s.expanded&&!w.players.length)Object.assign(s.timing,roundTiming(w.localSetup??w.round));
    s.academy={active:null,last:w.localSetup?.study||null};
  }
  record(s,sealLabel(s,seal),goods.map(()=>0));
  return s;
}

export function quote(w,s,kind,id) {
  const learn=kind==='learn';
  if (!s.hp && (id>=(learn?16:18)||(!learn&&id===10&&s.level[10]>=3))) return null;
  if(learn && (!Number.isInteger(id)||id<1||id>=studyCount(s)))return null;
  if(!learn&&id>=s.level.length)return null;
  const b=buildings[id];
  const entry=learn ? studies[id] : b?.levels[s.level[id]];
  if (!entry || (learn && s.learned.includes(id))) return null;
  let lock='';
  if (learn && !s.academy && entry.era>age(turnNumber(s),s)) lock=(copy.ui.tijdperk+' ')+(entry.era+1);
  if (learn) {
    const missing=entry.requires.filter(key=>!s.learned.includes(key));
    if (missing.length) lock=(copy.log.eerst+' ')+missing.map(key=>studies[key].name).join(' en ');
  }
  if (!learn && !s.learned.includes(b.study)) lock=studies[b.study].name;
  if (!learn && b.requiresBuilding!=null && !s.level[b.requiresBuilding])
    lock=(copy.log.eerst+' ')+buildings[b.requiresBuilding].name;
  if (!learn && entry.requiresStudy!=null && !s.learned.includes(entry.requiresStudy))
    lock=studies[entry.requiresStudy].name+' vereist';
  if (!learn && ((id===11 && s.level[15]) || (id===15 && s.level[17]))) lock='Vervangen';
  if (s.hp) {
    const min=learn?frontier.research[id-16]:scaledTurn(s,entry.fromTurn);
    if ((!learn||!s.academy)&&min>turnNumber(s)) lock=(copy.log.vanafBeurt+' ')+min;
    if (!learn&&s.hp[id]<4) lock=s.hp[id]?copy.log.eerstHerstellen:copy.log.eerstHerbouwen;
  }
  if(!learn && s.construction?.[id] && health(s,id)===1)lock=(copy.log.inAanbouwNog+' ')+s.construction[id].left+' beurt(en)';
  if(learn&&s.academy?.active)lock=s.academy.active.id===id?copy.log.inOnderzoek:copy.log.erLooptAlOnderzoek;
  const cost={};
  for (const [key,base] of Object.entries(entry.cost)) {
    let n=base;
    if (learn && s.academy && id>=3 && id!==curriculum.finale)n=Math.ceil(n*curriculum.materialFactor);
    if (learn && hasMod(w,9)) n*=1-Math.min(20,s.people[2]+s.people[3])/100;
    if (!learn && s.seal===1 && id===6) n*=0.7;
    if (!learn && s.seal===2 && [11,14,15,17].includes(id) && ['0','9'].includes(key)) n*=0.8;
    if (!learn && s.seal===3 && id===16 && key==='13') n*=0.75;
    cost[key]=Math.ceil(n-1e-8);
  }
  return {cost,lock,label:entry.label||entry.name,ready:!lock && canPay(s,cost)};
}

export function invest(w,s,kind,id,free=false) {
  const q=quote(w,s,kind,id);
  if (!q || q.lock || (!free && !q.ready)) return false;
  const before=s.stock.slice();
  if (!free) for (const [key,n] of Object.entries(q.cost)) s.stock[key]-=n;
  if(kind==='build'&&s.academy){
    const target=s.level[id]+1;
    const left=buildings[id].levels[target-1].duration;
    if(left){
      s.construction??={};
      s.construction[id]={left,target};
      record(s,(copy.log.bouwGestart+' ')+q.label,before);
      return true;
    }
  }
  if(kind==='learn'&&s.academy){
    const duration=researchTurns(s,id);
    s.academy.active={id,left:duration,duration};
    record(s,(copy.log.onderzoekGestart+' ')+q.label,before);
    return true;
  }
  if (kind==='learn') s.learned.push(id);
  else s.level[id]++;
  record(s,(free?(copy.log.geschonken+' '):kind==='learn'?(copy.log.onderzocht+' '):(copy.log.gebouwd+' '))+q.label,before);
  return true;
}

export function price(w,s,i) {
  let rate=i===16?0.1:i===17?0.2:balanceConfig.tradePrices[i];
  if (hasMod(w,7)) {
    const pool=tradeGoods(s), high=(w.seed+Math.floor(s.turn/10)*7)%pool.length;
    if (i===pool[high]) rate*=2.5;
    if (i===pool[(high+5)%pool.length]) rate*=0.5;
  }
  return rate*(1+value(s,10)/100)*(s.seal===3?1.2:1)*tax(w)*(eventAt(w,s.turn+1)===1?1.2:1);
}

// Exchange through the trading post. Round down after deducting the configured fee.
export function exchangeYield(w,s,give,want,amount) {
  if (give===want || !Number.isInteger(amount) || amount<1 || amount>100000) return 0;
  return Math.floor(amount*price(w,s,give)*(1-balanceConfig.tradeFeePercent/100)/price(w,s,want)+1e-8);
}

export function demand(w,s) {
  return Math.ceil(population(s)/balanceConfig.peoplePerFood*(hasMod(w,4)?2:1)*(s.seal===4?0.8:1));
}

// Share a meal over available foods and redistribute any shortfall.
function diverseMeal(a,food){
  let remaining=food, kinds=0;
  const ids=[2,4,16,17].sort((i,j)=>a[i]-a[j]);
  for(const [index,id] of ids.entries()){
    const n=Math.min(a[id],remaining/(ids.length-index));
    a[id]-=n;
    remaining-=n;
    if(n>1e-8)kinds++;
  }
  return {hungry:remaining>1e-8,mixed:kinds>=2};
}

function eat(w,s) {
  const food=demand(w,s), a=s.stock;
  let mixed=a[2]>0 && a[4]>0;
  if(s.expanded){
    const meal=diverseMeal(a,food);
    mixed=meal.mixed;
    s.hungry=meal.hungry;
    s.mixed=mixed&&!s.hungry;
  }else{
    const grain=Math.min(a[2],Math.max(food-a[4],food/2));
    const meat=Math.min(a[4],food-grain);
    a[2]-=grain;
    a[4]-=meat;
    s.hungry=grain+meat<food-1e-8;
  }
  if (s.hungry) return;
  const capacity=[Math.max(4,value(s,3)),value(s,5),value(s,14),value(s,14)];
  s.growth=Math.min(balanceConfig.growthPoints,s.growth+(mixed?balanceConfig.mixedGrowth:1));
  if (s.growth>=balanceConfig.growthPoints) {
    const available=capacity.findIndex((limit,i)=>health(s,[3,5,14,14][i])===1&&s.people[i]<limit);
    if (available!==-1) {
      s.people[available]++;
      s.growth-=balanceConfig.growthPoints;
    }
  }
}

function processBatch(a,out,amount,inputs) {
  const count=Math.min(amount,...inputs.map(([key,n])=>a[key]/n));
  for (const [key,n] of inputs) a[key]=Math.max(0,a[key]-n*count);
  a[out]+=count;
}

export function harvest(w,s,auto) {
  const number=turnNumber(s);
  const before=s.stock.slice();
  eat(w,s);
  const event=eventAt(w,number);
  const a=s.stock;
  const factor=(w.localSetup?.production??1)*(1+s.favor/1000)*(auto?(hasMod(w,6)?0.55:0.8):1)
    *(s.hungry?balanceConfig.hungryProduction:1)*(hasMod(w,2)?1.25:1)*(s.blessing?balanceConfig.blessingProduction:1);
  if (s.blessing) s.blessing--;
  const soil=(event===0?1.25:event===3?1.15:1)*(hasMod(w,4)?0.8:1);
  const wet=event===3?0.8:1;
  const delta=s.seal===0?1.25:1;
  a[0]+=value(s,0)*factor;
  a[1]+=value(s,1)*factor*wet;
  const tools=s.toolTurns>0?1+value(s,23)/100:1;
  if(s.toolTurns>0)s.toolTurns--;
  if (s.level[2]) value(s,2).forEach((n,i)=>a[2+i]+=n*factor*soil*tools);
  a[4]+=value(s,4)*factor*(s.seal===4?1.35:1);
  if (s.level[6]) value(s,6).forEach((n,i)=>a[5+i]+=n*factor*tools*(s.seal===1?1.2:1));
  a[8]+=value(s,7)*factor*wet*delta;
  a[10]+=value(s,9)*factor;
  processBatch(a,9,value(s,8)*factor*delta,[[8,1],[0,0.5]]);
  processBatch(a,11,value(s,12)*factor,[[6,1],[7,0.5]]);
  processBatch(a,12,value(s,13)*factor,[[5,1]]);
  // Additional producers use the same production and damage factors.
  for(const b of buildings.slice(20)){
    if(!s.level[b.id]||b.produces==null)continue;
    const capacity=value(s,b.id)*factor;
    if(b.id===21)processBatch(a,b.produces,capacity,[[3,1]]);
    else a[b.produces]+=capacity;
  }
  if (s.seal===2) a[14]+=0.5;
  if (s.level[11]||s.level[15]||s.level[17]) {
    const church=s.level[17]?17:s.level[15]?15:11;
    const mult=buildings[church].levels[s.level[church]-1].multiplier??1;
    a[14]+=(value(s,church)+(s.people[2]+s.people[3])*0.5*health(s,church))*mult;
  }
  if (s.level[16]) {
    const faith=a[14]*(event===2?1.5:1);
    if(s.expanded)prestige(w,s,manorRate(s)*(0.1+0.035*Math.log1p(a[13])+0.045*Math.log1p(faith)+0.008*Math.min(20,s.trades)));
    else prestige(w,s,0.1+0.25*Math.log1p(a[13])+0.30*Math.log1p(faith)+0.05*s.trades);
  }
  if (s.hp) {
    a[15]+=s.displays.reduce((v,d)=>v+d.hp*itemRate(s)/4,0);
    if(s.expanded)for(const d of s.displays){
      const b=bonusByItem.get(d.id);
      if(!b.once)a[b.good]+=b.amount*d.hp/4;
    }
    if (a[15]>=sprintGoal(s)) w.sprint=true;
    const capacity=[Math.max(4,value(s,3)),value(s,5),value(s,14),value(s,14)];
    s.replacements=s.replacements.filter(({id,due,goal})=>{
      if (s.people[id]>=goal) return false;
      if (due>number||s.hungry||health(s,[3,5,14,14][id])<1||s.people[id]>=capacity[id]) return true;
      s.people[id]++;
      record(s,copy.log.eenNieuweInwonerHeeftZichGevestigd);
      return false;
    });
  }
  record(s,copy.log.beurtopbrengst+(s.hungry?' · Voedseltekort':''),before);
  if (hasMod(w,8) && number%20===0) s.coupons++;
}

export function prestige(w,s,amount) {
  const race=hasMod(w,10)?(w.sprint?1.5:0.8):1;
  s.stock[15]+=amount*race*(value(s,16)||1)*(s.expanded?1:health(s,16));
  if (s.stock[15]>=sprintGoal(s)) w.sprint=true;
}


export function progressConstruction(s){
  if(!s.construction)return;
  for(const [id,job] of Object.entries(s.construction)){
    // A damaged site must first be restored to its former level.
    if(health(s,id)<1 || --job.left>0)continue;
    s.level[id]=job.target;
    delete s.construction[id];
    record(s,(copy.log.gebouwd+' ')+buildings[id].levels[job.target-1].label);
  }
  if(!Object.keys(s.construction).length)delete s.construction;
}

export function progressResearch(s){
  const task=s.academy?.active;
  if(!task||--task.left>0)return;
  s.learned.push(task.id);
  s.academy.last=task.id;
  s.academy.active=null;
  const before=s.stock.slice();
  for(const [key,n] of Object.entries(studies[task.id].reward||{}))s.stock[key]+=n;
  record(s,(copy.log.onderzocht+' ')+studies[task.id].name,before);
}

export const toolCost={0:20,12:5};
export function projectQuote(s,id){
  const entry=expansion.projects[id];
  if(!s.expanded||!entry||!Number.isInteger(id))return null;
  const left=Math.max(0,(s.nextProject??0)-turnNumber(s));
  const lock=!s.level[entry.building]?buildings[entry.building].name:
    health(s,entry.building)<1?'Eerst herstellen':left?'Nog '+left+' beurten':'';
  return {...entry,lock,ready:!lock&&canPay(s,entry.cost)};
}
export function undertake(w,s,id){
  const tools=id===-1;
  const q=tools?{name:'Gereedschap',cost:toolCost,
    ready:s.expanded&&s.level[23]&&!s.toolTurns&&canPay(s,toolCost)}:projectQuote(s,id);
  if(!q?.ready)throw Error('Controleer de voorraad en de voorwaarden voor deze opdracht.');
  const before=s.stock.slice();
  for(const [k,v] of Object.entries(q.cost))s.stock[k]-=v;
  if(tools)s.toolTurns=12;
  else{
    s.nextProject=turnNumber(s)+projectInterval(s);
    s.projects=(s.projects??0)+1;
    prestige(w,s,q.points);
  }
  record(s,q.name+(tools?' · 12 oogsten':' · +'+Number((s.stock[15]-before[15]).toFixed(2))+' aanzien'),before);
}
