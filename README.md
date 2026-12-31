# Wessex · Frankfurt

Het project is gekoppeld. De database en Edge Function zijn al geïnstalleerd. Plaats docs/index.html op GitHub Pages. Stel in Supabase bij Authentication de Site URL in. Maak voor je vrienden bevestigde accounts via Authentication → Users → Add user, of configureer je eigen SMTP-server voor registratie.

## GitHub Pages

Zet de map docs met index.html in de hoofdmap van de repository. Selecteer in Settings → Pages de optie Deploy from a branch, kies je branch en /docs. Gebruik HTTPS. Alleen docs hoeft openbaar te zijn.

## Eerste spel en controle

- Open de site, registreer, bevestig je e-mailadres en log in. Vul een dorpsnaam in en kies Mijn wereld openen. De eerste deelname start de klok.
- Open Vrienden & ranglijst en deel de wereldcode privé. Wie de code en een account heeft, kan toetreden zolang er ruimte is. Er is geen afzonderlijke beheerder voor het verwijderen van spelers.
- Test met een tweede account in een privévenster. Voer daar een andere dorpsnaam en de code in en kies Deelnemen. Terugkerende spelers kunnen de naam leeg laten. Bewaar de code ook buiten de browser.
- Geef 25 hout aan de tweede stam en kies daar Nu verversen. Controleer beide voorraden en kronieken. Andere zichtbare schermen verversen om de 30 seconden.
- Elke speler kan één eigen wereld openen en aan werelden van vrienden deelnemen. Er zijn acht vaste startlocaties per wereld. Na de eindstand blijft het klassement beschikbaar. Voor een volgende ronde kan een andere vriend een eigen wereld openen.
- De tijd wordt bij elk serververzoek voor alle stammen bijgewerkt. Ook na een lange pauze gaan er geen beurten verloren. Laatkomers starten met de basisvoorraad in de actuele beurt. Spelers handelen met vier vaste handelsposten. Onderling kunnen ze direct goederen schenken. De routes zijn schematisch en de vaste handelsposten houden voor iedereen dezelfde brugvereisten.
- De server accepteert alleen spelopdrachten. De simulatieknop en lokale import ontbreken online. Gelijktijdige wijzigingen worden gecontroleerd met een wereldversie en opdrachtnummer per speler.
- Wijzig CONFIG voor een nieuwe installatie in zowel docs/index.html als de serverfunctie en publiceer beide opnieuw. Verander het tempo niet tijdens een lopende wereld.

## Tests

Voer met Node.js 20 of hoger `node test.cjs` uit. Deze lokale test voert de echte functiecode uit met gesimuleerde Auth- en database-antwoorden. Controleer na installatie ook echte aanmelding en databaseopslag met twee accounts.

## Documentatie

- [Supabase Auth voor Edge Functions](https://supabase.com/docs/guides/functions/auth)
- [Omgevingsvariabelen](https://supabase.com/docs/guides/functions/secrets)
- [Functies publiceren](https://supabase.com/docs/guides/functions/deploy)
- [GitHub Pages](https://docs.github.com/pages)

