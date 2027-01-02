# Wessex · 1050–1300

[Speel Wessex](https://phendriks.github.io/Wessex/) of open `docs/index.html` lokaal voor een eigen spel.

## Beginnen

- **Alleen spelen** geeft elk dorp een eigen opslag in deze browser. Kies een terrein en pas desgewenst startkennis, voorraad, productie en simulatiesnelheid aan. Het vorige lokale spel verschijnt eenmalig onder **Spel hervatten**. Wis de browsergegevens alleen als je deze spellen niet meer nodig hebt.
- **Online spelen** werkt zonder account. Maak een wereld of gebruik **Deelnemen**. Deel alleen de wereldcode. De host sluit de lobby met **Start Game**. Bewaar je privécode apart. Wie beide codes heeft kan je dorp besturen.
- **Spel hervatten** toont lokale spellen en bekende online werelden met hun laatst bekende spelers. De actuele stand wordt bij openen gecontroleerd. Met **Dorp herstellen** kun je op een ander apparaat beide codes invoeren.
- **Mijn account** is optioneel. Meld je met een bevestigd e-mailadres aan en kies in de lobby of dorpsinstellingen **Dit dorp koppelen**. Je kunt ook eerst aanmelden, een dorp herstellen met beide codes en het dan koppelen. Daarna kun je via dat account op een ander apparaat verder. De bestaande privécode blijft werken. Per wereld kan een account één dorp hebben.

**Gedeelde computer** — Afmelden verwijdert geen bewaarde dorpscodes. Gebruik ook **Spel hervatten → Vergeet op dit apparaat**. Bewaar je codes eerst ergens veilig. Zonder codes of eerdere koppeling kun je een verloren dorp niet terughalen.

## Spelen

Kies **Hoe speel ik?** voor de eerste stappen. Bij het begin van de beurt ontvang je automatisch grondstoffen. Je hebt drie acties per beurt. Online zijn er standaard drie beurten per acht uur vanaf de spelstart. De server verwerkt openstaande invallen en gemiste beurten. Het hof, rovers inhuren en voorwerpen onthullen doe je online zelf. Na vijf opeenvolgende tijdvakken zonder activiteit vervalt je plek. Eerder gestarte werelden behouden hun eigen tijdregels.

Vanaf beurt zes dreigen invallen. Onderzoek Gerechtelijkheid voor het gerechtshof en Domeinbeheer voor herstel. Een handelspost opent Handel. Het eerste dorp met 100 aanzien wint. Anders telt na 200 beurten de hoogste score.

## Ontwikkelen

Lees [Wessex aanpassen](AANPASSEN.md), [ontwerp en vervolgstappen](Wessex-GDD-v5.md) en [testen en publiceren](OVERZETTEN.md). Gebruik Node 24 en bouw met `node build.cjs`. GitHub Pages publiceert alleen `docs/`. Database en serverfunctie worden apart bijgewerkt.
