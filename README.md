# Wessex · Van rondhuis tot heiligdom

Open docs/index.html om direct lokaal te spelen. Gebruik Bouwen en daarna tweemaal +1 beurt. Na het tweede rondhuis ontgrendel je steenwinning. Die ontdekking opent de groeve, de taakverdeling, de vier kennislijnen en handel. De papieren nevel trekt terug naarmate je dorp groeit.

Met Simuleren laat je een automatische speler de stam besturen. Pauzeer om zelf verder te spelen. Kies bij het tandwiel een bouwplan voor evenwicht, uitbreiding, compact wonen of handel. Het tandwiel biedt stappen van tien beurten en een volledige ronde. De lokale simulatie blijft apart van de wereldklok. De legenda toont drie reeksen met elk zes groeifasen, negentien kennisstappen en dertien soorten gebouwen. Download het spriteblad via Alle symbolen.

## Groei en onderhoud

De overzichtsknop naast het vizier toont alle dorpen. In de lokale simulatie krijg je 19 fictieve buren. Online zijn er maximaal 20 echte spelers per wereld. Hun posities zijn voor alle spelers gelijk door Poisson-disc sampling met een vaste seed. Het vizier herstelt de beginzoom. Kies een bijgebouw voor het effect en de volgende bouwstap.

Na steenwinning komen klei, zout en geloof beschikbaar. Combineer de kleiput met de pottenbakkerij en zoutpannen met de markt. Het bronaltaar levert geloof en een waterput drukt het voedselverbruik. Boven twaalf bewoners stijgen voedselverbruik, onrust en bestuurskosten. Vanaf zeventien bewoners is ook geloof nodig. Bekijk het saldo in Dorp. Groei vereist 55% moraal, twee voedsel per bewoner, woonruimte en gedekte kosten.

## Online spelen

Het project is gekoppeld. De database en Edge Function zijn al geïnstalleerd. Plaats docs/index.html op GitHub Pages. Stel in Supabase bij Authentication de Site URL in. Maak voor je vrienden bevestigde accounts via Authentication → Users → Add user, of configureer je eigen SMTP-server voor registratie.

## GitHub Pages

Zet de map docs met index.html in de hoofdmap van de repository. Selecteer in Settings → Pages de optie Deploy from a branch, kies je branch en /docs. Gebruik HTTPS. Alleen docs hoeft openbaar te zijn.

## Eerste spel en controle

- Kies Online spelen, registreer, bevestig je e-mailadres en log in. Vul een dorpsnaam in en kies Mijn wereld openen. De eerste deelname start de klok.
- Open Vrienden & ranglijst en deel de wereldcode privé. Wie de code en een account heeft, kan toetreden zolang er ruimte is. Er is geen afzonderlijke beheerder voor het verwijderen van spelers.
- Test met een tweede account in een privévenster. Voer daar een andere dorpsnaam en de code in en kies Deelnemen. Terugkerende spelers kunnen de naam leeg laten. Bewaar de code ook buiten de browser.
- Laat elke speler een tweede rondhuis bouwen. Controleer de ranglijst na de bouw. De wereld ververst elke 30 seconden.
- Elke speler kan één eigen wereld openen en aan werelden van vrienden deelnemen. Er zijn twintig vaste startlocaties per wereld. Na de eindstand blijft het klassement beschikbaar. Voor een volgende ronde kan een andere vriend een eigen wereld openen.
- De tijd wordt bij elk serververzoek voor alle stammen bijgewerkt. Ook na een lange pauze gaan er geen beurten verloren. Laatkomers starten met de basisvoorraad in de actuele beurt. Spelers handelen met vier vaste handelsposten. De stadstaten blijven onafhankelijk. Er zijn geen verbindingslijnen of onderlinge goederenstromen.
- De server accepteert alleen spelopdrachten. De simulatieknop en lokale import ontbreken online. Gelijktijdige wijzigingen worden gecontroleerd met een wereldversie en opdrachtnummer per speler.
- Wijzig CONFIG voor een nieuwe installatie in zowel docs/index.html als de serverfunctie en publiceer beide opnieuw. Verander het tempo niet tijdens een lopende wereld.

## Tests

Voer met Node.js 20 of hoger `node test.cjs` uit. Deze lokale test voert de echte functiecode uit met gesimuleerde Auth- en database-antwoorden. Controleer na installatie ook echte aanmelding en databaseopslag met twee accounts.

## Documentatie

- [Supabase Auth voor Edge Functions](https://supabase.com/docs/guides/functions/auth)
- [Omgevingsvariabelen](https://supabase.com/docs/guides/functions/secrets)
- [Functies publiceren](https://supabase.com/docs/guides/functions/deploy)
- [GitHub Pages](https://docs.github.com/pages)


## Balans controleren

Met `node test.cjs --simulate` speel je 150 volledige rondes per bouwplan met dezelfde reeks willekeurige gebeurtenissen voor elk plan. De uitvoer toont hoeveel dorpen het heiligdom voltooien en het gemiddelde aantal beurten met geldgebrek en geloofstekort, plus het gemiddelde aanzien.
