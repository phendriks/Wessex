import { scaledTurn, sprintGoal, timing, copy, raidsConfig, age, buildings, frontier, health, goods } from './catalog.mjs';
import { value, record, turnNumber, canPay } from './economy.mjs';
import { damage, notice } from './maintenance.mjs';

const pickOne=(list,rng)=>list[Math.floor(rng()*list.length)];
const acting=p=>!p.s.pace?.removed;
export const raidPeriod=s=>s.pace?.period??Math.floor(s.turn/timing(s).turnsPerWindow);
export const unresolved=s=>s.raids?.find(o=>o.active);
export const occupied=s=>!!unresolved(s);
export const hirePrice=(s,k)=>Math.ceil(frontier.fees[k]*(turnNumber(s)<scaledTurn(s,raidsConfig.earlyUntil)?raidsConfig.earlyPrice:1)*(2-health(s,18)));
export function tribute(s) {
  const wood=Math.ceil(frontier.buying[age(s.turn+1,s)]*(2-health(s,18)));
  return {0:wood,1:Math.ceil(wood/2)};
}

// A slot is reserved at dispatch. Failed or bought-off arrivals count too.
function freeGang(w,s,period,rng,role='canHire') {
  const active=w.players.filter(acting);
  const ceiling=Math.ceil(active.length/frontier.gangs.length);
  const choices=raidsConfig.groups.filter(group=>group[role]).map(group=>group.id)
    .filter(g=>period-s.visits[g]>=raidsConfig.groups[g].cooldownWindows&&
    active.filter(p=>p.s.visits[g]===period).length<ceiling);
  return pickOne(choices,rng);
}
export function hire(w,me,a,rng) {
  const s=w.players[me].s, target=w.players[a.id], k=a.kind;
  if (!Number.isInteger(k)||k<0||k>3||!Number.isInteger(a.id)||!target||!acting(target)||a.id===me)
    throw Error(copy.raids.ongeldigDoelOfOpdracht);
  const period=raidPeriod(s);
  if (!s.level[18]||s.level[18]<3||s.hired===period||!s.open)
    throw Error(copy.raids.inhuurIsNuNietBeschikbaar);
  const cost=hirePrice(s,k);
  if (a.cost!==cost||s.stock[13]<cost) throw Error(copy.raids.controleerDePrijsEnJeRijkdom);
  const dest=target.s;
  if (k===1&&!dest.displays.some(d=>!s.history.includes(d.id))) throw Error(copy.raids.geenGeschiktVoorwerp);
  const due=dest.turn+1+Number(dest.open||occupied(dest));
  if(due>timing(dest).turns)throw Error(copy.raids.ditDorpHeeftGeenVolgendeBeurt);
  const arrival=Math.floor((due-1)/timing(dest).turnsPerWindow);
  const gang=freeGang(w,dest,arrival,rng);
  if (gang===undefined) throw Error(copy.raids.geenGroepBeschikbaarVoorDitDorp);
  const before=s.stock.slice();
  s.stock[13]-=cost;
  s.hired=period;
  dest.visits[gang]=arrival;
  dest.raids.push({id:period+'-'+gang,period:arrival,gang,from:me,k,cost,due});
  record(s,frontier.gangs[gang]+' vertrekt naar '+dest.name+' · '+cost+' rijkdom.',before);
}

export function cancelOrders(w,id) {
  for(const [to,p] of w.players.entries()){
    if(!p.s.raids)continue;
    p.s.raids=p.s.raids.filter(o=>{
      if(o.from!==id&&to!==id)return true;
      if(o.from!=null&&to===id&&acting(w.players[o.from])) {
        const sender=w.players[o.from].s;
        const before=sender.stock.slice();
        sender.stock[13]+=o.cost;
        notice(sender,copy.raids.opdrachtVervallen,copy.raids.doelVertrokkenJeInzetIsTeruggestort,before);
      }
      return false;
    });
  }
}

function harm(s,rng,messages) {
  if(rng()>=frontier.damage)return;
  const ids=s.level.map((lv,i)=>lv?i:-1).filter(i=>i>=0);
  const hits=1+Number(rng()<.32)+Number(rng()<.09);
  for(let n=0;n<hits&&ids.length;n++){
    const id=ids.splice(Math.floor(rng()*ids.length),1)[0];
    damage(s,id,rng()<.12?2:1);
    messages.push(buildings[id].name+' '+(s.hp[id]?s.hp[id]*25+'%':'verwoest'));
  }
  if (s.displays.length&&rng()<.25) {
    const d=pickOne(s.displays,rng);
    s.stock[15]-=.25;
    d.hit=turnNumber(s);
    if (--d.hp===0) {
      s.lost.push(d.id);
      s.displays=s.displays.filter(x=>x!==d);
      s.finds=s.finds.filter(x=>x!==d.id);
    }
    messages.push(copy.events.voorwerp+d.id+(d.hp?' beschadigd':' definitief verloren'));
  }
}

function casualty(s,rng,messages) {
  const id=pickOne([0,1,2,3].filter(i=>s.people[i]>(i===0?1:0)),rng);
  if (id===undefined) return false;
  const goal=s.people[id]+s.replacements.filter(x=>x.id===id).length;
  s.people[id]--;
  s.replacements.push({id,goal,due:s.turn+3});
  messages.push([copy.raids.boer,copy.raids.burger,copy.raids.monnik,copy.raids.non][id]+' omgekomen');
  return true;
}

function executeJob(s,attacker,k,rng,msg) {
  if(attacker&&rng()>=frontier.chances[k])return false;
  if(k===0) {
    const protectedFood=s.expanded?Math.floor(value(s,22)):0;
    const lootable=i=>Math.floor(s.stock[i])-([2,4,16,17].includes(i)?protectedFood:0);
    const pool=[0,1,2,3,4,8,10,16,17].filter(i=>lootable(i)>=1);
    let remaining=frontier.loot[age(s.turn+1,s)];
    while(pool.length&&remaining){
      const i=pool.splice(Math.floor(rng()*pool.length),1)[0];
      const n=Math.min(remaining,lootable(i));
      remaining-=n;s.stock[i]-=n;
      if(attacker)attacker.stock[i]+=n/2;
      msg.push(n+' '+goods[i]+' geroofd');
    }
    if(attacker&&!msg.length)return false;
    harm(s,rng,msg);
    if(!attacker&&rng()<raidsConfig.casualtyChance)casualty(s,rng,msg);
    return true;
  }
  if(k===1){
    const d=pickOne(s.displays.filter(x=>!attacker.history.includes(x.id)),rng);
    if(!d)return false;
    s.displays=s.displays.filter(x=>x!==d);s.finds=s.finds.filter(x=>x!==d.id);
    s.stock[15]-=d.hp/4;attacker.stock[15]+=d.hp/4;
    attacker.history.push(d.id);attacker.finds.push(d.id);
    const spots=Array.from({length:99},(_,i)=>i).filter(i=>!attacker.displays.some(x=>x.spot===i));
    attacker.displays.push({...d,source:'roof',turn:turnNumber(attacker),hit:-2,spot:pickOne(spots.slice(0,10),rng)});
    msg.push(copy.events.voorwerp+d.id+' gestolen');
    return true;
  }
  if(k===2){
    const amount=Math.min(raidsConfig.ransom,s.stock[13]);
    s.stock[13]-=amount;attacker.stock[13]+=amount;
    msg.push((copy.raids.losgeld+' ')+Number(amount.toFixed(2))+' rijkdom');
    return true;
  }
  return casualty(s,rng,msg);
}

// The attacker ID never leaves the server in a defending player's queue.
export function settle(w,s,choice,rng){
  const o=unresolved(s);
  if(!o||o.id!==choice.id)throw Error(copy.raids.dezeAanvalIsAlAfgehandeld);
  const asker=o.from==null?null:w.players[o.from].s;
  const price=tribute(s),able=s.level[18]>=2&&canPay(s,price);
  if(choice.pay===true&&!able)throw Error(copy.raids.afkopenIsNietMogelijk);
  const before=s.stock.slice(), paidBy=asker?.stock.slice();
  const paid=able&&choice.pay!==false;
  const msg=[];
  if(paid){
    for(const [i,n] of Object.entries(price))s.stock[i]-=n;
    msg.push(price[0]+' hout en '+price[1]+' steen betaald');
  }
  const ok=!paid&&executeJob(s,asker,o.k,rng,msg);
  if(!ok&&!paid&&asker&&o.k>=2)asker.stock[15]-=1;
  const outcome=paid?copy.raids.afgekocht:ok?copy.raids.invalGeslaagd:copy.raids.invalMislukt;
  const label=frontier.gangs[o.gang]+' · '+frontier.jobs[o.k];
  notice(s,outcome,label+(o.by?' · '+o.by:'')+' · '+(msg.join(', ')||copy.raids.geenBuit),before);
  if(asker)notice(asker,outcome,s.name+' · '+label+' · '+(ok?(o.k===0?(copy.raids.helftOntvangen+' '):'')+msg.join(', '):!paid&&o.k>=2?'−1 aanzien':copy.raids.geenBeloning),paidBy);
  s.raids=s.raids.filter(x=>x!==o);
  if(asker&&asker.stock[15]>=sprintGoal(asker))w.sprint=true;
}

export function arrivals(w,s,rng){
  const period=raidPeriod(s);
  const due=s.raids.filter(o=>o.due<=s.turn+1);
  if(s.turn+1>=s.nextRaid&&s.nextRaid<=timing(s).turns){
    const gang=due.length?undefined:freeGang(w,s,period,rng,'canRaid');
    if(gang!==undefined){
      s.visits[gang]=period;
      const o={id:'n-'+period,period,gang,k:0,from:null,due:s.nextRaid};
      s.raids.push(o);due.push(o);
    }
    const [min,max]=raidsConfig.gap;
    if(due.length)s.nextRaid+=min+Math.floor(rng()*(max-min+1));
  }
  if(due.length&&s.raidGuide==='waiting')s.raidGuide='pending';
  for(const o of due){
    o.active=true;
    if(s.level[18]>=3&&o.from!=null)o.by=w.players[o.from].s.name;
  }
  while(occupied(s)&&(s.level[18]<2||unresolved(s).accepted))settle(w,s,{id:unresolved(s).id,pay:false},rng);
}
