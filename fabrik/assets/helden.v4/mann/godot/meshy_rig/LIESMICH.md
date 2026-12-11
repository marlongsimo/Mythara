# v4-Mann von Meshy gerigged (Versuch 11.12.2026)

Eingabe: `eingabe_statisch.glb` = der v4-Grundkörper (`mann/grundkoerper/grundkoerper.glb`) ohne Skelett, die 5 Teile zu einem Netz verbunden (`statisch.py`), 2.885 Dreiecke, 1,80 m, Textur unverändert.
Auftrag: Meshy Rigging API v1, `skeleton_template=mixamo`, `include_fingers=true`, `height_meters=1.8`. Dauer unter einer Minute, 5 Credits laut Preisliste (Kontostand nicht geprüft).

| Datei | Inhalt |
|---|---|
| `gerigged_mixamo.glb` | Körper mit Mixamo-Skelett, 66 Gelenke (3 Gelenke je Finger plus Endknochen, Zehen, Kopfspitze), Verwiegung von Meshy |
| `gehen.glb`, `laufen.glb` | derselbe Körper mit der Bewegung `Armature|walking_man|baselayer` bzw. Laufen |
| `vorschau_gehen_laufen.png` | oben Gehen, unten Laufen: Seite, Dreiviertel, Nahaufnahmen von Schulter und Hüfte |

Ergebnis: Die Verwiegung ist sauber, in Gehen und Laufen sehe ich keine Verzerrungen an Schulter, Achsel, Hüfte oder Knie. Die Körpergröße und die Textur bleiben.

Was das Ergebnis nicht hat:
- **Teile:** das Netz ist wieder ein Stück (Kopf, Oberkörper, Unterkörper, Hände, Füße müssten wieder getrennt werden, die Zuordnung kenne ich aus dem Original).
- **Rüstungen und unsere 56 Bewegungen** hängen am v4-Skelett (43 Knochen). Auf dem Mixamo-Skelett bräuchten sie eine Übertragung bzw. neue Verwiegung.
- Andere Skelett-Vorlagen sind bei Meshy möglich (`unity_humanoid`, `ue5_mannequin`, `max_biped` u. a.).

## Rüstung auf dem Mixamo-Skelett (11.12.2026)
`ruestung_mixamo.glb` (3 MB): Meshy-Körper (Kopf, Hände, Füße) plus Helm, Brustpanzer und Beinschutz des Plattenpanzers, ein Skelett (66 Gelenke), Bewegungen `Gehen` und `Laufen`. Vorschau `vorschau_ruestung_mixamo.png` (oben Laufen, unten Gehen), Skript `ruestung_mixamo.py`.
- Oberkörper und Unterkörper des Körpers sind entfernt (der Panzer ersetzt sie). Die Zuordnung der Flächen zu den Teilen habe ich über den Abstand zum alten Körper gemacht (höchstens 5 mm Abweichung).
- Die Gewichte des Panzers sind die vom v4-Skelett, umbenannt auf Mixamo-Knochen (Chest → Spine1, UpperChest → Spine2, UpperArm → Arm, UpperLeg → UpLeg usw.), nichts blieb unzugeordnet.
- **Beingelenke angepasst:** Meshy setzt Hüfte, Knie und Knöchel 2 bis 3,5 cm anders als unser Skelett. Mit den Meshy-Gelenken verrutschen die Beinplatten beim Laufen (Platten reißen an Oberschenkel und Knie). Deshalb sind Hüfte, Knie und Knöchel im Skelett auf die v4-Stellen gesetzt. Die Arme passen schon (unter 1 cm).
- Offen: beim Laufen sind am Oberschenkel noch einzelne Platten unsauber, die Rüstungsgewichte müssten für diese Gelenke nachgearbeitet werden.

## Mixamo-Bewegungen auf dem gerüsteten Helden (11.12.2026)
Vom Nutzer gelieferte FBX (Mixamo, ohne Körper, 65 Knochen `mixamorig9:*`, 60 fps): Sword and Shield Attack (79 Bilder), Sword and Shield Slash (101), Stable Sword Outward Slash (123), Sword and Shield Death (235).
`mixamo_uebertragen.py` überträgt jede Bewegung auf das Mixamo-Skelett von Meshy (A-Pose statt T-Pose): je Knochen wird die Achsenrichtung der Quelle übernommen plus ihre Verdrehung, die Hüfte mit der Höhenverhältnis 1,07 verschoben, 30 fps. Eine Bewegung braucht 2 bis 3 Sekunden.
`mixamo_schwert.gif`: der Plattenpanzer mit den vier Bewegungen (ohne Schwert und Schild).
