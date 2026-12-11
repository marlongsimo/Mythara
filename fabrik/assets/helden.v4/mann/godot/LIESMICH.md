# Helden v4 Mann für Godot (Computer-Stufe), 11.12.2026

Zweck: der v4-Basis-Mann in höherer Qualität für den Umzug nach Godot. **Helden v4 bleibt Standard**, die vorhandenen Dateien sind unverändert.

| Datei | Inhalt |
|---|---|
| `grundkoerper_pc.glb` | Computer-Stufe: 5 Teile (Head, UpperBody, LowerBody, Hands, Feet) und 2 Augen (Eye_L, Eye_R), 43 Knochen, Idle/Walk/Run, **18.506 Dreiecke** (vorher 2.885), Normalkarte, ORM-Karte, unkomprimiert, 5 MB |
| `vorschau_pbr_augen.png` | Ruhe, Gesicht, Gehen, Laufen und Nahaufnahmen (Augen, Schnürung, Gürtel, Schuh) |
| `vorschau_vergleich.png` | oben der bisherige Körper, unten die neue Fassung (Ruhe, Gesicht, Gehen, Laufen) |
| `glatt.py` | Schritt 1: rechnet aus jedem v4-Körper oder Rüstungsteil die Computer-Stufe (Unterteilung) |
| `pbr_augen.py` | Schritt 2: Normalkarte, ORM-Karte und Augen (`<blender-python> pbr_augen.py -- <glatt.blend> <albedo.jpg> <ziel>`) |

Handy-Stufe: der bisherige `mann/grundkoerper/grundkoerper.glb` (2.885 Dreiecke).

## Was das Skript macht (`<blender-python> glatt.py -- <quelle.glb> <ziel> 1 PRESERVE_BOUNDARIES`)
- glTF trennt Punkte an UV-Nähten. Die werden erst verschweißt, sonst reißt die Unterteilung dort auf.
- Eine Stufe Catmull-Clark-Unterteilung je Teil. Gewichte, UVs und Textur bleiben, Abweichung zur alten Fläche im Mittel etwa 1 mm, höchstens 9 mm.
- Harte Kanten (Winkel über 63°: Saum, Kragen, Gürtel) bekommen eine Falte und bleiben scharf, der Rest ist glatt.
- Die Ränder der Teile (Hals, Handgelenk, Bund, Knöchel) werden auf die alte Kante zurückgesetzt: keine Lücken zwischen Teilen und zur Rüstung.
- Rauheit 0,68 und Metall 0 am Material (ohne Angabe wäre die Haut in Godot völlig matt).

## Normalkarte, ORM und Augen (Schritt 2)
- **Albedo** bleibt die gemalte v4-Textur, unverändert.
- **ORM-Karte** (R Verdeckung, G Rauheit, B Metall, 2048): Stoff und Haut aus der Farbe der Textur erkannt, Rauheit Haut 0,58, Hemd 0,92, Hose 0,9, Leder (Gürtel, Schuhe) 0,55, Metall (Schnalle, Ösen) 0,28 und Metall 1. Die Verdeckung ist aus dem Körper gebacken.
- **Normalkarte** (2048): Haut mit feinen Poren, Stoff mit Gewebe, Nähte, Schnürung und Falten aus der Malerei als Relief, Gürtel und Schnalle mit Kanten.
- **Augen:** eigene Netze `Eye_L`, `Eye_R` (je 336 Punkte, am Knochen Head). Sie folgen genau der gemalten Augenform (`fabrik/augen_malen.py`), liegen 0,35 bis 1 mm über dem Gesicht, mit Wölbung, und haben ein glänzendes Material (Rauheit 0,1) mit eigener Textur (Augapfel, Iris, Pupille, Lichtpunkt, Lidlinie). Dadurch glänzen sie im Licht, und Godot kann sie später getrennt steuern (Blick, Blinzeln). Die gemalten Augen im Körper darunter bleiben als Reserve.
- Noch nicht: Blick und Lid-Bewegung (Iris ist in die Textur gemalt, nicht eigene Ebene).

## Für Godot
- Das Modell schaut nach +Z, Godot erwartet -Z: beim Import um 180° drehen (oder im Knoten).
- Maßstab 1 Einheit = 1 m, passt.
- Die Bewegungen aus `fabrik/v4_bewegungen.py` laufen unverändert auf diesem Körper (gleiches Skelett).
- Noch nicht gemacht: Rüstungen in der Computer-Stufe (`glatt.py` läuft auch darauf, Ränder bleiben stehen, noch zu prüfen).

## Rüstungsprobe: Plattenpanzer (11.12.2026)
`probe_plattenpanzer.glb` (7 MB): Godot-Körper (Kopf, Hände, Füße, Augen) plus Helm, Brustpanzer und Beinschutz des Grundsets Nahkampf (`mann/ruestung/nahkampf/plattenpanzer/quelle.glb`), ein Skelett, Idle/Walk/Run.
Vorschau `vorschau_ruestung.png`: oben bisheriger Körper mit dem Panzer, unten Godot-Körper mit demselben Panzer, in sechs Bewegungen (Zweihandhieb zweimal, Block, Laufen, Tod, Stehlen). Skript `ruestung_anprobe.py`.
- Der Panzer passt ohne Änderung auf den Godot-Körper, ich habe in den Bewegungen kein Durchstechen gesehen.
- Der Panzer hat schon 12.000 Dreiecke und eigene Normal- und ORM-Karten. Eine Unterteilung wie beim Körper würde ihn auf etwa 70.000 Dreiecke bringen und die scharfen Plattenkanten nicht verbessern: **Rüstungen bleiben, wie sie sind.**
- Ersetzt der Panzer Oberkörper und Unterkörper des Körpers, bleiben Kopf, Hände und Füße vom Körper (Regel aus der v4-Beschreibung). Das Skript lässt deshalb `Hands_*` und `Feet_*` der Rüstung weg.
- Beim Zusammensetzen werden die Rüstungsnetze auf das Skelett des Körpers umgehängt: gleiche Knochennamen genügen.
