# Wessex · 1050–1300

[Speel Wessex](https://phendriks.github.io/Wessex/) of open `docs/index.html` voor de lokale simulatie.

Kies **Online spelen**, geef je dorp een naam en kies een dorpszegel. Deel de wereldcode met vrienden. Zij kiezen **Nieuw dorp stichten**. In de lobby kun je je dorp aanpassen. De host kiest **Start Game** om de deelnemerslijst te sluiten. Bewaar je privécode voor jezelf. Met beide codes kun je op een ander apparaat verder spelen.

## Een beurt spelen

Je ontvangt je opbrengst automatisch bij de beurtstart. Je kunt maximaal drie acties doen. Bouwen, onderzoeken, handelen en een bedevaart kosten elk één actie. **Volgende beurt** rondt de beurt af, ook als je nog acties over hebt.

Elk tijdvak van acht uur geeft vier beurten vanaf de spelstart. Ongebruikte beurten stapelen niet. Volgende beurt en Overlaten tellen als activiteit. Vijf volledige tijdvakken achter elkaar zonder activiteit betekent verwijdering. De host kan ook via de ranglijst spelers verwijderen. Als de host vervalt, neemt de actieve speler met het laagste stoelnummer het over. De eerste met 100 aanzien wint. Anders telt de hoogste score als iedereen 200 beurten heeft afgerond.

De browser onthoudt het laatst gespeelde dorp. Bij de herstelvraag verwijdert Nee ook de bijbehorende lokale privécode. De wereld blijft bestaan.

Hofgeschenken zijn gratis. Een bijzonder moment geeft één onthulling bij Verzamelingen. Je vondst krijgt een vaste plek in Dorp en levert 1 aanzien op. Bij de handelspost kun je verkopen, direct ruilen tegen 20% handelskosten of een aanbod aan andere spelers doen. Een e-mailadres is optioneel voor een blijvende collectie en kroniekpunten.

## Ontwikkelen

De interface staat in `client/`. De gedeelde spelregels en de server staan in `supabase/functions/wessex/`. Gebruik Node 24 en voer na aanpassingen deze opdrachten uit.

```sh
node build.cjs
node test.cjs
node simulate.cjs
```

GitHub Pages publiceert `docs/` vanaf `main`. Publiceer de volledige functie `wessex` apart via Supabase. Voer bij een nieuwe database de SQL-migraties in volgorde uit. Gebruik alleen de publieke sleutel in de browser.

Bij het laden van een ouder dorp vult `migrateTurns` de velden `open` en `used` aan. `turn` blijft het aantal afgeronde beurten. Een geopende beurt heeft de opbrengst al ontvangen. Dit werkt voor de lokale opslag en de bestaande JSONB-kolom in Supabase.