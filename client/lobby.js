function lobbyView(){
  const create=sub===0, restoring=sub===2;
  const tabs=[m.create,m.join,m.recover].map((s,i)=>btn('mode:'+i,esc(s),i===sub?'primary':'secondary')).join('');
  const villageFields=`<label>${esc(m.name)}<input id="tribe" maxlength="24" placeholder="Dunmere"></label>
    <label>${esc(m.terrain)}<select id="seal">${options(starts.profiles.map(p=>p.name))}</select></label>`;
  const rulesView=`<details class="startDetails"><summary>Wereldregels · ${profile.xp} kroniek-XP</summary>
    <p>${esc(copy.lobby.kiesTotDrieRegelsVoorEen)}</p>
    ${modifiers.map((v,i)=>`<label><input type="checkbox" name="mod" value="${i+1}" ${i>=profile.xp?'disabled':''}> ${esc(v.replace(' en handelskennis',''))}</label>`).join('')}</details>`;
  return `<div class="entryModes">${tabs}</div>
    <p>${esc(create?copy.lobby.kiesEenNaamEnEenDorpszegel:restoring?m.recoverInfo:m.joinInfo)}</p>
    ${create?'':'<label>'+esc(m.code)+'<input id="room" autocomplete="off"></label>'}
    ${restoring?'<label>'+esc(copy.lobby.privecodeVoorHerstelOpEenAnder)+'<input id="recovery" type="password" autocomplete="off"></label>':villageFields}
    ${create?roundFields(true)+rulesView:''}
    ${create?btn('create',copy.lobby.nieuweWereldMaken):restoring?btn('resume',copy.ui.verderSpelen):btn('join',copy.lobby.nieuwDorpStichten)}
    <p>${esc(profile.active?m.access:m.guest)}</p>
    ${button('saves',esc(m.saves))} ${button('account',esc(m.account))}`;
}

function codeView() {
  return `<section><h3>${esc(copy.lobby.deelDezeWereldcodeMetVrienden)}</h3>
    <input id="publicCode" readonly value="${credentials.room}">
    ${button('copy:0',copy.lobby.wereldcodeKopieren)}</section>
    ${credentials.key?`<section><h3>${esc(copy.lobby.bewaarJePrivecodeApart)}</h3>
    <p>${esc(copy.lobby.wieBeideCodesHeeftBestuurtJouw)}</p>
    <input id="privateCode" readonly type="password" value="${credentials.key}">
    ${button('copy:1',copy.lobby.privecodeKopieren)} ${button('reveal',copy.lobby.tonenOfVerbergen)}</section>`:'<p>'+esc(m.accountOnly)+'</p>'}
    ${inLobby()?btn('friends',copy.lobby.naarDeLobby):btn('close',copy.lobby.naarMijnDorp)}`;
}

function profileView() {
  if (profile.active) return `<p>${profile.xp} kroniek-XP · ${profile.items.length} voorwerpen</p>
  ${solo?'':!session.linked?'<p>'+esc(m.linkInfo)+'</p>'+btn('link',esc(m.link)):esc(session.mine?m.linked:m.rights)}
  ${cloudView()}
  ${button('signout',copy.lobby.afmelden)} ${button('close',copy.lobby.terug)}`;
  return `<p>${esc(copy.lobby.optioneelVoorKroniekXpNieuweVerzamelingen)}</p>
  <label>${esc(copy.lobby.eMailadres)}<input type="email" id="email"></label>
  <label>${esc(copy.lobby.wachtwoord)}<input type="password" id="password"></label>
  ${btn('login',copy.lobby.aanmelden)} ${button('register',copy.lobby.registreren)}
  ${hasLoginHint()?button('reuseLogin',esc(m.device)):''}`;
}

function settingsView() {
  if (!solo) return button('home',esc(m.home))+button('codes',copy.lobby.mijnCodes)+button('account',esc(m.account))+button('online',copy.lobby.andereWereld)+button('saves',esc(m.saves));
  return `${button('home',esc(m.home))}<p>${esc(copy.lobby.simuleerDeOntwikkelingVanJeDorp)}</p>
  ${button('ten','10 beurten',ended())} ${button('finish',copy.lobby.totDeEindstand,ended())} ${button('overview',copy.ui.voorbeeldMet20Dorpen)}
  ${button('single',esc(m.single))} ${button('saves',esc(m.saves))}
  ${btn('online',copy.ui.onlineSpelen)}`;
}
