# Gegner aus einem Meshy-Modell – so machen wir es (festgelegt 8.12.2026)

Vorbild: Splittergnom v002 (`fabrik/assets/gegner.splittergnom/v002/`, Skripte `gnom2_bau.py`, `gnom2_rig.py`).
Julian: „Nur den aktuellen Splittergnom behalten, Rest verwerfen und dieses Vorgehen bitte merken.“

## 1. Das richtige Rohmodell

- **Ein Meshy-Modell mit Einzelteilen** verwenden: Kopf, Kapuze, Bart, Ohren, Rucksack, Kristalle, Waffe, Faust und Stulpen sind getrennte Netzinseln.
  Diese Teile hängen später starr an einem Knochen und verbiegen sich nicht.
- **Die Waffe ist schon im Modell**, und die Hand ist schon eine Faust um den Griff. Keine Faust oder Waffe nachträglich ankleben.
- **Gesichtszüge als echte Form**: Brauen, Augenhöhlen, Nase und Bart stehen aus dem Kopf heraus. Nur aufgemalte Gesichter auf glatten Köpfen werden unkenntlich.
- **Keine Brille oder ähnliche Teile vor dem Gesicht**: Sie werden mit Augen verwechselt (Fehler beim Splittergnom v001).
- **Unter der Dreiecksgrenze**, die Julian vorgibt (Splittergnom: 1600, Modell hat 1108). Dann bleibt das Netz unverändert.
- **Ein Bild zum Modell** als `referenz.png` ablegen. Es ist die Vorlage für die Farben.

## 2. Inselkarte

`inselkarte.py` liefert zwei Dinge:
- `ins.json`: Nummer, Punktzahl und Mitte jeder Insel.
- `inseln.glb`: jede Insel in eigener Farbe.

Das GLB von vorn und von der Seite ansehen und die Nummern eintragen. Dann bekommt jede Insel in `ROLLE` (gnom2_bau.py) eine **Farbe** und einen **Knochen**:

| Teil | Farbe | Knochen |
|---|---|---|
| Kopf, Kapuze, Brauen | haut / hut / bart | `kopf` |
| Bart (Teil der Kopfinsel unterhalb des Mundes) | bart | `bart` (Zusatzknochen) |
| Ohren | haut | `ohr.L` / `ohr.R` |
| Rucksack und Kristalle darauf | rucksack / kristall | `rucksack` |
| Waffe (Stiel, Kopf, Klinge) | holz / eisen / kristall | `hacke` (Zusatzknochen an `hand.R`) |
| Faust, Klaue | haut | `hand.R` / `hand.L` |
| Stulpen | leder | `unterarm.*` |
| Körper, Rock, Beine | nach Lage (Arme, Beine = haut, Gürtel = leder/messing) | weiche Abstandsgewichte |

`gnom2_bau.py` ordnet die Inseln über ihre Mitte und Punktzahl der Karte zu. Passt eine Insel nicht, bricht das Skript ab.

## 3. Bauen

- **Höhe:** auf Zielhöhe skalieren (Splittergnom 1,25 m).
- **Waffe in die rechte Hand:** Sitzt sie links, das Modell an x spiegeln und `flip_normals`. Dann passt das Rig ohne Umbau.
- **Gelenke:** als Anteile der Höhe in `SPEC`. Einen ungleichen Waffenarm in `ARM_R` eintragen.
- **Gewichte:** Die Knochenwärme von Blender scheitert an Einzelteilen. Darum bekommt der Körper weiche Abstandsgewichte (zwei nächste Knochen, 1/d⁴). Die starren Teile werden danach fest gesetzt.
- **Farben:** 128-px-Palette, 8-px-Felder, je Fläche ein UV-Punkt in der Farbzelle.
  - Kopfinsel von oben nach unten: Haut, leuchtende Augen unter den Brauen, Hakennase in der Mitte (vor allen anderen Regeln prüfen), Schnurrbart, Bart.

## 4. Bewegungen

`gnom2_rig.py` (Skelett aus dem NPC-Baukasten, 31 Knochen plus Zusatzknochen) erzeugt diese Bewegungen:

| Bewegung | Bilder | Ablauf |
|---|---|---|
| ruhe | 72, Schleife | lauernd; Ohren zucken, Bart und Rucksack wippen |
| gehen | 24, Schleife | geduckter Huschgang |
| angriff | 30 | Hackenhieb: Ausholen hinter dem Kopf, Schlag vorn nach unten; `mehr.treffer` = 17 |
| treffer | 12 | zurückzucken |
| tod | 60 | nach hinten umfallen; `mehr.halten` = 60 |

Bei Waffen, die anders im Griff liegen, die Waffe über ihren eigenen Knochen drehen (`extra('hacke', …)`). Nur über Arm und Ellbogen landet sie sonst hinter dem Rücken.

## 5. Prüfen und abgeben

1. **Bilder:** In three.js rendern, Gesicht nah von vorn und schräg, Angriff von der Seite. Daraus Vorschau und GIF bauen.
2. **Dateien:** `export_npc.py` erzeugt glb und json. Danach meshopt (`npx -y @gltf-transform/cli@4 meshopt`) und `node .github/scripts/glb-pruefen.mjs`.
3. **Ablage:** `img/figuren-echt3d/<name>3d.glb` plus `.mobil.glb` (gleiche Datei) plus `.json`. Rohmodell, Inselkarte, Referenz, Vorschau und GIF unter `fabrik/assets/gegner.<name>/vNNN/`.
4. **Freigabe:** Erst Vorschau und GIF an Julian, nach seiner Freigabe der PR. Das Einbinden ins Spiel (GEGNER3D, Größe) übernimmt der Systeme-Thread.
