import { buildings, goods, health } from './catalog.mjs';
import { canPay, record, turnNumber } from './economy.mjs';

export function notice(s,title,body,before) {
  record(s,title+' · '+body,before);
  s.notices.unshift({id:++s.noticeSeq,title,body});
  s.notices.length=Math.min(12,s.notices.length);
}

export function repairQuote(s,id,item=false) {
  if (item) {
    const d=s.displays.find(x=>x.id===id);
    return d&&d.hp<4?{cost:{0:4,1:2},name:'Voorwerp #'+id,d}:null;
  }
  if (!Number.isInteger(id)||!s.hp||!(s.hp[id]<4)) return null;
  const ruined=s.hp[id]===0;
  const n=ruined?s.ruins[id]:s.level[id];
  const entry=buildings[id].levels[n-1];
  const base=Object.keys(entry.cost).length?entry.cost:{0:20,1:12};
  const ratio=ruined?([0,1,2,4,6,7,8,12,13].includes(id)?105:130):25;
  const cost=Object.fromEntries(Object.entries(base).map(([k,v])=>[k,Math.ceil(v*ratio/100)]));
  return {cost,ruined,n,name:entry.label};
}

function restore(s,id,q) {
  const before=s.stock.slice();
  for (const [k,v] of Object.entries(q.cost)) s.stock[k]-=v;
  if (q.d) {
    q.d.hp++;
    s.stock[15]+=.25;
  } else if (q.ruined) {
    s.level[id]=q.n;
    delete s.ruins[id];
    s.hp[id]=4;
  } else s.hp[id]++;
  record(s,q.name+(q.ruined?' herbouwd.':' hersteld · +25 procentpunt.'),before);
}

export function repair(s,id,item) {
  const q=repairQuote(s,id,item);
  if (!q||!canPay(s,q.cost)) throw Error('Herstel niet beschikbaar of onvoldoende voorraad.');
  restore(s,id,q);
}

export function maintenance(s) {
  s.traded=0;
  if (!s.upkeep||!s.level[19]) return;
  let points=Math.floor(s.level[19]*health(s,19));
  const order=[2,4,0,1,19,7,8,6,12,13,10,9,18,16,3,5,14,11,15,17];
  const unmet=[];
  const attempt=(id,item=false)=>{
    if (!item && (s.hit[id]??-2)>=turnNumber(s)-1) return;
    while(points>0){
      const q=repairQuote(s,id,item);
      if (!q||q.ruined||(q.d?.hit??-2)>=turnNumber(s)-1) return;
      if (!canPay(s,q.cost)) {
        const missing=Object.entries(q.cost).filter(([k,v])=>s.stock[k]<v)
          .map(([k,v])=>Math.ceil(v-s.stock[k])+' '+goods[k]);
        unmet.push(q.name+' mist '+missing.join(', '));
        return;
      }
      restore(s,id,q);
      points--;
    }
  };
  order.forEach(id=>attempt(id));
  s.displays.forEach(d=>attempt(d.id,true));
  if (unmet.length) notice(s,'Herstel uitgesteld',unmet.join(' · ')+'. Nieuwe poging bij de volgende beurt.');
}

export function damage(s,id,steps) {
  if (!s.level[id]) return;
  s.hp[id]=Math.max(0,s.hp[id]-steps);
  s.hit[id]=turnNumber(s);
  if (!s.hp[id]) {
    s.ruins[id]=s.level[id];
    s.level[id]=0;
  }
}
