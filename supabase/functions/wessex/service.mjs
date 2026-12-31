import { check, createWorld, join, migrateTurns, beginTurn, catchUp, play, available, dayAt } from './world.mjs';
import { rules } from './catalog.mjs';
import { population, turnNumber } from './economy.mjs';

export function publicView(w,me,room,now,account) {
  const {s,seq,uid}=w.players[me];
  return {
    room,me,seq,now,state:s,linked:!!uid, ...account,
    world:{start:w.start,seed:w.seed,mods:w.mods,sprint:w.sprint,end:w.end,heritage:w.heritage},
    balance:available(w,s,now),day:dayAt(w,now),offers:w.offers,
    roster:w.players.map(({s},id)=>({
      id,name:s.name,pop:population(s),turn:turnNumber(s),level:s.level,slots:s.slots,fame:s.stock[15]
    }))
  };
}

async function digest(key) {
  const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key));
  return Array.from(new Uint8Array(buf),n=>n.toString(16).padStart(2,'0')).join('');
}

function random() {
  return crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;
}

export async function handle(a,uid,rpc,now=Date.now()) {
  if (a.op==='profile') {
    check(uid,'Bevestig eerst je e-mailadres.');
    const {xp,items}=await rpc('wx_read',{code_in:null,user_in:uid});
    return {xp,items};
  }
  const room=a.room;
  check(typeof room==='string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(room),'Controleer de wereldcode.');
  check(typeof a.key==='string' && /^[a-f0-9]{48}$/.test(a.key),'Controleer je privécode.');
  const key=await digest(room+'|'+a.key);
  for (let retry=0;retry<5;retry++) {
    const data=await rpc('wx_read',{code_in:room,user_in:uid});
    const {items,xp}=data;
    let w=data.world;
    if (!w) {
      check(a.op==='create','Wereld niet gevonden.');
      w=createWorld(now,Math.floor(random()*1000000),a.mods,xp);
    }
    let me=w.players.findIndex(p=>p.key===key);
    const entering=['create','join'].includes(a.op);
    check(me>=0 || (entering && (a.op==='join' || !data.world)),'Wereldcode of privécode klopt niet.');
    const migrated=migrateTurns(w);
    let changed=catchUp(w,now)||migrated;
    if (me<0) {
      me=join(w,a.name,a.seal,now);
      w.players[me].key=key;
      if (a.op==='create' && w.mods.length) w.players[me].uid=uid;
      changed=true;
    }
    const p=w.players[me];
    if (beginTurn(w,p.s,now)) changed=true;
    if (!entering && a.op!=='sync') {
      check((a.turn===undefined || a.turn===p.s.turn) && a.seq===p.seq,'Dit dorp is al bijgewerkt. Ververs je kaart.');
      if (a.op==='link') {
        check(uid && !p.uid && !w.players.some(other=>other.uid===uid),'Koppeling niet mogelijk.');
        p.uid=uid;
      } else {
        play(w,me,a,now,random,uid && p.uid===uid?items:[]);
      }
      p.seq++;
      changed=true;
    }
    if (changed && !(await rpc('wx_save',{code_in:room,doc:w}))) continue;
    const account=uid && p.uid===uid ? {items,xp} : {items:[],xp:0};
    return publicView(w,me,room,now,account);
  }
  throw new Error('Andere spelers zijn bezig. Probeer opnieuw.');
}

