import { rules } from './catalog.mjs';
import { record, population, turnNumber } from './economy.mjs';

// Each milestone can be earned once per village, even across device changes.
export const milestones = [
  { key:'artist', title:'Een kunstenaar bezoekt het dorp', need:'De eerste burger', ready:s=>s.people[1]>0 },
  { key:'hunt', title:'Een edele leidt de jacht', need:'Jachthut II en 10 inwoners', ready:s=>s.level[4]>=2 && population(s)>=10 },
  { key:'monk', title:'De eerste monnik komt hier wonen', need:'De eerste monnik', ready:s=>s.people[2]>0 },
  { key:'lord', title:'De heer neemt zijn intrek', need:'Landhuis I', ready:s=>s.level[16]>0 },
  { key:'cardinal', title:'Een kardinaal bezoekt de kerk', need:'Kerk en een monnik', ready:s=>s.level[15]>0 && s.people[2]>0 }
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
  if (s.stock[15]>=50) w.sprint=true;
  record(s,'Voorwerp #'+id+' geplaatst in Dorp · +1 aanzien.',before);
  return id;
}

export function unveil(w,s,rng) {
  const event=pendingMoments(s)[0];
  if (!event) throw Error('Wacht op een bijzonder moment in je dorp.');
  const id=grant(w,s,event.key,rng);
  if (!id) throw Error('Je verzameling is compleet.');
  s.moments[event.key]=id;
}

export function rollFind(w,s,rng) {
  if (rng()<1/rules.odds) grant(w,s,'rare',rng);
}