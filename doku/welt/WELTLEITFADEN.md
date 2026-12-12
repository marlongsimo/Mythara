# Welt-Leitfaden

Gegenstück zum [Stil-Leitfaden](../stil/STILLEITFADEN.md): der Stil-Leitfaden sagt, **wie** etwas aussieht, der Welt-Leitfaden sagt, **wo und in welcher Ordnung** es steht. Ziel: Die Welt wirkt gebaut und geplant, nicht zusammengewürfelt.
Stand 10.12.2026 (2. Fassung, nach Julians Vorbildbildern: eine dichte Weltkarte, zwei Städte, zwei Dörfer) · Rolle Welt · Entwurf zur Freigabe. Zuerst nur Leitfaden und Bestandsaufnahme, es wird nichts umgebaut.

**Die drei Leitsätze:** 1. Kurze Wege: alle 1–1½ Minuten Laufen kommt ein Ort mit Nutzen. 2. Jeder Ort hat einen klaren Aufbau (Tor → Hauptstraße → Platz → Wahrzeichen). 3. Wege sind gebündelt: wenige Stämme mit Abzweigen statt vieler Einzelwege.

## 1. Bau-Set je Region

Jede Region hat **eine Hauptbauart** (mindestens 70 % der Gebäude) und höchstens **eine Nebenbauart** (Grenz- und Übergangsorte). Alles andere ist Stilmix.

| Region | Hauptbauart (Material, Dach, Farben) | Vorhanden (Bibliothek) | Fehlt, Figuren müssten bauen |
|---|---|---|---|
| Grenzland / Start (Waldmark, Osthof, Westmark) | Holz und Fachwerk, Satteldach mit Stroh oder Schindeln, warme Braun- und Cremetöne | `dorf_*` (15), `weidenhain_*` (7), `waldmark_*` (4) | Wegschrein, Dorfbrunnen-Varianten |
| Smaragdküste | Planken, Pfahlbauten am Wasser, Teer-Dunkelbraun und Salzweiß | `kielmund_*` (7), `kueste_leuchtturm` | Pfahlhaus-Wohnhaus, Fischtrockengestell, Bootsschuppen |
| Fahle Weiten | niedrige Moor- und Weidenhäuser, Reet, Grau-Grün | `moor_*` (5) | Windbruch-Gehöft, Torfstapel-Schuppen |
| Glutsande | Sandstein/Lehm, Flachdach mit Sonnensegel, Ocker und Rostrot | `ocker_*` (8), `ocker_lehmfeste` | Steinhaus mit Flachdach (groß), Basar-Stand, Zisterne |
| Hochlande | Stadthäuser aus Stein mit Holzobergeschoss, Schiefergrau | `hochland_*` (7) | Terrassenhaus, Passwacht |
| Frostkrone / Norden | Stein mit schweren Holzdächern, Grau und Dunkelholz | `grauwacht_*` (6), `graufurt_*` (5) | Langhaus, Schneefangdach-Haus |
| Ockerlande | Lehmziegel und Zelt, Ocker | `ocker_*` | Brunnenhof, Karawanenstall |

Verbindlich: pro Gebiet nur Familien der eigenen Region plus gemeinsame Bauteile (Wegstein, Brunnen, Zaun, Tor). Ausnahme sind bewusst fremde Orte (ein Hafenhaus im Binnenland ist ein Fehler, eine Zollstation an der Grenze nicht).

## 2. Wegenetz mit Rangordnung

| Rang | Untergrund | Breite | Verbindet | Besonderheit |
|---|---|---|---|---|
| Hauptstraße | gepflastert (`p`) | 4 Felder | Stadt zu Stadt | Wegweiser an jeder Kreuzung, Wegstein alle 64 Felder |
| Nebenweg | gestampfte Erde (`e`) | 2–3 Felder | Dörfer, Höfe, Rastplätze | Wegweiser an Gabelungen |
| Pfad | Trampelpfad (`k`) | 1–2 Felder | Lager, Sammelstellen, Orte in der Natur | endet an einem Ort, nie im Nichts |

Ordnungsregeln (Julian, 10.12.: Wege dürfen quer und geschwungen laufen, sie sollen nur nicht chaotisch und wahllos wirken):
- **Bündeln:** Je Region ein Stamm (Hauptstraße), von dem Nebenwege abzweigen, von denen Pfade abzweigen. Kein Weg läuft näher als 40 Felder parallel zu einem anderen, dann werden sie zusammengelegt.
- **Jeder Weg hat ein Ziel:** Er beginnt an einem Tor oder einer Kreuzung und endet an einem Ort (Siedlung, Lager, Sammelstelle, Wahrzeichen). Keine Stummel, keine Schleifen ohne Grund.
- **Ruhiger Verlauf:** lange, sanfte Bögen oder gerade Stücke; kein Zickzack. Schräg ist erlaubt, wenn der Weg damit direkt aufs Ziel zuläuft oder dem Gelände folgt (Fluss, Hang, Küste).
- **Klare Kreuzungen:** höchstens 4 Arme, mit Wegweiser; lieber eine Kreuzung als zwei Gabelungen kurz hintereinander.
- **Wege enden an Toren:** Jede Siedlung mit Mauer oder Zaun hat Tore genau dort, wo Wege ankommen; kein Weg endet an der Mauer, keiner läuft durch ein Haus.
- Brücken und Rampen schließen bündig an den Weg an (Höhe und Breite).

Messgrößen statt „schräg": Wegfelder je Region (weniger ist besser), Zahl der Stummel und Fast-Parallelen, Anteil der Wege, die an einem Ort enden.

## 3. Siedlungen: Größe und Aufbau

Maße aus den vier Vorbildbildern (Lauftempo dort und bei uns praktisch gleich, rund 3,3 Felder je Sekunde, deshalb sind Felder direkt vergleichbar):

| Vorbild | Fläche | Gebäude | Aufbau |
|---|---|---|---|
| Stadt A (Mauerstadt mit Wasserburg) | ca. 130×100 | ca. 30 | Mauerring mit 3 Toren, Burg mit Graben nimmt ein Viertel ein, Park, zwei Plätze, Bank an jedem Platz, Mine direkt in der Stadt |
| Stadt B (Handelsstadt mit Palast) | ca. 130×120 | ca. 45 | Straßenkreuz N–S und O–W trifft sich auf dem Marktplatz, Palast am Nordende der Achse, Läden rund um den Platz, Marktrund vor dem Westtor |
| Dorf A (Hafendorf im Norden) | ca. 80×80 | ca. 18 | kein Mauerring, eine Dorfstraße vom Südeingang zum Wasser, Langhalle in der Mitte, 3 Stege, Mine am Rand |
| Dorf B (Dorf an der Burg) | ca. 90×60 | ca. 10 + Burg | eine Durchgangsstraße, Häuser beidseits, Burg als Nachbar, Flachsfeld und Bienenstöcke direkt am Dorfrand |

Daraus unsere Regeln:

| Art | Fläche | Gebäude | Pflicht | Aufbau |
|---|---|---|---|---|
| Stadt | 110–140 Felder | 30–45 | Mauerring mit 2–4 Toren, Marktplatz mit Brunnen, Bank, 4+ Läden, alle Stationen, Wegstein, ein Wahrzeichen | Hauptstraßen von den Toren treffen sich am Platz; Wahrzeichen (Burg, Halle, Tempel) am Ende einer Achse; Häuser in Blöcken mit der Tür zur Straße; ein Grünraum |
| Dorf | 70–90 Felder | 10–20 | Brunnen oder Dorfplatz, Wirtshaus, ein Händler, Bankkiste, eine Besonderheit (Steg, Mühle, Halle) | eine Dorfstraße mit Aufweitung als Platz; kein Mauerring, höchstens Zaun oder Hecke |
| Weiler | 30–40 Felder | 3–7 | Brunnen oder Wegschrein | Häuser um einen Hof |
| Einzelhof | 15–25 Felder | 1–3 | Haupthaus, Scheune, Zaun | Acker direkt am Hof |

Weitere Regeln:
- **Nutzen am Ortsrand:** Jeder Ort hat direkt vor dem Tor oder am Dorfrand ein bis zwei Sammelstellen (Feld, Mine, Fischgrund, Waldstück), wie in den Vorbildern. Baumfäll- und Bergbauorte liegen außerhalb der Mauer.
- **Kurze Wege im Ort:** Bank, Händler und Stationen höchstens 40 Felder voneinander.
- **Stationen** (Werkbank, Stofftisch, Esse, Amboss, Herd, Kessel) immer in einem Haus; Werkbank und Stofftisch nie im selben Haus.
- **Mauer** umschließt die ganze Ortschaft als geschlossener Ring, folgt der Form der Stadt (Knicke erlaubt), Enden schließen aufeinander und an Brücken bündig an.
- Häuser stehen zur Straße ausgerichtet, nicht gestreut; zwischen Häusern Gassen von 2–3 Feldern, keine Restflächen.

## 3a. Dichte: wie weit man läuft

Nachgemessen an Julians Nahaufnahmen (3. Fassung, 10.12.; Maßstab über die Stadtbreite von rund 130 Feldern): Siedlungen liegen dort **60–130 Felder** auseinander (20–40 Sekunden), im Mittel rund 90–100. Städte liegen 150–250 Felder auseinander. Von fast jedem Punkt sind es höchstens 100–150 Felder zur nächsten Siedlung. Auf einer Fläche von rund 500×650 Feldern liegen dort etwa 10 Siedlungen, also eine je rund 30 000 Felder.

| Abstand | Vorbild | Heute bei uns |
|---|---|---|
| Siedlung → nächste Siedlung | 60–130, Mittel ca. 95 | Mittel 231 (81 bis 376) |
| Stadt → nächste Stadt | 150–250 | 308 bis 811 |
| Fläche je Siedlung | ca. 30 000 Felder | ca. 159 000 Felder (23 Siedlungen auf 3,65 Mio. Feldern Land) |
| Punkt an Land → nächste Siedlung | meist unter 150 | 65 % des Landes weiter als 150, 50 % weiter als 200 |
| Punkt → nächster kleiner Inhalt | dicht | Mittel 28, erfüllt |

Befund: Unsere Welt ist für ihre Zahl an Siedlungen rund **fünfmal zu groß**; die Abstände sind etwa 2,5-mal so lang wie im Vorbild. Für „höchstens 150 Felder" bräuchten wir rund 125 zusätzliche Siedlungen (23 davon wären aufgewertete Gehöfte), für „höchstens 200 Felder" rund 65 (15 davon aufgewertete Gehöfte). Das ist als Vollausbau unrealistisch; Wege dazu siehe „Offene Entscheidungen".

![Lücken](leitfaden/luecken_karte.png)

## 4. Natur

- **Wälder:** dichte Waldstücke mit weichem Rand und einzelnen Randbäumen; innen Unterholz. Keine gleichmäßige Streuung (heute Clark-Evans 1,2–1,4 im Startgebiet = zu gleichmäßig; Ziel unter 0,7).
- **Lichtungen:** frei von Bäumen, rund bis oval, mit Weg oder Pfad angebunden (Sammelstellen, Lager).
- **Felsen:** gehäuft an Hängen und Kanten, nicht einzeln in der Ebene.
- **Blumen und Büsche:** in Gruppen von 5–15, nach Jahreszeit und Region gemischt.
- **Kleinkram** (Kisten, Fässer, Karren, Heuballen): nur bei Siedlungen und Lagern, nie frei in der Landschaft.
- Baumfäll- und Bergbauorte liegen **außerhalb** von Mauern und Zäunen, an einem Pfad.

## 5. Wahrzeichen je Region

Wahrzeichen sind aus der Ferne erkennbar, einmalig, ein Wegziel. Bestand: `kueste_leuchtturm` (Ankerholm), `graufurt_bergfried_01`, `dorf_windmuehle_01`, `weidenhain_muehle_01`, `ocker_lehmfeste_01`, `hochland_zunfthaus_01`, `burg_turm_01`, `dorf_heldenhalle_01`.

| Region | Vorhanden | Vorschlag (fehlt) |
|---|---|---|
| Grenzland | Windmühle Osthof | großer Grenzstein |
| Smaragdküste | Leuchtturm Ankerholm | Kranhafen, Muschelturm |
| Fahle Weiten | — | Nebelwarte, versunkener Turm |
| Glutsande | Lehmfeste, Karawanenhof | Sonnenobelisk |
| Hochlande | Zunfthaus, Bergfried | Passburg, Terrassenstadt |
| Frostkrone | Bergfried Graufurt | Eissäule, Wächterturm |
| Ockerlande | — | Brunnenturm |

## 6. Übergänge zwischen Regionen

Statt harter Kante eine Übergangszone von **16–32 Feldern**: Bodentyp mischt sich (Gras → Staub in Streifen und Flecken), Baumarten wechseln schrittweise, Gebäude wechseln die Familie nie mitten im Ort, sondern an einem Grenzort (Zollstation, Rasthaus). Messung heute (Gebietsränder): höchstens 11 % der Randfelder sind hart (Ockerlande-West/Ost), alle anderen 4–7 %; die sichtbaren Brüche sind eher Bau- und Baumart als Boden.

# Bestandsaufnahme

Gemessen an 51 Gebieten (Festland-Blöcke und Einzelgebiete). Kriterien: Bauarten-Mix je Gebiet (Stilmix), Baumstreuung (Clark-Evans), Anteil schräger Wegschritte (nur als Hinweis auf unruhige Wege, schräg allein ist kein Fehler), Wahrzeichen, Randhärte. Zahlen: `doku/welt/leitfaden/`-Skripte im Arbeitsordner, Rohdaten auf Wunsch.

![Karte](leitfaden/handlungsbedarf_karte.png)

## Rangliste nach Handlungsbedarf (Auszug)

| Rang | Gebiet | Befund |
|---|---|---|
| 1 | Smaragdküste Süd (fl_186_225) | 8 Bauarten gemischt, 39 % schräge Wege |
| 2 | Smaragdküste (fl_186_211) | 5 Bauarten, 40 % schräge Wege |
| 3 | Frostkrone (fl_201_169) | 6 Bauarten (dorf, graufurt, grauwacht …), 37 % schräg |
| 4 | Hochlande (fl_216_169) | 5 Bauarten, 35 % schräg |
| 5 | Glutsande (fl_216_198) | 6 Bauarten, 43 % schräg |
| 6 | Graufurt | 4 Bauarten, zu gleichmäßig gestreute Bäume |
| 7 | Fahle Weiten (fl_186_169, fl_201_183, fl_186_183) | 3–5 Bauarten, 27–40 % schräg |
| 8 | Glutsande (fl_201_211, fl_216_211, fl_201_225) | bis 8 Bauarten (ocker, kielmund, weidenhain …) |
| 9 | Riedwiesen, Osthang, Westmark | schräge Wege bis 42 %, gleichmäßige Streuung |

Beispiele: Glutsande fl_201_225 mischt 53 Ocker-Gebäude mit Kielmund (26), Weidenhain (13), Hochland (13), Dorf (10), Moor (10); Frostkrone fl_201_169 steht mit 28 Dorf-, 12 Graufurt-, 11 Grauwacht-Häusern; Hochlande fl_216_183 hat 7 Bauarten. Wahrzeichen fehlen in Fahlen Weiten, Ockerlanden und Frostkrone-Ost praktisch ganz. Im Startgebiet (Nordsaum, Waldweg, Nordwald, Osthang) sind Bäume gleichmäßig statt gehäuft gestreut.

## Beispielbilder

| Befund | Bild |
|---|---|
| Schräge, ungeordnete Wege (Ockerlande, 53 % schräg) | ![Wege](leitfaden/beispiel_wege_schraeg.png) |
| Ortsordnung Waldmark: Stationen nach Haus verteilt | ![Waldmark](leitfaden/beispiel_ortsordnung_waldmark.png) |
| Stadtvorlage Waldmark (organische Stadt, Zaunring, 2 Tore) | ![Vorlage](leitfaden/beispiel_stadtvorlage_waldmark.png) |
| Mauer/Zaun um die ganze Ortschaft (Vorschau) | ![Zaun](leitfaden/beispiel_mauer_ortschaft.png) |

# Überarbeitungsplan je Region

Nach Freigabe und **nach dem 14.12.**, Region für Region. „Fehlt" heißt: bräuchten wir noch (Entscheidung Julian, Namen kommen dann in den KANON).

| Region | Heute | Überarbeitung | Fehlt | Schätzung |
|---|---|---|---|---|
| Grenzland (Start) | Waldmark 21 Häuser, Graufurt 11, Weidenhain 35, Rabenmoor 9; Bäume gleichmäßig gestreut | Waldmark nicht nach Skizze, sondern allgemein strukturierter (Entscheidung Julian 10.12.: Städte, Dörfer und Höfe klar geordnet statt wahllos; Stationen in Häusern); Verbindung Waldmark–Osthof (Osttor und Weg); Graufurt auf Stadtgröße mit Straßenkreuz und Platz; Weidenhain ist für ein Dorf groß genug, Dorfstraße ordnen; Wälder zu Waldstücken | Wahrzeichen Waldmark (Halle am Platz), Graufurt +15–20 Häuser | 4–5 Tage |
| Smaragdküste | Kielmund und Lehmfurt nur 81 Felder auseinander, 5–8 Bauarten gemischt | Lehmfurt als Vorstadt von Kielmund führen oder klar trennen; Küstenbauart durchziehen; Küstenstraße als Stamm, Dörfer als Abzweige | Pfahlhäuser, Bootsschuppen (Modelle) | 3 Tage |
| Fahle Weiten | 4 Dörfer, keine Stadt, gut verteilt; 3–5 Bauarten | Moorbauart durchziehen; ein Stammweg Hügelgrund–Kohlstatt–Heidrast–Grauwacht | Wahrzeichen (Nebelwarte); Heidrast (19 Häuser) könnte Marktort werden | 2 Tage |
| Frostkrone | 52 % des Landes weiter als 400 Felder von einer Siedlung; 6 Bauarten in Grauwacht | Stein-Bauart; Grauwacht ordnen (Straßenkreuz, Platz) | **2 Dörfer im Norden** (Küste und Schneegrenze), Wahrzeichen | 3–4 Tage |
| Hochlande | Steinhag groß (um 90 Häuser im Umkreis), sonst nichts: 56 % des Landes weiter als 400 Felder | Steinhag in Viertel gliedern; Passstraße nach Osten als Stamm | **2–3 Dörfer im Osten und Nordosten**, Passburg als Wahrzeichen | 4 Tage |
| Drachenarm | ganz leer (kein Ort, 100 % Lücke) | erst Konzept | **1 Hafendorf + 1 Weiler**, oder bewusst Wildnis lassen | 3 Tage, nach Entscheidung |
| Glutsande | Glutbrunn nur 12 Häuser, 307 Felder bis zum nächsten Dorf; bis 8 Bauarten | Glutbrunn auf Stadtgröße (Platz mit Brunnen, Basar); Ocker-Bauart; Karawanenstraße als Stamm | **1 Dorf zwischen Glutbrunn und Graufurt**, 1 zwischen Glutbrunn und Rotlehm; Basar-Stand, Zisterne (Modelle) | 4 Tage |
| Ockerlande | Rotbucht 18 Häuser, Dörfer mit 5–10 Häusern in einer Reihe; Süden und Ostinsel leer | Dörfer von der Häuserzeile zum Dorf mit Platz; Rotbucht auf Stadtgröße mit Hafen | **1 Dorf im Süden, 1 auf der Ostinsel**; Wahrzeichen (Brunnenturm) | 4 Tage |
| Übergänge | Boden meist weich, Bau- und Baumarten wechseln hart | Grenzorte (Zollhaus, Rasthaus) an den Stammwegen, Mischzonen 16–32 Felder | 2–3 Grenzorte | 2 Tage |

Summe: rund 10 neue kleine Siedlungen, 4 Städte auf Stadtgröße bringen (Waldmark, Graufurt, Glutbrunn, Rotbucht), Bauarten je Region bereinigen, Wege je Region zu Stamm und Abzweigen bündeln. Reihenfolge nach Sichtbarkeit: Grenzland → Smaragdküste → Glutsande → Fahle Weiten → Frostkrone → Hochlande → Ockerlande → Drachenarm → Übergänge. Gesamt grob 5–6 Wochen Weltarbeit, dazu Modelle von Figuren.

Offene Entscheidungen für Julian: 0. Dichte: (a) Kernland verdichten (Grenzland, Smaragdküste, Glutsande-West auf Vorbilddichte, rund 20–25 neue Dörfer und Weiler, viele aus vorhandenen Gehöften) und den Rand bewusst als Wildnis mit wenigen Stützpunkten lassen, (b) überall auf 200 Felder (rund 65 Siedlungen), oder (c) Land verkleinern. Empfehlung Welt: (a). 1. Zielgröße „Stadt = 30–45 Häuser" so richtig? 2. Neue Dörfer im Norden und Osten ja oder nein (und Drachenarm besiedeln oder Wildnis)? 3. Lehmfurt als Vorstadt von Kielmund oder eigenes Dorf weiter weg?

Dazu Tests: „Werkbank und Stofftisch nie im selben Haus", „Wege enden an Tor oder Ort", „keine Siedlung weiter als 300 Felder".
