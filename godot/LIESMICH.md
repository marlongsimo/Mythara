# Godot-Probe Riftmere (Machbarkeit, Stand 10.12.2026)

Native Godot-4.6-Fassung der Waldmark zum Vergleich der Flüssigkeit mit dem heutigen Client. Kein Netzwerk, nichts im laufenden Spiel geändert.

- **1:1-Szene:** `export/dump.mjs` startet den echten Live-Client (`realtime/client/src/welt3d`) im Chromium und schreibt die fertige Szene der Waldmark samt Umgebung (Gelände, Wasser, Gebäude, Bäume, Kleinteile mit Vertexfarben, Materialien, Texturen) nach `daten/szene.*`; `skripte/szene.gd` baut sie in Godot auf. Licht, Nebel, Kamera (42°, 54°, 24 m) wie `welt3d.ts`, Helligkeit per Pixelvergleich abgeglichen. Das Wasser ist als Godot-Shader nachgebaut.
- Noch nicht live-gleich: Figuren (Live: Sprites aus 3D, hier echte 3D-Modelle), NPCs, Feuerlichter/Glut, Wind der Bäume
- **Stil „Modern“ (Standard, Schalter im Menü):** weicher gebackener Boden mit runden Wegen und Pflastersteinen (`bauen_modern.py`), Grasbüschel und Blumen im Wind, feinere Muster mit Normal-Maps an Häusern und Kleinteilen (`bauen_texturen.py`, Zuordnung `muster_zuordnung.json`), warmes Licht mit Schatten, Himmel und Dunst, Randabdunklung, nähere Kamera. „Live“ zeigt die Szene wie im heutigen Spiel.
- Feste Teile sind je Chunk und Material zusammengefasst (`export/zusammenfassen.py`), Instanzen je Chunk: weniger Draw Calls
- Bedienung: Tippen = hinlaufen, 1 Finger drehen, 2 Finger zoomen (PC: rechte Maustaste, Mausrad)

## Bauen
0. Server bauen, `node export/dump.mjs <Ordner>` und `python3 export/zusammenfassen.py daten`, danach `python3 bauen_modern.py` und `python3 bauen_texturen.py` (nur nötig, wenn sich die Live-Szene ändert; Ergebnis liegt in `daten/` und ist eingecheckt)
1. `python3 bauen_daten.py` (liest Weltdaten, kopiert Modelle nach `modelle/`, entpackt meshopt/Quantisierung mit `@gltf-transform/cli`, backt `daten/boden.png`)
2. `godot --headless --path . --import`
3. `godot --headless --path . --export-debug Android build/riftmere-probe.apk` (ebenso `--export-release "Windows"` / `"Linux"`)
Godot 4.6.2 + Export-Vorlagen + Android-SDK stammen hier aus dem Docker-Image `barichello/godot-ci:4.6.2` (github.com ist in der Cloud gesperrt).

## Waldmark im Stil „Klar“ (Stil „Modern“)
- `haus/bauten_klar.py`: alle 18 Gebäude aus denselben Bauplänen wie `welt3d/bauten.ts` (Wände je Art, Giebel, Dachformen, Ziegel/Schindel/Stroh/Schiefer, Türen, Fenster, Zubehör)
- `haus/kleinteile_klar.py`: Palisaden, Hecken, Holzstapel, Fässer, Kisten, Laternen, Bänke, Heu, Tor (+ `glbteile.json` für Kessel/Herd)
- `haus/props_klar.py`: Brunnen, Marktstände; gemeinsame Bausteine `haus/klar_bau.py`
- `export/zusammenfassen.py` blendet im Stil „Modern“ die alten festen Teile der Waldmark und die ersetzten Kleinteile aus
- Held v4 wie im Spiel (STANDARD: Undercut dunkelbraun, Schwert + Rundschild als Teile), Gegner der Waldmark mit Live-Größen (2,0 m x hoehe/96)

- **Waldlande (Waldmark, Kreuzwald, Weidenhain, Rabenmoor):** `python3 bauen_welt.py <gebackene Weltdaten> <Export-Ordner>` holt die Chunks (87), lässt 30 % der Bäume stehen und gibt deren Felder im Gehraster frei; danach `export/dump.mjs`, `export/zusammenfassen.py`, `bauen_modern.py` (Boden 8 Bildpunkte je Feld), Gebäude/Kleinteile wie oben. Gebäude außerhalb der Waldmark ersetzen die alten Dreiecke über ihre Kollisionskörper (`ersetzt:gebaeude`).

- **v19 (kleine Szene):** Gelände = Höhenbild `daten/hoehe.bild` (16 Bit auf Rot/Grün, PNG) + Splatmap `daten/splat.bild` (Index der Geländeart); Godot baut je Chunk das Netz, `skripte/gelaende.gd` zeichnet die Arten mit schmalen Kanten. `szene.bin` ist zlib-gepackt und enthält nur noch feste Bauteile, Wasser und Instanzen (Bäume …). Gebäude: ein Modell je Bauplan, Plätze in `bauten.json`, je Chunk ein MultiMesh. Alter Live-Stil entfernt. Reihenfolge: `bauen_welt.py` → `export/dump.mjs` → `export/zusammenfassen.py` → `bauen_modern.py` → `bauen_texturen.py` → Gebäude/Kleinteile.
