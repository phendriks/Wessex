import { sprintGoal, bonusByItem, goods, copy, rules } from './catalog.mjs';
import { record, population, turnNumber } from './economy.mjs';

// Each milestone can be earned once per village, even across device changes.
export const milestones = [
  { key:'artist', title:copy.events.eenKunstenaarBezoektHetDorp, need:copy.events.deEersteBurger, ready:s=>s.people[1]>0 },
  { key:'hunt', title:copy.events.eenEdeleLeidtDeJacht, need:copy.events.jachthutIiEn10Inwoners, ready:s=>s.level[4]>=2 && population(s)>=10 },
  { key:'monk', title:copy.events.deEersteMonnikKomtHierWonen, need:copy.events.deEersteMonnik, ready:s=>s.people[2]>0 },
  { key:'lord', title:copy.events.deHeerNeemtZijnIntrek, need:copy.events.landhuisI, ready:s=>s.level[16]>0 },
  { key:'cardinal', title:copy.events.eenKardinaalBezoektDeKerk, need:copy.events.kerkEnEenMonnik, ready:s=>s.level[15]>0 && s.people[2]>0 }
];

export function pendingMoments(s) {
  return milestones.filter(m=>s.moments[m.key]===0);
}

export function markMoments(s) {
  for (const m of milestones) {
    if (s.moments[m.key]!==undefined || !m.ready(s)) continue;
    s.moments[m.key]=0;
    record(s,m.title+' · Onthul een voorwerp bij Verzamelingen.');
  }
}

// Old saves keep all their finds. Positions and awards are fixed once written.
export function migrateFinds(s) {
  if (s.moments) return false;
  s.moments={};
  s.displays=s.finds.map((id,spot)=>({id,spot,turn:0,source:'legacy'}));
  markMoments(s);
  return true;
}

function grant(w,s,source,rng) {
  const pool=Array.from({length:99},(_,i)=>i+1).filter(id=>!(s.history||s.finds).includes(id));
  if (!pool.length) return;
  const id=pool[Math.floor(rng()*pool.length)];
  const spots=Array.from({length:99},(_,i)=>i).filter(i=>!s.displays.some(d=>d.spot===i));
  const spot=spots[Math.floor(rng()*Math.min(10,spots.length))];
  s.finds.push(id);
  if (s.hp) s.history.push(id);
  s.displays.push({id,spot,turn:turnNumber(s),source,...(s.hp?{hp:4,origin:w.players.findIndex(p=>p.s===s)}:{})});
  // A collectible always awards exactly one point, independent of world modifiers.
  const before=s.stock.slice();
  s.stock[15]+=1;
  if (s.stock[15]>=sprintGoal(s)) w.sprint=true;
  const b=s.expanded&&bonusByItem.get(id);
  if(b?.once)s.stock[b.good]+=b.amount;
  const benefit=b?' · +'+String(b.amount).replace('.',',')+' '+goods[b.good]+(b.once?' eenmalig':' per beurt'):'';
  record(s,copy.events.voorwerp+id+' geplaatst in Dorp · +1 aanzien'+benefit,before);
  return id;
}

export function unveil(w,s,rng) {
  const event=pendingMoments(s)[0];
  if (!event) throw Error(copy.ui.wachtOpEenBijzonderMomentIn);
  const id=grant(w,s,event.key,rng);
  if (!id) throw Error(copy.events.jeVerzamelingIsCompleet);
  s.moments[event.key]=id;
}

export function rollFind(w,s,rng) {
  if (rng()<1/rules.odds) grant(w,s,'rare',rng);
}