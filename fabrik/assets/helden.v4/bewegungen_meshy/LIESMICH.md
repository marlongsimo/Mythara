# Gehen und Laufen des Helden v4 aus Meshy (Stand 12.12.2026, Figuren)

Die Bewegungen `gehen` und `laufen` in `img/figuren-echt3d/held4mann[.mobil].glb` und `held4frau[.mobil].glb` stammen aus den Bewegungen „walking“ und „running“, die Meshy beim Rigging der v4-Figur mitliefert (`quellen/`, kostenlos, Mixamo-Skelett), umgelegt auf unser Skelett (43 Knochen) mit `fabrik/v4_meshy_umlegen.py`.

- `gehen_laufen_mann.glb`, `gehen_laufen_frau.glb`: nur Skelett und die zwei Bewegungen, 30 Bilder/s, erstes Bild = letztes (Schleife ohne Halt), Hüfte auf der Wegstrecke der Figur, Füße auf dem Boden (Bodenkorrektur unter 1 cm).
- **Tempo geeicht auf das Spiel**: die Schrittgeschwindigkeit der Standphase (am Zehenballen gemessen) liegt bei Gehen 1,61 m/s und Laufen 4,19 m/s. Der Client spielt `gehen` mit ×1,12 und `laufen` (Rennen) mit ×0,86 ab (held3d.ts) und bewegt die Figur mit 2 bzw. 4 Feldern/s bei Maßstab 2,0/1,8: Das ergibt 1,80 und 3,60 m/s, also gleitet kein Fuß. Dauer Mann: Gehen 1,00 s, Laufen 0,87 s; Frau: 0,93 s und 0,77 s.
- Die alten Bewegungen glitten: gemessen mit demselben Verfahren Gehen 1,22 m/s (Mann) und 0,91 (Frau), Laufen 2,9 und 2,7 m/s.
- Haltungs-Fassungen (`gehen_2h`, `gehen_aufrecht`, `gehen_bogen`, `laufen_2h` …) bleiben unverändert.

## Neu einsetzen
```
blender -b -P fabrik/v4_meshy_umlegen.py -- held4mann_entpackt.glb gehen_laufen_mann.glb gehen=quellen/walking.glb=1.61 laufen=quellen/running.glb=4.19
node fabrik/anim_einsetzen.mjs img/figuren-echt3d/held4mann.glb gehen_laufen_mann.glb gehen,laufen neu.glb     (ebenso .mobil und held4frau)
```
Die Spieldateien sind Meshopt-komprimiert; für Blender zuerst mit `gltf-transform` entpacken. Mit `-- MESSEN datei.glb gehen laufen` misst das Werkzeug die Schrittgeschwindigkeit vorhandener Bewegungen.

## Rechte
Die Bewegungen stammen von Meshy (dort Mixamo). Die Nutzungsbedingungen für das Spiel wurden nicht geprüft.
