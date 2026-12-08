# Oberster Rabenpriester (neu, aus deiner Vorlage)

Ein Rabenkrieger mit weit gespreizten Schwingen, violettem Federkamm, Bronzerüstung und zwei Krummklingen. Die Augen leuchten violett.

Gebaut aus **deinem Modell** `vorlage/Rabenpriester.glb` (Meshy). Die Form ist unverändert übernommen, nur auf Spielgröße skaliert (×5, Boden z = 0, vorn = -y). Dazu kamen ein Skelett, Farben je Fläche, eingebackenes Licht und leuchtende Augen. Die alte Fassung im Ordner darüber bleibt unangetastet.

**Dateien:** `oberster_rabenpriester3d.glb` + `oberster_rabenpriester3d.json`
- Höhe etwa 3,1 m, Spannweite etwa 5 m.
- Rund 2700 Dreiecke.
- Bewegungsnamen und Bildzahlen sind dieselben wie beim alten Rabenpriester. Die neue Datei kann die alte also direkt ersetzen.

```bash
./ansicht.sh                                                                  # Modell aus der Vorlage bauen, Ansichten nach drei.png
Blender -b modell.blend --python rig_oberster.py -- $PWD/oberster.blend        # Skelett und Bewegungen
Blender -b oberster.blend --python ../../rabenkoenig/export.py -- oberster.blend oberster_rabenpriester3d.glb echtzeit=1 webp
```
Der Export schreibt `mehr` nicht. `mehr` und `punkte` werden danach in die JSON nachgetragen.

## Wie das Skelett sitzt
- **Federn:** Jede Feder ist in deiner Vorlage ein eigenes Teil und hängt starr an einem Knochen.
  - Flügelfedern hängen je nach Lage am Oberflügel, Unterflügel oder an der Flügelspitze. Die Federn nah am Körper hängen halb an der Brust.
  - Schwanzfedern hängen am Schwanzknochen.
- **Flügelkante:** wird weich über die drei Flügelknochen verteilt.
- **Körperteile:** Unterleib mit Beinen, Brust und die beiden Arme mit Klingen werden weich nach Abstand zu den Knochen gewichtet. Die Klingen hängen fest an der Hand.
- **Übrige Teile:** Kopf und Kamm hängen am Kopf. Schulterplatten hängen halb am Oberarm und halb an der Brust. Die violette Stoffbahn vorn hat einen eigenen Knochen (`wappen`).
- **IK:** Arme mit Handzielen und Beine mit Fußzielen, beim Bewegen eingebacken.

## Farben
- Federn dunkel mit Violett, helle Oberseiten, violetter Kamm.
- Bronzerüstung an Schultern und Armen, goldener Gürtel und Brustschmuck.
- Stahlklingen, grauer Hakenschnabel, Krallen.
- Leuchtende violette Augen.

## Bewegungen
| Name | Bilder | Schleife | mehr | Inhalt |
|---|---|---|---|---|
| ruhe | 65 | ja | | lauert, Flügel atmen, Kopf ruckt umher |
| gehen | 33 | ja | | schreitet wie ein Raubvogel, Flügel balancieren |
| doppelhieb | 31 | | treffer 17 | beide Klingen hoch über den Kopf, dann über Kreuz nach vorn herab |
| rundumschlag | 37 | | treffer 20 | Klingen weit ausgestreckt, eine volle Drehung |
| schweben | 33 | ja | | hebt etwa 1,4 m ab, große Flügelschläge (Schwebephase) |
| treffer | 13 | | | |
| tod | 57 | | halten 56 | schreit, sinkt in die Knie, kippt vornüber, die Flügel liegen über ihm |

## Punkte in der JSON (`punkte`)
Positionen im Modellraum (vorn = -y):
- `gesicht`
- `klinge_links`, `klinge_rechts` (Spitzen in Ruhe)
- `fluegel_links`, `fluegel_rechts` (Spitzen)

## Vorschau
- `oberster-vorschau.mp4`: alle Bewegungen.
- `ansichten.png`: vorn, Seite, hinten, Gesicht.
- `posen.png`: Schlüsselbilder.
