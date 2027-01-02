import { settings } from './settings.mjs';

// The compiler resolves names to stable save slots. Never use JSON file order as an ID.
export const { buildings, studies, balanceConfig, pace, raidsConfig, starts, copy } = settings;
export const { modifiers, events, ages } = copy.world;
export const goods = Object.values(copy.world.goods);
export const seals = starts.profiles.map(p => p.legacyName ?? p.name);
export const sealLabel = (s,i) => s.academy ? starts.profiles[i].name : seals[i];

export const rules = {
  ...pace.legacy, turns:pace.turns, actions:pace.actions,
  windowMs:pace.windowHours*3600000, strikeLimit:pace.strikeLimit,
  goal:pace.goal, maxPlayers:pace.maxPlayers, odds:balanceConfig.rareOdds
};
// Immutable historical values for villages saved before the clock was persisted.
const originalTiming = Object.freeze({
  turns:200, actions:3, windowHours:8, turnsPerWindow:3, strikeLimit:5,
  goal:100, firstYear:1050, lastYear:1300, eraTurns:[48,100,152]
});
export const timing=s=>s ? s.timing??originalTiming : pace;
export const windowMs=s=>Math.round(timing(s).windowHours*3600000); // Same as wake_frontier().
export const age=(turn,s)=>timing(s).eraTurns.filter(n=>turn>=n).length;
export function year(turn,s){
  const cfg=timing(s);
  return cfg.firstYear+turn*((cfg.lastYear-cfg.firstYear)/cfg.turns);
}
export const frontier = Object.freeze({
  turns:pace.turnsPerWindow, limit:balanceConfig.tradeLimits,
  gangs:raidsConfig.groups.map(g=>g.name),
  fees:raidsConfig.jobs.map(j=>j.fee), chances:raidsConfig.jobs.map(j=>j.chance),
  jobs:raidsConfig.jobs.map(j=>j.name), buying:raidsConfig.tribute, loot:raidsConfig.loot,
  damage:raidsConfig.damageChance, itemIncome:balanceConfig.itemIncome,
  research:balanceConfig.legacyResearch, phases:copy.world.phases,
  construction:buildings.slice(18).map(b=>b.levels.map(l=>l.fromTurn))
});
export const curriculum = {
  duration:studies.map(t=>t.duration), materialFactor:balanceConfig.researchFactor,
  finale:18, finalFaith:studies[18].reward?.[14]??0
};
export const health=(s,i)=>(s.hp?.[i]??4)/4;
export const tradeMax=s=>s.hp?Math.floor(frontier.limit[s.level[10]]*health(s,10)):100000;
export const tradeLeft=s=>s.hp?Math.max(0,s.level[10]-s.traded):Math.max(0,timing(s).actions-s.used);
export const windowSize=s=>s.hp?timing(s).turnsPerWindow:4;
export const studyCount=s=>s.expanded?studies.length:s.academy?19:s.hp?18:16;

// Only plain text. Placeholders are substituted once, including when values contain braces.
export function words(template, values={}) {
  return template.replace(/\{(\w+)\}/g, (token,key)=>Object.hasOwn(values,key)?String(values[key]):token);
}

export const expansion=settings.expansion;
export const itemRate=s=>s.expanded?expansion.itemIncome:frontier.itemIncome;
export const bonusByItem=new Map(expansion.bonuses.flatMap(b=>b.items.map(id=>[id,b])));
export const tradeGoods=s=>s.expanded?[0,1,2,3,4,5,6,7,8,9,10,11,12,16,17]:[0,1,2,3,4,5,6,7,8,9,10,11,12];

// The host supplies only the two choices. Derive and persist the rest on creation.
export function roundTiming({turns=pace.turns,actions=pace.actions}={}){
  const r=expansion.round;
  if(!Number.isInteger(turns)||turns<r.min||turns>r.max||(turns-r.min)%r.step||
     !Number.isInteger(actions)||actions<r.minActions||actions>r.maxActions)
    throw Error('Kies een geldige speelduur en een geldig aantal acties.');
  return {turns,actions,goal:turns/2,eraTurns:pace.eraTurns.map(t=>Math.round(t*turns/200))};
}
export const scaledTurn=(s,n)=>s.expanded&&n?Math.round(n*timing(s).turns/200):n;
export const sprintGoal=s=>s.expanded?timing(s).goal/2:50;
export const researchFactor=turns=>1+0.5*(1-200/turns);
export function researchTurns(s,id){
  const base=curriculum.duration[id];
  return s.expanded?Math.round(base*researchFactor(timing(s).turns)):base;
}

// Keep a project strategy viable on long maps without ending before the final era.
export const projectInterval=s=>expansion.cooldown+Math.round((timing(s).turns-200)/50);
export const manorRate=s=>200/timing(s).turns;
