# Figuren-Werkstatt in der Cloud

Ausweichmöglichkeit zum Figuren-Strang auf dem Mac, für kleine Änderungen an Modellen und Animationen. Es wird nichts live gestellt; Ergebnisse gehen auf einen eigenen Zweig, Live nur auf Wort des Inhabers.

**Einrichten (ca. 15 s mit Zwischenspeicher, 1–2 Minuten ohne):** `bash fabrik/cloud/einrichten.sh` im Repo-Wurzelordner. Legt `../werkzeug-cloud/` an (Blender als pip-`bpy` 5.3.0 wie auf dem Mac, dazu Pillow/SciPy/NumPy; Node-Werkzeuge gltf-transform und meshoptimizer) und macht einen Probelauf nach `/tmp/figuren-probe` (Handprüfung + Testbild).
Danach: `export BL=$PWD/../werkzeug-cloud/bl/bin/python PATH=$PWD/../werkzeug-cloud/npm/node_modules/.bin:$PATH`. Alle Befehle aus `doku/uebergabe/figuren.md` (`$BL fabrik/v4_bewegungen.py …`, `v4_spiel.sh`, `mobil_figuren.py` …) laufen damit unverändert.

**Aktuellen Stand holen:** neuestes `figuren-etappe1-*.bundle` aus dem Projektordner: `bash fabrik/cloud/einrichten.sh --bundle <datei>`; die Zweige (z. B. `waffen-etappe1`, `bosse-sandfuerst-turmmeister`) liegen danach lokal vor, Basis `claude/tender-heisenberg-bruby2`. Klon flach, bei Bedarf `git fetch --deepen=300`.

**Bilder:** Blender kann in der Cloud nur **auf der CPU** rendern (keine Grafikkarte, kein EEVEE/Workbench). `$BL fabrik/cloud/testbild.py -- <figur.glb entpackt> <aus.png> [bewegung] [bild=N] [blick=vorn|seite|hinten] [stichproben=24]` rendert mit Cycles, ca. 2 s je Bild. Meshopt vorher entpacken: `gltf-transform copy ein.glb aus.glb`. Für Spielansicht/GIFs weiter Chromium + three.js (`schau/`).

**Grenzen:** Handy-Vorschau und Spiel-Look nur über Chromium/three.js; Blender-Oberfläche gibt es nicht (nur Skripte). Der Blender-MCP-Zugang zum Mac ist etwas anderes und braucht ein offenes Blender dort.
