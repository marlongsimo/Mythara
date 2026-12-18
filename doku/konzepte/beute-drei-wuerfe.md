# Konzept: höchstens drei Beute-Würfe je Gegner (Entwurf, nichts live)

Regel (Nutzer, 07.12.2026): Jede Beutetabelle hat höchstens drei Würfe: **primär, sekundär, tertiär**. Dieses Dokument zeigt, wie die 41 Gegner im Bestand, die noch mehr haben, umgestellt werden könnten (Sandfürst und Turmmeister sind schon umgebaut). Es ändert nichts am Spiel.

## Entscheidung (Nutzer, 07.12.2026) und Umsetzung
Umgesetzt nach dem Prinzip klassischer Online-Rollenspiele, gebaut in `config.ts` (`dreiWuerfe`) und `sim.ts`:
- **Primär = Immer:** Splitter und alles, was heute 100 % hat. Jeder Treffer wird für sich gewürfelt, mehrere sind möglich.
- **Sekundär = Haupttabelle:** ein gewichteter Treffer je Kill (Rohstoffe, Fänge, seltene Teile). „Nichts“ ist möglich.
- **Tertiär = seltenes Extra:** episch, legendär, mythisch, Unikate, Pets und Etappe-1-Stücke (mit Bedingung am Einzeltreffer).
- Passt die Haupttabelle nicht in 100 %, wird ihr größter Treffer für sich gewürfelt (zu „Immer“), die Chance bleibt. Das betrifft Hochlandwidder, Hochlandbär, Tundraelch und Frostwolf.
- Die Einzelchancen bleiben bei allen Gegnern wie vorher. Ein Test prüft: höchstens drei Würfe, kein Wurf über 100 %.
- Die Grenze „2 bis 4 seltene Teile“ im Beutetabellen-Test gilt nur für die Zeilen der Tabelle (BEUTE_TABELLE); Julian will 4 bis 5 seltene Teile bei den zwei neuen Bossen: noch nicht umgestellt (Test erlaubt 2–4).

## Das Schema (Ausgangsüberlegung)
- **Primär:** Splitter, immer (wie heute).
- **Sekundär:** alles Gewöhnliche in einem Wurf: Rohstoffe, Tränke, Garn und Leder, Fänge, Quest- und Etappe-1-Stücke ohne Rüstungswert.
- **Tertiär:** alles Seltene in einem Wurf: Waffen und Rüstung (selten, episch, legendär, mythisch), Amulette, Pets. Etappe-1-Stücke bekommen eine eigene Bedingung am Einzeltreffer (technisch schon gebaut), erscheinen also nur dort, wo Etappe 1 an ist.
- In einem Wurf fällt **höchstens ein** Treffer. Die Einzelchancen bleiben erhalten, solange ihre Summe 100 % nicht übersteigt.

## Das Problem
Ein Wurf kann nur dann alle Einzelchancen behalten, wenn die Summe höchstens 100 % ist. Bei vielen Gegnern liegen im Sekundär-Wurf mehrere Rohstoffe mit hohen Chancen (zum Beispiel Wildbret 100 % und Leder 100 %). Diese Zeilen sind in der Tabelle unten markiert. Drei Auswege:
1. **Bündel** (Empfehlung): Ein Treffer gibt mehrere Dinge zugleich (zum Beispiel Wildbret und Leder). Das braucht eine kleine Änderung in `sim.ts`, die Mengen und Chancen bleiben wie heute.
2. **Streichen:** je Gegner nur ein bis zwei Rohstoffe, die Chancen werden auf höchstens 100 % verteilt. Das verschiebt Berufsdrops und braucht deine Zustimmung je Gegner.
3. **Verteilen:** Der überzählige Rohstoff geht in den primären Wurf neben den Splittern. Dazu müsste der Primärwurf mehr als Splitter enthalten.

## Zur Grenze „2 bis 4 seltene Teile“
Sie steht nur im Test `test/beutetabellen.test.mjs` (Zeile 29). Der Test kam mit #226 am 01.12. und ist als Plausibilitätsprüfung gedacht: Jeder Gegner soll mehrere, aber nicht beliebig viele Teile pro Seltenheit haben, damit die Gesamtchance sich sinnvoll teilt. Als Spielregel steht sie nicht in KANON. Wenn du 5 oder mehr willst, ändert man die Zahl im Test. **Empfehlung:** auf 2 bis 5 erhöhen und im Konzept beutetabellen.md nachtragen.

## Tabelle je Gegner (Bestand, Etappe-1-Welt)
Spalten: Gegner, Würfe heute, was in den Sekundär-Wurf käme (Summe der Chancen), was in den Tertiär-Wurf käme (Summe), Bewertung.

| Gegner | heute | Sekundär | Tertiär | Bewertung |
|---|---|---|---|---|
| oberster_rabenpriester (Boss) | 8 | rabenfedern + barren_sterneisen/erz_splittereisen/stamm_moorweide/stamm_kernbaum/seelenlicht/heiltrank + rabenfokus + splitterkern/rabenschwinge/pet_rabenkueken (193 %) | sternenszepter/magierrobe/magierkapuze/magierrock + sternenszepter/magierrobe/magierrock/magierkapuze + federamulett [etappe1] (9 %) | **Summe über 100 %** |
| tjark (Boss) | 7 | wachtstein (60 %) | eidzweihaender/eidschwert/eisenwachthelm/eisenbeinschienen + eidzweihaender/eidschwert/eisenwachthelm + amulett_berserker [etappe1] + eisenwacht_schildbogen [etappe1] + soeldnerring [etappe1] (14 %) | passt |
| sandmutter (Boss) | 7 | chitin + erz_ureisen + stamm_weltenbaum + glutsteinschild (137 %) | sterndorn/sternbrecher/eiddolch + sterndorn/sternbrecher/eidzweihaender/eiddolch (13 %) | **Summe über 100 %** |
| federmutter (Boss) | 5 | rabenfedern + seelenlicht (130 %) | mondkurzbogen/mondlangbogen/jaegerkapuze/jaegerwams + mondlangbogen/mondkurzbogen/jaegerkapuze (6 %) | **Summe über 100 %** |
| grauer_hauptmann (Boss) | 5 | wachtstein + seelenlicht (140 %) | eidschwert/eisenwacht/eisenwachthelm/eisenbeinschienen + eidschwert/eisenwacht/eisenwachthelm/eisenbeinschienen (11 %) | **Summe über 100 %** |
| wrackkapitaen (Boss) | 5 | fisch_seeaal_roh + barren_eisen (80 %) | eidschwert/eiddolch/sternarmbrust/jaegerkapuze + eidschwert/sternarmbrust/eiddolch (11 %) | passt |
| grumhold (Boss) | 5 | erz_ureisen/erz_splittereisen (100 %) | eidzweihaender/sternbrecher/eisenwacht/eisenbeinschienen/eisenwachthelm + steinvogt_helm/steinvogt_platte/steinvogt_beinschienen + eidzweihaender/sternbrecher/eisenwacht/eisenbeinschienen (7 %) | passt |
| sturmschwinge (Boss) | 5 | federn (100 %) | mondlangbogen/mondkurzbogen/sternarmbrust/jaegerwams/jaegerhose + sturmfeder_haube/sturmfeder_wams/sturmfeder_hose + mondlangbogen/mondkurzbogen/sternarmbrust/jaegerwams (7 %) | passt |
| frostwitwe (Boss) | 5 | seelenlicht (80 %) | sternenszepter/magierrobe/magierrock/magierkapuze + frostschleier_kapuze/frostschleier_robe/frostschleier_rock + sternenszepter/magierrobe/magierrock/magierkapuze (7 %) | passt |
| rabenpriester_akoluth | 7 | splitter + rabenfedern/seelenlicht + federsiegel (173 %) | mondkurzbogen/mondlangbogen/magierkapuze + federsiegel [c2_federsiegel] + rabenanhaenger [etappe1] + mondsichel [etappe1] (102 %) | **Summe über 100 %** |
| rabenpriester_akoluth_speer | 7 | splitter + rabenfedern/seelenlicht + federsiegel (173 %) | sterndorn/magierrobe/magierrock + federsiegel [c2_federsiegel] + rabenanhaenger [etappe1] + mondsichel [etappe1] (102 %) | **Summe über 100 %** |
| kerkermeister | 6 | rabenfedern/seelenlicht + federsiegel (100 %) | sterndorn/eisenbeinschienen/eisenwachthelm + kerkerschluessel [c3_kerkerschluessel] + sterndorn/magierrobe/magierrock (102 %) | **Summe über 100 %** |
| bergtroll | 6 | erz_splittereisen/erz_ureisen (26 %) | sternbrecher/eidzweihaender/eisenbeinschienen/eisenwacht + trollzahn_amulett [etappe1] + sternbrecher/eidzweihaender/eisenbeinschienen + sternbrecher/eidzweihaender/eisenwacht (2 %) | passt |
| tundraelch | 6 | splitter + wildbret + leder_gehaertet (210 %) | jaegerwams/jaegerhose + jaegerhose/jaegerwams/mondlangbogen + jaegerwams/jaegerhose/jaegerkapuze (1 %) | **Summe über 100 %** |
| frostwolf | 6 | splitter + wolfsfleisch + wolfsfell + seelenlicht (205 %) | jaegerkapuze/jaegerhose + jaegerkapuze/jaegerwams (1 %) | **Summe über 100 %** |
| eisgolem | 6 | erz_ureisen + golemstein (60 %) | eisenwachthelm/eisenwacht/eisenbeinschienen/sternbrecher + eisenwachthelm/eisenwacht + eisenwachthelm/eisenbeinschienen/eisenwacht (2 %) | passt |
| bandit_spaeher | 5 | splitter + leder_rau/garn/apfel/kleiner_heiltrank (133 %) | jagdbogen + karrenbrief [b3_karrenbrief] + amulett_bernstein [etappe1] (102 %) | **Summe über 100 %** |
| rotmantel | 5 | barren_eisen/erz_schwarzeisen/leder_weich/heiltrank/garn/seelenlicht + eidschwert/eiddolch/eidzweihaender/sternbrecher/sterndorn/mondlangbogen + rotes_banner (100 %) | rabenbrief [b4_rabenbrief] (100 %) | passt |
| turmwaechter | 5 | wachtstein + erz_ureisen (36 %) | sternarmbrust/eisenwacht/sternenszepter + sternarmbrust/eisenwacht/eisenwachthelm (2 %) | passt |
| deserteur_schwert | 5 | splitter + barren_eisen + heiltrank (113 %) | eidschwert/eidzweihaender/eisenbeinschienen + amulett_der_wacht [etappe1] (1 %) | **Summe über 100 %** |
| deserteur_armbrust | 5 | splitter + barren_eisen + heiltrank (113 %) | sternarmbrust/jaegerhose + amulett_der_wacht [etappe1] (1 %) | **Summe über 100 %** |
| grabwaechter | 5 | wachtstein + erz_schwarzeisen (35 %) | eisenwachthelm/eisenbeinschienen/sternbrecher + eisenwachthelm/eisenbeinschienen/sternbrecher (1 %) | passt |
| glutskorpion | 5 | splitter + giftdruese + salz (145 %) | eiddolch/sterndorn/jaegerhose + eiddolch/sterndorn (1 %) | **Summe über 100 %** |
| karawanenraeuber_saebel | 5 | splitter + barren_splittereisen + fisch_glutwels_roh (112 %) | eidschwert/eiddolch/jaegerwams + eidschwert/eiddolch/jaegerhose (1 %) | **Summe über 100 %** |
| karawanenraeuber_bogen | 5 | splitter + barren_splittereisen + fisch_glutwels_roh (112 %) | mondkurzbogen/sternarmbrust/jaegerwams/jaegerhose + mondkurzbogen/mondlangbogen/jaegerwams (1 %) | **Summe über 100 %** |
| glutgeist | 5 | seelenlicht + erz_ureisen (46 %) | sternenszepter/magierrobe/magierrock + sternenszepter/magierrock/magierkapuze (1 %) | passt |
| strandraeuber_saebel | 5 | splitter + stamm_eibe + erz_kupfer/erz_eisen (115 %) | eidschwert/eiddolch + hafenanhaenger [etappe1] (1 %) | **Summe über 100 %** |
| strandraeuber_armbrust | 5 | splitter + stamm_eibe + erz_kupfer/erz_eisen (115 %) | sternarmbrust/jaegerkapuze + hafenanhaenger [etappe1] (1 %) | **Summe über 100 %** |
| ockerhyaene | 5 | splitter + wildbret + leder_gehaertet (145 %) | jaegerhose/jaegerwams + jaegerhose/jaegerkapuze (1 %) | **Summe über 100 %** |
| hochlandwidder | 5 | splitter + wildbret + garn (195 %) | jaegerwams/jaegerkapuze/eisenwachthelm + jaegerwams/jaegerhose (1 %) | **Summe über 100 %** |
| hochlandbaer | 5 | splitter + wildbret + leder_gehaertet (195 %) | jaegerwams/jaegerhose/eidzweihaender + jaegerwams/jaegerhose/eidzweihaender (1 %) | **Summe über 100 %** |
| drakling | 5 | erz_ureisen + seelenlicht (42 %) | eisenwacht/eidschwert/mondkurzbogen/eisenbeinschienen + eisenwacht/eidschwert (2 %) | passt |
| bandit_schlaeger | 4 | splitter + erz_eisen/heiltrank (110 %) | eidschwert/eiddolch/eidzweihaender/sternbrecher + schluesselbund [b4_schluessel] (101 %) | **Summe über 100 %** |
| schlickkrebs | 4 | splitter + krebsschere + erz_splittereisen (138 %) | eisenwacht/eisenbeinschienen/eiddolch (1 %) | **Summe über 100 %** |
| splitterreiher | 4 | splitter + federn + seelenlicht (150 %) | mondlangbogen/jaegerkapuze/magierkapuze (1 %) | **Summe über 100 %** |
| gruenlicht | 4 | seelenlicht + splitterkern_gruen + gruenlicht_kern (86 %) |  (0 %) | passt |
| riesenkrabbe | 4 | splitter + krebsschere + fisch_hering_roh (145 %) | eisenwacht/eisenbeinschienen/eisenwachthelm (0 %) | **Summe über 100 %** |
| graupelz | 4 | wolfsfleisch + wolfsfell (200 %) | jaegerwams/jaegerhose/jaegerkapuze/mondkurzbogen (5 %) | **Summe über 100 %** |
| steppenwolf | 4 | splitter + wolfsfleisch + wolfsfell (175 %) | jaegerhose/jaegerkapuze (0 %) | **Summe über 100 %** |
| klippenadler | 4 | splitter + federn (145 %) | mondlangbogen/mondkurzbogen + mondlangbogen/jaegerkapuze (1 %) | **Summe über 100 %** |


## Vorgehen nach deiner Freigabe
1. Auswahl: Bündel (Empfehlung), Streichen oder Verteilen für die markierten Gegner.
2. Umbau je Gegner in `config.ts`, mit Test „höchstens drei Würfe“ für alle Gegner.
3. Admin-Welt, Gegenprobe in einer normalen Welt, erst auf dein Wort live.
