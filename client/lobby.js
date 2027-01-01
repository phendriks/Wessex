function lobbyView() {
  let saved='';
  try { saved=localStorage.getItem('wx:last')||'' } catch {}
  return `<p>${esc(copy.lobby.kiesEenNaamEnEenDorpszegel)}</p>
    <section><label>${esc(copy.lobby.dorpsnaam)}<input id="tribe" maxlength="24" placeholder="Bijvoorbeeld Dunmere"></label>
    <label>${esc(copy.lobby.dorpszegel)}<select id="seal">${options(seals.map((_,i)=>sealLabel({academy:true},i)))}</select></label>
    <details><summary>Wereldregels · ${profile.xp} kroniek-XP</summary><p>${esc(copy.lobby.kiesTotDrieRegelsVoorEen)}</p>
    ${modifiers.map((m,i)=>`<label><input type="checkbox" name="mod" value="${i+1}" ${i>=profile.xp?'disabled':''}> ${m.replace(' en handelskennis','')}</label>`).join('')}
    ${button('account',copy.lobby.optioneelAanmelden)}</details>
    ${btn('create',copy.lobby.nieuweWereldMaken)}</section>
    <section><label>${esc(copy.lobby.wereldcode)}<input id="room" value="${esc(saved)}" autocomplete="off"></label>
    ${button('join',copy.lobby.nieuwDorpStichten)}<hr>
    <label>${esc(copy.lobby.privecodeVoorHerstelOpEenAnder)}<input id="recovery" type="password" autocomplete="off" placeholder="Op dit apparaat mag dit leeg blijven"></label>
    ${btn('resume',copy.ui.verderSpelen)}</section>`;
}

function codeView() {
  return `<section><h3>${esc(copy.lobby.deelDezeWereldcodeMetVrienden)}</h3>
    <input id="publicCode" readonly value="${credentials.room}">
    ${button('copy:0',copy.lobby.wereldcodeKopieren)}</section>
    <section><h3>${esc(copy.lobby.bewaarJePrivecodeApart)}</h3>
    <p>${esc(copy.lobby.wieBeideCodesHeeftBestuurtJouw)}</p>
    <input id="privateCode" readonly type="password" value="${credentials.key}">
    ${button('copy:1',copy.lobby.privecodeKopieren)} ${button('reveal',copy.lobby.tonenOfVerbergen)}</section>
    ${inLobby()?btn('friends',copy.lobby.naarDeLobby):btn('close',copy.lobby.naarMijnDorp)}`;
}

function profileView() {
  if (profile.active) return `<p>${profile.xp} kroniek-XP · ${profile.items.length} voorwerpen</p>
  ${!solo&&!session.linked?btn('link',copy.lobby.ditDorpBlijvendKoppelen):''}
  ${button('signout',copy.lobby.afmelden)} ${button(solo?'online':'relics',copy.lobby.terug)}`;
  return `<p>${esc(copy.lobby.optioneelVoorKroniekXpNieuweVerzamelingen)}</p>
  <label>${esc(copy.lobby.eMailadres)}<input type="email" id="email"></label>
  <label>${esc(copy.lobby.wachtwoord)}<input type="password" id="password"></label>
  ${btn('login',copy.lobby.aanmelden)} ${button('register',copy.lobby.registreren)}`;
}

function settingsView() {
  if (!solo) return button('codes',copy.lobby.mijnCodes)+button('account',copy.lobby.kroniekKoppelen)+button('online',copy.lobby.andereWereld)+button('local',copy.lobby.lokaleSimulatie);
  return `<p>${esc(copy.lobby.simuleerDeOntwikkelingVanJeDorp)}</p>
  ${button('ten','10 beurten',ended())} ${button('finish',copy.lobby.totDeEindstand,ended())} ${button('overview',copy.ui.voorbeeldMet20Dorpen)}
  <section><label>${esc(copy.lobby.nieuwBegin)}<select id="seal">${options(seals.map((_,i)=>sealLabel({academy:true},i)),game.seal)}</select></label>${button('reset',copy.lobby.simulatieOpnieuwStarten)}</section>
  ${btn('online',copy.ui.onlineSpelen)}`;
}

