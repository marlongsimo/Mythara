# Godot-Probe Riftmere (Machbarkeit, Stand 10.12.2026)

Native Godot-4.6-Fassung der Waldmark zum Vergleich der Flüssigkeit mit dem heutigen Client. Kein Netzwerk, nichts im laufenden Spiel geändert.

- **1:1-Szene:** `export/dump.mjs` startet den echten Live-Client (`realtime/client/src/welt3d`) im Chromium und schreibt die fertige Szene der Waldmark samt Umgebung (Gelände, Wasser, Gebäude, Bäume, Kleinteile mit Vertexfarben, Materialien, Texturen) nach `daten/szene.*`; `skripte/szene.gd` baut sie in Godot auf. Licht, Nebel, Kamera (42°, 54°, 24 m) wie `welt3d.ts`, Helligkeit per Pixelvergleich abgeglichen. Das Wasser ist als Godot-Shader nachgebaut.
- Noch nicht live-gleich: Figuren (Live: Sprites aus 3D, hier echte 3D-Modelle), NPCs, Feuerlichter/Glut, Wind der Bäume
- Bedienung: Tippen = hinlaufen, 1 Finger drehen, 2 Finger zoomen (PC: rechte Maustaste, Mausrad)

## Bauen
0. Server bauen und `node export/dump.mjs <Ordner>` (nur nötig, wenn sich die Live-Szene ändert; Ergebnis liegt in `daten/` und ist eingecheckt)
1. `python3 bauen_daten.py` (liest Weltdaten, kopiert Modelle nach `modelle/`, entpackt meshopt/Quantisierung mit `@gltf-transform/cli`, backt `daten/boden.png`)
2. `godot --headless --path . --import`
3. `godot --headless --path . --export-debug Android build/riftmere-probe.apk` (ebenso `--export-release "Windows"` / `"Linux"`)
Godot 4.6.2 + Export-Vorlagen + Android-SDK stammen hier aus dem Docker-Image `barichello/godot-ci:4.6.2` (github.com ist in der Cloud gesperrt).
