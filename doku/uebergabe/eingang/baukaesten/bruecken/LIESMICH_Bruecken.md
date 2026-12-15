# Riftmere – Brücken- und Wasserbaukasten

Stand: 15.12.2026 (erste Fassung). Teil der Gebäudepipeline (`riftmere_bau/`), gleiche Farben, gleiche Abnutzung (Eckenfarbe `COLOR_0`, Tönung je Bohle und Stein, Spritzwasser, Moos) und gleiche Steinlagen wie Häuser und Mauern. Die Inselbrücke bleibt unverändert; Castle-Grounds-Teile sind nicht enthalten.

## 1. Konvention

- **Achse:** Ein Strecken-Modul läuft entlang x von −L/2 bis +L/2, die Brückenmitte liegt auf y = 0. Blender Z oben, 1 Einheit = 1 m, glb mit Y oben.
- **Lauffläche:** eben auf **z = 0 = Geländehöhe** an beiden Ufern. Damit laufen beide Enden ohne Kante ins Gelände aus. Träger, Joche, Bögen und Pfeiler hängen darunter; das Wasser stellt das Spiel.
- **Gelände:** Das Gelände endet an den Brückenenden. Unter dem Brückenkopf darf es nicht bis z = 0 reichen, sonst liegt es deckungsgleich mit der Lauffläche (Bohlen 6 cm, also Gelände dort mindestens 7 cm tiefer oder ausgespart).
- **Brückenköpfe:** Land auf −x; am anderen Ende um 180° gedreht.
- **Breiten:** B ist die lichte Laufbreite zwischen den Geländern: 2 m (Pfad), 3 m und 4 m (Weg mit Karren). Geländer und Brüstungen stehen außerhalb von B.
- **Geländer und Brüstung:** je Seite ein eigenes Modul. Linie y = 0 an der Laufflächenkante, Lauffläche auf +y, außen −y. Links wird es mit 0° auf y = −B/2 gesetzt, rechts mit 180° auf y = +B/2.
- **Kollision** (Kinder mit Namenszusatz `-convcolonly`, wie bei den Mauern; Godot macht daraus beim Import StaticBody3D mit ConvexPolygonShape3D, dieselben Quader stehen in `bruecken.json`):
  - bekommen Quader: Geländer, Brüstungen, Endpfosten, Poller, Dalben, Wehr, Seilpfosten, Floßgeländer
  - bleiben frei: Lauffläche, Steg, Trittsteine
  - Kein Quader ragt in den Laufraum (|y| < B/2, 0–2 m Höhe).

## 2. Holzbrücke (`holz_B2/B3/B4`) und alte Moorbrücke (`moor_B2/B3`)

| Modul | Länge | Dreiecke (B2 / B4) | Inhalt |
|---|---|---|---|
| `Kopf` | 1 m | 138 / 158 | Brückenkopf am Ufer: Bohlen, Trägerenden, Auflagerstein, zwei Ufersteine je Seite |
| `Mitte_2m`, `Mitte_1m` | 2 / 1 m | 120 / 136, 72 / 88 | Querbohlen 0,25 m (6 cm dick, unruhige Enden, jede Bohle eigener Ton) auf B+1 Längsträgern |
| `Joch` | Stoß | 84 / 108 | Holm quer, 2 Pfähle (Pfad) bzw. 3 Pfähle (Weg) bis −3,2 m, Kreuzstreben |
| `Gelaender_2m`, `_1m` | 2 / 1 m | 32 | Pfosten am Modulanfang, Handlauf auf 1,0 m und Knieriegel durchlaufend; Pfosten bis an die Träger hinunter |
| `Gelaender_Ende` | Stoß | 24 | Endpfosten mit Strebe nach außen |
| `Mitte_2m_morsch` | 2 m | 144 / 160 | morsche Stelle: Bohle fehlt, zwei abgebrochene Bohlen, ein loses Brett liegt längs darüber (Oberkante 3,65 cm über der Lauffläche) |
| `Mitte_2m_loch` | 2 m | 132 / 148 | dieselbe Stelle ohne Brett (offenes Loch) |
| `Gelaender_2m_gebrochen` | 2 m | 60 | Handlauf abgebrochen, Rest hängt schräg nach außen, Knieriegel halb |

- **Moorfassung:** dieselben Maße, graues verwittertes Holz, Moos auf den Bohlen, unruhigere Bohlenenden.
- **Zustände für die Moorbrücken:**
  - Geländer gebrochen: einzelne `Gelaender_2m_gebrochen`
  - ohne Geländer: Geländermodule weglassen
  - morsch: `Mitte_2m_morsch`
- **Rabenmoor-Quest:** `Mitte_2m_morsch` und `Mitte_2m_loch` haben genau die Maße, Profile und den Ursprung von `Mitte_2m` und sind gegeneinander austauschbar (z. B. Loch offen → Brett darüber → repariert).
- **Spannweite:** Jede ganze Länge ab 2 m geht: Kopf 1 m + Mittelstücke 2/1 m + Kopf 1 m. Joche stehen an Stößen im Abstand 2–4 m (`joch_abstand`).

## 3. Steinbrücke (`quader_B3/B4`, `bruchstein_B2/B3`)

Gleiche Steinlagen wie die Quader- bzw. Bruchsteinmauern.

| Modul | Länge | Dreiecke (Quader B3) | Inhalt |
|---|---|---|---|
| `Bogen_4m` / `_6m` / `_8m` | 4 / 6 / 8 m | 412 / 612 / 840 | Bogen von Pfeilerstirn zu Pfeilerstirn: Bogensteine auf beiden Stirnen (Schlussstein betont), Steinlagen über dem Bogenrücken, Leibung, Pflasterplatten, Gesimsband |
| `Pfeiler` | 2 m | 678 | Pfeiler bis −6 m mit spitzen Vorköpfen auf beiden Seiten, Kämpfersteine, Steinlagen auch auf den Stirnen unter den Bögen |
| `Kopf` | 2 m | 660 | Widerlager (Land auf −x) mit Flügelmauern am Ufer entlang, Krone fällt von 0 auf −1,6 m |
| `Bruestung_2m`, `_1m` | 2 / 1 m | 96, 56 | Brüstung 0,4 m dick, 0,97 m hoch, Steinlagen innen und außen, Abdeckplatte |
| `Bruestung_Ende` | Stoß | 24 | Endpfeiler (Prellstein) mit Kappe |

**Bögen:**
- Alle Bögen haben denselben Kämpfer (−2,75 m) und denselben Scheitel (Leibung −0,75 m, Bogenrücken −0,30 m). Deshalb passt jeder Pfeiler zwischen beliebige Spannweiten.
- 4 m ist ein Halbkreis, 6 m und 8 m sind Segmentbögen.

**Gesamtlänge:** 2 + Bögen + 2 m je Pfeiler + 2. Beispiel: 6 | 8 | 6 ergibt 28 m.

**Wasserhöhe:** Unter dem Bogen ist 2 m lichte Höhe über dem Kämpfer. Damit die Bögen sichtbar sind, sollte das Wasser bei etwa −2,5 m oder tiefer liegen (Hochland mit Schlucht oder tief eingeschnittenem Fluss). Liegt das Wasser nur knapp unter dem Ufer, passt die Holzbrücke besser.

## 4. Steg und Anleger (`steg_B2/B3`)

| Modul | Dreiecke | Inhalt |
|---|---|---|
| `Kopf`, `Mitte_2m/_1m`, `Joch` | wie Holzbrücke | Steg vom Ufer aufs Wasser, Joch alle 2 m |
| `Ende` | 202 | Stegkopf mit Stirnbrett und zwei Dalben an den Ecken (1 m hoch, Tauwicklung); Kollision je Dalbe |
| `Poller` | 62 | Holzpoller mit Eisenkappe auf einem Kragholz außen an der Stegkante; Kollision |
| `Leiter` | 108 | Leiter außen an der Kante hinunter bis −2,2 m |

Der Steg hat kein Geländer. Die Lauffläche bleibt bis an die Kante frei. Poller sitzen außerhalb der Laufbreite.

## 5. Kleinkram am Wasser (`wasser`)

| Modul | Dreiecke | Inhalt |
|---|---|---|
| `Wehr_2m`, `Wehr_4m` | 1.162, 1.362 | Wehr mit Schütz über einen 2 bzw. 4 m breiten Graben (Achse x quer zum Wasser): Bruchsteinwangen mit Abdeckplatte, Sohle, Fachbaum, Griessäulen, Schütztafeln aus vier Bohlen, Holm, Zahnstange und Handrad je Feld; Kollisionsblock über das ganze Wehr |
| `Trittstein_1/2/3` | 44 | flache Bruchsteine mit ebener Oberseite auf z = 0, Fuß 0,5 m tiefer, drei Größen; ohne Kollision (begehbar) |
| `Faehre_Floss` | 680 | Floß 5 × 3 m aus zehn Stämmen mit Bohlendeck (z = 0), Geländer an den Längsseiten, zwei Seilführungen mit Rolle (Seil auf 1,2 m, 0,2 m neben dem Floß) |
| `Seilpfosten` | 74 | Pfosten mit Strebe am Ufer; das Seil kommt bei (0, 0, 1,2) an |
| `Faehrseil_1m` | 12 | Seilstück, offene Enden, aneinanderreihen |

Trittsteine liegen in der Bibliothek schon vor. Diese hier haben die Steinfarben der Pipeline; welche Fassung gesetzt wird, entscheidet das Spiel.

## 6. Generatoren (`bruecken.py`)

```python
kit = bruecken.baukasten(coll, 'holz_B3')          # alle Module einer Art
bruecken.holzbruecke(coll, kit, laenge=10, B=3, joch_abstand=2,
                     gelaender=('links', 'rechts'), morsch=[4], loch=[], gebrochen=[('rechts', 6)])
bruecken.steinbruecke(coll, kit_stein, felder=[6, 8, 6], B=4, bruestung=True)
bruecken.steg(coll, kit_steg, laenge=12, B=3, poller_alle=3, leiter_bei=8)
bruecken.wasserplatz(coll, kit_wasser)              # Wehre, Trittsteinreihe, Fähre mit Seil
```

- Positionen (`morsch`, `loch`, `gebrochen`) zählen in Metern ab dem Brückenanfang und meinen ein 2-m-Stück. `offset=(x, y)` verschiebt.
- Farben werden wie bei den Häusern in Weltkoordinaten gerechnet. Die nasse Zone (Spritzwasser) beginnt an der angenommenen Wasserlinie −0,8 m.

## 7. QA (`qa_bruecken.py` → `bruecken/qa_bruecken.json`): bestanden

**Prüfumfang:**
- 104 Module
- 10 Beispiele: Holz Pfad 8 m, Holz Weg 12 m, drei Moorbrücken, Quader 6 | 8 | 6, Bruchstein 4 | 6, Bruchstein-Pfad 8, Hafensteg 12 m, Fischersteg 6 m
- der Wasserplatz

| Prüfung | Ergebnis |
|---|---|
| nicht-mannigfaltige Kanten, entartete Flächen | 0 |
| Anschlussprofile gleich (Holz: Kopf und alle Mittelstücke; Stein: oberhalb des Kämpfers Bögen, Pfeiler, Kopf) | ja, alle Arten |
| Z-Fighting (geschlossen gebaut) | 0 |
| offene Stirnen, die weder am Nachbarn liegen noch in einem Teil stecken | 0 |
| Strahlen von außen, auch flach über dem Wasser: erster Treffer nie eine Rückseite | 0 |
| Lauffläche: Raster auf jeder Bohle bzw. Platte (alle 0,25 m längs, 0,2 m quer), Treffer auf z = 0 ± 3 mm | ja, auch an beiden Enden |
| Kollision im Laufraum | 0 Quader |
| Geländer dicht: Querstrahl alle 10 cm in 0,3 / 0,7 / 0,95 m Höhe trifft einen Quader | ja (auch bei gebrochenem Geländer) |
| lichte Breite zwischen den Kollisionen | ≥ B |
| Trittsteine: Oberseite auf z = 0 | ja |

Ausnahme in der Laufflächenprüfung: Nur die morschen Felder dürfen ein Loch und das lose Brett haben. Auch das gebrochene Geländer behält seinen vollen Kollisionsquader, damit niemand ins Wasser fällt.

**Gegenprobe:** Alle 9 eingebauten Fehler werden erkannt:
- fehlendes Mittelstück
- Mittelstück 1 cm zu hoch
- fehlendes Geländerfeld
- Geländer 20 cm nach innen versetzt (Kollision im Laufraum)
- fehlender Brückenkopf
- fehlender Pfeiler
- Bogen 2 cm zu tief
- fehlendes Brüstungsende
- fehlender Stegkopf

Im Lauf gefunden und behoben:
- Handlauf offen am eigenen Pfosten
- Gesims offen am Landende
- Endpfeiler und Brüstung deckungsgleich
- Bogenkern falsch herum ausgerichtet
- Floßhandlauf bündig mit dem Eckpfosten
- Trittstein unten offen

## 8. Dreiecke je Beispiel

| Beispiel | Dreiecke |
|---|---|
| Holzbrücke Pfad 2 m, 8 m lang | 1.108 |
| Holzbrücke Weg 4 m, 12 m lang | 1.860 |
| Moorbrücke, Geländer gebrochen, 10 m | 1.432 |
| Moorbrücke ohne Geländer, 8 m | 804 |
| Moorbrücke morsch, 3 m breit, 9 m | 1.504 |
| Steinbrücke Quader 4 m, 6 – 8 – 6 (28 m) | 7.964 |
| Steinbrücke Bruchstein 3 m, 4 – 6 (16 m) | 7.204 |
| Steinbrücke Bruchstein Pfad, ein Bogen 8 m (12 m) | 4.918 |
| Hafensteg 3 m × 12 m mit Pollern und Leiter | 1.726 |
| Fischersteg 2 m × 6 m | 664 |
| Wasserplatz (2 Wehre, 6 Trittsteine, Fähre mit 14 m Seil) | 3.784 |

Die Steinbrücken sind schwer, weil jeder Stein der Stirnmauern und Pfeiler einzeln gebaut ist, wie bei den Mauern. Die Pfeiler reichen bis −6 m; was im Gelände steckt, kann das Spiel abschneiden.

## 9. Offen

- Keine Fernstufe für Brücken (Holzbrücken sind ohnehin leicht; Steinbrücken bei Bedarf als nächster Schritt).
- **Wasserhöhe angenommen:** −0,8 m nur für die nasse Zone der Färbung. Die Steinbögen brauchen tieferes Wasser (siehe oben).
- Keine Kurven und keine Schrägen: Brücken sind gerade und eben. Eine gewölbte Bogenbrücke gibt es bewusst nicht (Vorgabe: ebene Lauffläche).
- **Morsches Brett:** liegt 3,65 cm über der Lauffläche. Soll es bündig sein, wäre das eine kleine Änderung.
- Die Fähre hat keine Animation. Seil und Floß sind getrennte Teile, das Floß fährt entlang x unter dem Seil.
- **Nord–Süd-Brücken:** einfach um 90° drehen.
- Kein Engine-Test in Godot.

## 10. Dateien

- `bruecken/module/<art>/*.glb`: 104 Module mit Kollisionskindern
- `bruecken/beispiele/Beispiel_*.glb`: 10 Brücken und Stege und der Wasserplatz
- `bruecken/bruecken.json`: Konvention, je Modul Art, Familie, Länge, Dreiecke, Kollisionsquader
- `bruecken/qa_bruecken.json`
- **Bilder:**
  - `bilder/bruecken_holz.png`, `bruecken_moor.png`, `bruecken_moor_nah.png` (morsche Stelle, gebrochenes Geländer)
  - `bilder/bruecken_stein.png`, `bruecken_steg.png`, `bruecken_wasser.png`
- **Code:** `bruecken.py`, `qa_bruecken.py`, `export_bruecken.py`, `render_bruecken.py` (nutzen `geo`, `farbe`, `mauern`, `qa`, `build`, `haus`)
- **Ablauf:** `python3 export_bruecken.py`, `python3 qa_bruecken.py`, `python3 render_bruecken.py`
