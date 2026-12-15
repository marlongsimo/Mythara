# Riftmere – Hafenbaukasten

Stand: 15.12.2026 (erste Fassung). Baut auf dem Brückenbaukasten (`claude/Brueckenbaukasten.md`) auf: gleiche Bohlen, Joche, Poller, Farben, Abnutzung und dieselben Quader- und Bruchsteinlagen wie Mauern und Steinbrücken. Gedacht für Kielmund, Haferstedt, Ankerholm, Rotbucht (Kai und breite Stege) und die Fischerstellen (schmale Stege, Plattformen).

## 1. Konvention

- **Lauffläche** eben auf **z = 0 = Geländehöhe**. Holz hängt darunter (Pfähle bis −3,2 m), Kaimauern reichen bis −4 m. Das Wasser stellt das Spiel.
- **Stege** laufen entlang x. Ihr Kopf am Ufer hat das Land auf −x. Sie stoßen ohne Zwischenstück an Plattformen oder an die Kaimauer.
- **Plattformen** `Platte_{a}x{b}`: a m entlang x, b m entlang y, Mitte im Ursprung, alle Ränder geschlossen. An jeder Kante kann an jeder ganzen Stelle ein Steg anschließen. Ein Satz Plattformen ersetzt damit alle Formstücke: Abzweig, T-Kopf, L-Kopf, Kreuz, Ladefläche.
- **Kaimauer:** Modul entlang x, Mauerflucht auf y = 0, Wasser −y, Land +y.
  - Oberkante z = 0, Decksteine (0,55 m) und Hinterpflaster reichen bis y = 1, dahinter beginnt das Gelände. Gelände darf nicht über die Kaimauer laufen, sonst liegt es deckungsgleich auf z = 0.
  - Ecken belegen je 1 m beider Mauerzüge. Ein offener Zug endet mit einem 0,5-m-Abschluss im Gelände.
- **Kollision:**
  - Quader (`-convcolonly`, wie bei Mauern und Brücken) haben: Poller (Holz und Guss), Dalben am Stegkopf, Ladekran, Netzgestell.
  - Stege, Plattformen und Kai bleiben frei begehbar. Keiner ihrer Quader ragt in eine Lauffläche.

## 2. Breite Stege (`steg_B2` … `steg_B6`)

| Modul | Dreiecke B4 / B5 / B6 | Inhalt |
|---|---|---|
| `Kopf` | 158 / 168 / 178 | Uferkopf 1 m mit Auflagerstein |
| `Mitte_2m`, `Mitte_1m` | 136 / 144 / 152 | Querbohlen auf B+1 Längsträgern |
| `Joch` | 108 / 132 / 132 | Holm, 3 Pfähle (B4) bzw. 4 Pfähle (B5, B6), Kreuzstreben |
| `Ende` | 222 / 232 / 242 | Stegkopf mit Stirnbrett und zwei Dalben |
| `Poller`, `Leiter` | 62, 108 | Holzpoller auf Kragholz außen an der Kante, Leiter zum Wasser |

B2 und B3 wie im Brückenbaukasten. B4 bis B6 sind breit genug für Karren und Ladegut.

## 3. Plattformen, T- und L-Köpfe, Abzweige (`platten`)

`Platte_2x2`, `3x3`, `4x4`, `5x5`, `6x6`, `4x6`, `4x8`, `6x8`, `8x8`, `4x12`, `6x10` (gedreht für die andere Lage).

Aufbau:
- Bohlen im 0,25-m-Raster, Stöße alle 3 m und je Reihe um 1,5 m versetzt, immer über einem Träger
- Längsträger alle 1 m, Randbalken an den Enden
- Holme mit Pfählen höchstens gut 2 m auseinander

Dreiecke: 276 (2×2), 720 (4×4), 1.260 (6×6), 1.584 (4×12), 1.944 (8×8).

| Form | So gebaut |
|---|---|
| Abzweig, Kreuz, L-Ecke | `Platte_{B}x{B}` als Knoten, Stege an zwei, drei oder vier Seiten |
| T-Kopf | lange Platte quer zum Steg, z. B. `Platte_4x12` um 90° gedreht am Ende eines 5-m-Stegs |
| L-Kopf | Platte, an deren Ende der Steg seitlich ankommt |
| Ladefläche | `Platte_6x6`, `6x8`, `8x8` |

## 4. Kaimauer (`kai_quader`, `kai_bruchstein`)

| Modul | Dreiecke Quader / Bruchstein | Inhalt |
|---|---|---|
| `Kai_2m`, `Kai_1m` | 244 / 414, 120 / 210 | Kern bis −4 m, Steinlagen auf der Flucht, Decksteine je 1 m (jeder Stein eigener Ton), Hinterpflaster |
| `Kai_Ecke_aussen` | 238 / 488 | Außenecke 1 × 1 m mit Eckstein |
| `Kai_Ecke_innen` | 244 / 424 | Innenecke (L-förmig, je 1 m beider Züge) mit Deckstein über Eck |
| `Kai_Treppe_4m` | 612 / 962 | Kaimauer 4 m mit vorgesetzter Treppe: Podest auf z = 0, zwölf Stufen à 0,2 m bis −2,4 m |
| `Kai_Abschluss` | – | Ende eines offenen Zugs ins Gelände (0,5 m) |
| `Kai_Ring` | 92 | eiserner Festmachring mit Platte an der Flucht, 0,66 m unter der Kante |
| `Kai_Poller` | 108 | Gusspoller auf dem Deckstein, Kollision |
| `Kai_Leiter` | 156 | eiserne Leiter bis −3 m, Bügel 0,45 m über der Kante |

Der Generator legt Ringe alle 4 m und Poller alle 8 m und hält dabei Abstand zu den Treppen.

## 5. Hafen-Kleinkram (`kram`)

| Modul | Dreiecke | Inhalt |
|---|---|---|
| `Taurolle` | 396 | drei Taulagen um einen Kern |
| `Fender` | 104 | Taufender, hängt außen an einer Kante (Linie y = 0) |
| `Ladekran` | 288 | Drehkran auf Steinfuß: Mast 4,6 m, Ausleger 3,5 m nach −y übers Wasser, Strebe, Rolle, Seil mit Haken, Seilwinde mit Kurbel; Kollision Fuß und Mast |
| `Fischreuse` | 260 | Weidenreuse mit Reifen und Einschlupf |
| `Netzgestell` | 252 | zwei Pfosten, Querstange auf 2 m, Netz beidseitig in Bahnen, Korkschwimmer; Kollision |

## 6. Generator (`hafen.Anlage`)

```python
a = hafen.Anlage(coll, kits, 'Kielmund')
a.kai('quader', [(-6, 6), (-6, 0), (20, 0), (20, -4), (26, -4)], treppen=[(1, 19)], leitern=[(1, 10)])
a.steg(5, (8, 0), 270, 6, anfang='kai', ende='platte')        # Steg 5 m breit vom Kai
a.platte(4, 12, (8, -8), rot=90)                              # T-Kopf
a.steg(4, (14, -8), 0, 6, anfang='platte', ende='platte')     # Arm zur Ladefläche
a.platte(6, 8, (23, -10))
a.kram('Ladekran', 24.2, -12.6)
```

**Kaimauer:**
- Linienzug mit dem Land links der Laufrichtung.
- Ecken entstehen an jedem Knick von selbst (außen oder innen), offene Enden bekommen einen Abschluss.
- `treppen` und `leitern` werden als (Kante, Abstand) angegeben.

**Stege:**
- Start ist der Punkt auf der Stegachse an der Anschlusskante, Richtung 0/90/180/270.
- `anfang`: `land`, `kai` oder `platte`.
- `ende`: `frei` (Stegkopf mit Dalben), `land` oder `platte`.
- Joche stehen alle 2 m.

**Kleinkram:** Poller und Fender setzt man an die Kante (`put('steg_B3', 'Poller', x, y, rot)`, Rotation so, dass außen −y lokal ist).

**Beispiele:**
- `Fischerhafen`: Ufersteg 3 m, Knoten 3 × 3 mit zwei Seitenarmen 2 m, Ladefläche 6 × 6 mit Netzgestell, Reusen, Taurolle, Fendern
- `Handelshafen_Quader`: Kai 26 m mit Außen- und Innenecke, Treppe, Ringen, Pollern, Leiter und Ladekran; Steg 5 m auf einen T-Kopf 4 × 12, Arm 4 m zur Ladefläche 6 × 8 mit zweitem Kran
- `Kai_Bruchstein`: kleine Mole mit zwei Außenecken, Treppe und Fischersteg 2 m

## 7. QA (`qa_hafen.py` → `hafen/qa_hafen.json`): bestanden

| Prüfung | Ergebnis |
|---|---|
| Module: nicht-mannigfaltige Kanten, entartete Flächen | 0 |
| Anschlussprofile der Kaimauerstücke (1 m, 2 m, Treppe) gleich | ja |
| Z-Fighting (geschlossen gebaut) | 0 in allen drei Häfen |
| offene Stirnen ohne Nachbarn | 0 |
| Strahlen von außen, auch flach über dem Wasser: erster Treffer nie eine Rückseite | 0 |
| Lauffläche: auf jeder Bohle, jedem Deckstein und jeder Platte Treffer auf z = 0 ± 3 mm | ja (Fischerhafen 1.757, Handelshafen 3.614, Bruchsteinkai 544 Punkte; ausgenommen nur die Standflächen des Kleinkrams) |
| Kollision der Bauteile in einer Lauffläche | 0 |

**Gegenprobe:** Alle 5 eingebauten Fehler werden erkannt:
- fehlende Plattform
- Stegstück 1 cm zu hoch
- fehlende Kai-Innenecke
- fehlender Kai-Abschluss
- Kaimauerstück 2 cm zu tief

Im Lauf gefunden und behoben:
- Abschluss am Zuganfang zeigte zur falschen Seite
- Fugen zwischen Decksteinen ließen Stegträger ohne Halt
- Kern und Stufen unten offen (von unten sichtbar)
- Treppe und Steg lagen im Beispiel übereinander

| Beispiel | Dreiecke |
|---|---|
| Fischerhafen | 5.774 |
| Handelshafen (Quader) | 13.172 |
| Bruchsteinkai mit Fischersteg | 6.940 |

## 8. Offen

- **Kaimauer:**
  - nur gerade Züge mit rechtwinkligen Ecken
  - Decksteine bündig mit der Flucht (kein Überstand), damit Stege überall direkt anstoßen können
- **Treppe:** steht vor der Mauer (kein Einschnitt in den Kai) und hat außen keine Brüstung.
- **Plattformen:** Größen aus der Liste. Weitere sind eine Zeile in `hafen.PLATTEN`.
- **Fehlt noch:** Kisten, Fässer, Säcke (gehören eher zur Propspipeline) und Boote.
- **Kran:** ohne Drehung und Animation. Ausleger und Seil sind fest.
- Kein Engine-Test in Godot.

## 9. Dateien

- `hafen/module/<art>/*.glb`: 69 Module mit Kollisionskindern (Stege B2–B6, Platten, Kai Quader und Bruchstein, Kleinkram)
- `hafen/beispiele/Beispiel_*.glb`: drei Häfen
- `hafen/hafen.json`: Konvention, Module, Dreiecke, Kollision
- `hafen/qa_hafen.json`
- **Bilder:** `bilder/hafen_handelshafen.png`, `hafen_fischerhafen.png`, `hafen_kai_bruchstein.png`, `hafen_kram_nah.png`
- **Code:** `hafen.py`, `qa_hafen.py`, `export_hafen.py`, `render_hafen.py` (nutzen `bruecken`, `mauern`, `geo`, `farbe`, `qa`)
