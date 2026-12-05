# Sturmschwinge (neu, aus deiner Vorlage)

Ein riesiger Sturmadler mit Hakenschnabel, gezackten Schwingen, langem Federschwanz und Fängen.
- **Gefieder:** braun, Kopf und Schwanz weiß, Schnabel und Beine golden, Krallen dunkel.
- **Blitz:** blau leuchtende Federspitzen und Sturmsplitter.

Gebaut aus **deinem Modell** `vorlage/Sturmschwinge.glb`. Die Form ist unverändert übernommen, nur auf Spielgröße skaliert (×4,4, Boden z = 0, vorn = -y). Dazu kamen ein Skelett, Farben je Fläche, eingebackenes Licht, zwei Augen, Sturmsplitter und ein Blitzeinschlag als Effekt. Die alte Fassung im Ordner darüber bleibt unangetastet.

**Dateien:** `sturmschwinge3d.glb` + `sturmschwinge3d.json`
- Höhe etwa 2,8 m, Spannweite etwa 4,4 m, rund 2900 Dreiecke.
- Der Blitz liegt zusätzlich tief unter dem Boden.
- Bewegungsnamen, Bildzahlen und `mehr` sind dieselben wie bei der alten Sturmschwinge, die neue Datei kann die alte also direkt ersetzen.

```bash
./ansicht.sh                                                                          # Modell aus der Vorlage bauen, Ansichten nach drei.png
Blender -b modell.blend --python rig_sturmschwinge.py -- $PWD/sturmschwinge.blend      # Skelett und Bewegungen
Blender -b sturmschwinge.blend --python ../../rabenkoenig/export.py -- sturmschwinge.blend sturmschwinge3d.glb echtzeit=1 webp
```
Der Export schreibt `mehr` nicht. `mehr` und `punkte` werden danach in die JSON nachgetragen.

## Wie das Skelett sitzt
- **Flügel:** Die Flügelfedern hängen an je drei Knochen pro Seite (Oberarm, Unterarm, Hand). Wohin ein Punkt gehört, entscheidet seine Lage entlang der Spannweite, an den Gelenken weich gemischt.
- **Schiefe Flügel ausgeglichen:** In deiner Vorlage steht der linke Flügel nach vorn und der rechte nach hinten. `ZUR0` im Rig gleicht das aus, damit beide symmetrisch schlagen.
- **Schwanz:** Die Schwanzfedern hängen an zwei Schwanzknochen.
- **Kopf:** Die Kammfedern oben hängen am Knochen `kamm`, die übrigen am Kopf. Der Unterschnabel hat einen eigenen Knochen (`schnabel_u`) und öffnet sich.
- **Beine:** Ober- und Unterschenkel mit IK (eingebacken), dazu Fuß mit Fängen.
- **Rumpf:** nach Abstand zu Becken, Rumpf, Brust, Hals und Kopf.

## Bewegungen
Wie bei der alten Sturmschwinge: kreisen, fliegen, treffer und tod beginnen in der Luft (Flughöhe 1,6 m). Im Spiel gilt ruhe = kreisen und gehen = fliegen.

| Name | Bilder | Schleife | mehr | Inhalt |
|---|---|---|---|---|
| kreisen | 41 | ja | | Segeln mit Schräglage, ab und zu ein Flügelschlag |
| fliegen | 25 | ja | | Flügelschlag, Fänge eingezogen |
| am_boden | 49 | ja | | steht, Flügel halb gehoben, ruckartige Vogelblicke |
| angriff | 25 | | treffer 13 | bäumt sich auf, stößt mit Schnabel und Fängen nach vorn |
| landen | 31 | | halten 30 | bremst mit zwei Schlägen und setzt auf (letztes Bild bleibt) |
| sturzflug | 33 | | treffer 20 | steigt, legt die Flügel an, stürzt herab; beim Aufschlag schlägt vorn ein Blitz ein |
| treffer | 13 | | | in der Luft |
| tod | 45 | | halten 44 | in der Luft getroffen, stürzt ab und bleibt liegen |

## Punkte in der JSON (`punkte`)
Positionen im Modellraum, in Ruhe am Boden (vorn = -y):
- `gesicht`
- `schnabel`
- `brust`
- `blitz_einschlag`: wo der Blitz im Sturzflug einschlägt.

## Vorschau
- `sturmschwinge-vorschau.mp4`: alle Bewegungen.
- `ansichten.png`: vorn, Seite, hinten, Gesicht.
- `posen.png`: Schlüsselbilder.
