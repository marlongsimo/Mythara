# Der Steinbohrer (Bergbau-Boss)

Ein riesiger Felsmaulwurf mit einem Bohrkopf aus Kupfer und Schwarzeisen, großen Grabklauen und Erzadern im Rücken, die man abbauen kann.

Gebaut aus **deinem Modell** `vorlage/Steinbohrer.glb`. Die Form ist unverändert übernommen, nur skaliert (×5,5, Boden z = 0, vorn = -y). Dazu kamen ein Skelett, Farben je Fläche, eingebackenes Licht, Glutaugen, Glutrisse und Erzadern.

**Dateien:** `steinbohrer3d.glb` + `steinbohrer3d.json`
- Höhe etwa 3,4 m, Länge etwa 5 m mit Bohrer.
- Rund 5000 Dreiecke. Davon sind 3600 deine Vorlage, der Rest sind Erzadern und Augen. Die Effekte liegen zusätzlich unter dem Boden.

```bash
./ansicht.sh                                                                     # Modell aus der Vorlage bauen, Ansichten nach drei.png
Blender -b modell.blend --python rig_steinbohrer.py -- $PWD/steinbohrer.blend     # Skelett und Bewegungen
Blender -b steinbohrer.blend --python ../rabenkoenig/export.py -- steinbohrer.blend steinbohrer3d.glb echtzeit=1 webp
```
Der Export schreibt `mehr` nicht. `mehr`, `punkte` und `erze` werden danach in die JSON nachgetragen.

## Merkmale
- **Bohrkopf:** vier Ringe in Kupfer und Schwarzeisen mit heller Stahlspitze. Er hat einen eigenen Knochen (`bohrer`) und dreht sich in fast allen Bewegungen.
- **Fels in Zellen:** der Rumpf ist in hellere und dunklere Steinflächen aufgeteilt, damit er wie aus einzelnen Brocken aussieht. Der Bauch ist dunkel.
- **Vier Glutaugen** am Kopf, zwei Hauer aus Stahl.
- **Glutrisse** im Rücken.
- **Grabklauen** mit Metallkrallen. Die Hinterfüße haben dunkle Krallen.

## Abbaubare Erzadern
Jede Erzader ist ein eigenes Teil (`art: erz`). Wird sie abgebaut, blendet das Spiel das Teil aus, und darunter bleibt ein dunkles, leeres Loch.

| Teil | Erz | Lage |
|---|---|---|
| erz.1 | kupfer | Rücken rechts |
| erz.2 | eisen | Rücken links hinten |
| erz.3 | sterneisen | Rücken Mitte |
| erz.4 | splittereisen | Rücken links |
| erz.5 | ureisen | hinten über dem Schwanz |
| erz.6 | kupfer | rechte Flanke (vom Boden aus erreichbar) |

Die Erzarten passen zu `bergbau.ts`. In der JSON steht die Zuordnung unter `erze` und je Teil unter `teile.erz.N.erz`.

## Bewegungen
| Name | Bilder | Schleife | mehr | Inhalt |
|---|---|---|---|---|
| ruhe | 73 | ja | | atmet schwer, schaut sich um, der Bohrer dreht langsam |
| gehen | 33 | ja | | Kreuzgang auf Klauen und Hinterfüßen |
| treffer | 13 | | | |
| angriff | 25 | | treffer 13 | Klauenhieb rechts |
| bohrstoss | 29 | | treffer 15 | duckt sich, schnellt vor und rammt den Bohrer nach vorn |
| erdstoss | 37 | | treffer 18 | bäumt sich auf und rammt die Klauen in den Boden, vorn brechen Felsdornen heraus (Falle) |
| steinhagel | 37 | | treffer 22 | reißt einen glühenden Brocken aus dem Boden und schleudert ihn nach vorn |
| ruf | 41 | | | richtet sich auf, Bohrer kreischt (Bossphase) |
| abtauchen | 49 | | halten 48 | bohrt sich in den Boden, ein Erdring bleibt |
| ausbrechen | 41 | | | bricht mit dem Bohrer voran aus dem Boden |
| tod | 73 | | halten 72 | die Vorderbeine knicken ein, der Bohrer läuft aus, er kippt auf die Seite |

## Punkte in der JSON (`punkte`)
Positionen im Modellraum (vorn = -y):
- `bohrer_spitze`: für Trefferzone und Funken.
- `gesicht`.
- `erz.1` bis `erz.6`: für die Abbau-Klickzonen.

## Vorschau
- `steinbohrer-vorschau.mp4`: alle Bewegungen. Nach dem Treffer ist Erzader 1 als Beispiel abgebaut.
- `ansichten.png`: vorn, Seite, hinten, Gesicht.
- `posen.png`: Schlüsselbilder.
