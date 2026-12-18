# Hauptmann Rotmantel (neu, aus deiner Vorlage)

Ein Banditenhauptmann in tiefrotem Mantel mit Kapuze und Federn, zerrissenem Umhang, Lederweste, Stahl-Schulterstücken und einem Großschwert mit Goldknauf und Rubin.

Gebaut aus **deinem Modell** `vorlage/Rotmantel.glb`. Die Form ist unverändert übernommen und auf Spielgröße skaliert (×2,3, Boden z = 0, vorn = -y). Dazu kamen ein Skelett, Farben je Fläche, eingebackenes Licht und einige Erkennungszeichen.

**Dateien:** `rotmantel3d.glb` + `rotmantel3d.json`
- Höhe etwa 2,3 m, 3223 Dreiecke.
- Die Bewegungsnamen sind dieselben wie bei `banditenboss3d`.

```bash
./ansicht.sh                                                                     # Modell aus der Vorlage bauen, Ansichten nach drei.png
Blender -b modell.blend --python rig_rotmantel.py -- $PWD/rotmantel.blend         # Skelett und Bewegungen
Blender -b rotmantel.blend --python ../../rabenkoenig/export.py -- rotmantel.blend rotmantel3d.glb echtzeit=1 webp
```
Der Export schreibt `mehr` nicht. `mehr` und `punkte` werden danach in die JSON nachgetragen.

## Dazugebaut
- Goldknöpfe und Goldkanten am Mantel, Kette mit Medaillon und Rubin auf der Brust.
- Nieten und Dorn auf den Schulterstücken.
- Rubin im Schwertknauf.
- Drei Wurfmesser am Brustgurt.
- Zwei Gürteltaschen, Gürtelnieten, rote Schärpe an der rechten Hüfte.
- Flasche am Gürtel.
- Stiefelstulpen mit Schnallen, Dolch im rechten Stiefel, Goldringe an den Ärmeln.

## Wie das Skelett sitzt
- **Körper:** Rumpf, Arme und Kopf sind in deiner Vorlage ein Netz. Jeder Punkt hängt weich an den zwei nächsten Knochen. Der Mantelrock unter dem Gürtel folgt dem Becken und etwas den Oberschenkeln.
- **Umhang:** hängt an einer Kette aus Brust, `mantel_o` und `mantel_u`. So weht er beim Laufen, Drehen und Fallen.
- **Schwert:** fest an der linken Hand. Bei Zweihandschlägen greift die rechte Hand den unteren Griff (IK).
- **Flaschen:** Es gibt zwei. Eine sitzt am Gürtel, die andere in der rechten Hand. Nur bei `trinken` wird getauscht, in allen anderen Bewegungen ist die Handflasche auf Größe 0.
- **IK:** Arme und Beine haben IK, die beim Bewegen eingebacken wird.

## Farben
- Mantel, Kapuze und Umhang in Rot mit dunkleren Falten, Futter innen dunkel.
- Lederweste und Riemen, dunkle Handschuhe und Stiefel, graue Hose.
- Stahl auf Schultern, Klinge und Stiefelkappen, Gold auf Knöpfen, Knauf und Parierstange.
- Haut und Bart im Gesicht, weiße Federn an der Kapuze.
- Keine leuchtenden Augen. Nur die Rubine leuchten leicht.

## Bewegungen
| Name | Bilder | Schleife | mehr | Inhalt |
|---|---|---|---|---|
| ruhe | 65 | ja | | stützt sich auf das Schwert, atmet, schaut sich um, der Umhang bewegt sich |
| gehen | 33 | ja | | schreitet, das Schwert leicht angehoben |
| laufen | 21 | ja | | rennt, das Schwert schräg nach hinten, der Umhang weht |
| hieb2h | 29 | | treffer 15 | holt beidhändig über die rechte Schulter aus und schlägt senkrecht nach vorn |
| rundumschlag | 37 | | treffer 20 | holt nach rechts aus und dreht sich einmal ganz herum, die Klinge waagerecht |
| block | 25 | | | reißt das Schwert waagerecht vor den Kopf |
| ruf | 41 | | | Schwert hoch, Faust hoch, brüllt (Bossphase) |
| trinken | 57 | | | holt die Flasche vom Gürtel, trinkt mit zurückgelegtem Kopf und steckt sie zurück (Heilen) |
| treffer | 13 | | | |
| tod | 65 | | halten 64 | taumelt, sackt in die Knie und kippt vornüber zur Seite |

## Punkte in der JSON (`punkte`)
Positionen im Modellraum (vorn = -y):
- `gesicht`
- `schwert_spitze`
- `schwert_griff` (Ruhelage)
- `hand_links`

## Vorschau
- `rotmantel-vorschau.mp4`: alle Bewegungen.
- `ansichten.png`: vorn, Seite, hinten, Gesicht.
- `posen.png`: Schlüsselbilder.

## Noch offen
- Im Spiel ist er noch nicht eingebunden. Der Rotmantel im Spiel nutzt bisher `banditenboss3d`.
