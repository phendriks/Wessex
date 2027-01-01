function lobbyView() {
  let saved='';
  try { saved=localStorage.getItem('wx:last')||'' } catch {}
  return `<p>Kies een naam en een dorpszegel. Je kunt zonder e-mailadres spelen.</p>
    <section><label>Dorpsnaam<input id="tribe" maxlength="24" placeholder="Bijvoorbeeld Dunmere"></label>
    <label>Dorpszegel<select id="seal">${options(seals.map((_,i)=>sealLabel({academy:true},i)))}</select></label>
    <details><summary>Wereldregels · ${profile.xp} kroniek-XP</summary><p>Kies tot drie regels voor een nieuwe wereld. Met elke voltooide gastwereld als host ontgrendel je een regel.</p>
    ${modifiers.map((m,i)=>`<label><input type="checkbox" name="mod" value="${i+1}" ${i>=profile.xp?'disabled':''}> ${m.replace(' en handelskennis','')}</label>`).join('')}
    ${button('account','Optioneel aanmelden')}</details>
    ${btn('create','Nieuwe wereld maken')}</section>
    <section><label>Wereldcode<input id="room" value="${esc(saved)}" autocomplete="off"></label>
    ${button('join','Nieuw dorp stichten')}<hr>
    <label>Privécode voor herstel op een ander apparaat<input id="recovery" type="password" autocomplete="off" placeholder="Op dit apparaat mag dit leeg blijven"></label>
    ${btn('resume','Verder spelen')}</section>`;
}

function codeView() {
  return `<section><h3>Deel deze wereldcode met vrienden</h3>
    <input id="publicCode" readonly value="${credentials.room}">
    ${button('copy:0','Wereldcode kopiëren')}</section>
    <section><h3>Bewaar je privécode apart</h3>
    <p>Wie beide codes heeft, bestuurt jouw dorp. Bewaar ze in je wachtwoordmanager voor je van browser wisselt. Zonder privécode en browsergegevens is herstel onmogelijk.</p>
    <input id="privateCode" readonly type="password" value="${credentials.key}">
    ${button('copy:1','Privécode kopiëren')} ${button('reveal','Tonen of verbergen')}</section>
    ${inLobby()?btn('friends','Naar de lobby'):btn('close','Naar mijn dorp')}`;
}

function profileView() {
  if (profile.active) return `<p>${profile.xp} kroniek-XP · ${profile.items.length} voorwerpen</p>
  ${!solo&&!session.linked?btn('link','Dit dorp blijvend koppelen'):''}
  ${button('signout','Afmelden')} ${button(solo?'online':'relics','Terug')}`;
  return `<p>Optioneel voor kroniek-XP. Nieuwe verzamelingen horen bij hun wereld. Voor het herstel van je dorp gebruik je altijd de twee codes.</p>
  <label>E-mailadres<input type="email" id="email"></label>
  <label>Wachtwoord<input type="password" id="password"></label>
  ${btn('login','Aanmelden')} ${button('register','Registreren')}`;
}

function settingsView() {
  if (!solo) return button('codes','Mijn codes')+button('account','Kroniek koppelen')+button('online','Andere wereld')+button('local','Lokale simulatie');
  return `<p>Simuleer de ontwikkeling van je dorp met een actieve bouwstrategie. De simulatie wordt lokaal bewaard.</p>
  ${button('ten','10 beurten',ended())} ${button('finish','Tot de eindstand',ended())} ${button('overview','Voorbeeld met 20 dorpen')}
  <section><label>Nieuw begin<select id="seal">${options(seals.map((_,i)=>sealLabel({academy:true},i)),game.seal)}</select></label>${button('reset','Simulatie opnieuw starten')}</section>
  ${btn('online','Online spelen')}`;
}

