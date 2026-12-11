# Helden v4 Mann für Godot (Computer-Stufe), 11.12.2026

Zweck: der v4-Basis-Mann in höherer Qualität für den Umzug nach Godot. **Helden v4 bleibt Standard**, die vorhandenen Dateien sind unverändert.

| Datei | Inhalt |
|---|---|
| `grundkoerper_pc.glb` | Computer-Stufe: 5 Teile (Head, UpperBody, LowerBody, Hands, Feet), 43 Knochen, Idle/Walk/Run, **17.310 Dreiecke** (vorher 2.885), unkomprimiert |
| `vorschau_vergleich.png` | oben der bisherige Körper, unten die neue Fassung (Ruhe, Gesicht, Gehen, Laufen) |
| `glatt.py` | Skript, das aus jedem v4-Körper oder Rüstungsteil die Computer-Stufe rechnet |

Handy-Stufe: der bisherige `mann/grundkoerper/grundkoerper.glb` (2.885 Dreiecke).

## Was das Skript macht (`<blender-python> glatt.py -- <quelle.glb> <ziel> 1 PRESERVE_BOUNDARIES`)
- glTF trennt Punkte an UV-Nähten. Die werden erst verschweißt, sonst reißt die Unterteilung dort auf.
- Eine Stufe Catmull-Clark-Unterteilung je Teil. Gewichte, UVs und Textur bleiben, Abweichung zur alten Fläche im Mittel etwa 1 mm, höchstens 9 mm.
- Harte Kanten (Winkel über 63°: Saum, Kragen, Gürtel) bekommen eine Falte und bleiben scharf, der Rest ist glatt.
- Die Ränder der Teile (Hals, Handgelenk, Bund, Knöchel) werden auf die alte Kante zurückgesetzt: keine Lücken zwischen Teilen und zur Rüstung.
- Rauheit 0,68 und Metall 0 am Material (ohne Angabe wäre die Haut in Godot völlig matt).

## Für Godot
- Das Modell schaut nach +Z, Godot erwartet -Z: beim Import um 180° drehen (oder im Knoten).
- Maßstab 1 Einheit = 1 m, passt.
- Die Bewegungen aus `fabrik/v4_bewegungen.py` laufen unverändert auf diesem Körper (gleiches Skelett).
- Noch nicht gemacht: Normalkarte und eigene Rauheitskarte (die Haut hat nur eine Farbtextur), Augen als eigene Kugeln, Rüstungen in der Computer-Stufe (`glatt.py` läuft auch darauf, Ränder bleiben stehen, noch zu prüfen).
