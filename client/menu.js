// The foyer exists independently of a loaded game.
let atMenu=true, localRows=[], nearbyRows=[];
const m=menuText;
const presets=settings.soloOptions;
const studyChoices=()=>[0,...studies.filter(t=>t.id>0&&!t.requires.length).map(t=>t.id)];
const stamp=ms=>ms?new Date(ms).toLocaleString('nl-NL',{dateStyle:'short',timeStyle:'short'}):'';
const whenKnown=r=>[r.state?m[r.state]:null,r.turn!=null?m.turn+' '+r.turn:null,stamp(r.updated)].filter(Boolean).join(' · ');
function bootMenu(){
  const el=document.createElement('section');
  el.id='foyer';
  el.setAttribute('aria-label',m.home);
  document.body.append(el);
  let warning='';
  try{
    importLegacy();
    document.body.classList.toggle('still',localStorage.getItem('wx:still')==='1');
  }catch{warning=m.bad}
  openMenu(warning);
}
function openMenu(warning=''){
  pause();closeView();
  atMenu=true;solo=true;credentials=null;session=null;page='village';
  document.body.classList.add('atMenu');
  document.title='Wessex · '+m.home;
  try{localRows=localGames();nearbyRows=knownWorlds()}catch{warning=m.saveError}
  const tile=(key,symbol,title,hint)=>`<button data-do="${key}" class="way">
    ${icon(symbol,24)}<span><strong>${esc(title)}</strong><small>${esc(hint)}</small></span>${icon('arrow',18)}</button>`;
  const total=localRows.length+nearbyRows.length;
  $('foyer').innerHTML=`<article class="welcome">
    <div class="vista"><h1>Wessex</h1></div>
    <div class="foyerTitle">${esc(m.tag)}<small>${pace.firstYear} – ${pace.lastYear}</small></div>
    <div class="ways">
    ${tile('single','village',m.single,m.singleHint)}
    ${tile('online','people',m.online,m.onlineHint)}
    ${tile('saves','book',m.saves+(total?' ('+total+')':''),m.savedHint)}
    <div class="wayLinks">${button('guideMenu',icon('help',16)+' '+esc(m.guide))}${button('prefs',icon('settings',16)+' '+esc(m.prefs))}</div>
    <button class="jump" data-do="account">${esc(m.account)}</button>
    <p role="status" id="foyerStatus">${esc(warning)}</p></div></article>`;
  $('foyer').scrollTop=0;
}
function leaveMenu(){
  $('foyer').replaceChildren();
  document.body.classList.remove('atMenu');
  atMenu=false;preview=false;scale=startingScale;
  panelState.room='';railState.room=null;
}
function roundSummary(cfg){
  return cfg.turns+' beurten · '+cfg.actions+' acties per beurt · '+cfg.goal+' aanzien';
}
function roundPreview(cfg,online){
  const research=(researchFactor(cfg.turns)-1)*100;
  const windows=Math.ceil(cfg.turns/pace.turnsPerWindow);
  const days=(windows-1)*pace.windowHours/24;
  return 'Winst bij '+cfg.goal+' aanzien · '+(research?'Onderzoek duurt '+fmt(research)+'% langer':'Normale onderzoeksduur')+
    (cfg.turns>200?' · Project elke '+projectInterval({timing:cfg})+' beurten · Landhuisopbrengst × '+fmt(manorRate({timing:cfg})):'')+
    (online?' · Laatste tijdvak na '+fmt(days)+' dagen':'');
}
function roundFields(online){
  const r=expansion.round;
  const actions=Array.from({length:r.maxActions-r.minActions+1},(_,i)=>i+r.minActions);
  return `<fieldset class="roundSetup"><legend>Spelduur en acties</legend>
    <label for="roundTurns">Maximaal <output id="roundCount" for="roundTurns">${pace.turns}</output> beurten</label>
    <input id="roundTurns" type="range" min="${r.min}" max="${r.max}" step="${r.step}" value="${pace.turns}">
    <div class="rangeEnds"><span>${r.min}</span><span>${r.max}</span></div>
    <label for="roundActions">Acties per beurt</label>
    <select id="roundActions">${actions.map(n=>'<option value="'+n+'" '+(n===pace.actions?'selected':'')+'>'+n+'</option>').join('')}</select>
    <small id="roundPreview" aria-live="polite" data-online="${online}">${roundPreview(pace,online)}</small>
    </fieldset>`;
}
function selectedRound(){
  const turns=Number($('roundTurns').value),actions=Number($('roundActions').value);
  return {turns,actions};
}
document.addEventListener('input',e=>{
  if(e.target.id!=='roundTurns')return;
  const preview=$('roundPreview'),cfg=roundTiming(selectedRound());
  $('roundCount').textContent=cfg.turns;
  preview.textContent=roundPreview(cfg,preview.dataset.online==='true');
});

function singleView(){
  const choices=studyChoices();
  const select=(key,label,values,selected=0)=>`<label>${esc(label)}<select id="${key}">${options(values,Math.max(0,selected))}</select></label>`;
  const factors=(key,values)=>select(key,m[key],values.map(n=>'× '+fmt(n)),values.indexOf(1));
  return `<p>${esc(m.soloNote)}</p>
    <label>${esc(m.name)}<input id="soloName" value="Dunmere" maxlength="24"></label>
    ${select('soloSeal',m.terrain,starts.profiles.map(p=>p.name.split(' · ')[0]))}
    <small id="sealInfo">${esc(starts.profiles[0].name)}</small>
    ${roundFields(false)}
    <details class="startDetails"><summary>${esc(m.advanced)}</summary>
    ${select('soloStudy',m.tech,choices.map(n=>n?studies[n].name:m.empty))}
    ${factors('supplies',presets.supplies)}${factors('factor',presets.production)}
    ${select('speed',m.speed,presets.speed.map(n=>(n||pace.simulationMs)+' '+m.ms),presets.speed.indexOf(0))}</details>
    <label><input id="autoStart" type="checkbox"> ${esc(m.sim)}</label>
    <small>${esc(m.simInfo)}</small><p>${btn('newSolo',esc(m.start))}</p>`;
}
function newSolo(){
  const pick=(key,values)=>{
    const i=$(key).selectedIndex;
    if(i<0||i>=values.length)throw Error(m.badSettings);
    return values[i];
  };
  const setup={...selectedRound(),name:$('soloName').value.trim(),seal:$('soloSeal').selectedIndex,
    study:pick('soloStudy',studyChoices()),production:pick('factor',presets.production),
    supplies:pick('supplies',presets.supplies),speed:pick('speed',presets.speed)||pace.simulationMs};
  const run=$('autoStart').checked;
  local(true,setup.seal,setup);
  if(run)return action('auto');
}
function rowView(row,i,kind){
  const cfg=row.setup;
  const title=row.name||(row.room?row.room.slice(0,8):m.old);
  const names=row.players?.join(' · ');
  return `<section class="saveRow"><strong>${esc(title)}</strong>
    <small>${esc(whenKnown(row))}</small>
    ${row.room?'<code>'+esc(row.room)+'</code>':''}
    ${names?'<small>'+esc(m.team)+' · '+esc(names)+'</small>':''}
    ${cfg?`<details><summary>${esc(m.details)}</summary>${esc(starts.profiles[cfg.seal]?.name||'')}
      ${cfg.turns?'<br>'+roundSummary(roundTiming(cfg)):''}
      <br>${esc(m.tech)} · ${esc(studies[cfg.study]?.name||m.empty)}
      <br>${esc(m.factor)} × ${fmt(cfg.production)}<br>${esc(m.supplies)} × ${fmt(cfg.supplies)}
      <br>${esc(m.speed)} · ${esc(cfg.speed)} ms</details>`:''}
    ${row.broken?'':btn(kind+':'+i,esc(m.open))}
    ${kind==='openSlot'?button('deleteSlot:'+i,esc(m.del)):kind==='openWorld'?button('forgetWorld:'+i,esc(m.forget)):''}</section>`;
}
function savesView(){
  localRows=localGames();nearbyRows=knownWorlds();
  const group=(title,list,op)=>'<h3>'+esc(title)+'</h3>'+(list.length?list.map((r,i)=>rowView(r,i,op)).join(''):'<p>'+esc(m.none)+'</p>');
  return group(m.local,localRows,'openSlot')+'<p>'+esc(m.soloNote)+'</p>'+
    group(m.known,nearbyRows,'openWorld')+'<p>'+esc(m.stored)+'</p>'+
    (profile.active?cloudView():button('account',esc(m.account)))+button('recover',esc(m.recover));
}
function cloudView(){
  return '<h3>'+esc(m.cloud)+'</h3>'+
    (profile.worlds?profile.worlds.map((r,i)=>rowView(r,i,'openCloud')).join('')||esc(m.none):esc(m.version))+
    '<p>'+button('renew',esc(m.renew))+' '+button('recover',esc(m.add))+'</p>';
}
async function resumeWorld(row,byAccount){
  const room=row.room;
  const next=byAccount?{room,viaAccount:true,seat:row.id}:{room,key:localStorage.getItem('wx:'+room)};
  const data=await remote({...next,op:'sync'});
  if(row.id!=null&&row.id!==data.me)throw Error(m.miss);
  connect(data,next);
}
const menuViews={
  single:singleView,saves:savesView,
  prefs:()=>`<label><input type="checkbox" id="still" ${document.body.classList.contains('still')?'checked':''}> ${esc(m.cache)}</label>
    <small>${esc(m.preference)}</small><p>${button('account',esc(m.account))}</p>`,
  guideMenu:()=>`<p>Standaard speel je met drie acties en 200 beurten. Kies bij de start 200 tot 400 beurten en twee tot vijf acties. Het doel is steeds de helft van de beurtlimiet.</p><p>${esc(words(copy.help.goal,pace))}</p>
    <ol class="howto">${[m.tips,m.tips2,m.tips3,m.tips4].map(t=>'<li>'+esc(t)+'</li>').join('')}</ol>
    <p>${esc(words(copy.help.clock,{turns:pace.turnsPerWindow,hours:pace.windowHours}))}</p>
    <p>${esc(words(copy.help.actions,{strikes:pace.strikeLimit,actions:pace.actions}))}</p>${btn('single',esc(m.single))} ${button('online',esc(m.online))}`
};
Object.assign(titles,{single:m.single,saves:m.saves,guideMenu:m.guide,prefs:m.prefs,account:m.account});
const menuActions={
  home:()=>openMenu(),newSolo,
  recover:()=>show('online',2),
  mode:i=>show('online',i),
  openSlot:i=>local(false,0,null,localRows[i].id),
  openWorld:i=>resumeWorld(nearbyRows[i],false),
  openCloud:i=>resumeWorld(profile.worlds[i],true),
  renew:async()=>{await refreshProfile();show('saves')},
  deleteSlot:i=>{
    const row=localRows[i];
    if(!confirm(row.name+' · '+m.remove))return;
    if(!row.broken&&readSlot(row.id).revision!==row.revision)throw Error(m.conflict);
    localStorage.removeItem(slotPrefix+row.id);
    localStorage.removeItem('wx:cards:local-'+row.id);
    if(solo&&slotId===row.id&&!atMenu)return openMenu();
    show('saves');
  },
  forgetWorld:i=>{if(confirm(m.forgetWarn)){forget(nearbyRows[i].room);show('saves')}}
};
document.addEventListener('change',e=>{
  if(e.target.id==='soloSeal')$('sealInfo').textContent=starts.profiles[e.target.selectedIndex].name;
  if(e.target.id!=='still')return;
  document.body.classList.toggle('still',e.target.checked);
  try{localStorage.setItem('wx:still',e.target.checked?'1':'0')}catch{report(m.saveError)}
});
