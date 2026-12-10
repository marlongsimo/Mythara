# Godot-Probe Riftmere (Machbarkeit, Stand 10.12.2026)

Native Godot-4.6-Fassung der Waldmark zum Vergleich der Flüssigkeit mit dem heutigen Client. Kein Netzwerk, nichts im laufenden Spiel geändert.

- Gelände: aus `realtime/welt/regionen/waldmark/gelaende.txt` (flach, Farben aus der Bibliothek) → `daten/boden.png`
- Objekte: Bäume/Kessel/Herd als echte glb, Häuser aus den Bauplänen (Quader + Dach), Zäune/Fässer usw. als Platzhalter-Quader
- Figuren: Held (held4mann.mobil), Heidewolf, Wildschwein, Bandit mit Ruhe/Laufen-Animation
- Bedienung: Tippen = hinlaufen, 1 Finger drehen, 2 Finger zoomen (PC: rechte Maustaste, Mausrad)

## Bauen
1. `python3 bauen_daten.py` (liest Weltdaten, kopiert Modelle nach `modelle/`, entpackt meshopt/Quantisierung mit `@gltf-transform/cli`, backt `daten/boden.png`)
2. `godot --headless --path . --import`
3. `godot --headless --path . --export-debug Android build/riftmere-probe.apk` (ebenso `--export-release "Windows"` / `"Linux"`)
Godot 4.6.2 + Export-Vorlagen + Android-SDK stammen hier aus dem Docker-Image `barichello/godot-ci:4.6.2` (github.com ist in der Cloud gesperrt).
