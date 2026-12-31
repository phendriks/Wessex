# Wessex · 1050–1300

Open docs/index.html voor de lokale simulatie. GitHub Pages publiceert docs/ vanaf main. Kies Online spelen, een naam en een dorpszegel. De host maakt een wereld en deelt de wereldcode. Vrienden gebruiken Nieuw dorp stichten. Bewaar de wereldcode en je eigen privécode apart. Kies op een ander apparaat Verder spelen met beide codes. Ieder dorp heeft zijn eigen code. De browser onthoudt deze lokaal.

## Spelregels

De eerste beurt is direct beschikbaar. Elke drie uur komt er één bij, maximaal acht tegelijk. De wereld sluit na 25 dagen of zodra iemand 100 aanzien haalt. Bij de tijdslimiet wint de hoogste score, bij een gelijke stand de vroegste deelnemer. Verlopen beurten worden bij het volgende wereldverzoek chronologisch verwerkt. Er is geen achtergrondtaak nodig. Een laatkomer begint met maximaal acht beschikbare beurten.

Onderzoek, bouwen, verkopen, een aanbod plaatsen of aannemen, een bedevaart en innen kosten elk één beurt. De rentmeester krijgt 80% productie en beperkt zich tot basisvoedsel, hout, steen en de hoeve tot niveau twee. Hij spaart materiaal voor grote beslissingen. Geschenken verversen na acht tijdvakken vanaf de wereldstart. De drie hofacties en elke actieve beurt hebben elk één kans van 1 op 999.999. Automatische beurten, synchroniseren, navigatie en decoreren geven geen kans.

Een bevestigd Supabase-account is optioneel via Instellingen. Koppel het expliciet aan je dorp. Vondsten en voltooide hostwerelden geven elk één kroniekpunt per uniek exemplaar. Meld je voor het maken van een nieuwe wereld aan voor de ontgrendelde regels. Je privécode blijft nodig voor herstel. Een eigen SMTP-provider kan nodig zijn voor externe bevestigingsmails.

## Code en database

- supabase/functions/wessex/catalog.mjs bevat alle stabiele ids, grondstoffen, gebouwlagen, technologieën, zegels en wereldregels.
- economy.mjs berekent kosten, productie, bevolking, religie en aanzien. world.mjs voert opdrachten en de spelklok uit. De kern gebruikt geen browser of database.
- service.mjs beheert toegang en versiecontrole. index.ts controleert optionele Supabase Auth en verzorgt HTTP en RPC. verify_jwt staat uit voor gasten. De server vergelijkt de hash van wereldcode plus een willekeurige privécode van 192 bits. Browseropslag is apparaatgebonden. Gebruik een vertrouwd browserprofiel.
- De migratie 202612310002 maakt een apart schema met worlds, villages, offers, collection en chronicle. Een dorp bewaart één spelsnapshot zonder duplicatie in de wereld. Alleen de service-rol kan de RPC’s aanroepen. wx_save vergelijkt het revisienummer en schrijft beide handelshelften atomair. Een volgnummer per dorp voorkomt dubbele acties. De oorspronkelijke tabel blijft beschikbaar voor herstel van de oude versie.
- client/ bevat de bestaande kaart, schermen, sessie, gebeurtenissen en stijlen. build.cjs bundelt de gedeelde regels en graphics in het zelfstandig te openen docs/index.html. De PNG in docs/ gebruikt cellen van 64 pixels in een raster van 10 bij 10.

## Ontwerpkeuzes voor open waarden

Vier boeren en zestien graan vormen de basis. Elke vijf groeipunten trekt een bewoner in. De pastoor en heer arriveren bij de bouw van kapel en landhuis. Eén baksteen kost één klei en een halve hout, één brons kost één koper en een halve tin, één smeedijzer kost één erts. Fracties blijven bewaard. Een tekort remt dezelfde beurt. Wereldgebeurtenissen duren drie beurten en volgen de gezamenlijke beurtindex van de productie. De tijdperken beginnen op beurt 0, 48, 100 en 152.

## Ontwikkelen

Gebruik Node 24. Voer node build.cjs, node test.cjs en node simulate.cjs uit. De tests gebruiken een gesimuleerde opslaglaag. Pas bij een nieuw project de publieke URL en publiceerbare sleutel aan in client/graphics.js. Voer de migraties op volgorde uit. Publiceer de volledige functie inclusief de vier modules met Supabase en de gebouwde docs/ via GitHub Pages. Zet nooit een serversleutel in de client.

