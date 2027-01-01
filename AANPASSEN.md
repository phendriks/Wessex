# Wessex aanpassen

Open de projectmap in je editor. Gebruik **Ctrl+Shift+F** om een zin te zoeken en beperk het zoekgebied tot `texts/` en `config/`. Bewerk het JSON-bestand en sla op als UTF-8. De browser leest de ingebouwde kopie pas opnieuw na de build.

## Een wijziging in twee minuten

1. Open `texts/ui.json` en verander de waarde van `"geschenkOphalen"` in `"Geschenk aannemen"`. Laat de sleutel staan.
2. Open in de projectmap PowerShell en voer `node build.cjs` uit met Node 24.
3. Open `docs/index.html` opnieuw en bekijk Aan het hof. Gebruik bij een oud tabblad Ctrl+F5.
4. Bij een fout noemt de controle het bestand en het betreffende veld. De vorige versie blijft staan bij een validatiefout.

In JSON staan teksten tussen dubbele aanhalingstekens. Gebruik een punt in getallen, bijvoorbeeld `0.25`. Laat de komma achter het laatste item van een lijst weg. Plaats geen commentaar in JSON.

## Waar staat wat?

| Bestand | Wat je hier aanpast |
|---|---|
| [texts/ui.json](texts/ui.json) | Knoppen, menu’s, titels, korte uitleg en hofacties |
| [texts/help.json](texts/help.json) | Speluitleg en zinnen met invulwaarden voor voorraad, kroniek, handel, rovers en lobby |
| [texts/buildings.json](texts/buildings.json) | Hoe de opbrengst op de bouwkaart wordt omschreven |
| [texts/pages.json](texts/pages.json) | Kennis, handel, dorpsinformatie en kroniek |
| [texts/lobby.json](texts/lobby.json) | Online spelen, herstel, codes en instellingen |
| [texts/council.json](texts/council.json) | Rovers, sheriff, rentmeester en meldingen |
| [texts/suggestions.json](texts/suggestions.json) | Suggesties, snelkoppelingen en beurtknop |
| [texts/events.json](texts/events.json), [texts/log.json](texts/log.json), [texts/raids.json](texts/raids.json) | Grote momenten, nieuwe logregels en overvallen |
| [texts/world.json](texts/world.json), [texts/collection.json](texts/collection.json) | Grondstofnamen, tijdperken, gebeurtenissen, inwoners en voorwerpnamen |
| [config/buildings.json](config/buildings.json) | Gebouwnaam, korte naam, niveau, plaats, onderzoek, kosten, duur, opbrengst |
| [config/technology.json](config/technology.json) | Kennisboom, kosten, duur, vereisten, beloning en positie |
| [config/starts.json](config/starts.json) | Basisbevolking, begingebouwen, voorraden en dorpszegels |
| [config/raiders.json](config/raiders.json) | Groepen, kaartlocaties, wachttijd, frequentie, buit, afkoop en opdrachten |
| [config/pace.json](config/pace.json) | Spelduur, klok, acties, eindscore, tijdperken en simulatiesnelheid |
| [config/balance.json](config/balance.json) | Handel, onderzoekskosten, herstel, voedsel, groei, voorwerpen en hofgeschenken |

Een echte regelafbreking schrijf je in JSON als `\n`. Voor een letterlijk zichtbare backslash gevolgd door de letter n gebruik je `\\n`. In de kroniek kun je bijvoorbeeld deze waarde voor `journal` gebruiken.

```json
"{event}\nBeurt {turn}\nWijzigingen · {receipt}"
```

Houd de namen tussen accolades intact. Je kunt de volgorde aanpassen. Gebruik gewone tekst. HTML en het teken `<` worden geweigerd. Uitleg en tooltips ondersteunen meerdere regels. Korte knopteksten kunnen door de browser op één regel worden gezet. Bestaande kroniekregels bewaren hun oorspronkelijke tekst.

## Veelgebruikte wijzigingen

- **Meer hout**. Zoek gebouw 0, Houthakkerskamp. Verander bij het eerste niveau `"value": 12` in `"value": 15`. Voor de bouw van de tweede laag kun je `"cost": {"hout": 40, "steen": 20}` aanpassen. Schade en productiebonussen tellen daarna nog mee.
- **Langer bouwen**. Geef een niveau `"duration": 2`. Je betaalt bij de start. Na twee afgesloten beurten komt de nieuwe laag beschikbaar. De bestaande laag blijft produceren. Schade pauzeert de bouw tot volledig herstel. Verschillende gebouwen kunnen tegelijk in aanbouw zijn. Nul is direct en blijft de standaard. Een geschonken upgrade volgt dezelfde bouwduur.
- **Sneller onderzoeken**. Zet bij Landbouw in `technology.json` de duur van 5 op 3. Een lopend onderzoek behoudt zijn eigen resterende tijd. Voor studies vanaf ID 3, behalve ID 18, wordt de basisprijs in actuele werelden eerst met `researchFactor` vermenigvuldigd en per grondstof naar boven afgerond. Een prijs van 40 hout kost bij factor 0.45 dus 18 hout vóór eventuele wereldkorting.
- **Sneller spelen**. In `pace.json` bepaalt `windowHours` de lengte van een online tijdvak, `turnsPerWindow` het aantal beurten, `actions` het aantal acties per beurt en `turns` de maximale speelduur. Met 200 beurten, 3 per 8 uur, heb je maximaal 67 tijdvakken. Pas bij een korter spel ook `eraTurns`, `fromTurn`, onderzoeksduren en `earlyUntil` aan als je dezelfde ontwikkeling wilt behouden. `simulationMs` is de pauze tussen automatische lokale stappen. `legacy` is voor de oude tijdrekening.
- **Herstel en handel**. `repairPercent` bepaalt de kosten per kwart herstel. De gezondheid stijgt steeds met 25 procentpunt. `tradeLimits` begint met nul voor een ontbrekende handelspost. `tradePrices` volgt de vaste volgorde van hout tot en met smeedijzer.
- **Rovers**. `gap: [5,7]` betekent vijf tot en met zeven beurten. Een kans van 0.25 is 25%. `cooldownWindows` telt tijdvakken. Bij drie tijdvakken van acht uur kan dezelfde groep hetzelfde dorp na 24 uur weer bezoeken.

De grondstofsleutels voor kosten, startvoorraden en beloningen zijn `hout`, `steen`, `graan`, `gerst`, `vlees`, `ijzererts`, `koper`, `tin`, `klei`, `baksteen`, `linnen`, `brons`, `smeedijzer`, `rijkdom`, `religie` en `aanzien`.

## Vier voorbeelden om uit te breiden

Voeg elk object als nieuw item toe tussen de vierkante haken van de aangegeven lijst. Zet een komma tussen het vorige en nieuwe item. Gebruik per lijst het eerstvolgende vrije nummer. Bij de huidige versie zijn de onderstaande nummers vrij. De volgorde van objecten met een ID mag veranderen. Hergebruik of verwijder geen uitgegeven nummers. De volgorde van niveaus, inwoners, vaste voorwerpen en wereldregels heeft wél betekenis.

### Onderzoek toevoegen

Voeg dit object toe aan `config/technology.json`.

```json
{
  "id": 19,
  "name": "Bijenteelt",
  "requires": [],
  "era": 0,
  "position": [7, 0],
  "duration": 2,
  "cost": {"hout": 1},
  "reward": {"religie": 2}
}
```

De positie is [kolom, rij], beide vanaf nul. Gebruik rij 0–3. Voor een voorwaarde als `"requires": [1]` moet het nieuwe vak verder naar rechts staan dan Landbouw. De duur telt in afgesloten beurten. `reward` is optioneel en wordt eenmaal uitgekeerd. `era` gebruikt de oude tijdperken en vormt in actuele spellen geen toegangseis. Voeg ID 19 ook aan de vereisten van studie 18 toe als de slotstudie hiervan afhankelijk moet worden. Verplaats die dan naar een vrije kolom rechts van 7.

### Gebouw toevoegen

Voeg na Bijenteelt dit object toe aan `config/buildings.json`.

```json
{
  "id": 20,
  "name": "Bijenstal",
  "short": "Bijenstal",
  "study": 19,
  "lot": [32, 35],
  "produces": "rijkdom",
  "levels": [
    {"label": "Bijenkorven", "cost": {"hout": 2}, "duration": 2, "value": 3}
  ]
}
```

De bijenstal produceert per beurt 3 rijkdom vóór bonussen en schade. `lot` is de positie in procenten vanaf links en boven in Dorp. Bekijk de plaats op de kaart en in het dorp. De controle merkt gelijke coördinaten op, maar geen gedeeltelijke overlap. Met `"sprite": 5` gebruik je het beeld van het burgerhuis. Dit is ook de standaard als je geen sprite opgeeft. Je kunt maximaal vier niveaus definiëren. Met `requiresBuilding` stel je een extra bestaand gebouw verplicht. Een niveau kan `requiresStudy` of `fromTurn` krijgen.

Extra gebouwen leveren één goed, tot en met religie. Een nieuwe productieketen die grondstoffen verbruikt vraagt een extra verwerking in `harvest` in `supabase/functions/wessex/economy.mjs`, bijvoorbeeld via de bestaande functie `processBatch`. Pas dan ook `benefitDescription` in `client/views.js` en de tests aan. De bestaande twintig gebouwen hebben gespecialiseerde rollen. Hun `value` kan ook capaciteit, een handelsbonus of een vermenigvuldigingsfactor zijn. Bij de sheriff volgt de rol het niveau. Nieuwe soorten goederen, nieuwe aanvalssoorten en andere spelregels vragen code.

### Roversgroep toevoegen

Voeg dit object toe aan `groups` in `config/raiders.json`.

```json
{
  "id": 3,
  "name": "Das",
  "base": [600, 400],
  "canRaid": true,
  "canHire": false,
  "cooldownWindows": 2
}
```

Das valt zelfstandig aan en kan niet ingehuurd worden. De basispositie gebruikt kaartcoördinaten van 0–2440 en 0–1110. Meer groepen veranderen zowel de beschikbare aanvallers als de verdeling per groep. De vier soorten opdrachten in `jobs` volgen de vaste afhandeling in `raids.mjs`.

### Startprofiel toevoegen

Voeg dit object toe aan `profiles` in `config/starts.json`.

```json
{
  "id": 5,
  "name": "Heide · 50 extra hout",
  "stock": {"hout": 50},
  "buildings": {},
  "studies": []
}
```

Het profiel telt de voorraad bij de basis op. Met `"buildings": {"0": 2}` vervang je het beginniveau van het houthakkerskamp door II. `base.people` bevat boeren, burgers, monniken en nonnen in die volgorde. Houd `studies` leeg voor een leeg onderzoekstraject. De bestaande vijf zegels hebben aanvullende bonussen in de spelcode. Een nieuw profiel krijgt die niet automatisch.

## Testen en publiceren

| Opdracht | Resultaat |
|---|---|
| `node compile.cjs` | Controleert de JSON zonder bestanden te publiceren |
| `node build.cjs` | Controleert de gegevens en maakt de twee releasebestanden |
| `node config.test.cjs` | Test invoerfouten, herschikken, de vier uitbreidingen en oude opslag in een tijdelijke kopie |
| `node test.cjs` | Controleert bestaande spelregels en online verwerking |
| `node simulate.cjs` | Draait 600 spellen met drie speelstijlen op de laatst gebouwde versie |

De tests gebruiken onder meer de oorspronkelijke kosten, posities en tijden. Pas verwachte uitkomsten aan als je de balans bewust verandert. De simulatiespeler heeft een vaste voorkeur voor bepaalde bouwketens en is geen voorspelling van wat vrienden doen.

De build schrijft `docs/index.html` voor GitHub Pages en `supabase/functions/wessex/settings.mjs` voor de online functie. Bewerk deze bestanden niet handmatig. Commit ook de bronbestanden. GitHub Pages publiceert de map `docs` na de push.

- **Alleen schermteksten**. Bouw opnieuw en publiceer de frontend. Serverteksten zoals nieuwe kroniekregels en foutmeldingen vragen ook publicatie van de functie.
- **Wijzigingen in config**. Bouw opnieuw en publiceer de volledige functie `wessex` en de frontend samen. Bij een afwijkend configuratienummer weigert de nieuwe server opdrachten van een verouderde build die een ander nummer meestuurt. De server berekent zelf de kosten, opbrengsten en toegestane acties.
- **Database**. De migratie `202701010003_editable_rules.sql` is op het huidige project toegepast. Voor deze vier voorbeelden zijn daarna geen extra SQL-wijzigingen nodig. Voor een nieuwe installatie moeten alle migraties in volgorde worden toegepast en moet de URL van de kloktaak bij het project passen.

## Wat verandert in een bestaande wereld?

De spelduur, eindscore, tijdperken, actiegrens, tijdvakken en strikes worden bij het maken van een nieuwe wereld vastgelegd. Oudere werelden gebruiken hun historische standaardwaarden. Startvoorraden gelden bij stichting en herkeuze in de lobby. Een extra gebouw begint in bestaande dorpen op niveau nul. Een extra roversgroep begint zonder eerdere bezoeken.

Andere balanswijzigingen werken na publicatie door bij volgende berekeningen, ook in actieve werelden. Een al gestart onderzoek of bouwproject behoudt de resterende duur. De uiteindelijke beloning of opbrengst volgt de nieuwe definitie. Grote wijzigingen kun je daarom het best tussen spelrondes publiceren. Verwijder geen gebouwtypen, niveaus of kennis die al in een opgeslagen spel kunnen voorkomen.
