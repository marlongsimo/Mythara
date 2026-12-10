# Welt-Leitfaden

Gegenstück zum [Stil-Leitfaden](../stil/STILLEITFADEN.md): der Stil-Leitfaden sagt, **wie** etwas aussieht, der Welt-Leitfaden sagt, **wo und in welcher Ordnung** es steht. Ziel: Die Welt wirkt gebaut und geplant, nicht zusammengewürfelt.
Stand 10.12.2026 · Rolle Welt · Entwurf zur Freigabe durch Julian. Zuerst nur Leitfaden und Bestandsaufnahme, es wird nichts umgebaut.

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

Ordnungsregeln:
- **Richtung:** Wege laufen in N/O/S/W-Abschnitten mit sauberen Knicken; Diagonalen nur als kurze Übergänge (heute sind im Mittel 32 % der Wegschritte schräg, Ziel unter 15 %).
- **Wenige Wege, klare Kreuzungen:** Verbindungen bündeln statt parallel führen; Kreuzungen rechtwinklig, mit Wegweiser. Gabelungen nur an Stellen, wo Rang oder Ziel wechselt.
- **Wege enden an Toren:** Jede Siedlung mit Mauer oder Zaun hat Tore genau dort, wo Wege ankommen; kein Weg endet an der Mauer, keiner läuft durch ein Haus.
- Brücken und Rampen schließen bündig an den Weg an (Höhe und Breite).

## 3. Siedlungsgrößen

| Art | Größe | Mindestausstattung | Umland |
|---|---|---|---|
| Stadt | ab 120×120 Felder | zusammenhängende Mauer mit mindestens 2 Toren, Bank, Händler, Handwerk (Werkbank und Stofftisch in **verschiedenen** Häusern), Wegstein, Marktplatz | Felder, Weiden, Hafen oder Mine je nach Region |
| Dorf | 50–90 Felder | Zaun oder Hecke, Brunnen, Wirtshaus, ein Händler, 8–20 Häuser | Felder und Weiden |
| Weiler | 20–40 Felder | 3–7 Häuser, Brunnen oder Wegschrein | Gärten, Weide |
| Einzelhof | 10–20 Felder | Haupthaus, Scheune, Zaun | Acker |

Regel für Stationen (Werkbank, Stofftisch, Esse, Amboss, Herd, Kessel): immer in einem Haus, nie Werkbank und Stofftisch im selben. Die Mauer umschließt die **ganze** Ortschaft als geschlossener Ring; Zaun und Mauer enden aufeinander und passen an Brücken bündig an.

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

Gemessen an 51 Gebieten (Festland-Blöcke und Einzelgebiete). Kriterien: Bauarten-Mix je Gebiet (Stilmix), Baumstreuung (Clark-Evans), Anteil schräger Wegschritte, Wahrzeichen, Randhärte. Zahlen: `doku/welt/leitfaden/`-Skripte im Arbeitsordner, Rohdaten auf Wunsch.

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

# Plan

Umbau Region für Region, **nach Freigabe und nach dem 14.12.**, nichts davon sichtbar vorher. Reihenfolge nach Sichtbarkeit für Spielende:

| Schritt | Gebiet | Inhalt | Schätzung |
|---|---|---|---|
| 1 | Waldmark | Zaunring nach Skizze, Osttor und Weg, Stationen in Häuser (Werkbank/Stofftisch getrennt) | 1–2 Tage |
| 2 | Weidenhain, Graufurt | Stadtvorlage und Mauer, Bauarten vereinheitlichen | je 1 Tag |
| 3 | Startgebiet (Wälder, Osthof, Westmark) | Waldstücke gehäuft statt gestreut, Wege entzerren | 2 Tage |
| 4 | Smaragdküste | Bauarten auf Kielmund/Küste, Wege, Hafenumland | 2–3 Tage |
| 5 | Glutsande + Ockerlande | Ocker-Bauart durchziehen, Wege, Wahrzeichen | 3 Tage |
| 6 | Hochlande + Frostkrone | Stein-Bauarten trennen, Passstraße, Wahrzeichen | 3 Tage |
| 7 | Fahle Weiten | Moorbauart, Wege, Wahrzeichen | 2 Tage |
| 8 | Übergangszonen | Ränder mischen | 2 Tage |

Zusätzlich offene Punkte: neue Modelle laut Tabelle (Figuren), ein Test „Werkbank und Stofftisch nie im selben Haus", Wege-Test (Anteil schräg, Enden an Toren).
