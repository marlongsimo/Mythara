# Riftmere – Mauer- und Zaunbaukasten

Stand: 15.12.2026, dritte Fassung: breite Tore mit 4–6 m freier Durchfahrt. Zweite Fassung: Stadtmauern auf 1,2 m Kollisionsdicke des Spiels angepasst. Der Baukasten gehört zum Paket `riftmere_bau/` (Blender 5.3, bpy, bmesh, numpy) und nutzt dieselben Materialien, Farben und dieselbe Abnutzung wie die Gebäudepipeline (`claude/Gebaeudepipeline.md`). Er enthält keine Castle-Grounds-Teile.

## 1. Was es gibt

| Art | Präfix | Strecke | Knoten | Tore | Höhe |
|---|---|---|---|---|---|
| Quadermauer | `MauerQuader_` | `Mauer_2m`, `Mauer_1m` | `Ecke`, `Turm` | `Tor_6m`, `Tor_8m`, `Tor_10m` | Brustwehr 5,5 m, Zinnen 6,3 m, Turm 9,4 m |
| Bruchsteinmauer | `MauerBruchstein_` | wie oben | wie oben | wie oben | wie oben |
| Marmormauer | `MauerMarmor_` | wie oben | wie oben | wie oben | wie oben, mit Gesims |
| Lehm-/Fachwerkmauer | `MauerLehm_` | `Mauer_2m`, `Mauer_1m` | `Ecke` | `Tor_4m`, `Tor_6m`, `Tor_8m` mit Tordach, `Pforte_2m` | 2,3 m mit Ziegelabdeckung |
| Palisade (spitz) | `Palisade_` | `Feld_2m`, `Feld_1m` | `Ecke` (Eckpfahl) | `Tor_4m`, `Tor_6m`, `Tor_8m` mit Sturzstamm | etwa 3,0–3,5 m |
| Lattenzaun | `Lattenzaun_` | `Feld_2m`, `Feld_1m` | `Pfosten` | `Tor_1m` | 1,0 m |
| Flechtzaun | `Flechtzaun_` | `Feld_2m`, `Feld_1m` | `Pfosten` | `Tor_1m` | 1,0 m |
| Koppelzaun | `Koppelzaun_` | `Feld_2m`, `Feld_1m` | `Pfosten` | `Tor_3m` (Gatter), `Tor_5m`, `Tor_7m` (Doppelgatter) | 1,25 m |

Die Stadtmauern sind wie gewünscht nur Optik: Oben gibt es einen Wehrgang mit Zinnen außen und einer niedrigen Brüstung innen, aber keine Treppen. Die Kollision reicht bis über die Zinnen, man kommt also nicht hinauf.

## 2. Konvention

- **Achsen:** Blender Z oben, 1 Einheit = 1 m. Ein Streckenmodul läuft entlang x von −L/2 bis +L/2. Die Mauer- bzw. Zaunlinie liegt auf y = 0, außen (Feindseite, Straße) ist −y. Der Ursprung liegt am Boden in der Mitte.
- **Raster:** Knoten liegen auf ganzen Metern. Strecken laufen von Knoten zu Knoten, Ecken, Türme und Pfosten stehen auf Knoten.
- **Boden:** Alles, was im Boden steht, reicht 0,4 m unter z = 0. Leicht unebenes Gelände ist damit kein Problem.
- **Stadtmauern:**
  - Mauerdicke 1,2 m einschließlich der vorstehenden Steine, passend zur Wandkollision im Spiel. Der Kern ist 1,14 m dick.
  - Der Sockel ist 1,4 m breit und steht damit unten 10 cm je Seite über die Kollision (Fußbereich bis 0,6 m Höhe).
  - Zinnen im 1-m-Raster: Mitte auf halben Metern, 0,6 m breit.
  - Steine liegen nie über einem Modulstoß.
  - Das Anschlussprofil ist bei allen Streckenstücken einer Art gleich, auch beim Tor.
- **Zäune:** Jedes Feld bringt seinen Pfosten am Anfang (x = −L/2) mit, die Riegel laufen bis +L/2 in den nächsten Pfosten. An einem offenen Ende kommt ein `Pfosten` dazu. Ecken brauchen nichts extra, weil das nächste Feld seinen Pfosten auf den Eckknoten stellt.
- **Palisade, Mauern:**
  - An jedem Knick sitzt eine `Ecke` oder ein `Turm`, die die Modulenden verdecken. Bei Mauern gilt das auch an offenen Enden.
  - Ein Turm (4,4 × 4,4 m) deckt 2 m der Strecke ab. `strecke()` beginnt die Mauer deshalb erst 2 m hinter dem Turmknoten.
  - Zwischen Turm und Tor müssen mindestens 2 m Mauer liegen.
  - Eine `Ecke` (2 × 2 m) darf direkt an ein Tor stoßen.

## 3. Kollision (Godot)

- **Aufbau:** Jedes Modul hat einfache Quader als eigene Kindknoten mit dem Namenszusatz `-convcolonly`, zum Beispiel `MauerQuader_Mauer_2m_kol0-convcolonly`. Godot macht daraus beim Import je einen `StaticBody3D` mit `ConvexPolygonShape3D` und zeigt sie nicht an.
- **Anzahl:** Stadtmauerstücke haben genau einen Quader: 1,2 m dick (y = ±0,6), vom Boden bis über die Zinnen (6,28 m). Die übrigen Streckenstücke haben 1–2 Quader, Ecken und Türme 2. Steintore haben 15 feste Quader, dazu je Flügel einen. Pfeiler, Bogenstufen und Sturz sind ebenfalls 1,2 m dick, Bogenfeld und Anschlagleisten sitzen dünn in der Flügelebene.
- **Torflügel:** Sie tragen ihre Quader als eigene Kinder und drehen beim Öffnen mit. Wer die Flügel in Godot animiert, sollte deren Körper als `AnimatableBody3D` anlegen.
- **JSON:** Alle Quader stehen auch in `mauern.json` (lokale Grenzen x0, x1, y0, y1, z0, z1 und Elternknoten).

**Prüfung der Kollision** (`qa_mauer.py`, an allen Beispielanlagen):
- **Dicht:** Alle 10 cm entlang jeder Strecke prüft ein Querstrahl in 2–4 Höhen, ob er auf Kollision trifft (Mauern: 0,3 / 1,0 / 1,7 / 3,5 m; Zäune: 0,3 / 0,8–0,9 m). Das gilt auch für geschlossene Tore. Ergebnis: 0 Lücken.
- **Sichtbares ragt nicht weit heraus:** Höchstens 0,4 % der Eckpunkte liegen mehr als 12 cm (Zäune: 6 cm) außerhalb der Quader.
- **Offene Tore:** Freie Durchfahrt und lichte Höhe sind gemessen. Die geöffneten Flügel schneiden keine feste Kollision.

Gemessen wird bei ganz geöffneten Flügeln. Dabei zählen nur die eigenen Flügel; andere Tore der Anlage dürfen in ihren Hof schwenken.

| Tor | frei | lichte Höhe |
|---|---|---|
| Stein `Tor_6m` (Rundbogen 3,0 m) | 2,58 m | 2,6 m unter dem Kämpfer, 4,1 m im Bogen |
| Stein `Tor_8m` (Segmentbogen 4,5 m) | 4,10 m | 2,8 m unter dem Kämpfer, 3,9 m im Bogen |
| Stein `Tor_10m` (Segmentbogen 6,5 m) | 6,10 m | 2,9 m unter dem Kämpfer, 3,9 m im Bogen |
| Lehm `Tor_4m` / `Tor_6m` / `Tor_8m` | 2,78 / 4,78 / 6,78 m | 2,86 m |
| Lehm `Pforte_2m` | 0,92 m | 1,84 m |
| Palisade `Tor_4m` / `Tor_6m` / `Tor_8m` | 2,38 / 4,38 / 6,38 m | 3,45 m |
| Lattenzaun / Flechtzaun `Tor_1m` | 0,82 / 0,72 m | – |
| Koppel `Tor_3m` / `Tor_5m` / `Tor_7m` | 2,70 / 4,60 / 6,60 m | – |

Faustregel für die Wahl: Für 4 m Durchfahrt nimmt man Stein `Tor_8m`, Lehm und Palisade `Tor_6m` oder Koppel `Tor_5m`. Für 6 m Durchfahrt nimmt man Stein `Tor_10m`, Lehm und Palisade `Tor_8m` oder Koppel `Tor_7m`.

## 4. Tore

- **Knoten:** Die Flügel heißen `<Tor>.fluegel_l` und `.fluegel_r`, einflüglige Tore haben `.fluegel`. Der Ursprung liegt in der Drehachse (senkrecht, z).
- **Öffnen:** Alle Flügel öffnen nach innen (+y). Links ist die Drehung positiv, rechts negativ, jeweils bis 95°. Der Wert steht als `oeffnen_grad` in `mauern.json`.
- **Stadttor:**
  - `Tor_6m`: Rundbogen, lichte Breite 3,0 m, Kämpfer 2,6 m, Scheitel 4,1 m.
  - `Tor_8m` und `Tor_10m`: flacher Segmentbogen 4,5 m bzw. 6,5 m breit, Kämpfer 2,8 bzw. 2,9 m, Scheitel 3,9 m. So bleibt der Bogen unter dem Wehrgang.
  - Das Anschlussprofil ist bei allen drei gleich wie bei der Mauer.
  - Zwei Flügel bis Kämpferhöhe mit Brettern und drei Eisenbändern.
  - Darüber ein festes Bogenfeld aus Brettern auf einem Kämpferbalken.
  - Die Flügel haben Anschlagleisten an den Leibungen und Keilsteine auf beiden Seiten.
- **Lehmmauer:**
  - `Tor_4m`: Torpfosten mit Kopfbändern, Sturzbalken, kleines Satteldach aus Ziegeln, zwei Brettflügel mit Strebe.
  - `Pforte_2m`: Tür 1,0 × 1,84 m mit Zarge.
- **Palisade:** Zwei dicke Torpfosten mit Sturzstamm. Die Flügel bestehen aus Stämmen mit Riegeln und Strebe, ab 2 m Flügelbreite mit drei Riegeln.
- **Koppel:** `Tor_5m` und `Tor_7m` sind Doppelgatter. Den rechten Pfosten liefert das nächste Feld oder ein `Pfosten`.
- **Zäune:**
  - Latten- und Flechtzaun: Pforte mit Rahmen.
  - Koppelzaun: Gatter mit Strebe und Eisenriegel.
  - Am Tor steht ein dickerer Torpfosten. Den Gegenpfosten liefert das nächste Feld oder ein `Pfosten`.

## 5. Aussehen

- **Farbe:** Sie kommt wie bei den Häusern aus der Eckenfarbe (`COLOR_0`). Jeder Stein, Stamm, jede Latte und jede Bohle ist etwas heller oder dunkler.
- **Spritzwasser:** Unten wird alles dunkler. Die Höhe hängt von der Art ab: Stadtmauer 1,2 m, Lehm 0,9 m, Palisade 0,7 m, Zäune 0,45–0,5 m.
- **Mauerkronen:** Zinnen und Wehrgang der Steinmauern tragen fleckigen grünen Bewuchs.
- **Unregelmäßigkeit:**
  - Bruchsteine sind unterschiedlich groß, stehen unterschiedlich weit vor und haben breitere Fugen.
  - Palisadenstämme sind ungleich hoch (±18 cm), leicht geneigt, unterschiedlich dick und verschieden spitz.
  - Latten sind ungleich hoch und leicht schief.
  - Die Koppelstangen hängen leicht schief.
  - Das Flechtwerk ist abwechselnd vor und hinter den Stäben geflochten.
- **Weltart:** `mauern.beispiel()` und `farbe.welt()` rechnen Schwankung und Abnutzung je Anlage in Weltkoordinaten neu, damit sich nichts wiederholt. Die Modul-GLBs tragen ihre feste Modulfärbung.

## 6. Verlegen

```python
import mauern
kit = mauern.baukasten(collection, 'quader')          # oder 'bruchstein', 'marmor', 'lehm', 'palisade',
                                                      # 'lattenzaun', 'flechtzaun', 'koppelzaun'
objs = mauern.strecke(collection, kit,
    punkte=[(0, 0), (20, 0), (20, 14), (0, 14)],      # Knoten, gegen den Uhrzeigersinn = außen ist außen
    geschlossen=True,
    tore=[(0, 7, 'Tor_6m')],                          # (Kante, Abstand vom Kantenanfang, Modul)
    tuerme=(0, 1, 2, 3),                              # Knoten mit Turm statt Ecke
    oeffnen=0.0)                                      # 0..1: Torflügel öffnen
farbe.welt(objs, seed=3)
```

Kanten dürfen schräg laufen, wenn ihre Länge ganzzahlig ist. Gefüllt wird mit 2-m-Stücken und am Ende einem 1-m-Stück.

## 7. Dreiecke

| Modul | Quader | Bruchstein | Marmor | Lehm |
|---|---|---|---|---|
| `Mauer_2m` | 526 | 968 | 482 | 222 |
| `Mauer_1m` | 252 | 544 | 278 | 150 |
| `Ecke` | 1.174 | 2.034 | 1.004 | 34 |
| `Turm` | 3.500 | 6.450 | 2.580 | – |
| `Tor_6m` | 1.586 | 2.438 | 1.568 | – |
| `Tor_8m` | 2.048 | 2.990 | 1.950 | 782 |
| `Tor_10m` | 2.460 | 3.572 | 2.302 | – |
| `Tor_4m` / `Tor_6m` | – | – | – | 542 / 662 |
| `Pforte_2m` | – | – | – | 312 |

| Modul | Palisade | Lattenzaun | Flechtzaun | Koppelzaun |
|---|---|---|---|---|
| `Feld_2m` | 184 | 250 | 358 | 67 |
| `Feld_1m` | 100 | 138 | 198 | 67 |
| `Ecke` / `Pfosten` | 27 | 18 | 22 | 19 |
| Tor | 496 / 728 / 936 (`Tor_4m` / `_6m` / `_8m`) | 174 (`Tor_1m`) | 202 (`Tor_1m`) | 115 / 199 / 199 (`Tor_3m` / `_5m` / `_7m`) |

Faustwert: 100 m Quadermauer sind etwa 26.000 Dreiecke, Bruchstein etwa 48.000, Marmor etwa 24.000, Lehm etwa 11.000. 100 m Palisade sind etwa 9.000, Lattenzaun etwa 12.500, Koppelzaun etwa 3.400.

**Beispielanlagen** (`mauern/beispiele/`):

| Anlage | Dreiecke |
|---|---|
| Quaderring 20 × 14 m mit 4 Türmen, `Tor_8m` und `Tor_6m` | 27.606 |
| Bruchsteinwinkel mit Turm und `Tor_10m` | 18.082 |
| Marmortorhaus mit zwei Türmen und `Tor_8m` | 8.074 |
| Lehm-Hofmauer 10 × 8 m mit `Tor_6m`, `Tor_8m` und Pforte | 4.268 |
| Palisadenring 12 × 10 m mit `Tor_4m`, `Tor_6m`, `Tor_8m` | 4.676 |
| Garten mit Lattenzaun 6 × 4 m | 2.562 |
| Flechtzaunwinkel | 2.212 |
| Koppel 10 × 8 m mit `Tor_3m`, `Tor_5m`, `Tor_7m` | 1.317 |

## 8. QA (`qa_mauer.py` → `qa_mauern.json`): bestanden

| Prüfung | Ergebnis |
|---|---|
| Module: nicht-mannigfaltige Kanten, entartete Flächen (alle 48 Module samt Flügeln) | 0 |
| Anschlussprofil links = rechts und einheitlich je Art (Mauer, Tor, Pforte, Palisadenfeld) | ja |
| Z-Fighting an allen 8 Anlagen (geschlossen gebaut) | 0 |
| Strahlen von außen: erster Treffer nie eine Rückseite | 0 von etwa 36.000 |
| Offene Modulenden: bündig am Nachbarn oder in Ecke/Turm/Pfosten | alle bedeckt |
| Kollision dicht, Überstand, Tore offen frei, Flügel ohne Stoß | siehe Abschnitt 3 |

**Gegenprobe:** Eingebaute Fehler werden erkannt:
- fehlendes Mauerstück
- fehlender Turm
- Mauerstück 3 mm verschoben
- Torflügel ohne Kollision
- Flügelachse 15 cm in der Leibung
- fehlendes Gartentor

**Im Lauf gefunden und behoben:**
- deckungsgleiche Zinnen an Turmecken
- Steinlagen von Turm und Mauer auf gleicher Höhe (Turm- und Ecklagen sind jetzt 8 % höher, Fugen meiden die Mauerfront)
- Riegel der Palisade, die an Ecken aus dem Eckpfahl ragten
- Flechtbänder, die sich an Ecken deckten
- Zarge der Pforte bündig mit Leibung und Rähm
- Rahmen und Riegel der Gartenpforte bündig
- Lücken zwischen Leibung und Torflügel in der Kollision
- Bogenfeldbrett am Kämpfer mit verdrehtem Profil (Oberkante lag unter der Unterkante)
- offenes Stirnende am Sturzstamm des Palisadentors
- Doppelgatter: Riegel beider Flügel deckungsgleich, jetzt nur am linken Flügel
- Tore müssen mit ihren Flügeln Abstand zu Ecken halten: Ein Doppelgatter direkt an der Ecke schwenkt in den Zaun der nächsten Seite.

## 9. Offen / Schwächen

- **Nicht begehbar:** Es gibt keine Treppen auf den Wehrgang und keine Türen in die Türme. Das war so gewünscht und lässt sich nachrüsten.
- **Formen:**
  - Nur rechte Winkel oder gerade Knoten.
  - Schräge Kanten gehen, aber an spitzen oder stumpfen Knicks deckt die Ecke die Enden nicht sicher ab.
  - Keine Rundtürme, kein Turm mit Dach, keine Hanglagen mit Stufen.
- **Tor neben Turm:** Zwischen beiden müssen mindestens 2 m Mauer liegen. Ein Torhaus mit Durchfahrt gibt es in der Propspipeline (`Torhaus`, 3,0 m), für 4–6 m noch nicht.
- **Flügel brauchen Platz:** Ein Flügel schwenkt so weit nach innen, wie er breit ist (bei `Tor_10m` gut 3 m). Daneben darf dort nichts stehen.
- **Bruchstein ist teuer:** Etwa doppelt so viele Dreiecke wie Quader. Für lange Mauern im Hintergrund wäre eine Fernstufe sinnvoll.
- **Godot:**
  - Nicht in der Engine getestet.
  - `-convcolonly` ist die Godot-4-Namensregel für den glTF-Import.
  - Bewegte Flügel sollten `AnimatableBody3D` bekommen.
- **Häuser:** Für die Häuser gibt es noch keine Kollision. Mit denselben Quadern wäre das schnell gemacht.

## 10. Dateien

- `out/mauern/<art>/<Präfix>_<Modul>.glb`: 48 Module mit Flügeln und Kollisionsquadern
- `out/mauern/beispiele/Beispiel_*.glb`: 8 Anlagen
- `out/mauern/mauern.json`: Module, Dreiecke, Kollisionsquader, Flügel (Achse, Öffnungswinkel), Konvention
- `out/qa_mauern.json`: QA-Ergebnis
- Bilder:
  - `bilder/mauern_uebersicht.png` (alle Anlagen)
  - `bilder/mauern_stadt.png` (Quader, Bruchstein, Marmor nah)
  - `bilder/mauern_tore_offen.png` (Marmortor 4,5 m offen)
  - `bilder/mauern_zaeune.png` (Palisade, Lattenzaun, Flechtzaun, Tore halb offen)
  - `bilder/mauern_palisadentor.png` (Palisadentore 6,4 m und 2,4 m offen)
- Code: `mauern.py` (Baukasten, Verlegen, Beispiele), `qa_mauer.py`, `export_mauern.py`, `render_mauern.py`. Dazu kommen aus der Gebäudepipeline `geo.py`, `farbe.py`, `haus.py` (platzieren), `build.py`, `qa.py`, `render2.py`.
- Ablauf: `python3 export_mauern.py`, `python3 qa_mauer.py`, `python3 render_mauern.py`
