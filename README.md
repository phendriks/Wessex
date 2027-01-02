# Wessex · 1050–1300

[Speel Wessex](https://phendriks.github.io/Wessex/) of open `docs/index.html` lokaal voor een eigen spel.

## Beginnen

- **Alleen spelen** geeft elk dorp een eigen opslag in deze browser. Kies een terrein en pas desgewenst startkennis, voorraad, productie en simulatiesnelheid aan. Het vorige lokale spel verschijnt eenmalig onder **Spel hervatten**. Wis de browsergegevens alleen als je deze spellen niet meer nodig hebt.
- **Online spelen** werkt zonder account. Maak een wereld of gebruik **Deelnemen**. Deel alleen de wereldcode. De host sluit de lobby met **Start Game**. Bewaar je privécode apart. Wie beide codes heeft kan je dorp besturen.
- **Spel hervatten** toont lokale spellen en bekende online werelden met hun laatst bekende spelers. De actuele stand wordt bij openen gecontroleerd. Met **Dorp herstellen** kun je op een ander apparaat beide codes invoeren.
- **Mijn account** is optioneel. Meld je met een bevestigd e-mailadres aan en kies in de lobby of dorpsinstellingen **Dit dorp koppelen**. Je kunt ook eerst aanmelden, een dorp herstellen met beide codes en het dan koppelen. Daarna kun je via dat account op een ander apparaat verder. De bestaande privécode blijft werken. Per wereld kan een account één dorp hebben.

**Gedeelde computer** — Afmelden verwijdert geen bewaarde dorpscodes. Gebruik ook **Spel hervatten → Vergeet op dit apparaat**. Bewaar je codes eerst ergens veilig. Zonder codes of eerdere koppeling kun je een verloren dorp niet terughalen.

## Spelen

Kies **Hoe speel ik?** voor de eerste stappen. Bij het begin van de beurt ontvang je automatisch grondstoffen. Bij **Alleen spelen** of **Wereld maken** kies je 200 tot 400 beurten in stappen van 20 en 2 tot 5 acties per beurt. Standaard speel je 200 beurten met 3 acties. De keuze geldt voor iedereen in de wereld. Online zijn er standaard drie beurten per acht uur vanaf de spelstart. De server verwerkt openstaande invallen en gemiste beurten. Het hof, rovers inhuren en voorwerpen onthullen doe je online zelf. Na vijf opeenvolgende tijdvakken zonder activiteit vervalt je plek. Eerder gestarte werelden behouden hun eigen tijdregels.

Nieuwe dorpen kunnen met Bosbeheer fruit en groenten verzamelen en met Veeteelt gerst omzetten in vlees. Twee soorten voedsel versnellen de groei. Onder **Dorp → Dorpsprojecten** kun je elke 9 tot 13 beurten, afhankelijk van de speelduur, goederen in aanzien omzetten. Met Gildewezen kun je in een werkplaats gereedschap laten maken. Onder **Verzamelingen** zie je welke bonus elk gevonden voorwerp geeft.

Vanaf beurt zes dreigen invallen. Onderzoek Gerechtelijkheid voor het gerechtshof en Domeinbeheer voor herstel. Een handelspost opent Handel. De winstgrens is de helft van de beurtlimiet. Bij 200 beurten wint het eerste dorp met 100 aanzien, bij 400 zijn dat 200 punten. Als niemand de grens haalt, telt de hoogste score na de laatste beurt van alle actieve dorpen. De periode blijft 1050–1300. Bij 400 beurten duren onderzoeken 25% langer, afgerond per studie.

## Ontwikkelen

Lees eerst het volledige [Game Design Document van Wessex](Wessex-GDD.md) en volg de [projectinstructies](AGENTS.md). Het GDD beschrijft ook [de bronbestanden](Wessex-GDD.md#p25), [testen en publiceren](Wessex-GDD.md#p26) en [de balansproeven](Wessex-GDD.md#p27).

Gebruik Node 24 en bouw met `node build.cjs`. GitHub Pages publiceert alleen `docs/`. Database en serverfunctie worden apart bijgewerkt. Voer vóór publicatie de migraties in volgorde uit, inclusief `202701020002_village_economy.sql` voor de nieuwe voorraad en handel. Publiceer vervolgens de functie en daarna de webpagina.

Gebruik na het bouwen `node tests/economy.test.mjs`, `node tests/round.test.mjs`, `node tests/online-economy.test.mjs` en `node tests/simulate.cjs 200 5` voor de economie en 600 solospellen.
