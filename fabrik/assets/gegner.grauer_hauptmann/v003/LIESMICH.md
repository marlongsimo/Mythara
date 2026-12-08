# Der Graue Hauptmann (neu, aus deiner Vorlage)

Ein toter Hauptmann in schwerer Stahlrüstung, mit Bronzerändern, dunklem Umhang und Wappenrock, einer Glefe in der rechten Hand und einem Schild mit Bronzestern in der linken. Eine kalte Geisterglut leuchtet aus Visier, Brustpanzer und Beinschienen.

Gebaut aus **deinem Modell** `vorlage/GrauerHauptmann.glb`. Die Form ist unverändert übernommen, nur auf Spielgröße skaliert (×3,3, Boden z = 0, vorn = -y). Dazu kamen ein Skelett, Farben je Fläche, eingebackenes Licht und Details. Die alte Fassung im Ordner darüber bleibt unangetastet.

**Dateien:** `grauer_hauptmann3d.glb` + `grauer_hauptmann3d.json`
- Höhe etwa 3,3 m wie die alte Fassung.
- Rund 3330 Dreiecke. Davon sind 2716 deine Vorlage, rund 380 sichtbare Details und rund 230 Effekte unter dem Boden.
- Bewegungsnamen und Bildzahlen sind dieselben wie beim alten Hauptmann, die Datei kann die alte direkt ersetzen.

```bash
./ansicht.sh                                                                     # Modell aus der Vorlage bauen, Ansichten nach drei.png
Blender -b modell.blend --python rig_hauptmann.py -- $PWD/hauptmann.blend         # Skelett und Bewegungen
Blender -b hauptmann.blend --python ../../rabenkoenig/export.py -- hauptmann.blend grauer_hauptmann3d.glb echtzeit=1 webp
```
Der Export schreibt `mehr` nicht. `mehr` und `punkte` werden danach in die JSON nachgetragen.

## Wie das Skelett sitzt
- **Weich gewichtet:** Rumpf und Arme sind in deiner Vorlage ein Netz. Sie hängen weich an den zwei nächsten Knochen. Ebenso die Hose an Becken und Oberschenkeln.
- **Starr:** Helm, Schulterplatten mit Dornen, Knie, Beinschienen und Füße hängen starr an ihrem Knochen.
- **Glefe:** hat einen eigenen Knochen an der rechten Hand. Beim Tod entgleitet sie.
- **Schild:** hängt an der linken Hand.
- **Tuch:** Der Umhang hängt nach Höhe an Brust, `umhang` und `umhang_u`. Der Wappenrock hängt an Becken und `wappenrock`.
- **IK:** Arme und Beine haben IK, die beim Bewegen eingebacken wird.

## Farben und Details
- Stahl in hellen und dunklen Flächen, Bronzeränder an Schild, Schulterplatten und Helmkrone.
- Dunkles Tuch, Lederhose, dunkle Panzerhandschuhe, Holzschaft mit Bronzeringen.
- Die Schneide der Glefe leuchtet.
- **Neu dazu:**
  - Geisteraugen im Visier.
  - Geisterrisse im Brustpanzer und an den Beinschienen.
  - Kalte Geisterflammen an beiden Beinen.
  - 14 Bronzenieten am Schildrand.
  - Ein grauer Helmbusch.
  - Zerfetzte, leuchtende Geisterstreifen am Umhangsaum.

## Bewegungen
| Name | Bilder | Schleife | mehr | Inhalt |
|---|---|---|---|---|
| ruhe | 65 | ja | | Wache: Glefe aufrecht, schwebendes Atmen |
| gehen | 33 | ja | | schwerer Marsch |
| laufen | 21 | ja | | Ansturm: Schild vor, Glefe gesenkt |
| stich2h | 25 | | treffer 12 | zieht die Glefe waagerecht zurück und stößt weit vor |
| rundumschlag | 37 | | treffer 20 | Glefe ausgestreckt, ganze Drehung, ein leuchtender Schlagbogen folgt |
| grabessturm | 49 | | treffer 30 | schwebt hoch, Schild und Glefe erhoben, Geisterschleier wirbeln, Geisterkreis am Boden |
| ruf | 49 | | | Glefe hoch, Schaft in den Boden, Geisterkreis mit Flammen steigt auf |
| treffer | 13 | | | |
| tod | 65 | | halten 64 | Glefe entgleitet, sinkt auf die Knie, kippt zur Seite |

## Punkte in der JSON (`punkte`)
Positionen im Modellraum (vorn = -y):
- `gesicht`
- `glefe_spitze` (in Ruhe)
- `schild`

## Vorschau
- `hauptmann-vorschau.mp4`: die Bewegungen.
- `ansichten.png`: vorn, Seite, hinten, Gesicht.
- `posen.png`: Schlüsselbilder.
