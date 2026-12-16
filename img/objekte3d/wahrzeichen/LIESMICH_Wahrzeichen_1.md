# Wahrzeichen, Lieferung 1: Leuchtfeuer, Stein der Wacht, Splitterkrater, Wachtposten-Ruine

Stand 16.12. · Nach der Wunschliste der Leitstelle (Reihenfolge 1–3).
Code: `wz_basis.py` (gemeinsam), `leuchtfeuer.py`, `gruppe2.py`, `export_wz1.py`, `export_wz2.py`, `render_wz.py`

## Für alle Stücke
- **Maßstab und Achsen:** 1 Einheit = 1 m. Ursprung am Boden in der Mitte, vorn = −Y in Blender (+Z in glTF). Der tiefste Punkt liegt auf 0 (geprüft).
- **Knoten:**
  - `<Name>_Netz`: feste Geometrie.
  - `<Name>.<teil>`: Leuchtflächen und Zustände, Ursprung am Drehpunkt.
  - `<Name>_kol<i>-convcolonly`: konvexe Kollision. Begehbare Flächen (Treppe, Umgang, Pflaster, Plattenrund) sind eigene flache Hüllen.
  - `<Name>.<punkt>`: Hilfspunkte als Empties.
- **Materialien:** `Props_Matt`, `Props_Metall`, `Props_Glut` (Leuchtfläche, Farbe aus COLOR_0, das Spiel steuert die Stärke) und `Props_Glas` (nur beim Leuchtfeuer, durchscheinend). Splitterlicht ist **grün**.
- **Fernstufe:** Jedes Stück hat `<Name>_Fern` (≤ 3.500 Dreiecke) mit denselben Leucht-Knoten, aber ohne Kollision.
- **Dateien:** `*.glb` (roh), `meshopt/*.glb` (fürs Spiel), `<gruppe>.json` (Maße, Knoten, Punkte, Kollision, QA), `bilder/*.jpg`.

## 1. Leuchtfeuer von Ankerholm (`leuchtfeuer/`)

| Stück | Dreiecke | meshopt | Maße B × T × H |
|---|---|---|---|
| Leuchtfeuer | 5.247 | 125 KB | 7,4 × 7,6 × 15,1 m |
| Leuchtfeuer_Fern | 1.278 | 47 KB | 7,4 × 7,2 × 14,4 m |

- **Turm:** 16-eckiger Schaft aus grauem Bruchstein im Läuferverband, 6 m Durchmesser unten, 11 m hoch.
  - Unten Algen- und Moosrand, Salzkruste in hellen Flecken, grüne Patina-Laufspuren unter dem Laternenhaus.
  - Zwei Gurtgesimse, fünf Schlitzfenster, Rundbogentür mit Eisenbändern (vorn).
  - Wappen der Wacht (Turm über drei Wellen) in Stein unter dem Umgang.
- **Treppe:** Außen eine Wendeltreppe mit 44 Stufen und 1,25 Umläufen, Eisengeländer. Sie endet durch eine Aussparung im Umgang (Kopffreiheit).
- **Oben:** Umgang auf Konsolen mit Brüstung. Laternenhaus Ø 3,5 m aus patiniertem Messing mit Sprossenglas, drei Scheiben haben ausgebrochene Stücke. Zeltdach, Knauf, Wetterfahne (Fisch).
- **Knoten:**
  - `Leuchtfeuer.licht_oel`: kleine gelbe Flamme, Anfangszustand.
  - `Leuchtfeuer.licht_erwacht`: grüner Splitterkristall in der Schale. Zum Quest-Abschluss umschalten (oel aus, erwacht an).
  - `Leuchtfeuer.siegel`: Zeichen auf dem Siegelstein am Fuß, links vor der Tür. Zum Glühen beim Berühren.
- **Punkte:** `licht` (Punktlicht), `stehplatz` (vor dem Siegelstein), `tuer`, `treppe_unten`, `treppe_oben`.

## 5. Stein der Wacht (`stein_der_wacht/`)

| Stück | Dreiecke | meshopt |
|---|---|---|
| Stein_der_Wacht | 2.188 | 62 KB |
| Stein_der_Wacht_Fern | 376 | 10 KB |

- Mittelstein 3,5 m (dunkler Siegelstein) mit grünen Adern und dem Wachtzeichen vorn, alles als Knoten **`Stein_der_Wacht.adern`** fürs Glühen beim Erwachen.
- Plattenrund Ø 5 m als Erscheinungsplatz: Punkt **`erscheinen`** vor dem Mittelstein, Blick nach vorn (−Y).
- Außenkreis Ø ~8,5 m aus acht Steinen, davon einer umgestürzt. Vorn ist eine Lücke als Zugang. Auf drei Steinen sind Wachtzeichen eingeritzt (dunkel). Moos auf den Oberseiten.

## 9. Splitterkrater (`splitterkrater/`)

| Stück | Ø innen / außen | Kristall | Dreiecke nah / fern | meshopt nah |
|---|---|---|---|---|
| Splitterkrater_Klein | 6 / 8,7 m | 2 m | 1.180 / 274 | 49 KB |
| Splitterkrater_Mittel | 12 / 17,4 m | 4 m | 1.670 / 274 | 69 KB |
| Splitterkrater_Gross | 18 / 26 m | 6 m | 1.670 / 274 | 69 KB |

- **Form:** Aufgeworfener Wall, Mulde etwa auf Bodenhöhe. Der Rand läuft flach auf 0 aus und passt so in jedes Gelände.
- **Kristalle:** Großer grüner Kristall schräg im Hügel, drei Nebenkristalle, kleine Splitter im Wall. Alle Kristalle sind Leuchtflächen (`Props_Glut`), zur Spitze heller.
- **Boden:** Verkohlte Mitte mit Brandstreifen, Asche, verkohlte Wurzeln, dunkle Brocken.
- **Kollision:** Der Wall ist in Sektoren aufgeteilt (begehbar), dazu der Hauptkristall.

## 10. Wachtposten-Ruine (`wachtposten/`)
Ein Grundmodell mit drei Fassungen. Hof 12,8 × 12,8 m, Turmstumpf bis 7,2 m (hinten links, begehbar durch die Tür), Tor vorn, Bresche rechts mit Schutt. Der Hof ist gepflastert, etwa jede fünfte Platte fehlt.

| Stück | Dreiecke | meshopt | Besonderheit |
|---|---|---|---|
| Wachtposten_Glutwacht | 6.028 | 138 KB | Sandstein, Sandverwehungen, Sand am Mauerfuß |
| Wachtposten_Eiswacht | 6.130 | 144 KB | grauer Stein, Schnee auf den Mauerkronen, Schneeverwehungen, Eisflächen im Hof |
| Wachtposten_Passwacht | 5.678 | 134 KB | Granit mit Moos auf Kronen und am Mauerfuß |
| je `_Fern` | ≈ 600 | 8 KB | |

- Im Hof steht ein **erloschener Siegelstein** mit Riss. Das Zeichen ist Knoten `Wachtposten_<Fassung>.siegel`, mit `Props_Glut`, aber dunkel eingefärbt: Das Spiel kann es später „wiedererwecken“. Davor liegt der Punkt `stehplatz`.
- Kollision: jedes Mauerstück in senkrechten Streifen entlang der Bruchkante, Turm, Hofpflaster.

## Prüfung (alle 16 Stücke bestanden)
- Z-Fighting exakt (Schnittfläche > 1 mm²): 0. Sich ausschließende Zustände (Öl/erwacht) sind ausgenommen.
- Rückseiten von außen (1.100–2.900 Strahlen je Stück): 0
- Tiefster Punkt 0, Dreiecke im Budget (nah ≤ 12.000, fern ≤ 3.500)

## Hinweise für Welt & Werkstatt
- **Leuchtfeuer:** Für die Klippe ist ein Sockel nötig. Der Turm steht auf einer ebenen Fläche (Ø 7,5 m mit Treppe).
- **Splitterkrater:** Die Mulde liegt etwas über 0. Beim Einsetzen 10–30 cm in den Boden senken, dann verschwindet der Rand ganz im Gelände.
- **Props_Glas:** Braucht im Spiel Alpha-Blending (Alpha 0,12, einseitig aus).
