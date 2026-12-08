# Tjark der Söldner (neu, aus deiner Vorlage)

Ein Söldnerhauptmann in heller Stahlrüstung mit roter Helmfeder, rotem Umhang und Wappenrock, Messingbeschlägen, Stachelschultern und einem gewaltigen Zweihänder.

Gebaut aus **deinem Modell** `vorlage/Tjark.glb`. Die Form ist unverändert übernommen, nur auf Spielgröße skaliert (×3,2, Boden z = 0, vorn = -y). Dazu kamen ein Skelett, Farben je Fläche und eingebackenes Licht, außerdem ein paar eigene Teile:
- Signalhorn an der rechten Hüfte
- Schultergurt mit Nieten
- zwei Gürteltaschen
- Dolch hinten links
- Ziernieten auf Schultern, Gürtel, Brustpanzer und Beinschienen

Die alte Fassung im Ordner darüber bleibt unangetastet.

**Dateien:** `tjark3d.glb` + `tjark3d.json`
- Höhe 3,2 m, 3067 Dreiecke.
- Bewegungsnamen und Bildzahlen sind dieselben wie beim alten Tjark. Die neue Datei kann die alte also direkt ersetzen.

```bash
./ansicht.sh                                                              # Modell aus der Vorlage bauen, Ansichten nach drei.png
Blender -b modell.blend --python rig_tjark.py -- $PWD/tjark.blend          # Skelett und Bewegungen
Blender -b tjark.blend --python ../../rabenkoenig/export.py -- tjark.blend tjark3d.glb echtzeit=1 webp
```
Der Export schreibt `mehr` nicht. `mehr` und `punkte` werden danach in die JSON nachgetragen.

## Wie das Skelett sitzt
- **Körper:** Rumpf, Kopf, Arme und Beine sind in deiner Vorlage ein einziges Netz. Jeder Punkt hängt weich gemischt an den zwei nächsten Knochen.
- **Umhang:** hängt an zwei eigenen Knochen und weht beim Laufen, Wirbeln und Fallen.
- **Wappenrock:** vorn hat er einen eigenen Knochen.
- **Starre Teile:** Schulterstücke, Helmfeder und Gürtel hängen starr an ihrem Knochen.
- **Zweihänder:** steckt in deiner Vorlage links neben ihm im Boden und wird von der **linken** Hand gehalten. Er hat einen eigenen Knochen an der linken Hand. Bei Zweihandschlägen greift die rechte Hand am Heft nach.
- **Feldflasche und Signalhorn:** sind eigene Knochen am Gürtel. In `trinken` und `ruf` nimmt die rechte Hand sie in die Hand.
- **IK:** Arme und Beine haben IK, die beim Bewegen eingebacken wird.

## Farben
- Rüstung in Stahl hell und dunkel, darunter Rock und Ärmel in Stoff.
- Umhang, Wappenrock und Helmfeder in Rot.
- Messing für Parierstange, Knauf, Beschläge und Nieten.
- Leder für Griff, Handschuhe, Gurt und Taschen.
- Klinge in hellem Stahl.
- Augenschlitz leuchtend.

## Bewegungen
| Name | Bilder | Schleife | mehr | Inhalt |
|---|---|---|---|---|
| ruhe | 65 | ja | | stützt sich auf den eingerammten Zweihänder, verlagert das Gewicht, schaut sich um |
| gehen | 33 | ja | | Zweihänder auf der linken Schulter, schwerer Schritt |
| laufen | 21 | ja | | wie gehen, vorgebeugt, Umhang weht |
| ansturm | 17 | ja | treffer 9 | tief geduckt, Klinge beidhändig nach vorn gereckt, stößt in der Mitte vor |
| hieb2h | 29 | | treffer 13 | reißt die Klinge beidhändig über den Kopf und schlägt senkrecht nach vorn unten |
| rundumschlag | 37 | | treffer 20 | beidhändiger 360°-Wirbel, Klinge waagrecht weit außen |
| block | 25 | | | Klinge senkrecht vor die linke Seite, Gewicht nach hinten |
| ruf | 73 | | | nimmt das Horn von der Hüfte, bläst lange, hängt es zurück |
| trinken | 57 | | | Feldflasche vom Gürtel, tiefer Zug mit zurückgelegtem Kopf |
| treffer | 13 | | | zuckt zurück |
| tod | 65 | | halten 64 | Klinge entgleitet und fällt neben ihn, er sinkt auf die Knie und kippt zur Seite |

## Punkte in der JSON (`punkte`)
Positionen im Modellraum (vorn = -y):
- `gesicht`
- `schwert_spitze`: Klingenspitze in Ruhe, steckt im Boden
- `schwert_griff`: linke Hand am Heft
- `horn`: Mundstück
- `flasche`
- `hand_rechts`

## Vorschau
- `tjark-vorschau.mp4`: alle Bewegungen.
- `ansichten.png`: vorn, Seite, hinten, Gesicht.
- `posen.png`: Schlüsselbilder.
