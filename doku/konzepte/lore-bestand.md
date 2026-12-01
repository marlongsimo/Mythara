# Riftmere – Bestandsaufnahme der Lore im Spiel

Stand: `origin/feature/realtime-engine` @ `614355870e` (gelesen 01.12.2026). Nichts geändert.
Grundlage sind nur Texte, die Spieler sehen oder die Spielinhalte festlegen: Quest-Daten (`realtime/shared/quest*.ts`, 64 Quests in `quests.ts`), Gegner (`config.ts`, `bosse.ts`), Gegenstände (`gegenstaende.ts`), Läden (`laeden.ts`), Häfen (`haefen.json`), Berufe (`berufe.ts`, `splitterbinden.ts`), Lesestellen der Welt (`realtime/welt/regionen/*/spiel.json`, 1.027 Texte, davon ~380 verschieden), Ortsnamen (`realtime/welt/ortsnamen.json`, `kleinorte_orte.json`), Gegnerplätze (`weltzonen.ts`, `realtime/welt/gegnerplaetze.json`), Startseite/Willkommen/Newsfeed (`realtime/client/startseite.html`, `willkommen.html`, `neuigkeiten.json`).
Geplantes nur aus `doku/KANON.md`, `doku/STAND.md`, `doku/konzepte/*.md` und dem Newsfeed-Fahrplan.
Bewusst ignoriert: alte Konzepte, die nicht im Spiel stecken (`doku/konzepte/rissgaenger*.md`, `rissgefecht.md`, `wettlauf-zum-siegel.md`, `neue-helden-und-kampagnen.md`, `thessa-runenklinge.md`, `ki-3d-asset-pipeline.md`, die Quest-PDFs `doku/quests/*.pdf`).

Abkürzungen: `Q:` = Quest-Datei in `realtime/shared/`, `L:` = Lesestelle (Region in `realtime/welt/regionen/<region>/spiel.json`), `G:` = `realtime/shared/gegenstaende.ts`, `M:` = `realtime/shared/config.ts` (MONSTER), `St` = berechnete Gegnerstufe (`stufeVon`).

---

## 1. Welt und Kosmologie (wie sie aus den Spieltexten hervorgeht)

### 1.1 Name der Welt
| Begriff | Wie er im Spiel vorkommt | Beleg |
|---|---|---|
| **Splitterlande** | In-World-Name des Landes. Jori: „Hier kommen alle an, die neu in die Splitterlande wollen.“ Ankerholm-Abschluss: „…um die Splitterlande zu erkunden.“ Startseite: „…die Splitterlande, eine Welt, die der Himmelsriss in Scherben gelegt hat.“ | Q: `quest01.ts`, `quest_ankerholm.ts`; `client/startseite.html` |
| **Festland** | Geografischer Begriff ab Ankerholm („Wir bringen dich zum Festland, in die Waldmark“), Quest-Ort „Quer über das Festland“. | Q: `quest_ankerholm.ts`, `quest_karte.ts` |
| **Mythara** | Im Spiel genau einmal als Lore: „Ein Name für das Land, bevor es zerbrach.“ / „…Mythara vor dem Magierkrieg“. Daneben aber als **Spielname** in der Oberfläche (Willkommensseite „MYTHARA — SPLITTERLANDE —“, „Zur Startseite von Mythara“, „Mythara spielt sich im Querformat.“). | Q: `quest_f3.ts`; `client/willkommen.html`, `client/index.html`, `client/src/quer.ts` |
| **Riftmere** | Nur Produktname (Titel, Startseite, Weltwahl „Riftmere 1“). **Kommt in keinem In-World-Text vor** (0 Treffer in Quests, Lesestellen, Gegenständen). | `client/startseite.html`, `willkommen.html` |

### 1.2 Der Himmelsriss und die Splitter
- **Herkunft:** „Niemand weiß genau, woher sie kommen. Sie fielen in der Nacht, als der Himmel riss – Scherben von etwas sehr Großem. Manche so klein wie ein Fingernagel, manche größer als ein Haus.“ (Förster Hartwig, Q: `quest03.ts`, Konstante `SPLITTER`)
- **Wirkung:** „Wo sie in der Erde liegen, verändert sich, was dort lebt. Es wird stärker. Größer, zäher, hungriger.“ – „Aber nicht besser. Nie besser.“ (ebd.) Hartwig warnt den Spieler: „Ihr Wanderer sammelt sie, ich weiß. Manche sagen, sie machen auch euch stärker. Überleg dir gut, was du in dich hineinlässt.“ (ebd.)
- **Was die Splitter nicht berührt haben:** „Nur zwei Dinge hier haben die Splitter nie angenommen: den Baum des Waldgottes und den Waldstein.“ (Q: `quest03.ts`); Waldsteinbarren „nimmt keine Splitter an“ (G).
- **Splitter als Geld:** „Ein schimmernder Splitter der zerbrochenen Lande. In der Waldmark nimmt man ihn als Zahlungsmittel.“ (G: `splitter`). `WAEHRUNG = "splitter"` (`laeden.ts`). Jeder Stamm/jedes Erz/jeder Fisch/jedes Kraut bringt „mit 25 % Wahrscheinlichkeit 5–15 Splitter“ (`berufe.ts`).
- **Splitter als Kraftquelle:** „Splitter tragen Kraft. Am Bindestein legst du sie in den Wegstein…“ (`berufe.ts`, Splitterbinden). Waffen laden: „Eine gute Klinge kann Splitter tragen wie der Wegstein.“ (Agnes, Q: `quest_b1.ts`).
- **Splitter und Menschen (Seelen-Andeutung):** Rabengrund: „Dort füttert einer ein Becken mit Splittern – und mit dem, was er den Leuten abnimmt.“ (Hedda, Q: `quest_c3.ts`). Liske: „Er hat gesagt, wir sind keine Menschen mehr, nur Splitter mit Beinen. Er hat gelogen, oder?“ (ebd.). Logbuch der „Morgenstern“: „Sie sagen, die Federn machen stark. Sie machen nur kalt.“ (Q: `quest_g3.ts`). – Ausdrücklich „Splitter = Seelen“ (KANON) steht **nirgends** im Spiel.
- **Splitterkern / Risse:** Hedda: „Ein Splitterkern. Daraus wachsen die Risse, Kind. Wo einer liegt, öffnet sich die Welt.“ (Q: `quest_h4.ts`). Hedda zum Erzberg: „Da unten schläft etwas, das Splitterlicht trinkt… Grabt nicht tiefer.“ / „Wenn unter dem Erzberg ein Riss aufgeht, dann weißt du, warum.“ (Q: `quest_h3.ts`/`quest_h4.ts`). Grumhold „hat auf ihm gelegen, Jahrhundert für Jahrhundert, damit er nicht wächst“ (Q: `quest_h4.ts`).
- **Splitterlicht:** grünes, „hineingesickertes“ Licht im Gestein („Nicht im Stein gewachsen – hineingesickert. Von unten.“, Q: `quest_h3.ts`); zugleich Name des höchsten Seelenlichts (Stufe 65, Farbe rosa `0xff9cf0`, `splitterbinden.ts`).
- **Mehrere Risse:** Hasim: „Es geht um einen Riss – vor dem Riss.“ (Q: `quest_f3.ts`). Weltenbaumstamm: „gewachsen an den Rissen“; Splittereisenerz: „Erz von den Rissen“ (G).
- **Was ist zerbrochen?** Unbestimmt: „Scherben von etwas sehr Großem“ (Q: `quest03.ts`), „Ein Name für das Land, bevor es zerbrach“ (Q: `quest_f3.ts`), „Sterneisen… als wäre ein Stück Nachthimmel darin gefangen“ (G).

### 1.3 Zeitlinie (soweit im Spiel ablesbar)
1. **Uralt / „älter als jede Karte“:** Steinkreise, Hünengräber, „Alte Steine, aufgerichtet von Leuten, die keiner mehr kennt“ (61× L), Ureisen („niemand weiß, wer sie geschmiedet hat“, G), die drei Hüter („älter als die Stadt“, Q: `quest_h4.ts`).
2. **Mythara und der Magierkrieg:** Inschrift im versandeten Tempel, „wartet seit tausend Jahren“; Reliefs „von Magiern, die einander bekämpfen“ (L: `tempel`); Hasim: „Mythara vor dem Magierkrieg“ (Q: `quest_f3.ts`). Unter der Inschrift: „ein Turm über drei Wellen. Die Wacht war schon einmal hier.“ (ebd.)
3. **Die Wacht** (Zeichen: Turm über drei Wellen) hält das Land: Graufurt „Sitz der Wacht“, Grauwacht, Passwacht, Wacht am Weißen Ende, Leuchtfeuer der Wacht auf Ankerholm, Grenzposten, Wachtürme (L).
4. **Der Himmelsriss** – in Lebenszeit heutiger Figuren: Glocke von Grauwacht „gesprungen. In der Nacht, als der Himmel riss.“ (Q: `quest_e2.ts`); Ysolde: „Wir haben das Feuer entzündet, als der Himmel riss.“ (Q: `quest_d2.ts`); der Bote „ging mit der Karte nach Grauwacht, als der Himmel riss“ (Q: `quest_karte.ts`); Hartwig erinnert sich an den Wald „bevor die Splitter gefallen sind“ (Q: `quest03.ts`).
5. **Zerfall der Wacht:** Deserteure „sind fortgelaufen, als die Glocke sprang und keiner mehr Befehle gab“ (Q: `quest_e3.ts`); Ysolde: „Die Wacht gibt es nicht mehr.“ (Q: `quest_d2.ts`); der Graue Hauptmann hält die Weiten „mit den Toten“ (Q: `quest_e4.ts`).
6. **Heute:** Banditen (Rotmantel, „früher Söldner der Wacht“, M), Rabenorden auf Aschenwerth, Wiedergänger, gesperrte Wege. Die Spielerfigur ist „Wanderer“ / Gestrandeter.

### 1.4 Glaube, Heiliges, Naturmächte
| Element | Beleg | Bemerkung |
|---|---|---|
| **Waldgott** | „Meine Großmutter sagte, der Waldgott habe den Baum als Merkzeichen gesetzt – damit der Wald nicht vergisst, wie er einmal war.“ (Q: `quest03.ts`) | einziger benannter Gott |
| **„Gott“ (Einzahl), Kapelle, Abtei, Äbtissin, Nonnen, Bruder** | Bruder Anselm: „Gott sei es gedankt.“ (Q: `quest_a2.ts`); Abtei Grauwacht mit Äbtissin Gunhild, Schwestern beten „für die Wacht“ (Q: `quest_e_neben.ts`) | kirchlich-christlich codiert |
| **Tempel der Gezeiten** (Kielmund) | „Drinnen hängen Netze voller Muscheln – Dank für jede Heimkehr.“ (L); Schwester Maren: „Mögen die Wellen dich immer heimtragen.“ (Q: `quest_kielmund.ts`) | Meeres-Kult |
| **Die Linde von Weidenhain / Bindestein** | Agnes: „Die Linde vergisst keinen, der ihr etwas gegeben hat.“ (Q: `quest_b1.ts`); 250 Splitter „in die Wurzeln der Linde“; Moorwasser muss am Bindestein „geweiht“ werden (Q: `quest_c3.ts`); Lindenstab: „Was nicht mehr leben sollte, weicht vor ihm“ (G) | heiliger Baum, Weihe-Ort |
| **Weltenbaum** | Mythischer Holz-Rohstoff „eines jungen Weltenbaums, gewachsen an den Rissen“ (G); in den Glutsanden: „Eine Oase… ein Baum, so alt, dass seine Rinde wie Stein aussieht – ein Weltenbaum.“ (L: `fl_216_211`) | Gattungsbegriff, kein „der“ Weltenbaum |
| **Opferorte** | „Die Sieben Linden… um einen Opferstein“ (L: `fl_186_198`); „Der Uralte Feigenbaum… die Wurzeln voller Opfergaben“ (L); Schreine mit Blumen und „einen Splitter hineingelegt“ (L) | Volksfrömmigkeit |
| **Beten** | Kapelle Waldmark und Wegkapelle Kreuzstein heilen: „Du kniest vor dem Altar. Die Stille füllt dich – deine Wunden schließen sich.“ (`heilstellen.ts`) | keine Gebete als Kampf-Fähigkeit (KANON Boss-Regeln) |
| **Seelenlichter** | Mattes Licht, Wiesenlicht, Irrlicht, Grablicht, Nebellicht, Splitterlicht (`splitterbinden.ts`); „Ein eingefangenes Licht, warm in der Hand.“ (G); Grablichter: „die, die keine Ruhe finden“ (Q: `quest_e_neben.ts`) | werden als **Treibstoff** für Teleport verbraucht |
| **Stein der Wacht / Rotes Mal** | „Wer hier fällt, erwacht in der Waldmark – und behält alles…“ vs. „Rotes Mal. Jemand hat das Zeichen der Wacht durchgestrichen… Wer hier fällt, lässt alles zurück“ (L: `aschenwerth`, `hochlande_bergwerk` u. a.) | Todesregel als Lore verpackt |

### 1.5 Wichtige Symbole
- **Turm über drei Wellen** = Wappen der Wacht/Grauwacht (Q: `quest_a2.ts`, `quest_d2.ts`, L Graufurt/Grauwacht).
- **Rabe über einem Kreis aus Steinen** = Zeichen des Rabenordens („Meine Großmutter hat es in den Türbalken geschnitzt, gegen das Böse.“, Q: `quest_c1.ts`).
- **Zerbrochener Kreis** über dem Tor des Heiligtums von Aschenwerth (L: `aschenwerth`).
- **Zwei gekreuzte Hämmer unter einem Berg** = Zeichen der Hochlande/Bergvögte (L: `fl_216_183`).
- **Spiralsteine** (Rabenmoor, Aschenwerth), **Auge** (Tor der Sandmutter, „bis jemand das Auge öffnet“, M `sandmutter`).

---

## 2. Regionen und Orte

Ortsdatenbank: `realtime/welt/ortsnamen.json` (14 Gebiete mit Untertitel, 687 Ortsnamen: 447 „Ort“, 87 Ruinen, 60 Gehöfte, 60 Lager, 13 Dörfer, 6 Städte) und `kleinorte_orte.json` (616 Kleinorte mit „land“: Hochlande 125, Ockerlande 124+29, Glutsande 109, Fahle Weiten 106, Grenzland 61, Süden/Westen 43, Küste 19). Gegnerstufen aus `weltzonen.ts`-Lagern, berechnet mit `stufeVon`.

| Region | Orte (Auswahl) | Stimmung / Thema (Beleg) | Gegner (St) | Quests |
|---|---|---|---|---|
| **Ankerholm** (Insel, Einstieg) | Strand, Kiefernhain, Schmiede, Steg, altes Leuchtfeuer, Bucht | Schiffbruch der „Seeschwalbe“; „Ein altes Leuchtfeuer der Wacht. Seit Jahren hält Hauke Morn es allein am Brennen.“ | Übungspuppen, Plünderer 3, Schwarzer Ole 7 | Gestrandet auf Ankerholm |
| **Grenzland – Waldmark** (Stadt) | Marktplatz, Rathaus/Ratssaal/Archiv, Schmiede, Kapelle, Kräuterhaus, Taverne, Trankladen „Schluck auf!“, Nias Salon, Südtor, Kräutergarten der Zunft | „Die Zuflucht der Wanderer“; Respawn-Ort; Rathaus mit „Liste der Wanderer“ | Zielscheiben, Bandit 2, Mooshocker 10 | Q1, Sehnen für den Wachturm, Taverne, Miras Rezeptbuch, Eibenbogen, Stab der Linde (Ziel) |
| **Osthof** | Windmühle, Bauernhaus, Werkbank, Felder | „Felder und Windmühle östlich der Waldmark“ | Kuh 3, Bandit 2, Mooshocker 10 | Der stille Rain, Die Mühle steht still |
| **Kreuzwald** | Straßensperre, Lichtung (Banditenlager), Kreuzweg | „Steinwege nach Westen und Osten“ | Bandit 2 (×46), Mooshocker 10 | Q1 (Sperre, Lager) |
| **Nordwald** | Waldweg (Förster), Hain mit Baum des Waldgottes, Köhlerlichtung, verfallene Feste, Friedhof, Obelisk, Gruft | „Wer sie erbaut hat, weiß in der Waldmark niemand mehr – nur, dass hier einst eine Belagerung endete.“ | Fuchs 18, Waldgolem 24, Wildschwein 25, Späher 17 | Säbel des Waldgottes, Wappen mit dem Turm |
| **Weidenhain** (Dorf) | Linde im Steinring + Bindestein, Mühlgraben, Wassermühle/Wehr, Kornspeicher, Erntefeuer, Tebbes Schuppen | „Das Dorf am Mühlgraben“; ländlich-friedlich | Feldhase 4, Mooshocker 10 | Der Wegstein, Schilf und Schnur, Wasser auf die Mühle, Stab der Linde, Abgaben Q1/Fallobst |
| **Obstwiesen** | Apfelgärten, Quelle | „Apfelgärten östlich von Weidenhain“ | Bandit 2, Krähen 5, Mooshocker 10 | Fallobst |
| **Westmark** (+ Unterschlupf) | verlassene Hütte, Galgenhügel, Sterneisen-Senke, Unterschlupf (Wachstube, Beutelager, Halle, Kammer des Anführers) | „Wiesen und karges Moor am Westweg“; Banditen-Hauptquartier | Späher 17, Schilfkröte 22, Wildschwein 25; Unterschlupf bis Schläger 28; Rotmantel 64 | Fallobst, Das rote Banner |
| **Riedwiesen** | Kernbaum-Hain | „Wiesen am Westrand, im Süden beginnt das Moor“ | Späher 17, Schläger/Wegelagerer 28 | – (Seelenlichter) |
| **Rabenmoor** (Dorf) | Langhaus des Schulzen, Bohlenweg, Joosts Steg, Heddas Hütte, Spiralsteinkreis, alte Brücke | „Das Dorf im Schwarzmoor“; „Die Insel nimmt sich, wen sie will.“ | Irrlicht, Moorleiche, Kröten, Späher 17 | Schwarze Federn, Gesang der Spiralsteine, Oberster Rabenpriester (Abgabe) |
| **Aschenwerth** (+ Nest, Rabengrund, Thronsaal) | Brückenkopf, Heiligtum mit zerbrochenem Kreis, schwarzer Altar, zwei Steinkreise, Gruft | „Die Ruineninsel im Sumpf“; Rabenorden | Moorrabe 26, Novize 54, Akoluth 69/79; Kerkermeister 92; Federmutter 98; Oberster 151 | C1–C3 |
| **Nordsaum** | Uferweg, Dornenwall, eingestürzter Wachturm | „Grenzwald im Norden“ | Späher 17 (×31), Fuchs, Golem | Der Weg nach Grauwacht |
| **Osthang** | Rastplatz am Steinweg | „Hügelland am Steinweg nach Graufurt“ | Wegelagerer 28, Armbrustschütze 23 | – |
| **Graufurt** (Stadt) | Bergfried („Sitz der Wacht“), Wachtkapelle, Fährhaus, Taverne „Zur Furt“, Furtklamm (Splitterfelsen) | „Die Stadt am grauen Fluss“ | Golem 24, Schläger 28, Steinschlucker 39 | Fährkette, Wels im Trüben, Weg nach Grauwacht, Ende des Grases (Start) |
| **Ostufer** | Ostanleger, Turm mit grünem Licht (4 Ebenen) | „Jenseits des grauen Flusses – nur mit der Fähre“ | Steppenwolf 77 … Hochlandbär 102; Turmwächter 108, Grünlicht 76 | Das grüne Licht, Karte des Boten |
| **Süden / Südstraße** (Kartenkachel heißt teils „Glutsande“/„Smaragdküste“) | Heckenhof, Summweide, Schilfsee (Quelle der Kiel), Erlengrund (Sägemühle, Holzfällerhof der Zunft), Lehmfurt am Kiel, Wegkapelle am Kreuzstein, Rastplatz „Halber Weg“, Distelhof, Fährtenlager, Gläsernes Feld, Haferstedt (Kochhof der Zunft), Netzbucht, Lämmerhang | bäuerlich; „Südstraße nach Kielmund. Ab hier ohne Geleit – Gefahrenstufe 20.“ | Feldhase 4 … Steinschlucker 39, Graupelz 61 | S-Block (9 Quests), Südstraße, Briefe nach Süden |
| **Smaragdküste** | **Kielmund** (Kai, Mole mit Leuchtfeuer, Werft, Haus der Küstenhäuser, Fischmarkt, Tempel der Gezeiten, Taverne „Zum Ankerkraut“, vier Viertel), Leuchtturm auf der Klippe, Wrack „Morgenstern“, Klippenhöhlen, Möwenbucht, Kräuterhof, Mangroven, Strandgutlager, Seufzerfels, Steinerne Wächter | Hafen, Salz, Schmuggel; „Kielmund, wo die Kiel ins Meer fällt.“ | Strandkrabbe 31, Seevogel 32, Strandräuber 44/45, Riesenkrabbe 53, Mangrovenlurch 58; Wrackkapitän 103 | G1–G4, Kräuterhof, Kielmund-Stadtquests (4) |
| **Fahle Weiten** | **Grauwacht** (Burg, Abtei mit Glockenturm, Unterstadt, Kaserne, Handwerkergasse, Kai am Grauen Sund, Brücke zur Furt), Heidrast, Hügelgräber/Menhirkreis, Grenzposten, Hügelgrund, Reifbach, Kohlstatt, Brechstein, Wollhag, Weiherhof, **Pechtann** (Westwald), Windharfe, Krähenbaum, Hünengrab, Kernbaum-Tal, Versunkener Hof | Heide, Wind, Tote: „die Leute hier grüßen die Toten, bevor sie die Lebenden grüßen“ (Hügelgrund) | Heidewolf 45, Rudelführer 66, Deserteure 72/76, Wiedergänger 73, Grabwächter 92; Tjark 119; Grauer Hauptmann 135 | E1–E4, Mettes Schafe, Ruhelose Gräber, Pechtann (2) |
| **Glutsande** | **Glutbrunn** (am Strom, Badehaus, Karawanenrast), Salzpfanne/Siederei, Tafelberge mit versandetem Tempel, Sandquell, Brunnenkreis, Nordstrand, Wegstein „Ende des Grases“, ausgetrockneter Kanal, Oase mit Weltenbaum, Durstbrunnen, Uralter Feigenbaum, Skelett im Sand, Versunkener Turm | Wüste, Karawanen, alte Schrift | Sandkriecher 77, Splitterreiher 80, Karawanenräuber 81/89, Glutgeist 83, Glutskorpion 85; Sandmutter 157 | F1–F4, Karte des Boten (Stück V) |
| **Ockerlande** | **Rotlehm** (Lehmfeste, Karawanenhof, „Zum Roten Krug“), Dornhag, Tafelrast + Roter Tisch, Ockerkanzel (Schlund), Akazienhain, **Rotbucht** (Hafen), Tonbrenn, Schneerast, Wacht am Weißen Ende, Karawanengrab, Roter Finger | roter Lehm, Hyänen, im Süden „wo das Land unter dem Schnee verschwindet“ | Steppenwolf 77 … Grabwächter 92, Frostwolf 111, Bergtroll 114 | I1–I3 (I4 Ockermutter = Entwurf) |
| **Hochlande** | **Steinhag** (Bergstadt am See, Vogtsburg, Bergmarkt, Zunftviertel, Taverne „Zum Grubenlicht“), Erzberg-Bergwerk (Urkammer, Trollhalle), Hohe Alm (Käserei, Käsekeller), Hochpass/Passwacht, Eishöhle, Grauhorn (Horst, Steinmänner), Spiegelsee (Einsiedelei), Adlerhorst, Schlafender Riese, Eisernes Kreuz, Nordklippen | alpin („Glück auf“, „Pfiat di“), Bergbau, Legenden der Hüter | Steppenwolf 77, Klippenadler 86, Widder 88, Bär 102, Bergtroll 114; Hüter 171–200 | H1–H4, Einsiedler, Steinhag-Stadtquests (3) |
| **Frostkrone** (gesperrt) | hinter der Passwacht; Schneesturm-Sperre | „Wer jetzt hinaufgeht, den holt die Frostkrone.“ | Frostwolf 111, Drakling 111, Tundraelch 112, Eisgolem 131 | – |
| **Drachenarm** (gesperrt) | Bergsturz am Hals | „dahinter geht es nicht weiter“ | Klippenadler, Glutgeist, Drakling, Bergtroll | – |
| **Meere** | Splittermeer (NO), Endloses Meer | nur Kartennamen (`weltzonen.ts`, `region.json`) | Strandräuber, Krabben | – |

Orte ohne eigene Geschichte (nur Name + Satzbaustein): 68 Schreine („Jemand hat frische Blumen hingelegt.“), 61 „Alte Steine“, 60 verlassene Lager, 57 Ruinen („Niemand weiß mehr, wer hier gewohnt hat.“), 57 Weiler, 51 Wachtürme („Ein Wachturm am Rand der Wege. Von oben sieht man weit.“), 48 Fischerweiler, 26 Leuchtfeuer, 22 Höhlenspalten – zusammen über 450 Lesestellen mit Schablonentext (L, alle `fl_*`-Regionen).

---

## 3. Fraktionen, Völker, wichtige Figuren

### 3.1 Fraktionen / Gruppen im Spiel
| Gruppe | Rolle im Spiel | Beleg |
|---|---|---|
| **Die Wacht** | alte Schutzmacht; Rest in Graufurt (Hauptfrau Merit Stahl), Grauwacht (Burgvogt Wigand Fels, Abtei), Passwacht; Fähre „gehört der Wacht“ | Q: `quest_d1.ts`, `quest_e1–e4.ts`, `quest_h1.ts` |
| **Deserteure / „die Freien“** | abgefallene Wachtleute am Grenzposten, Anführer Tjark Sölde; „Die Freien vom Grenzposten kehren zur Wacht zurück.“ | Q: `quest_e3.ts`; G: `tjarks_eid` |
| **Rabenorden** („Rabenkult“) | Priester auf Aschenwerth: Novizen, Akoluthen, Kerkermeister, Federmutter Ravena, Oberster Rabenpriester; entführt Menschen, sammelt Splitter und Federn | M: `RABE_INFO = "Ein Diener des Rabenordens."`; Q: `quest_c1–c3.ts`; G: Lindenstab „+15 % gegen Untote und den Rabenkult“ |
| **Rotmantels Bande** | Banditen der Westmark mit rotem Banner; Brief mit Rabensiegel → Verbindung zum Orden | Q: `quest_b3.ts`, `quest_b4.ts`; L: `rotmantel_kammer` |
| **Küstenhäuser / Haus Kranich** | Kaufmannsfamilien, verwalten den Hafen von Kielmund; Rat von Kielmund | L: „Das Haus der Küstenhäuser – hier sitzen die Familien, die den Hafen verwalten.“; Q: `quest_g1.ts`, `quest_g3.ts`, `quest_kielmund.ts` |
| **Bergvögte / Zünfte** | Steinhag (Bergvögtin Hilde Erzgrund, Burgvogt Eberhard), Bergmannszunft, Zunftschmiede, Fischer-, Koch-, Holzfäller-Zunft, „Heilkundige“ | `laeden.ts`, `zunft.ts`, L Steinhag |
| **Karawanen** | Ruben Weit (Sandquell), Nadira Sandweg (Rotlehm), Brunnenwächter | Q: `quest_ockerlande.ts` |
| **Wanderer** | die Spieler („Glück auf, Wanderer“; „Liste der Wanderer“ im Rathaus) | Q: `quest_h1.ts`; L `waldmark` |
| **Plünderer / Seeräuber** | Ankerholm, Schwarzer Ole | M: `pluenderer` |

Nicht im Spiel, nur KANON-Vorschlag: „Grenzlandbund“, „Rabenorden“ als Fraktion, „die Freien“, „Küstenhäuser“, „Wanderer“ (KANON Zeile „Fraktionen … Vorschlag“). Vier davon tauchen im Spiel auf, **Grenzlandbund nirgends**.

### 3.2 Völker / Wesen
Menschen (alle NPCs). Trolle (Bergtroll, Grumhold), Golems (Wald-, Eis-), Wiedergänger/Untote, Geister (Glutgeist, Wrackkapitän, Ysolde als Erscheinung), Draklinge („Ein junger Drache, noch ohne Flügel“, M). Keine nicht-menschlichen Völker als Gesprächspartner.

### 3.3 Wichtige NPCs (Auswahl, mit Rolle)
| Figur | Rolle | Ort | Beleg |
|---|---|---|---|
| Jori | Kind, empfängt Neulinge | Waldmark | Q: `quest01.ts` |
| Hagan Voss | Bürgermeister, hütet Archiv | Waldmark | Q: `quest01.ts`, `quest_karte.ts` |
| Othmar Rehn | Bürgermeister, Fäden zu Rotmantel, Gunhild, Kielmund | Weidenhain | Q: `quest01.ts`, `quest_b3/b4`, `quest_e1`, `quest_g1`, S9 |
| Förster Hartwig | erklärt die Splitter; Waldgott | Nordwald | Q: `quest03.ts`, `quest_waffen.ts` |
| Gesa Brandt | Wachführerin; Rotmantels Erzfeindin („Gesas kleiner Hund“) | Waldmark-Südtor | Q: `quest_a1.ts`, `bosse.ts` |
| Bruder Anselm | Kapelle, Chronik der Feste | Waldmark | Q: `quest_a2.ts` |
| Agnes | Hüterin der Linde, Wegsteine | Weidenhain | Q: `quest_b1.ts`, `quest_waffen.ts` |
| Mira Kräuterlieb | Trankhändlerin; Brief des Einsiedlers | Waldmark | Q: `quest_mira.ts`, `quest_h_einsiedler.ts` |
| Mutter Hedda | Moorhexe/Weise, kennt Splitter und Rabengrund | Rabenmoor | Q: `quest_c2/c3`, `quest_h3/h4` |
| Bertold Krähe | Schulze | Rabenmoor | Q: `quest_c1.ts` |
| Liske | Jorins Schwester, Gefangene | Rabengrund → Rabenmoor | Q: `quest_c2/c3` |
| Kord Weller | Fährmann; 20 Jahre alter Brief an Selma | Graufurt | Q: `quest_d1.ts`, `quest_f1.ts` |
| Merit Stahl | Hauptfrau der Wacht | Graufurt | Q: `quest_d*`, `quest_e*` |
| Ysolde | Geist der Wächterin im Turm, wartet auf den Boten | Ostufer | Q: `quest_d2.ts`, `quest_karte.ts` |
| Äbtissin Gunhild | hält die Abtei | Grauwacht | Q: `quest_e1/e2` |
| Wigand Fels | Burgvogt | Grauwacht | Q: `quest_e3/e4`, `quest_h1` |
| Hasim Tal | Gelehrter, liest die alte Schrift | Tafelberge/Glutbrunn | Q: `quest_f3.ts`, `quest_ockerlande.ts` |
| Jasper Kranich | Kaufherr, Haus Kranich | Kielmund | Q: `quest_g1/g3` |
| Hilde Erzgrund | Bergvögtin | Steinhag | Q: `quest_h1/h4` |
| Der Einsiedler | schreibt die „Geschichte der Hochlande“ | Spiegelsee | Q: `quest_h_einsiedler.ts` |
| Telse Brack, Arvid Thorn, Merle Haff, Hauke Morn | Mannschaft der „Seeschwalbe“ / Leuchtfeuerwärter | Ankerholm | Q: `quest_ankerholm.ts` |
| Nia, „die Wandlerin“ | Salon (Aussehen) | Waldmark | `salon.ts`, L `waldmark` |

### 3.4 Bosse (Rolle und Motiv)
| Boss | St | Ort | Motiv / Lore im Spiel | Beleg |
|---|---|---|---|---|
| Der Schwarze Ole | 7 | Ankerholm | Anführer der Plünderer, „Die Splitter des Sturms locken Plünderer an.“ | M, Q `quest_ankerholm.ts` |
| Hauptmann Rotmantel | 64 | Unterschlupf | „Früher Söldner der Wacht“; Brief mit Rabensiegel, Rabe in der Wand hinter dem Banner | M, Q `quest_b4.ts` |
| Federmutter Ravena | 98 | Nest unter dem Steinkreis | „Die Federmutter des Ordens“ – kein eigenes Ziel | M |
| Der Oberste Rabenpriester | 151 | Thronsaal, Rabengrund | „wartet seit Jahren darauf, dass jemand kommt“; nährt ein Splitterbecken mit Splittern und Menschen | M, Q `quest_c3.ts` |
| Der Wrackkapitän | 103 | Kajüte (Klippenhöhlen) | „ehemaliger Seemann der Wacht“, fuhr Splitter für den Orden gegen Federn | M, Q `quest_g3.ts` |
| Tjark Sölde | 119 | Grenzposten | Deserteur, „Einst ein guter Wachtmann“, Vetter von Raban | M, Q `quest_e3.ts` |
| Der Graue Hauptmann | 135 | Gruft | „Er hat geschworen, die Weiten zu halten, bis die Wacht zurückkehrt.“ | M, Q `quest_e4.ts` |
| Die Sandmutter | 157 | Kammer unter dem Tempel | „Die Mutter aller Sandkriecher… bis jemand das Auge öffnet.“ | M |
| Grumhold | 200 | Trollhalle | uralter Bergtroll, liegt auf einem Splitterkern | M, Q `quest_h4.ts` |
| Die Sturmschwinge | 184 | Horst Grauhorn | „Ein Adler, so groß wie eine Hütte.“ | M |
| Die Frostwitwe | 171 | Eishöhle | „Sie war eine Wächterin… die letzte am Pass“ | M, Q `quest_h4.ts` |
| (Ockermutter) | – | Bau unter der Ockerkanzel | „Unter der Kanzel schläft die Mutter. Weckt sie nicht. Ihre Kinder sind viele.“ – nur Entwurf | Q `quest_ockerlande.ts`, `quest_entwuerfe.ts` |

---

## 4. Quests (64 in `quests.ts`, dazu 1 Entwurf)

Format: Titel (Datei) – Geber @ Ort – Kurzinhalt – **Lore-Faden**.

### 4.1 Einstieg
- **Gestrandet auf Ankerholm** (`quest_ankerholm.ts`, Einsteiger, zählt nicht) – Telse Brack – Schiffbruch, Grundberufe, drei Puppen, Plünderer, Schwarzer Ole, Waffenwahl, Ankunft in der Waldmark. **Fäden:** Leuchtfeuer der Wacht, „Splitter des Sturms“, Splitterlande.

### 4.2 Grenzland – Grundblock (Phase 1–2)
- **Die gesperrte Straße** (`quest01.ts`) – Jori/Hagan Voss → Othmar – Überfälle, Sperre im Kreuzwald, Banditenlager, Hinweispergament. **Faden:** „Unterschlupf unter einem Haus“ → Rotmantel/Rabenmoor.
- **Der stille Rain** (`quest02.ts`) – Brida Wegner → Odo Kern – Zaun, Weidenruten, Mooshocker. Kein Lore-Faden.
- **Der Säbel des Waldgottes** (`quest03.ts`) – Förster Hartwig – Baum des Waldgottes, Waldstein, Waldsäbel. **Faden:** Erklärung der Splitter, Waldgott.
- **Sehnen für den Wachturm** (A1, `quest_a1.ts`) – Gesa Brandt – Wachbögen. Kein Lore-Faden.
- **Das Wappen mit dem Turm** (A2, `quest_a2.ts`) – Bruder Anselm – Obelisk, Gruft, Wappenabrieb, Steintafel aus Waldgolems. **Faden:** Die Feste war Vorposten der Wacht; Turm über drei Wellen = Grauwacht.
- **Die Mühle steht still** (A3) – Till Mahler → Grete Korn – Achslager. Kein Lore-Faden.

### 4.3 Weidenhain & Westmark (Phase 3–4)
- **Der Wegstein** (B1) – Agnes – Quellstein, Lindenspan, geweihter Splitter. **Faden:** alte Wegsteine, Linde als heiliger Ort, Splitterbinden.
- **Schilf und Schnur** – Lambert Schilf – Angeln. Humor.
- **Die Taverne öffnet** – Hilde Krug – Kochen.
- **Wasser auf die Mühle** (B2) – Tebbe → Hanne Kalk – Wehr, Werkstatt.
- **Fallobst** (B3) – Gisbert Ast → Othmar – Späher, Karrenbrief „An R.“. **Faden:** Rotmantel lebt.
- **Das rote Banner** (B4) – Othmar – Unterschlupf, Boss Rotmantel. **Faden:** Brief mit Rabensiegel, „Die Insel wartet.“, „vom Obersten“ → Rabenmoor.
- **Miras Rezeptbuch** – Mira → Mutter Hedda. Verbindung Waldmark–Rabenmoor.

### 4.4 Raben-Trilogie (Phase 6)
- **Schwarze Federn** (C1) – Bertold Krähe – Brücke nach Aschenwerth (Gisbert, Harm, Köhler Ulf), Novizen, Ebbo befreit, Rabenkapuze. **Faden:** Orden der Rabenpriester, Zeichen Rabe über Steinkreis, Lichter auf der Insel.
- **Der Gesang der Spiralsteine** (C2) – Mutter Hedda – Lauschen mit Wachs, Federsiegel, Silbenrätsel („erst der Mond… zuletzt das Auge“), Boss Federmutter. **Faden:** Rabengrund, die Verschwundenen, Liske.
- **Der Oberste Rabenpriester** (C3) – Hedda → Bertold – Kerker, Moorwasser an der Linde geweiht, Splitterbecken trüben, Boss. **Faden:** Splitterbecken, „Splitter mit Beinen“, Bindestein am Becken.

### 4.5 Graufurt und Ostufer (Phase 7)
- **Die Fährkette** (D1) – Kord Weller – Splittereisen aus der Furtklamm, Kettenschloss, Meilerpech. **Faden:** „Die Fähre gehört der Wacht“; Wappen öffnet Merits Tür.
- **Das grüne Licht** (D2) – Kord → Merit – Turm, Turmwächter, Wächterbuch, Grünlicht, grüner Splitterkern, Ysolde. **Faden:** Ysolde wartete seit dem Himmelsriss auf Antwort aus Grauwacht.
- **Wels im Trüben** – Alma Furtner – Welspastete.

### 4.6 Fahle Weiten / Grauwacht (Phase 8)
- **Der Weg nach Grauwacht** (E1) – Merit → Gunhild – Dornenwall, Brief von Othmar, Heidrast, Rudelführer. **Faden:** „die Wacht ist nicht ganz tot“.
- **Die Glocke** (E2) – Gunhild – Glockenbronze, Kernbaum-Klöppel. **Faden:** Glocke sprang „in der Nacht, als der Himmel riss“; Glocke lässt Wiedergänger innehalten.
- **Fahnenflucht** (E3) – Wigand Fels – Deserteure, Tjark überreden oder besiegen. **Faden:** Zerfall der Wacht nach dem Glockensprung; Raban (Q1) ist Tjarks Vetter.
- **Das Grab des Grauen Hauptmanns** (E4) – Wigand – Grabwächter, Siegel, Boss, Klinge. **Faden:** „Wer weckt die Wacht?“; Kartenstück.
- **Mettes Schafe**, **Ruhelose Gräber** (`quest_e_neben.ts`) – Heidewölfe; Grablichter in drei Grabkammern. **Faden:** ruhelose Tote.

### 4.7 Glutsande (Phase 9)
- **Ende des Grases** (F1) – Kord → Selma Dornfeld – Weg durch den Pass, Karawanenräuber. **Faden:** 20 Jahre alter Liebesbrief.
- **Salz und Feuer** (F2) – Ruwen Kehl – Glutskorpione, Pfannenblech (Schwarzeisen aus Grauwacht).
- **Der versandete Tempel** (F3) – Hasim Tal – Glutgeister, Spiegelrätsel, Inschrift, Boss Sandmutter. **Faden:** Mythara, Magierkrieg, „ein Riss vor dem Riss“, Wacht-Zeichen im Tempel.
- **Der Strom trägt** (F4) – Nalia – Glutwels.
- **Die Karte des Boten** (Quer-Quest, `quest_karte.ts`) – Ysolde – fünf Kartenstücke (Waldmark-Archiv, Rabenmoor/Hedda, Graufurt/Merit, Grauwacht/Grab des Hauptmanns, Tempelkammer). **Faden:** Bote der Wacht, Wegsteine und „Orte, an denen wir die Siegel hielten“; Lohn Reisekarte.

### 4.8 Smaragdküste (Phase 10) und Kielmund
- **Die Südstraße** (G1) – Othmar → Jasper Kranich – Getreidewagen, Wegelagerer, Frachtbrief.
- **Das Leuchtfeuer** (G2) – Wiebke Strand – Lampenöl, Splitterglut, Linse. **Faden:** alter Wärter band einen Splitter ins Feuer.
- **Was das Wrack verschweigt** (G3) – Kranich – Wrack „Morgenstern“, Kiste mit Rabensiegel, Zeugen Bertold/Merit, Boss Wrackkapitän, Logbuch. **Faden:** Splitterhandel des Rabenordens, Bezahlung in Federn; Kapitän unterschrieb mit dem Zeichen der Wacht.
- **Netze für die Möwenbucht** (G4) – Bente Möller – Räuchern.
- **Der Kräuterhof** – Frieda Saat – Beete mit Pflanzen aus Waldmark/Rabenmoor.
- Kielmund-Stadtquests (`quest_kielmund.ts`): **Lichter im Nebel** (Ilka Brandt, Schmuggler am Wrack), **Kiel auf Stapel** (Okko Spant, Fischerboot, Holz aus Erlengrund), **Suppe für die Altstadt** (Schwester Maren, Speisung am Tempel), **Der Brief des Ratsherrn** (Edzard Wellmann, vier Viertel). **Faden:** Stadtleben, Küstenhaus-Siegel.

### 4.9 Süden (S-Block, `quest_s1–s9.ts`)
Saat und Krähen (Rike Heck), Der verschwundene Stock (Imme Sommer), Der alte Hecht (Ebba Ried), Klemmende Säge (Bodo Span), Die Furt (Kuno Lehm), Schafe zählen (Tamme), Licht am Kreuzstein (Pilgerin Odila; Seelenlichter, Agnes' Segen), Der Graupelz (Bodo/Hartwig), Briefe nach Süden (Othmar). **Fäden:** nur Alltag; einzige Glaubens-Spur: Wegkapelle wird Heilstelle.

### 4.10 Hochlande (Phase 11) und Steinhag
- **Über den Pass** (H1) – Wigand → Hilde Erzgrund – Furt, Bergtrolle, Passwacht, Alm. **Faden:** Erzwagen Steinhag–Grauwacht.
- **Käse für die Passwacht** (H2) – Sennerin Afra – Ziegen, Lab von Mette.
- **Tiefer als erlaubt** (H3) – Steiger Wendel – Grubenstempel, Verschüttete, grüne Erzprobe → Hedda. **Faden:** Splitterlicht im Berg, „etwas, das Splitterlicht trinkt“.
- **Die Hüter der Hochlande** (H4) – Hilde Erzgrund – Grumhold (Splitterkern), Sturmschwinge, Eisrunen, Frostwitwe. **Faden:** „Die Hüter sterben nicht. Sie schlafen nur.“; Frostwitwe = letzte Wächterin.
- **Der Einsiedler vom Spiegelsee** – Kräuter, drei Steinmänner (u. a. „Für die Wächterin vom Pass. Sie blieb, als wir gingen.“), Gruß an Mira.
- Steinhag-Stadtquests: **Der Dieb vom Bergmarkt** (Jakob Kiesel, Fenn → Merit), **Die Burgwache** (Ragnhild → Wigand), **Eintopf für die Kumpel** (Ruprecht Talg).

### 4.11 Ockerlande (Phase 12)
- **Die Karawanenstraße** (I1) – Ruben Weit → Nadira Sandweg – verschollene Karawane, Ockerhyänen.
- **Wasser für Dornhag** (I2) – Malika Dorn – versandeter Brunnen, Ayla Dünenruh.
- **Der Tafelberg** (I3) – Rahel Keil – Höhle im Roten Tisch, Inschrift (dieselbe Schrift wie im Tempel). **Faden:** „Unter der Kanzel schläft die Mutter.“
- *(Entwurf, nicht im Spiel)* **I4 Die Ockermutter** – wartet auf Gegner und Instanz (`quest_entwuerfe.ts`).

### 4.12 Waffen-Quests (Ausgabe 1b) und Pechtann
- **Hartwigs Eibenbogen** – Eibe, Rabenfedern von Hedda.
- **Der Stab der Linde** – Agnes – Irrlichter, Mira, Bindestein. **Faden:** Licht des Bindesteins gegen Untote.
- **Drei Wildschweine für die Jägerin**, **Die verlorenen Harzeimer** (Pechtann).

### 4.13 Durchgehende Lore-Fäden (Zusammenfassung)
1. **Wacht** (A2 → D1/D2 → E1–E4 → F3 → G3 → H1/H4 → Karte des Boten) – der stärkste Faden.
2. **Rabenorden** (B4 → C1–C3 → G3; Hedda als Klammer).
3. **Splitter/Risse/Splitterlicht** (Q3 → C3 → H3/H4; offenes Ende „Grabt nicht tiefer“).
4. **Alte Schrift / Mythara** (F3 → I3; Hasim als Klammer; I4 offen).
5. **Ysolde und der Bote** (D2 → Karte des Boten).
Offene Haken im Spiel: „Splitterinsel“ (nur im Code-Kommentar), Wacht-Siegelorte, was die Ockermutter ist, was im Erzberg trinkt.

---

## 5. Berufe/Skills und Gegenstands-Lore

### 5.1 Berufe (`berufe.ts`, KANON)
Holzfällerei, Bergbau, Schmieden, Handwerk, Splitterbinden, Fischen, Kochen, Kräuterkunde (+ Kampf: Geschick, Stärke, Fernkampf, Magie, Defense, Lebenspunkte).
- **Splitterbinden** ist der einzige „magische“ Beruf: Wegstein laden (2 Splitter oder 1 Splitter + 1 Seelenlicht), Seelenlichter fangen (Mattes Licht 1, Wiesenlicht 10, Irrlicht 20, Grablicht 35, Nebellicht 45, Splitterlicht 65), „Resonanz“, Federsiegel, Splitterglut, Wachtsiegel, grüne Ladung.
- **Materialleiter** (Holz / Erz / Leder / Tuch, Seltenheit):
  Eiche / Kupfer – Tanne / Eisen – Eibe / Schwarzeisen (selten) – Moorweide / Sterneisen, Moorleder, Mondtuch (episch) – Kernbaum / Splittereisen, Splitterleder, Splittertuch (legendär) – Weltenbaum / Ureisen, Urleder, Weltentuch (mythisch).
  Lore-Texte: Sterneisen „als wäre ein Stück Nachthimmel darin gefangen“, Splittereisenerz „Erz von den Rissen“, Ureisen „Uraltes Erz aus der Tiefe… fühlt sich lebendig an“, Kernbaumstamm „Uraltes Holz aus den Ruinen des Nordwalds“, Weltenbaumstamm „Holz eines jungen Weltenbaums, gewachsen an den Rissen“ (G).
- **Zunfthäuser** ab Stufe 60: Bergmannszunft und Zunftschmiede (Steinhag), Holzfällerhof (Erlengrund), Fischerzunft (Kielmund), Kräutergarten der Heilkundigen (Waldmark), Kochhof (Haferstedt) (`zunft.ts`). Zunftkräuter Mondsalbei, Glutwurz, Splitterlilie („leuchtet blau wie ein Splitter“).
- **Pets** (`pets.ts`, G): Nagbert (Holzfällen), Steinbert (Bergbau), Rabenküken (Splitterbinden/Oberster Rabenpriester).

### 5.2 Seltenheiten (G `SELTENHEITEN`)
Training · Einfach · Set · Selten · Episch · Legendär · Mythisch.

### 5.3 Quest- und Boss-Gegenstände mit Lore
| Gegenstand | Lore-Text (G) | Quelle |
|---|---|---|
| Gesegneter Waldsäbel | „aus Waldstein, der Griff aus dem Holz des Waldgottes… trifft, was die Splitter verändert haben, härter“ | Q3 |
| Wegstein | „Quellstein, gefasst in Lindenholz, ein geweihter Splitter in der Mitte“ | B1 |
| Rabenset (Kapuze, Panzer, Beinschützer) | Federn, Rabenwappen; Setbonus: Treffer heilen 15 % | C1–C3 |
| Rabenschwinge | „aus dem Hort des Obersten Rabenpriesters. Sie fängt Zauber, als wären sie Wind.“ | Boss |
| Rabenfokus | „Der Oberste Rabenpriester hat ihn nie aus der Hand gelegt.“ | Boss |
| Rotes Banner | „irgendwann hängt es in deinem Haus“ (Häuser gibt es nicht) | B4 |
| Klinge des Grauen Hauptmanns | „Grau wie Nebel – und doch scharf wie am ersten Tag.“ | E4 |
| Glutsteinschild | „in dem noch die Hitze des Tempels glimmt“ | Sandmutter |
| Reisekarte / Kartenstücke I–V | „mit dem Siegel der Wacht“ | Karte des Boten |
| Grüner Splitterkern | „als wartete er noch auf eine Antwort“ | D2 |
| Wachtstein / Wachtstahl / Wachtsiegel | „Ein Stück der Steinfiguren aus dem Turm, das Wappen der Wacht noch zu erkennen.“ | Turmwächter |
| Hartwigs Eibenbogen | „Wolf, Bär und Widder kennen sein Lied“ | Waffen-Quest |
| Lindenstab | „+15 % gegen Untote und den Rabenkult“ | Waffen-Quest |
| Tjarks Eid | „Die Freien vom Grenzposten kehren zur Wacht zurück.“ | E3 |
| **Löwenwacht** (Helm, Harnisch, Beinschutz; mythisch) | „Ein Helm mit Löwenkopf und Lorbeer… Teil der Löwenwacht – Grumhold trug sie, ehe der Berg ihn verschluckte.“ | Grumhold |
| **Sturmfeder** (Haube, Wams, Hose) | „aus dem Horst der Sturmschwinge“ | Sturmschwinge |
| **Frostschleier** (Kapuze, Robe, Rock) | „kalt wie der Atem der Frostwitwe“ | Frostwitwe |
| Echoschneide / Seelenbogen / Seelenfokus (mythisch) | „Eine Klinge, die nachklingt.“ / „Was der Pfeil nimmt, gibt er dem Schützen zurück.“ / „Ein Stab mit einem Herz aus kaltem Feuer.“ | Rissgrube (geplant), Items schon im Code |
| Trainingsrobe | „Nachtblaues Leder mit goldenen Sternzeichen und einem Splitterstein am Kragen“ | Start |

---

## 6. Monster und Bosse nach Region (mit Lore-Texten aus `config.ts` `info`)

Stufe = berechnet (`stufeVon`). Verteilung aus `weltzonen.ts` (Lager) und `realtime/welt/gegnerplaetze.json` (Feld `land`; dieses Feld folgt den 480er-Kartenkacheln, nicht den echten Landesgrenzen – siehe 8.6).

| Region | Gegner (St) | Lore-Text (Auszug) |
|---|---|---|
| Ankerholm | Plünderer 3, Schwarzer Ole 7 | „Seeräuber mit Äxten… nach Treibgut – und nach Gestrandeten.“ |
| Grenzland-Kern | Bandit 2, Mooshocker 10, Kuh 3, Feldhase 4, Krähenschwarm 5, Banditen-Späher 17, Fuchs 18, Armbrustschütze 23, Waldgolem 24, Wildschwein 25, Wegelagerer 26/28, Bandit-Schläger 28; Irrlicht, Moorleiche, Kröten (St 1, ohne Text) | Mooshocker „reibt seinen Rücken an feuchten Steinen“; Waldgolem „aus Wurzelholz, Moos und altem Mauerstein“ (trägt Steintafel-Stücke der Feste) |
| Aschenwerth / Rabengrund | Moorrabe 26, Novize 54, Akoluth 69/79, Kerkermeister 92, Federmutter 98, Oberster 151 | „Ein schwarzer Rabe, größer als jeder Rabe sein dürfte.“; Novize „murmelt… Silben, die in den Ohren kleben bleiben“ |
| Westmark / Unterschlupf | Späher, Schläger, Armbrust; Rotmantel 64 | Rotmantel „Früher Söldner der Wacht“ |
| Ostufer / Turm | Steppenwolf 77, Schlickkrebs 79, Splitterreiher 80, Grabwächter 92, Hochlandbär 102; Turmwächter 108, Grünlicht 76 | Splitterreiher „mit Splittern statt Federn am Hals“; Grünlicht „Wo es ist, stehen die Turmwächter wieder auf.“ |
| Süden | Wildbienen 10, Schilfkröte 22, Steinschlucker 39 („frisst Erz“), Graupelz 61 (mit Heidewölfen) | Graupelz „mit einer Narbe über dem Auge“ |
| Smaragdküste | Strandkrabbe 31, Seevogel 32, Strandräuber 44/45, Riesenkrabbe 53, Mangrovenlurch 58; Wrackkapitän 103 | Wrackkapitän „ist mit seinem Schiff untergegangen – und hat es nie verlassen“ |
| Fahle Weiten | Heidewolf 45, Rudelführer 66, Deserteure 72/76, Wiedergänger 73, Grabwächter 92; Tjark 119; Grauer Hauptmann 135 | Wiedergänger „in rostiger Wachtrüstung… Wenn die Glocke von Grauwacht schlägt, bleibt er stehen und lauscht.“ |
| Glutsande | Sandkriecher 77, Splitterreiher 80, Karawanenräuber 81/89, Glutgeist 83, Glutskorpion 85; Sandmutter 157 | Glutgeist „Eine Gestalt aus Hitze und Licht“ |
| Ockerlande | Ockerhyäne 84, Karawanenräuber, Glutgeist, Skorpion, Grabwächter (×50), Frostwolf (×33), Bergtroll | Ockerhyäne „Ihr Biss entzündet sich…“ |
| Hochlande | Steppenwolf 77 (×184), Klippenadler 86, Hochlandwidder 88, Hochlandbär 102, Bergtroll 114; Felsbrocken- und Eissplitter-Wächter; Grumhold 200, Sturmschwinge 184, Frostwitwe 171 | Bär: „Im Hochland ist er der König, und er weiß es.“ |
| Frostkrone (gesperrt) | Frostwolf 111, Drakling 111, Tundraelch 112, Eisgolem 131 | Frostwolf „Ein weißer Wolf der Frostkrone.“ |
| Drachenarm (gesperrt) | Drakling, Klippenadler, Glutgeist, Bergtroll | Drakling „Ein junger Drache, noch ohne Flügel, die ihn tragen.“ |

Gegner **ohne** Lore-Text (`info` leer): Knochenwächter, Riesenkröte, Junge Kröte, Bandit, Krötenlaich, Moorleiche, Alwine die Stumme (Boss), Kornsack, Irrlicht, Die alte Unke (Boss), Knochenfürst (Boss) – größtenteils Altbestand der früheren Kampagne (`karten.ts`: „Der Kornspeicher“, „Der Totenpfad“, „Der versunkene Schrein“, `ORTREIHE` … „hochwacht“, „krone“). Moorleiche und Irrlicht stehen aber in der heutigen Welt (Rabenmoor, Aschenwerth, Osthang).

---

## 7. Geplante Inhalte (laut KANON, STAND, Konzepten, Newsfeed)

### 7.1 Ausgaben laut `doku/STAND.md` (28.11.)
| Ausgabe | Inhalt | Stand |
|---|---|---|
| 1 – App-Start | Ockerlande, Kielmund-Quests, Gegnerstufe, Pets, Sperren, Weltkarte, Händler-Staffel, Legendär/Mythisch-Drops, Quest-Waffen | live 28.11. |
| 1b | Verdichtung, Kleinorte, Pechtann | im Spiel (Newsfeed 28.11.) |
| 2 | Midgame-Bosse, Schiffslinien | im Spiel (Newsfeed „Leinen los“) |
| 3.5 (Newsfeed 29.11.) | Ankerholm, Tod mit Folgen, Gegnerbeute in Berufen, neuer Heldenkörper | im Spiel |
| später | übrige Midgame-Bosse, Block I I3/I4 (Ockermutter), weitere Verdichtung | offen |

### 7.2 Fahrplan im Newsfeed („Was als Nächstes nach Riftmere kommt“, 30.11., `neuigkeiten.json`)
| Termin | Inhalt |
|---|---|
| Mitte Dezember | „Ein Netz aus Splittersteinen über alle Regionen, Lagerscheine für große Mengen und neue Schmuckplätze für Amulett und Ring.“ |
| Ende Dezember | Handschuhe und Stiefel, „ein ruhiges Minispiel für Splitterbinder“, „neue Bosse für Holzfäller und Bergleute“, „ein neues Kapitel der Geschichte“ |
| Mitte Januar | Rissgrube „tief unter Steinhag: Echo-Krieger, das Rissherz und die stärksten Waffen der Hochlande. Dazu Umhänge.“ |
| Anfang Februar | „Die Handelssiedlung Sandwaage in den Glutsanden mit einem Kontor“ |
| Frühjahr | Raid für vier, drei Schwierigkeitsgrade |

Hinweis: Splitternetz/Splittersteine, Lagerscheine, Lichtergrotte und Skilling-Bosse haben auf `feature/realtime-engine` **kein eigenes Konzept-Dokument**; der Name „Lichtergrotte“ kommt auf diesem Stand nirgends vor. Etappen-Planung liegt vermutlich auf einem anderen Zweig.

### 7.3 Konzepte (`doku/konzepte/`) – nur Geplantes
- **Phase 12 Ockerlande** (`phase-12.md`, freigegeben 27.11.): I4 „Die Ockermutter“ (Schläger, ruft Hyänen) – Entwurf im Code.
- **Rissgrube** (`rissgrube.md`, „Idee für später“, 27.11.): sechs Echo-Krieger, Rissherz, Rissvorraum, Rissmeisterin, „Rissstein“ als Teleport; Beute Echoschneide/Seelenbogen/Seelenfokus.
- **Endgame** (`endgame.md`, Idee): Rissgrube (75), Unikat-Bosse (80), Minispiel „Die Passwacht hält“, Raid „Sturm auf die Wachtfeste“ (Drachenarm, 85–90), Weltenkern (400+).
- **Drachenarm** (`drachenarm.md`, 27.11.): letzte Region, Raid + Weltenkern; „Drachen = Kinder des Risses: Echsen, die das Splitterlicht über Generationen verwandelt hat“; Lager „Letzte Wacht“; Konflikt mit Großstadt „Letzthafen“ (KANON). Region derzeit **gesperrt**.
- **Frostkrone**: gesperrt (KANON 27.11.), keine Inhalte.
- **Handelskontor** (`handelskontor.md`, „für später“) → Newsfeed nennt Ort Sandwaage.
- **Midgame-Bosse** (`midgame-bosse.md`): Mechaniken (im Spiel), seltene Drops (Umhang, Federamulett, Kompass, Söldnerring, Wachtmantel – **noch nicht als Gegenstände vorhanden**, nur Rabenfokus und Glutsteinschild).
- **Zunft-Rohstoffe** (`zunft-rohstoffe.md`): Mondsalbei/Glutwurz/Splitterlilie, Silberbarsch/Sturmhecht/Tiefseeaal – Gegenstände existieren.
- **Hauptstädte** (`hauptstaedte.md`): Steinhag und Kielmund ausbauen (im Spiel teilweise).
- **Fahle Weiten füllen** (`fahle-weiten.md`): Grauwacht wächst mit Stadtstufen.
- **Welt-Erlebnis** (`welt-erlebnis.md`): Sperren, Schiffe (im Spiel), Kutschennetz zurückgestellt; Geheimnisse/Weltereignisse/Entdeckungsbuch „später“.
- KANON „Für später“: Kutschennetz, Handelskontor, **Splitterinsel**, Minispiel für Stil-Boni, Endgame-Ausrüstung T75–90 (Nutzer), Strafe beim Tod (inzwischen umgesetzt).
- KANON Weltkonzept (entschieden, aber **nicht im Spiel**): Großstädte Glutbrunn ✓, Erzhalden ✗, Steinkrone ✗, Letzthafen ✗; Gebirge Smaragdgrat, Frostkamm, Glutgrat, Weiße Zinnen – **keiner der vier Gebirgsnamen kommt im Spiel vor**; Zeitlinie „altes Mythara → Magierkrieg → die Wacht → Himmelsriss → Zerfall der Wacht → heute“ (Vorschlag).

---

## 8. Widersprüche, Lücken, Stilbrüche

### 8.1 Name des Spiels und der Welt
1. **Mythara vs. Riftmere vs. Splitterlande.** KANON: „Riftmere = Kontinent und Spiel, Mythara = Name der alten Zeit vor dem Riss“. Im Spiel:
   - Willkommensseite zeigt als Logo „MYTHARA — SPLITTERLANDE —“ und Links „Zur Startseite von Mythara“ (`client/willkommen.html`, auch `client/index.html` Z. 1208); Querformat-Hinweis „Mythara spielt sich im Querformat.“ (`client/src/quer.ts`).
   - Konto-löschen-Text: „…auch im Würfelspiel Mythara“ (`willkommen.html`) – das Würfelspiel ist laut KANON 27.11. entfernt.
   - „Riftmere“ kommt in **keinem** In-World-Text vor; das Land heißt in Quests „Splitterlande“/„Festland“. Der Kontinent-Name „Riftmere“ existiert damit nur als Marke.
2. **„Himmelsriss“** steht nur auf der Startseite; im Spiel heißt es immer „als der Himmel riss“. Unproblematisch, aber der Eigenname fehlt im Spiel.

### 8.2 Splitter: Währung, Rohstoff, Magie, Seele
3. **Splitter als Kleingeld widerspricht ihrer Unheimlichkeit.** Hartwig: Splitter machen Wesen „stärker… Aber nicht besser. Nie besser.“ und warnt „Überleg dir gut, was du in dich hineinlässt.“ (`quest03.ts`) – gleichzeitig zahlt jeder Bäcker in Splittern (Brot 8 Splitter, `quest_a3.ts`), jeder Baum/Fisch/Kraut wirft „5–15 Splitter“ ab (`berufe.ts`), und Pilger legen sie als Opfer in Schreine (L). Niemand im Spiel zögert, Splitter anzufassen; das Moralthema der Quest 3 hat keine Folgen.
4. **Nebenher „Gold“ und „Münzen“:** Newsfeed „Nias Salon… gegen Gold“ (`neuigkeiten.json`, n-salon), Spiel verlangt 500 Splitter (`salon.ts`); Beutetruhe „Münzen, ein silberner Kerzenleuchter“ (L `unterschlupf`); Hafenmeisterei „Liegegeld“, Hafenbank „Heuer“ (L). Unklar, ob es neben Splittern eine Münzwährung gibt.
5. **Seelen-Aspekt nur angedeutet.** KANON: Splitter „sind Geld, Rohstoff und Seelen“ (entschieden, „im Spiel, Quest 3“). In Quest 3 steht davon nichts; nur Liskes Satz „Splitter mit Beinen“ (`quest_c3.ts`). Gleichzeitig verbrauchen Spieler **Seelenlichter**/Grablichter („die, die keine Ruhe finden“, `quest_e_neben.ts`) als Ladung für den Wegstein – das ethische Potenzial bleibt ungenutzt bzw. widerspricht Gunhilds Absicht, die Toten zu befrieden.
6. **Farbe der Splitter uneinheitlich:** grün (Splitterlicht im Erz, „schimmert jetzt grünlich“ beim geweihten Splitter, grüner Splitterkern, Grünlicht), **violett** („Becken… violett leuchtet. Die Splitter am Rand summen“, L `rabengrund`), **blau** („Splitterlilie… leuchtet blau wie ein Splitter“, Splittereisenbarren „blau geäderter Barren“, G), **orange/rot-gold** (Splittereisen-Holzbeil „Orange glühende Schneide“, Splitterleder „ochsenblutrot“, G), **rosa** (Seelenlicht „Splitterlicht“ `0xff9cf0`, `splitterbinden.ts`). Kein festes Erkennungsbild.
7. **„Splitterlicht“ doppelt belegt:** grünes Leuchten im Gestein (H3/H4) **und** Seelenlicht-Art Stufe 65 (rosa, über dem Becken in Aschenwerth). **„Irrlicht“ doppelt:** Gegner (M `irrlicht`) und Seelenlicht-Art (`splitterbinden.ts`).
8. **„Splitterstein“** heißt in der Trainingsrobe ein Schmuckstein (G), im Fahrplan das künftige Reisenetz („Netz aus Splittersteinen“, Newsfeed), in `rissgrube.md` der „Rissstein“. Wegstein, Bindestein, Splitterstein, Rissstein, Stein der Wacht – fünf Steinbegriffe ohne Abgrenzung.

### 8.3 Zeitlinie
9. **Wann riss der Himmel?** Indizien für „vor Jahrzehnten“: Hartwig erinnert sich an die Zeit davor; Gunhild war schon Äbtissin, „als ich jung war“ (Othmar, `quest_e1.ts`); Ysolde wartete „all die Jahre“. Gleichzeitig sind Splitter in der ganzen Welt etablierte Währung, Rohstoffe heißen „Erz von den Rissen“, Weltenbäume „gewachsen an den Rissen“ sind „so alt, dass seine Rinde wie Stein aussieht“ (L `fl_216_211`). Eine Jahreszahl gibt es nicht.
10. **Das grüne Licht:** Kord: „In seinem obersten Fenster brennt ein grünes Licht – jede Nacht, seit die Fährkette riss.“ (`quest_d2.ts`, logNeu; Kette riss „im Frühjahr“, `quest_d1.ts`). Ysolde: „Wir haben das Feuer entzündet, als der Himmel riss.“ (`quest_d2.ts`). Entweder brennt es seit Monaten oder seit Jahrzehnten.
11. **Der Bote:** Ysolde: er „ging mit der Karte nach Grauwacht, als der Himmel riss“ (`quest_karte.ts`); sein letztes Stück liegt im Tempel der Glutsande („Der Bote ist bis hierher gekommen.“). Die Tempelinschrift, die „seit tausend Jahren“ wartet (Hasim, `quest_f3.ts`), sagt aber: „… und der Bote zog nach Osten, wo das Meer splittert …“ (L `tempel`). Entweder gibt es zwei Boten oder die Inschrift ist nicht 1000 Jahre alt. Außerdem: Weg Grauwacht → Süden in den Sand vs. „nach Osten“.
12. **Die Wacht im 1000-jährigen Tempel:** „Darunter, kleiner: ein Turm über drei Wellen. Die Wacht war schon einmal hier.“ (`quest_f3.ts`) – macht die Wacht älter als den Magierkrieg oder gleich alt; KANON-Zeitlinie (Vorschlag) setzt die Wacht **nach** den Magierkrieg.

### 8.4 Doppelte und verwechselbare Namen
13. **Jori (Kind, Waldmark, Q1) und Jorin (Rabenmoor, Liskes Bruder)** – fast gleich; die Quest-Texte sagen „Liske, Jorins Schwester“ (`quest_c2.ts`), die Spieler kennen aber Jori aus Q1. Sehr leicht verwechselbar.
14. **Taverne „Zur Furt“ zweimal:** in Graufurt (Alma Furtner, `laeden.ts` `graufurt_alma`, L `graufurt`) **und** laut Lesestelle in Grauwacht („Die Taverne ‚Zur Furt‘. Wer über die Brücke kommt, kehrt hier zuerst ein.“, L `fl_201_169`) – dort heißt der Laden aber „Zur grauen Glocke“ (`laeden.ts` `grauwacht_taverne`). Widerspruch in Grauwacht selbst.
15. **Vornamen mehrfach vergeben** (KANON „Vergeben, nicht neu verwenden“ wird nur für Fenna/Mira beachtet):
   - Wiebke: Wiebke Strand (Leuchtturm), Wiebke Hering (Fischmarkt), Kapitänin Wiebke Sand (`haefen.json`).
   - Jost: Hauer Jost, Hofwächter Jost, Jost Reuse, Jost Laib; dazu Joost (Rabenmoor).
   - Marthe: Hauerin Marthe, Marthe Laib, Marthe Glut. Hanne: Hanne Kalk, Hanne Kombüse. Hilde: Hilde Krug, Hilde Erzgrund.
   - Odo: Odo Kern (Osthof), Wache Odo (Furt). Bodo: Bodo Span, Zunftwächter Bodo. Kuno: Kuno Lehm, Wachmann Kuno. Tamme: Schäfer Tamme, Leuchtturmwärter Tamme. Pit: Lehrhauer Pit, Marktrufer Pit. Odila: Pilgerin Odila, Plattnerin Odila. Gesa: Gesa Brandt, Gesa Knoten. Gerold: Gerold Dickfell, Gerold Eisen. Ilse (Rabenmoor), Ilse Wermut. Klaas (zwei Händler). Samira Pfeffer / Samira Kelch. Harm (Rabenmoor) / Kapitän Harm Seewind. Ole: Der Schwarze Ole, Kapitän Ole Tamm, Ole Hammer. Bertold Krähe / Bertolt Kranz / Bertold Spalt. Fenn / Fenna. Raban / Ruben. Brandt: Gesa Brandt / Ilka Brandt.
   - Belege: `laeden.ts` (Händlernamen), `haefen.json`, Figurenlisten der Quests.
16. **Burgvogt zweimal mit verschiedenen Namen:** Burgvogt Wigand Fels (Grauwacht, Quests) und „Burgvogt Eberhard“ (Steinhag, `laeden.ts` Z. 172), daneben Bergvögtin Hilde Erzgrund in Steinhag – wer regiert Steinhag?
17. **Rabenküken zweimal als Gegenstand** (zwei Einträge „Rabenküken“, legendär, mit unterschiedlichen Texten: „sobald es Begleiter gibt“ vs. „gefunden beim Splitterbinden“, G). Laut KANON Beute des Obersten Rabenpriesters, laut Pet-Text „gefunden beim Splitterbinden“.
18. **Orden vs. Kult:** überall „Rabenorden“, aber Lindenstab „gegen… den Rabenkult“ (G, `quest_waffen.ts`).

### 8.5 Gegenstände: veraltete oder unpassende Texte
19. Nach der Umbenennung „nach Material“ verweisen Texte noch auf alte Namen: Schwarzeisen-Brustpanzer „Gehört zu den Eisenbeinschienen.“, Schwarzeisen-Beinschienen „Gehört zum Eisenwacht-Brustpanzer.“, Schwarzeisenhelm „Gehört zum Eisenwacht-Set.“, Schwarzeisendolch „Gegenstück zum Eidschwert“, Eiben-Kurzbogen „Schwester des Mond-Langbogens“, Grobtuch-Robe „Gehört zum Magier-Set.“ (G). Es gibt zusätzlich noch eigene `eisenwacht*`-Einträge (G Z. 74–80).
20. **Material passt nicht zum Text:** Moorweiden-Lang-/Kurzbogen „Nachtschwarzer Stahl mit Goldbeschlägen“; Kernholz-Bögen/-Stab/-Schild „Kanten und Beschläge glühen wie frisch aus der Esse“; Weltenbaum-Bögen/-Stab/-Schild „Schillernder Obsidian… als hätte jemand einen Stern hineingeschmiedet“; Trainingsrobe „Nachtblaues Leder“ (G). Holzwaffen werden wie Metall beschrieben.
21. **Löwenwacht und Grumhold:** „Ein Helm mit Löwenkopf und Lorbeer… Grumhold trug sie, ehe der Berg ihn verschluckte.“ (G) – Grumhold ist laut Quest „Ein Troll, so alt wie der Fels“ mit „Steinplatten statt Haut“ (M, `quest_h4.ts`); eine Löwen-Lorbeer-Rüstung (antik-römisch) passt weder zu einem Troll noch zur Hochland-Bergbaukultur. Auch „Wacht“ im Namen ohne Bezug zur Wacht.
22. **Newsfeed-Namen ohne Gegenstand:** „Chitinplatten für den Sternenschild und Wachtstahl für Eisenwacht“ (`neuigkeiten.json`, 29.11.) – im Spiel heißen die Ergebnisse „Kernholzschild mit Chitinplatten“ und „Splittereisen… aus Wachtstahl“; „Sternenschild“ existiert nicht.
23. **Kernbaum-Herkunft:** Kernbaumstamm „Uraltes Holz aus den Ruinen des Nordwalds“ (G) – Kernbäume stehen im Spiel im Kernbaum-Hain der Riedwiesen und im Kernbaum-Tal der Fahlen Weiten (`realtime/welt/orte.json`, L `fl_186_169`), nicht in den Nordwald-Ruinen.
24. **Weltenbaum:** als Rohstoff „Weltenbaum-Setzling“/„junger Weltenbaum“ (`berufe.ts`, G), als Lesestelle „ein Weltenbaum“ beiläufig an einer Oase (L `fl_216_211`). Der Begriff klingt mythisch-einmalig (Weltenbaum), wird aber als Baumart benutzt; KANON plant zusätzlich einen „Weltenkern“.
25. **„Rotes Banner… irgendwann hängt es in deinem Haus“** (G) – Spielerhäuser gibt es nicht und sind nirgends geplant.

### 8.6 Gegner, die nicht in ihre Region passen
26. **Steppenwolf** („Ein sandfarbener Wolf der Steppe“, M) ist der häufigste Gegner der **Hochlande** (279 Lager in den Hochland-Kacheln, `weltzonen.ts`; 184 Plätze `gegnerplaetze.json`).
27. **Hochlandwidder und Hochlandbär** stehen massenhaft in den **Glutsanden** (Widder 112, Bär 68 Plätze) und Ockerlanden (Widder 63) – Bergtiere in der Wüste.
28. **Frostwolf** („Ein weißer Wolf der Frostkrone“) 33–50× in den **Ockerlanden**; das passt nur, wenn der schneebedeckte Süden (Schneerast, Wacht am Weißen Ende) gemeint ist – dann widerspricht aber die Beschreibung „der Frostkrone“.
29. **Grabwächter** („Eine Steinfigur am Eingang einer Grabkammer… seit es keine Wacht mehr gibt“) als freilaufende Gegner in Ockerlanden (50), Glutsanden (19), am Ostufer (6) – ohne Gräber.
30. **Draklinge** außerhalb des gesperrten Drachenarms: Hochlande 27, Frostkrone-Kachel 18–28. Laut Konzept sind Drachen „Kinder des Risses“ im Drachenarm.
31. **Klippenadler** in Wüste und Ockerlanden (83), **Strandräuber/Riesenkrabben/Seevögel** im Binnenland der Fahlen Weiten (27/16/23), **Strandkrabben** im Grenzland (26) – teils Küstenstreifen, aber nicht im Text begründet.
32. **Splitterreiher** (Reiher = Wasservogel) als Hauptgegner der Glutsande-Wüste (109).
33. Ursache: Viele Gegnerplätze sind als „vorhanden (Systeme)/(Figuren)“ – also vorhandene Modelle in neuer Rolle – gesetzt (`gegnerplaetze.json` `quelle`), und das Feld `land` folgt den 480er-Kacheln. Grauwacht, Wollhag und die Brücke zur Furt liegen z. B. in der Kachel `fl_201_169` mit dem Namen „**Die Frostkrone**“, Heckenhof/Schilfsee/Kielmund-Nordtor in Kacheln namens „Die Glutsande“ (`weltzonen.ts` `name`). Falls dieser Name irgendwo als Gebietsname angezeigt wird, ist er falsch.
34. Stufenangabe der Plätze ≠ Gegnerstufe: z. B. Steppenwolf-Platz `stufe: 46` in den Hochlanden, berechnete Stufe 77 (`gegnerplaetze.json` vs. `stufeVon`).

### 8.7 Bosse ohne Motiv, Orte ohne Geschichte
35. **Ohne Motiv:** Federmutter Ravena (nur „Die Federmutter des Ordens“), Sandmutter (Tier), Sturmschwinge (Tier), Kerkermeister. Der **Oberste Rabenpriester** hat eine Handlung (Splitterbecken), aber kein Ziel: Wozu sammelt der Orden Splitter, Federn, Menschen? Was ist „die Insel wartet“? Die Raben-Trilogie endet ohne Antwort.
36. **Die drei Hüter** „bewachen“ laut Quest etwas, aber nur bei Grumhold ist es benannt (Splitterkern). Sturmschwinge und Frostwitwe bewachen nichts Bestimmtes; Frostwitwe hat zwei Hintergründe (M: „wartet seit dem letzten Winter, der nie zu Ende ging“; Quest: „letzte Wächterin am Pass… das Eis hat sie behalten“), die nicht verbunden sind.
37. **Rabengrund und Kampagnen-Reste:** Moorleiche, Irrlicht, Riesenkröte ohne `info`-Text, obwohl sie sichtbar in der Welt stehen; Bosse „Alwine, die Stumme“, „Die alte Unke“, „Knochenfürst“ sind nur noch Code-Reste der alten Kampagne (`config.ts`, `karten.ts`), ebenso die fünf alten Helden mit Namen (Torvald, Vaelin, Elara, Vex, Orin; Ult „Schild von Grauwacht“, `config.ts` `HELDEN`) und `karte.ts` „Die Karte des ersten Risses“ (Koboldhöhle, Käfernest, Siegelkammer). Prüfen, ob davon noch etwas sichtbar ist.
38. **Schablonen-Orte:** >450 Lesestellen mit identischem Satz (z. B. 51 × „Ein Wachturm am Rand der Wege. Von oben sieht man weit.“). Viele Kleinorte tragen Personen-Namen ohne Person (Tias Turm, Knuts Turm, Ubars Turm, Haddos Turm, Riekes Turm, Eddas Turm, Josts Turm) – niemand dazu im Spiel.
39. **Wacht-Orte ohne Wacht-Erklärung:** „Wacht am Weißen Ende“, „Glutwacht“, „Wüstenwacht“, „Eiswacht“, „Dürrwacht“, „Erzwacht“ (L) – unklar, ob Orte der alten Wacht oder nur Turmnamen. Das schwächt den Eigennamen „die Wacht“.

### 8.8 Stil- und Tonbrüche
40. **Fremde Namen im deutschen Grundton:** „Tukanwarte“ (Tukan an der Smaragdküste, L `fl_186_211`), „Jorge Säbel“ (spanisch, Kielmund-Waffen), „Tias Turm“. Regional bewusst gesetzte Färbungen sind dagegen schlüssig: Hochlande bairisch („Pfiat di“, Resi, Gretl, Sepp Gezähe, Senn Bartl), Kielmund friesisch (Okko, Edzard, Ilka, Bente), Ockerlande/Glutsande arabisch-persisch (Nadira, Malika, Tarik, Omid, Zahra, Omar, Karim) – dort aber gemischt mit „Selma Dornfeld“, „Ruben Weit“, „Hasim Tal“ und „Tariq Schmied“ (Nachname als Beruf). Es fehlt eine Regel, ob die Wüste eine eigene Kultur ist.
41. **Niedliche Pet-Namen** „Nagbert“, „Steinbert“ (G, `pets.ts`) brechen den sonst ernsten Ton (Wacht, Wiedergänger, Rabengrund).
42. **Kirchlich-christliche Begriffe** (Gott in Einzahl, Abtei, Äbtissin, Nonnen, Bruder, Kapelle, Kreuz) stehen neben einem heidnischen Waldgott, Opfersteinen und einem Tempel der Gezeiten, ohne dass ein Glaubenssystem erklärt wird. KANON hat keinen Eintrag zu Religion.
43. **Spielmechanik im Lore-Ton:** „Stein der Wacht… behält alles, was er trug“ / „Rotes Mal… lässt alles zurück, was sich tauschen lässt – Splitter, Waffen, Beute.“ (L) – gut gelöst, aber „Gefahrenstufe 20“ auf einem Schild der Wacht (L `fl_201_211`) ist Spielsprache in einem Weltgegenstand.
44. **Ankerholm-Ankunft zweifach erzählt:** „Wir legen an der Küste an. Von dort bringt dich ein Fuhrwerk in die Waldmark.“ vs. „Die Seeschwalbe hat dich in die Waldmark gebracht“ / „Wir bringen dich zum Festland, in die Waldmark.“ (`quest_ankerholm.ts`) – die Waldmark liegt im Binnenland, KANON spricht von einem „Anleger der Waldmark“.
45. **Ostufer „nur mit der Fähre“** (Untertitel `ortsnamen.json`) vs. KANON/F1: auch zu Fuß über die Glutsande und den Pass erreichbar.

### 8.9 Lücken gegenüber dem Kanon
46. Großstädte **Erzhalden, Steinkrone, Letzthafen** und alle vier **Gebirgsnamen** (Smaragdgrat, Frostkamm, Glutgrat, Weiße Zinnen) kommen im Spiel nicht vor; stattdessen sind **Steinhag** und **Rotlehm** Hauptorte. Der KANON-Eintrag „Großstädte ① … ⑦“ ist damit überholt.
47. **Grenzlandbund** (Fraktions-Vorschlag) fehlt völlig; das „Grenzland“ ist im Spiel nur Gebietsname.
48. **Magierkrieg** ist ein einziger Satz (Hasim) plus Relief – keine Figur, kein Ort, kein Gegenstand erzählt davon. Die Spieler-Startseite verspricht: „Quests erzählen die Geschichte der alten Wacht und des Risses.“ – die Wacht ja, der Riss kaum.
49. **Was die alte Schrift sagt**, bleibt fast leer: Tempel (Mythara + Bote), Roter Tisch (Ockermutter-Warnung), Eisrunen (nur Eingang der Eishöhle), Steinmänner. Kein Text erklärt, was beim Magierkrieg oder beim „Riss vor dem Riss“ geschah.
50. **Splitterinsel** (KANON „später“) und Splittermeer („wo das Meer splittert“, Tempel) sind die einzigen Hinweise auf den Ursprung der Splitter; im Spiel nur ein Kartenname und ein Inschrift-Fragment.
