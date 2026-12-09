# Der Wrackkapitän (neu, aus deiner Vorlage)

Ein ertrunkener Geisterkapitän mit fahler, türkiser Geisterhaut und leuchtenden Augen. Er trägt einen zerfetzten, dunkel-petrolfarbenen Mantel mit Messing-Epauletten, eine rote Weste und Schärpe, einen Dreispitz mit roter Feder, einen Säbel in der linken Hand und rechts eine Geisterklaue.

Gebaut aus **deinem Modell** `vorlage/Wrackkapitaen.glb`. Die Form ist unverändert übernommen, nur auf Spielgröße skaliert (×3,3, Boden z = 0, vorn = -y). Dazu kamen:
- ein Skelett
- Farben je Fläche und eingebackenes Licht
- Details passend zum alten Wrackkapitän:
  - Seepocken auf Schultern, Hut, Rücken, Stiefeln und Mantel
  - Seetang am Gürtel, an der Hutkrempe und am Säbelkorb
  - eine rostige Kette vom Gürtel über den Mantel
  - eine rostige Schelle mit abgerissener Kette an der Klaue
  - Geisterflammen an Schultern und Klaue
  - ein leuchtender Mantelsaum
  - eine Geisterlaterne an der rechten Hüfte

Die alte Fassung im Ordner darüber bleibt unangetastet.

**Dateien:** `wrackkapitaen3d.glb` + `wrackkapitaen3d.json`
- Höhe etwa 3,3 m, rund 3250 Dreiecke. Davon liegen etwa 90 für die Geisterwelle unter dem Boden, sichtbar sind also rund 3160.
- Die Bewegungsnamen und Bildzahlen sind dieselben wie beim alten Wrackkapitän. Die neue Datei kann die alte also direkt ersetzen.

```bash
./ansicht.sh                                                                  # Modell aus der Vorlage bauen, Ansichten nach drei.png
Blender -b modell.blend --python rig_wrack.py -- $PWD/wrack.blend              # Skelett und Bewegungen
Blender -b wrack.blend --python ../../rabenkoenig/export.py -- wrack.blend wrackkapitaen3d.glb echtzeit=1 webp
```
Der Export schreibt `mehr` nicht. `mehr` und `punkte` werden danach in die JSON nachgetragen.

## Wie das Skelett sitzt
- **Körper:** Rumpf, Arme, Beine und Mantel sind in deiner Vorlage ein Netz. Jeder Punkt hängt weich gemischt an den nächsten Knochen.
- **Mantelschöße:** Unterhalb des Gürtels hängt der Mantel an drei eigenen Knochen (`rock.L`, `rock.R`, `rock_h`). Sie schwingen beim Gehen, Drehen und Sterben mit.
- **Starre Teile:** Diese hängen jeweils starr an ihrem Knochen:
  - Hut mit Feder und Band (eigener Knochen `hut`)
  - Kopf
  - Epauletten (halb an der Brust, halb am Oberarm)
  - Kragen und Gurte
  - Gürtel, Schnalle und Beutel
  - Manschetten
  - Stiefelstulpen
- **Säbel:** hat einen eigenen Knochen an der linken Hand.
- **Laterne:** hat einen eigenen Knochen an der rechten Hüfte und pendelt nach.
- **Beine:** haben IK, die beim Bewegen eingebacken wird. Die Arme sind FK.

## Farben
- Mantel in Petrol-Zellen, unten dunkler.
- Mantelsaum abwechselnd leuchtend und hell.
- Weste, Schärpen und Feder in Rot.
- Messing für Epauletten und Säbelkorb, Gold für die Schnalle.
- Leder für Gürtel, Beutel und Stiefel.
- Stahl für die Klinge, Rost für die Ketten.
- Muschelweiß für die Seepocken, Grün für den Tang.
- Leuchtend: Augen, Geisterflammen, Laterne und Saum.

## Bewegungen
| Name | Bilder | Schleife | mehr | Inhalt |
|---|---|---|---|---|
| ruhe | 65 | ja | | schwankt wie auf Deck, schaut sich um, die Laterne pendelt |
| gehen | 33 | ja | | wiegender Seemannsgang, die Schöße schwingen |
| laufen | 21 | ja | | vorgebeugt, den Säbel vorn |
| angriff | 31 | | treffer 14 | holt über die linke Schulter aus und schlägt schräg nach vorn-unten |
| block | 25 | | | Säbel quer vor dem Bauch, die Klaue hoch |
| rundumschlag | 37 | | treffer 20 | dreht sich einmal ganz mit ausgestrecktem Säbel, eine Geisterwelle läuft um ihn |
| ruf | 41 | | | reißt den Säbel hoch, Kopf in den Nacken, die Geisterwelle steigt auf (Bossphase) |
| treffer | 13 | | | |
| tod | 65 | | halten 64 | brüllt, sinkt auf die Knie, der Hut kippt, er versinkt mit erhobenem Säbel im Boden. Am Ende bleibt nichts über dem Boden. |

Die Geisterwelle (`fx_welle`) liegt in Ruhe 6 m unter dem Boden und wird nur in `rundumschlag`, `ruf` und `tod` hochgeholt.

## Punkte in der JSON (`punkte`)
Positionen im Modellraum (vorn = -y):
- `gesicht`
- `saebel_spitze` (in Ruhe)
- `laterne`

## Vorschau
- `wrackkapitaen-vorschau.mp4`: alle Bewegungen, 480×480.
- `ansichten.png`: vorn, Seite, hinten, Gesicht.
- `posen.png`: Schlüsselbilder.
