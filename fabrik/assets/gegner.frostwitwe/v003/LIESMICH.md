# Frostwitwe (neu, aus deiner Vorlage)

Eine Eishexe mit Eiskrone, hohem Eiskragen, violett-indigofarbenem Schuppenrock, Stahlmieder und einem Stab mit leuchtendem Eiskristall in der rechten Hand. Die linke Hand ist offen und wirkt den Zauber.

Gebaut aus **deinem Modell** `vorlage/Frostwitwe.glb`. Die Form ist unverändert übernommen, nur auf Spielgröße skaliert (×3,3, Boden z = 0, vorn = -y). Dazu kamen ein Skelett, Farben je Fläche, eingebackenes Licht, Augen und Eiskristalle. Die alte Fassung im Ordner darüber bleibt unangetastet.

**Dateien:** `frostwitwe3d.glb` + `frostwitwe3d.json`
- Höhe etwa 3,3 m, rund 2950 Dreiecke.
- Die Effekte liegen zusätzlich unter dem Boden.
- Die Bewegungsnamen und Bildzahlen sind dieselben wie bei der alten Frostwitwe, die neue Datei kann die alte also direkt ersetzen.

```bash
./ansicht.sh                                                                     # Modell aus der Vorlage bauen, Ansichten nach drei.png
Blender -b modell.blend --python rig_frostwitwe.py -- $PWD/frostwitwe.blend       # Skelett und Bewegungen
Blender -b frostwitwe.blend --python ../../rabenkoenig/export.py -- frostwitwe.blend frostwitwe3d.glb echtzeit=1 webp
```
Der Export schreibt `mehr` nicht. `mehr` und `punkte` werden danach in die JSON nachgetragen.

## Wie das Skelett sitzt
- **Oberkörper:** Oberkörper, Kopf und Ärmel sind in deiner Vorlage ein Netz. Jeder Punkt hängt an den zwei nächsten Knochen, weich gemischt.
- **Rock und Rockschuppen:** hängen nach Höhe an Becken, `rock_o` und `rock_u`. Unten zieht das nähere Bein etwas mit, so schwingt der Saum beim Gehen.
- **Stab:** samt Kristallen und Goldringen starr am Knochen `stab` der rechten Hand.
- **Weitere Teile:** Die Krone hängt am Kopf, der Eiskragen an Brust und Hals, die Schulterstücke halb an der Brust und halb am Oberarm.
- **IK:** Arme und Beine haben IK, die beim Bewegen eingebacken wird. Die Beine liegen unter dem Rock.

## Farben
- Rock und Rockschuppen wechseln zwischen Violett und Indigo, unten jeweils dunkler.
- Stahlmieder, blasse Haut und weißes Haar.
- Eiskragen in mattem Eisblau.
- Leuchtendes Eis: Krone, Stabkristall, Brustjuwel, Augen.
- Gold: Gürtelkanten und Ringe am Stab.
- Neu dazu: Eiskristalle auf den Schultern und am Rocksaum.

## Bewegungen
| Name | Bilder | Schleife | mehr | Inhalt |
|---|---|---|---|---|
| ruhe | 65 | ja | | schwebt leicht, der Rock wogt, die linke Hand spielt mit Frost |
| gehen | 41 | ja | | gleitet mit kleinen Schritten, der Saum schwingt |
| zauber | 33 | | treffer 18 | zieht die Hand zurück, stößt sie vor, eine Eislanze schießt etwa 7 m nach vorn |
| nova | 41 | | treffer 24 | hebt Stab und Hand, rammt den Stab in den Boden, ein Ring aus Eiszacken bricht um sie auf |
| treffer | 13 | | | |
| tod | 57 | | halten 56 | wankt, sinkt zusammen und kippt mit dem Stab zur Seite |

## Punkte in der JSON (`punkte`)
Positionen im Modellraum (vorn = -y):
- `gesicht`
- `stab_spitze`
- `hand_links`

## Vorschau
- `frostwitwe-vorschau.mp4`: alle Bewegungen.
- `ansichten.png`: vorn, Seite, hinten, Gesicht.
- `posen.png`: Schlüsselbilder.
