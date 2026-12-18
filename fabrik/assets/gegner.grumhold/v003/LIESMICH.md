# Grumhold (neu, aus deiner Vorlage)

Ein uralter Bergtroll mit graublauer Steinhaut, Felsplatten auf Schultern und Rücken, Bernsteinkristallen, Lederschurz, Eisenschellen und einer Steinkeule in der rechten Hand.

Gebaut aus **deinem Modell** `vorlage/Grumhold.glb`. Die Form ist unverändert übernommen, nur auf Spielgröße skaliert (×3,4, Boden z = 0, vorn = -y). Dazu kamen ein Skelett, Farben je Fläche, eingebackenes Licht und Bernsteinkristalle. Die alte Fassung im Ordner darüber bleibt unangetastet.

**Dateien:** `grumhold3d.glb` + `grumhold3d.json`
- Höhe etwa 3,4 m, rund 3300 Dreiecke.
- Die Effekte liegen zusätzlich unter dem Boden.
- Die Bewegungsnamen sind dieselben wie beim alten Grumhold, die neue Datei kann die alte also direkt ersetzen. `ruf` ist neu dazugekommen.

```bash
./ansicht.sh                                                                  # Modell aus der Vorlage bauen, Ansichten nach drei.png
Blender -b modell.blend --python rig_grumhold.py -- $PWD/grumhold.blend        # Skelett und Bewegungen
Blender -b grumhold.blend --python ../../rabenkoenig/export.py -- grumhold.blend grumhold3d.glb echtzeit=1 webp
```
Der Export schreibt `mehr` nicht. `mehr` und `punkte` werden danach in die JSON nachgetragen.

## Wie das Skelett sitzt
- **Körper:** Rumpf, Kopf, Arme und Beine sind in deiner Vorlage ein einziges Netz. Jeder Punkt hängt an den zwei nächsten Knochen, weich gemischt.
- **Starre Teile:** Schulter- und Rückenplatten, Gürtel, Schurz, Schellen, Riemen, Amulett und Gesichtsteile hängen starr an ihrem Knochen. Die Schulterplatten sind halb an der Brust und halb am Oberarm.
- **Keule:** hat einen eigenen Knochen an der rechten Hand.
- **IK:** Arme und Beine haben IK, die beim Bewegen eingebacken wird.

## Farben
- Haut in hellen und dunklen Zellen, der Bart hell.
- Felsplatten in Stein, oben hell, unten dunkel.
- Leder, Fell (Schurz), Eisen (Schellen, Schnalle, Knauf), Holz (Keulenstiel), Gold (Amulett).
- Leuchtende Augen, Zähne, Mund.
- Bernsteinkristalle auf Rücken, Schultern und Keulenkopf.

## Bewegungen
| Name | Bilder | Schleife | mehr | Inhalt |
|---|---|---|---|---|
| ruhe | 65 | ja | | schweres Atmen, wiegt sich, schaut sich um |
| gehen | 37 | ja | | schwerer Stampfgang |
| angriff | 31 | | treffer 17 | holt über die Schulter aus und schmettert die Keule vorn auf den Boden |
| stampfen | 33 | | treffer 18 | hebt den Fuß, stampft auf, ein Felsring bricht um ihn auf |
| werfen | 33 | | treffer 21 | reißt links einen Brocken aus dem Boden und schleudert ihn etwa 6,5 m nach vorn |
| treffer | 13 | | | |
| ruf | 41 | | | reißt Keule und Faust hoch und brüllt (Bossphase) |
| tod | 57 | | halten 56 | sackt in die Knie und kippt schwer auf den Rücken |

## Punkte in der JSON (`punkte`)
Positionen im Modellraum (vorn = -y):
- `gesicht`
- `keule` (Keulenkopf in Ruhe)
- `hand_links`

## Vorschau
- `grumhold-vorschau.mp4`: alle Bewegungen.
- `ansichten.png`: vorn, Seite, hinten, Gesicht.
- `posen.png`: Schlüsselbilder.
