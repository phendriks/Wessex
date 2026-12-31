import { rules, buildings, studies, age, goods, seals } from './catalog.mjs';

// turn counts completed turns. Old saves have no open turn yet.
export const turnNumber = s => s.turn + Number(!!s.open);
export const actionsLeft = s => s.open ? rules.actions - s.used : 0;
export const population = s => s.people.reduce((a,b)=>a+b,0);
export const value = (s,i) => buildings[i].levels[s.level[i]-1]?.value ?? 0;
export const hasMod = (w,id) => w.mods.includes(id);
export const cap = w => hasMod(w,3) ? 100 : 20; // thousandths
export const canPay = (s,cost) => Object.entries(cost).every(([i,n])=>s.stock[i]>=n);
export const eventAt = (w,t) => t>=12 && t%12<3 ? (w.seed+Math.floor(t/12))%4 : -1;
export const tax = w => hasMod(w,5) ? 0.75 : 1;

export function record(s,message) {
  s.log.unshift({turn:turnNumber(s),message});
  s.log.length = Math.min(60,s.log.length);
}

export function village(w,name,seal,turn) {
  const s = {
    name, seal, turn, open:false, used:0, stock:goods.map(()=>0), people:[4,0,0,0], growth:0,
    level:buildings.map(()=>0), learned:[0], favor:0, days:{}, coupons:0,
    hungry:false, blessing:0, lastVisit:-10, trades:0, log:[], finds:[], moments:{}, displays:[], slots:[0,0,0,0],
    automatic:0
  };
  s.level[0]=s.level[1]=1;
  s.stock[2]=16;
  if (seal===0) {
    s.level[2]=s.level[7]=1;
    s.learned.push(1,5);
  }
  if (seal===1) {
    s.level[1]=2;
    s.stock[5]=40;
    s.stock[6]=30;
  }
  if (seal===2) s.level[0]=2;
  if (seal===3) {
    s.stock[3]=60;
    s.stock[10]=40;
    s.learned.push(8);
  }
  if (seal===4) {
    s.level[3]=s.level[4]=2;
    s.learned.push(1,2);
  }
  if (hasMod(w,1)) {
    s.stock[0]+=100;
    s.stock[1]+=100;
    s.stock[2]+=50;
    if (!s.learned.includes(8)) s.learned.push(8);
  }
  record(s,seals[seal]);
  return s;
}

export function quote(w,s,kind,id) {
  const learn=kind==='learn';
  const b=buildings[id];
  const entry=learn ? studies[id] : b?.levels[s.level[id]];
  if (!entry || (learn && s.learned.includes(id))) return null;
  let lock='';
  if (learn && entry.era>age(turnNumber(s))) lock='Tijdperk '+(entry.era+1);
  if (learn) {
    const missing=entry.requires.filter(key=>!s.learned.includes(key));
    if (missing.length) lock='Eerst '+missing.map(key=>studies[key].name).join(' en ');
  }
  if (!learn && !s.learned.includes(b.study)) lock=studies[b.study].name;
  if (!learn && id===15 && !s.level[11]) lock='Eerst een kapel';
  if (!learn && id===17 && !s.level[15]) lock='Eerst een kerk';
  if (!learn && ((id===11 && s.level[15]) || (id===15 && s.level[17]))) lock='Vervangen';
  const cost={};
  for (const [key,base] of Object.entries(entry.cost)) {
    let n=base;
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
  if (!free) for (const [key,n] of Object.entries(q.cost)) s.stock[key]-=n;
  if (kind==='learn') s.learned.push(id);
  else s.level[id]++;
  record(s,(free?'Geschonken · ':'')+q.label);
  return true;
}

export function price(w,s,i) {
  let rate=[9,12].includes(i)?1:[10,11].includes(i)?2.5:0.1;
  if (hasMod(w,7)) {
    const high=(w.seed+Math.floor(s.turn/10)*7)%13;
    if (i===high) rate*=2.5;
    if (i===(high+5)%13) rate*=0.5;
  }
  return rate*(1+value(s,10)/100)*(s.seal===3?1.2:1)*tax(w)*(eventAt(w,s.turn+1)===1?1.2:1);
}

// Exchange through the trading post. Deduct 20% and round down to whole goods.
export function exchangeYield(w,s,give,want,amount) {
  if (give===want || !Number.isInteger(amount) || amount<1 || amount>100000) return 0;
  return Math.floor(amount*price(w,s,give)*0.8/price(w,s,want)+1e-8);
}

export function demand(w,s) {
  return Math.ceil(population(s)/5*(hasMod(w,4)?2:1)*(s.seal===4?0.8:1));
}

function eat(w,s) {
  const food=demand(w,s), a=s.stock;
  const mixed=a[2]>0 && a[4]>0;
  const grain=Math.min(a[2],Math.max(food-a[4],food/2));
  const meat=Math.min(a[4],food-grain);
  a[2]-=grain;
  a[4]-=meat;
  s.hungry=grain+meat<food-1e-8;
  if (s.hungry) return;
  const capacity=[Math.max(4,value(s,3)),value(s,5),value(s,14),value(s,14)];
  s.growth=Math.min(5,s.growth+(mixed?1.25:1));
  if (s.growth>=5) {
    const available=capacity.findIndex((limit,i)=>s.people[i]<limit);
    if (available!==-1) {
      s.people[available]++;
      s.growth-=5;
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
  eat(w,s);
  const event=eventAt(w,number);
  const a=s.stock;
  const factor=(1+s.favor/1000)*(auto?(hasMod(w,6)?0.55:0.8):1)
    *(s.hungry?0.85:1)*(hasMod(w,2)?1.25:1)*(s.blessing?1.1:1);
  if (s.blessing) s.blessing--;
  const soil=(event===0?1.25:event===3?1.15:1)*(hasMod(w,4)?0.8:1);
  const wet=event===3?0.8:1;
  const delta=s.seal===0?1.25:1;
  a[0]+=value(s,0)*factor;
  a[1]+=value(s,1)*factor*wet;
  if (s.level[2]) value(s,2).forEach((n,i)=>a[2+i]+=n*factor*soil);
  a[4]+=value(s,4)*factor*(s.seal===4?1.35:1);
  if (s.level[6]) value(s,6).forEach((n,i)=>a[5+i]+=n*factor*(s.seal===1?1.2:1));
  a[8]+=value(s,7)*factor*wet*delta;
  a[10]+=value(s,9)*factor;
  processBatch(a,9,value(s,8)*factor*delta,[[8,1],[0,0.5]]);
  processBatch(a,11,value(s,12)*factor,[[6,1],[7,0.5]]);
  processBatch(a,12,value(s,13)*factor,[[5,1]]);
  if (s.seal===2) a[14]+=0.5;
  if (s.level[11]) {
    const church=s.level[17]?17:s.level[15]?15:11;
    const mult=church===17?[0,2.5,3.2][s.level[17]]:church===15?[0,1.5,1.8][s.level[15]]:1;
    a[14]+=(value(s,church)+(s.people[2]+s.people[3])*0.5)*mult;
  }
  if (s.level[16]) {
    const faith=a[14]*(event===2?1.5:1);
    prestige(w,s,0.1+0.25*Math.log1p(a[13])+0.30*Math.log1p(faith)+0.05*s.trades);
  }
  if (hasMod(w,8) && number%20===0) s.coupons++;
}

export function prestige(w,s,amount) {
  const race=hasMod(w,10)?(w.sprint?1.5:0.8):1;
  s.stock[15]+=amount*race*(value(s,16)||1);
  if (s.stock[15]>=50) w.sprint=true;
}

