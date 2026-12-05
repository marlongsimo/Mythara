# Die Sandmutter (neu, aus deiner Vorlage)

Ein riesiger Sandwurm, der aus einem Geröllhügel ragt. Er hat einen Chitinpanzer mit Stacheln, einen hellen, gebänderten Bauch mit Goldbändern, einen Lapis-Gold-Kragen, ein aufgerissenes Maul mit Zahnreihen, glühende Augen und zwei Arme mit goldenen Sicheln und Stachelkeulen.

Gebaut aus **deinem Modell** `vorlage/Sandmutter.glb`. Die Form ist unverändert übernommen und auf die Größe der alten Sandmutter skaliert (×4,8, etwa 4,8 m hoch, Boden z = 0, vorn = -y). Dazu kommen Skelett, Farben je Fläche, eingebackenes Licht und einige Zusatzteile. Die alte Fassung im Ordner darüber bleibt unangetastet.

**Dateien:** `sandmutter3d.glb` + `sandmutter3d.json`
- Rund 3760 Dreiecke. Davon sind 2705 deine Vorlage, der Rest sind Zusatzteile und die Effekte unter dem Boden.
- Bewegungsnamen und Bildzahlen sind dieselben wie bei der alten Sandmutter. Die neue Datei kann die alte also direkt ersetzen.

```bash
./ansicht.sh                                                                      # Modell aus der Vorlage bauen, Ansichten nach drei.png
Blender -b modell.blend --python rig_sandmutter.py -- $PWD/sandmutter.blend        # Skelett und Bewegungen
Blender -b sandmutter.blend --python ../../rabenkoenig/export.py -- sandmutter.blend sandmutter3d.glb echtzeit=1 webp
```
Der Export schreibt `mehr` nicht. `mehr` und `punkte` werden danach in die JSON nachgetragen.

## Wie das Skelett sitzt
- **Wurmleib:** ein Netz samt Kopf. Er hängt weich an der Wirbelkette `k0` bis `k6`. Der Oberkopf hängt an `kopf`, der Unterkiefer an `kiefer`.
- **Starre Teile:** Stacheln, Zähne, Kopfplatte, Kragen und Zunge hängen starr an ihrem Knochen.
- **Arme:** `oberarm` und `unterarm` je Seite. Die Sicheln hängen fest am Unterarm.
- **Geröllhügel:** hängt am `sockel` und bleibt beim Eingraben stehen.
- **Bewegungen:** sind die der alten Sandmutter. Neu ist nur der Unterkiefer: Er klappt auf, statt dass Mandibeln sich spreizen.

## Zusatzteile
- Vier Glutaugen am Oberkopf.
- Chitinschuppen den Rücken hinauf.
- Goldbänder am Bauch.
- Glühende Sandkristalle im Kragen und im Geröllhügel.
- Effekte unter dem Boden: Sandausbruch (Fontänenring) und Sandwirbel (Spirale mit Glutfunken).

## Bewegungen
| Name | Bilder | Schleife | mehr | Inhalt |
|---|---|---|---|---|
| ruhe | 65 | ja | | wiegt sich wie eine Kobra, das Maul zuckt |
| gehen | 33 | ja | | schlängelt sich |
| angriff | 25 | | treffer 13 | bäumt sich zurück, schnellt vor und beißt zu |
| rundumschlag | 37 | | treffer 20 | Sicheln weit, ganze Drehung, Sandwelle ringsum |
| bruellen | 41 | | | bäumt sich auf und brüllt, Sandwirbel steigt auf |
| ruf | 41 | | | wie bruellen (Bossphase) |
| eingraben | 41 | | halten 40 | taucht kopfüber in den Hügel. Der Hügel bleibt, sie ist danach unsichtbar |
| auftauchen | 37 | | | bricht aus dem Sand hervor |
| treffer | 13 | | | |
| tod | 65 | | halten 64 | windet sich und kippt nach vorn in den Sand |

## Punkte in der JSON (`punkte`)
Positionen im Modellraum (vorn = -y):
- `gesicht`
- `maul` (Spitze des Unterkiefers)
- `auge`
- `sichel_links`, `sichel_rechts`

## Vorschau
- `sandmutter-vorschau.mp4`: alle Bewegungen.
- `ansichten.png`: vorn, Seite, hinten, Gesicht.
- `posen.png`: Schlüsselbilder.
