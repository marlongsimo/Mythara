# Federmutter Ravena (neu, aus deiner Vorlage „Rabenmutter“)

Eine Rabenhexe mit hohem Federkamm, bleicher Maske mit Silbernase, Federmantel, Silberharnisch mit Seelenamulett, violettem Mieder und langem Federrock. Sie hat drei Waffen: Rabenstab, Rabenspeer und Rabenbogen.

Gebaut aus **deinem Modell** `vorlage/Rabenmutter.glb`. Die Form ist unverändert übernommen, nur auf Spielgröße skaliert (×3,2, Boden z = 0, vorn = -y). Dazu kamen:
- ein Skelett,
- Farben je Fläche mit eingebackenem Licht,
- einige Zusatzteile (siehe unten),
- die drei Waffen, denn deine Vorlage hält keine.

Die alte Fassung im Ordner darüber bleibt unangetastet.

**Dateien:** `federmutter3d.glb` + `federmutter3d.json`
- Höhe etwa 3,2 m.
- Sichtbar sind rund 3050 Dreiecke für den Körper und 120–172 für die gerade gezeigte Waffe. Zusammen sind das etwa 3170–3230 Dreiecke.
- Die Effekte (396 Dreiecke) liegen zusätzlich unter dem Boden.
- Bewegungs- und Teilenamen sind dieselben wie bei der alten Federmutter. Die neue Datei kann die alte also direkt ersetzen.

```bash
./ansicht.sh                                                                        # Modell aus der Vorlage bauen, Ansichten nach drei.png
Blender -b modell.blend --python rig_federmutter.py -- $PWD/federmutter.blend         # Skelett und Bewegungen
Blender -b federmutter.blend --python ../../rabenkoenig/export.py -- federmutter.blend federmutter3d.glb echtzeit=1 webp
```
Der Export schreibt `mehr` nicht. `mehr` und `punkte` werden danach in die JSON nachgetragen.

## Waffen
Drei eigene Teile mit `art: 'waffe'`. Das Spiel zeigt je nach Kampfstil genau eines davon:
- `waffe.stab`: dunkler Holzstab mit Silberkralle, leuchtender Seelenkugel und Federn. Rechte Hand.
- `waffe.speer`: langer Speer mit Lederwicklung, Silberparierstange, Blattklinge und Federquaste. Rechte Hand.
- `waffe.bogen`: geschwungener Rabenbogen mit Silberspitzen und Federn. Linke Hand.
  - Die Sehne ist beweglich.
  - Der Pfeil gehört zu diesem Teil und liegt in der rechten Hand.

**Waffenwechsel:** `wechsel_<ziel>` spielen. Beim Bild `mehr.wechsel` (22) die Teile umschalten, sichtbar ist dann `mehr.waffe`. Die alte Waffe schrumpft vorher im Seelenblitz, die neue wächst danach heraus.

## Wie das Skelett sitzt
- **Körper:** Rumpf, Kopf und Arme sind in deiner Vorlage ein Netz. Jeder Punkt hängt weich an den nächsten Knochen.
- **Rock:** Der Rock folgt Becken, Rock vorn und Rock hinten (nach Höhe gemischt), dazu etwas den Oberschenkeln. Haar und Rückenfedern hängen an Kopf, Brust und Umhang.
- **Starre Teile:** Kamm, Maske und Augen hängen an `kopf`. Die Schulterfedern hängen halb an der Brust und halb am Oberarm. Gürtel, Zierschilde, Krallen und Spangen hängen jeweils an ihrem Knochen.
- **IK:** Arme und Beine haben IK, die beim Bewegen eingebacken wird.
- **Waffenknochen:**
  - `stab` und `speer` sitzen an `hand.R`, `bogen` an `hand.L`.
  - `sehne` ist ein Kind von `bogen`, `pfeil` ein Kind von `hand.R`.
  - Beim beidhändigen Stich greift die linke Hand den Speer am Punkt `griff_l`.
- **Effekte:** `fx_kreis` (Runenkreis), `fx_wirbel` (Federwirbel), `fx_blitz.L/R` (Seelenblitze).

## Farben und Zusatzteile
- **Farben:**
  - Federn in Schwarzblau mit violetten und hellen Spitzen, dazu einzelne blaue Sprenkel.
  - Bleiche Haut, Silberharnisch, violettes Mieder, Goldgürtel.
  - Leuchtende Augen und leuchtender Seelenstein.
- **Neu dazugekommen:**
  - Stirnjuwel und Seelenamulett.
  - Silberspangen an den Unterarmen.
  - Ein Federkragen (18 Federn, einige mit Geistlicht-Spitze).
  - Federn am Rocksaum.

## Bewegungen
| Name | Bilder | Schleife | mehr | Inhalt |
|---|---|---|---|---|
| ruhe | 65 | ja | | atmet, Kragen hebt sich, schaut sich um |
| gehen | 33 | ja | | gleitender Schritt, Rock schwingt |
| laufen | 21 | ja | | vorgebeugt, Umhang weht |
| ruf | 41 | | | kreischt, Kopf zurück, Arme weit, Federwirbel |
| zauber | 33 | | treffer 18 | Federsturm: Arme hoch, Wirbel, nach vorn geschleudert |
| zauber_stab | 29 | | treffer 16 | Stab hoch, Kugel lädt auf, Stoß nach vorn mit Seelenblitz |
| bogen | 31 | | treffer 16 | Bogen vor, Pfeil an die Sehne, ausziehen, lösen; der Pfeil fliegt |
| stich2h | 25 | | treffer 12 | Speer beidhändig: bereit, zurück, Ausfallschritt mit Stoß |
| wechsel_bogen | 41 | | wechsel 22, waffe `waffe.bogen` | Drehung, Runenkreis, Federwirbel, Blitz |
| wechsel_speer | 41 | | wechsel 22, waffe `waffe.speer` | ebenso |
| wechsel_stab | 41 | | wechsel 22, waffe `waffe.stab` | ebenso |
| treffer | 13 | | | |
| tod | 65 | | halten true | bricht ein, die Waffe fällt zu Boden, sie sinkt in den Rock und kippt auf die Seite |

## Punkte in der JSON (`punkte`)
Positionen in Ruhe, im Modellraum (vorn = -y):
- `gesicht`
- `stab_spitze` (Seelenkugel)
- `speer_spitze`
- `hand_rechts`
- `hand_links`
- `bogen`

## Vorschau
- `federmutter-vorschau.mp4`: alle Bewegungen mit Waffenwechsel, 480×480.
- `ansichten.png`: vorn, Seite, hinten, Gesicht.
- `posen.png`: Schlüsselbilder, die Waffenangriffe aus der Nähe.
