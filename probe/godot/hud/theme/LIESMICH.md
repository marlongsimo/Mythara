# HUD-Theme (Riftmere)

Zentrale Stelle für Rahmen, Fenster, Knöpfe, Reiter, Eingabefelder, Item-Felder, Schriften und Farben der Godot-Oberfläche.

- `../riftmere.tres` – das Theme (gebaut von `bauen.gd`)
- `*.png` – Bilder, **aus dem Original gebacken**: die echten Elemente aus `realtime/client` (index.html, Handy 852×393, 3-fach) in einem Browser ohne Inhalt und mit transparentem Hintergrund fotografiert (`fenster_rahmen`, `chat_rahmen`, `liste`, `saeule`, `kampfart`, `ifeld`, `tzu`, `reiter`, `reiter_an`, `eingabe_feld`, `eingabe_knopf`, `kopfzaehler`, `zier_stern_oben/unten`). Bildpunkte = 3 × CSS-Punkte.
- `../riftmere.gd` – `Riftmere.theme()`, Farben, Konstanten.
- Neu bauen: `godot --headless --path probe/godot -s res://hud/theme/bauen.gd`.

Regel: Fenster nutzen nur dieses Theme (`theme_type_variation`), keine eigenen StyleBoxen.
