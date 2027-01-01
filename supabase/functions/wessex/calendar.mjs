import { timing, windowMs, copy } from './catalog.mjs';
import { lobby, remove } from './online.mjs';
import { beginTurn, completeTurn, finish } from './world.mjs';
import { settle, unresolved } from './raids.mjs';
import { record } from './economy.mjs';

// Roll whole worlds forward in a single optimistic transaction. The database
// clock job and ordinary requests both use this exact transition.
export function advanceFrontier(w,now,rng) {
  if(!w.players.length||lobby(w)||w.end)return false;
  const clock=timing(w.players[0].s);
  const target=Math.floor((now-w.start)/windowMs(w.players[0].s));
  let changed=false;
  while(!w.end){
    const live=w.players.filter(p=>!p.s.pace.removed);
    if(!live.length||live[0].s.pace.period>=target)break;
    changed=true;
    w.batching=true;
    for(const {s} of live){
      while(unresolved(s))settle(w,s,{id:unresolved(s).id},rng);
    }
    for(const {s} of live){
      const p=s.pace;
      const before=s.turn;
      for(let i=p.played;i<clock.turnsPerWindow&&s.turn<clock.turns;i++){
        beginTurn(w,s,now,true,rng);
        while(unresolved(s))settle(w,s,{id:unresolved(s).id},rng);
        if(!s.open)beginTurn(w,s,now,true,rng);
        completeTurn(w,s,true);
        p.played++;
      }
      if(s.turn>before)record(s,(copy.log.automatischAfgerond+' ')+(s.turn-before)+' beurt(en). Het hof bleef ongebruikt.');
      p.strikes=p.manual?0:p.strikes+1;
      p.manual=false;p.period++;p.played=0;
    }
    for(const [id,p] of w.players.entries()){
      if(!p.s.pace.removed&&p.s.pace.strikes>=clock.strikeLimit)remove(w,id,'idle');
    }
    delete w.batching;
    finish(w);
    if(w.end)break;
    w.batching=true;
    for(const {s} of live)if(!s.pace.removed)beginTurn(w,s,now,false,rng);
    delete w.batching;
    finish(w);
  }
  return changed;
}
