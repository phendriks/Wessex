import { occupied, hire, settle, raidPeriod, arrivals } from './raids.mjs';
import { repair, maintenance } from './maintenance.mjs';
import { tradeGoods, timing, copy, buildings, studies, balanceConfig, raidsConfig, rules, goods, seals, age, windowSize, tradeMax, tradeLeft } from './catalog.mjs';
import { migrateFinds, markMoments, unveil, rollFind } from './moments.mjs';
import { undertake, progressConstruction, progressResearch, population, exchangeYield, harvest, turnNumber, actionsLeft, quote, invest, village, hasMod, price, tax, record, prestige, cap } from './economy.mjs';

export function check(ok,message=copy.log.ongeldigeKeuze) {
  if (!ok) throw new Error(message);
}

export const integer=(n,max)=>Number.isInteger(n) && n>=0 && n<max;
export const elapsed=(w,now)=>Math.max(0,Math.floor((now-w.start)/rules.interval));
export const available=(w,s,now)=>w.end?0:s.pace?
  (s.pace.start===null || s.pace.removed ? 0 : Math.min(timing(s).turns-s.turn,windowSize(s)-s.pace.played)):Math.min(rules.bank,Math.min(timing(s).turns,elapsed(w,now)+1)-s.turn);
export const dayAt=(w,now)=>Math.floor(elapsed(w,now)/8);

export function createWorld(start,seed,mods=[],unlocked=0) {
  check(Array.isArray(mods) && mods.length<=3 && new Set(mods).size===mods.length);
  check(mods.every(i=>integer(i-1,Math.min(10,unlocked))),copy.log.dezeWereldregelIsNogVergrendeld);
  return {start,seed,mods,sprint:false,heritage:0,end:null,players:[],offers:[]};
}

export function join(w,name,seal,now) {
  check(!w.end && w.players.length<rules.maxPlayers && elapsed(w,now)<timing(w.players[0]?.s).turns,copy.log.dezeWereldIsVolOfAfgelopen);
  check(integer(seal,seals.length));
  check(typeof name==='string' && /^[^<>\x00-\x1f]{1,24}$/u.test(name.trim()),copy.log.kiesEenDorpsnaamVan1Tot);
  check(!w.players.some(p=>p.s.name.toLowerCase()===name.trim().toLowerCase()),copy.log.dezeNaamBestaatAl);
  const s=village(w,name.trim(),seal,Math.max(0,elapsed(w,now)+1-rules.bank));
  const id=w.players.push({s,seq:0})-1;
  beginTurn(w,s,now);
  return id;
}

// Only classic worlds let the steward choose basic research.
export function steward(w,s) {
  for (const [kind,id] of [['learn',1],['build',2],['learn',2],['build',4],['build',0],['build',1],['build',3]]) {
    if(s.academy&&kind==='learn')continue;
    if (kind==='build' && s.level[id]>=2) continue;
    const q=quote(w,s,kind,id);
    if (!q?.ready || Object.values(q.cost).reduce((a,b)=>a+b,0)>125) continue;
    if (s.level[2] && s.level[4] && s.turn>35) break;
    if (s.hp && (Object.keys(q.cost).some(k=>+k>2) || (q.cost[2] && s.stock[2]-q.cost[2]<2*Math.ceil(population(s)/balanceConfig.peoplePerFood)))) continue;
    invest(w,s,kind,id);
    return;
  }
}

export function finish(w) {
  if (w.end||w.batching) return;
  const active=w.players.map((p,id)=>({s:p.s,id})).filter(p=>!p.s.pace?.removed);
  if (!active.length) return;
  const limits=timing(active[0].s);
  if (active[0].s.hp) {
    const top=Math.max(...active.map(p=>p.s.stock[15]));
    if(top>=limits.goal||active.every(p=>p.s.turn>=limits.turns)){
      const leaders=active.filter(p=>Math.abs(p.s.stock[15]-top)<1e-8).map(p=>p.id);
      w.end={winner:leaders[0],leaders,reason:top>=limits.goal?limits.goal+' aanzien':limits.lastYear+' · hoogste aanzien'};
    }
    return;
  }
  const winner=active.find(p=>p.s.stock[15]>=limits.goal)?.id??-1;
  if (winner!==-1) w.end={winner,reason:limits.goal+' aanzien'};
  else if (active.every(p=>p.s.turn>=limits.turns)) {
    const best=Math.max(...active.map(p=>p.s.stock[15]));
    w.end={winner:active.find(p=>p.s.stock[15]===best).id,reason:limits.lastYear+' · hoogste aanzien'};
  }
}

// Migrate pre-action snapshots on first use, including local browser saves.
// The old turn counter already includes all previously paid harvests.
export function migrateTurns(w) {
  let changed=false;
  for (const {s} of w.players) {
    if (migrateFinds(s)) changed=true;
    if(s.hp){
      while(s.level.length<(s.expanded?buildings.length:20)){s.level.push(0);s.hp.push(4);changed=true}
      while(s.visits.length<raidsConfig.groups.length){
        s.visits.push(-raidsConfig.groups[s.visits.length].cooldownWindows);
        changed=true;
      }
    }
    if(s.hp&&s.raidGuide===undefined){
      // Keep old bookings and a previously accepted deferral in their original slots.
      if(s.deferred){
        s.raids.push({...s.deferred,active:false,accepted:true});
        delete s.deferred;
      }
      for(const order of s.raids)order.due??=order.period*windowSize(s)+1;
      s.raidGuide=occupied(s)?'pending':s.turn>=raidsConfig.firstTurn?'seen':'waiting';
      s.arrived=s.open||occupied(s)?s.turn:-1;
      changed=true;
    }
    if (s.open!==undefined) continue;
    s.open=false;
    s.used=0;
    changed=true;
  }
  return changed;
}

// Credit production once. A reload or another command cannot harvest again.
export function beginTurn(w,s,now,automatic=false,rng=Math.random) {
  if (s.open || occupied(s) || available(w,s,now)<=0) return false;
  if(s.hp){
    if(s.arrived!==s.turn){
      s.arrived=s.turn;
      arrivals(w,s,rng);
      if(occupied(s))return true;
    }
  }
  s.open=true;
  s.used=0;
  if(s.hp)maintenance(s);
  harvest(w,s,automatic&&(!s.hp||hasMod(w,6)));
  markMoments(s);
  finish(w);
  return true;
}

export function completeTurn(w,s,automatic) {
  if (automatic) {
    if (actionsLeft(s)>0) steward(w,s);
    markMoments(s);
    s.automatic++;
  }
  progressConstruction(s);
  progressResearch(s);
  s.turn++;
  s.open=false;
  s.used=0;
  finish(w);
}

// Replay expired turns in chronological order across villages, even after long absences.
export function catchUp(w,now) {
  const ticks=elapsed(w,now);
  const total=timing(w.players[0]?.s).turns;
  const target=ticks>=total?total:Math.max(0,ticks+1-rules.bank);
  let changed=false;
  for (let t=Math.min(...w.players.map(p=>p.s.turn));t<target && !w.end;t++) {
    for (const {s} of w.players) {
      if (s.turn!==t) continue;
      beginTurn(w,s,now,true);
      if (!w.end) completeTurn(w,s,true);
      changed=true;
      if (w.end) break;
    }
  }
  return changed;
}

function countTrade(s){
  if(!s.hp||s.lastTrade!==turnNumber(s)){
    s.trades++;
    s.lastTrade=turnNumber(s);
  }
}
function market(w,me,s,a) {
  const before=s.stock.slice();
  check(tradeLeft(s)>0,copy.log.geenTransactiesMeerDezeBeurt);
  if(a.op!=='accept')check(a.amount<=tradeMax(s),copy.log.dezePartijIsTeGroot);
  check(s.level[10],copy.log.bouwEerstEenHandelspost);
  if (a.op==='accept') {
    const ix=w.offers.findIndex(x=>x.from===a.from && x.id===a.id);
    check(ix!==-1 && a.from!==me,copy.log.ditAanbodIsVerlopen);
    const trade=w.offers[ix], other=w.players[trade.from].s;
    check(other.level[10] && other.stock[trade.give]>=trade.amount && s.stock[trade.want]>=trade.ask,copy.log.onvoldoendeVoorraadBijEenVanBeide);
    check(!occupied(other)&&trade.amount<=tradeMax(other)&&trade.ask<=tradeMax(s),copy.log.ditAanbodIsTijdelijkGepauzeerd);
    const theirStock=other.stock.slice();
    other.stock[trade.give]-=trade.amount;
    s.stock[trade.give]+=trade.amount;
    s.stock[trade.want]-=trade.ask;
    other.stock[trade.want]+=trade.ask;
    const period=raidPeriod(s);
    const bonus=!s.hp||(s.bonusPairs[trade.from]!==period&&trade.amount*price(w,other,trade.give)>=5&&trade.ask*price(w,s,trade.want)>=5);
    if(bonus&&s.hp){s.bonusPairs[trade.from]=period;other.bonusPairs[me]=period}
    for (const town of [s,other]) {
      countTrade(town);
      if(bonus){town.stock[13]+=balanceConfig.tradeBonus*tax(w);prestige(w,town,balanceConfig.tradePrestige)}
      record(town,(copy.log.vriendenruilVoltooid+' ')+trade.amount+' '+goods[trade.give]+' voor '+trade.ask+' '+goods[trade.want],town===s?before:theirStock);
    }
    w.offers.splice(ix,1);
    return;
  }
  check(tradeGoods(s).includes(a.give) && integer(a.amount-1,100000) && s.stock[a.give]>=a.amount,copy.log.controleerJeVoorraad);
  if (a.op==='exchange') {
    check(tradeGoods(s).includes(a.want) && a.give!==a.want,copy.pages.kiesTweeVerschillendeGrondstoffen);
    const received=exchangeYield(w,s,a.give,a.want,a.amount);
    check(received>0,copy.pages.biedMeerAanVoorMinstensEen);
    check(a.expected===received,copy.log.deKoersIsGewijzigdVerversEn);
    s.stock[a.give]-=a.amount;
    s.stock[a.want]+=received;
    record(s,(copy.log.geruildBijDeHandelspost+' ')+a.amount+' '+goods[a.give]+' voor '+received+' '+goods[a.want],before);
  } else if (a.op==='sell') {
    s.stock[a.give]-=a.amount;
    s.stock[13]+=price(w,s,a.give)*a.amount;
    countTrade(s);
    record(s,(copy.log.verkocht+' ')+a.amount+' '+goods[a.give],before);
  } else {
    check(tradeGoods(s).includes(a.want) && a.want!==a.give && integer(a.ask-1,100000));
    w.offers=w.offers.filter(o=>o.from!==me);
    w.offers.push({from:me,id:s.hp?3000+s.turn*4+s.traded:1000+s.turn*timing(s).actions+s.used,give:a.give,amount:a.amount,want:a.want,ask:a.ask});
    record(s,copy.log.ruilAangebodenOpDeVriendenmarkt);
  }
}

// Mutate a private snapshot. The caller commits only on success.
export function play(w,me,a,now,rng=Math.random) {
  const player=w.players[me],s=player.s;
  const day=dayAt(w,now);
  if(a.op==='guide'&&s.raidGuide==='pending'){s.raidGuide='seen';return}
  check(!w.end && s.turn<timing(s).turns,copy.log.hetTijdperkIsAfgelopen);
  if (s.hp) {
    if (a.op==='answer') {
      check(typeof a.pay==='boolean');
      settle(w,s,a,rng);
      beginTurn(w,s,now,false,rng);
      finish(w);
      return;
    }
    check(!occupied(s),copy.log.handelEerstDeOpenstaandeInvallenAf);
    if(a.op==='upkeep'){
      check(s.level[19]&&typeof a.enabled==='boolean');
      s.upkeep=a.enabled;
      record(s,s.upkeep?copy.log.automatischHerstelAan:copy.log.automatischHerstelUit);
      return;
    }
    if(a.op==='hire'){hire(w,me,a,rng);return}
  }
  if (a.op==='unveil') {
    unveil(w,s,rng);
    finish(w);
    return;
  }
  if (['favor','gift','free'].includes(a.op)) {
    const extra=a.op==='free' && s.coupons>0 && (age(turnNumber(s),s)<2 || s.days.free===day);
    check(extra || s.days[a.op]!==day,copy.log.dezeBeloningIsAlOpgehaald);
    if (a.op==='favor') {
      check(s.favor<cap(w),copy.log.maximaleGunstBereikt);
      s.favor=Math.min(cap(w),s.favor+(hasMod(w,3)?5:1));
      record(s,copy.log.koninklijkeGunst+s.favor/10+'% productie');
    } else if (a.op==='gift') {
      const key=[0,1,2,3,4][Math.floor(rng()*5)];
      const n=balanceConfig.giftMin+Math.floor(rng()*(balanceConfig.giftMax-balanceConfig.giftMin+1));
      const before=s.stock.slice();
      s.stock[key]+=n;
      record(s,copy.log.geschenk+n+' '+goods[key],before);
    } else {
      check((extra || age(turnNumber(s),s)>=2) && integer(a.id,s.level.length) && s.level[a.id]>0);
      check(invest(w,s,'build',a.id,true),copy.log.geenVolgendeBouwlaag);
    }
    if (extra) s.coupons--;
    else s.days[a.op]=day;
    markMoments(s);
    rollFind(w,s,rng);
    finish(w);
    return;
  }
  check(available(w,s,now)>0,copy.log.geenBeurtenMeerInDitTijdvak);
  beginTurn(w,s,now);
  if (w.end) return;
  // Older clients call the end-turn operation "collect".
  if (['next','collect','pass'].includes(a.op)) {
    if (a.op!=='pass') rollFind(w,s,rng);
    if (s.pace) { s.pace.played++; s.pace.strikes=0; if(s.hp)s.pace.manual=true }
    completeTurn(w,s,a.op==='pass');
    beginTurn(w,s,now,false,rng);
    return;
  }
  if(s.hp&&['exchange','sell','offer','accept'].includes(a.op)){
    market(w,me,s,a);s.traded++;finish(w);return;
  }
  check(actionsLeft(s)>0,copy.log.jeActiesZijnOpKiesVolgende);
  switch (a.op) {
    case 'project': undertake(w,s,a.id);break;
    case 'repair': case 'restoreItem':
      check(s.hp&&Number.isInteger(a.id));
      repair(s,a.id,a.op==='restoreItem');
      break;
    case 'learn': case 'build':
      check(integer(a.id,a.op==='learn'?studies.length:s.level.length) && invest(w,s,a.op,a.id),copy.log.controleerKennisTijdperkEnKosten);
      break;
    case 'visit': {
      check(integer(a.id,w.players.length) && a.id!==me);
      const host=w.players[a.id].s;
      check(!host.pace?.removed && (host.level[15] || host.level[17]) && s.turn-s.lastVisit>=10,copy.log.dezeBedevaartIsNogNietMogelijk);
      const before=host.stock.slice();
      host.stock[14]+=2;
      prestige(w,host,0.2);
      s.lastVisit=s.turn;
      record(host,(copy.log.eenPelgrimUit+' ')+s.name+' · +2 religie en +0,2 aanzien',before);
      record(s,(copy.log.bedevaartNaar+' ')+host.name+' · +10% productie voor twee beurten');
      break;
    }
    case 'exchange': case 'sell': case 'offer': case 'accept': market(w,me,s,a); break;
    default: throw new Error(copy.log.onbekendeSpelactie);
  }
  s.used++;
  markMoments(s);
  if (a.op==='visit') s.blessing=2;
  finish(w);
}

