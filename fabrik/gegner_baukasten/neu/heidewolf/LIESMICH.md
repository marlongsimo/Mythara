# Heidewolf (neu, Stil-Leitfaden)

Erster Gegner nach `doku/stil/STILLEITFADEN.md`, Abschnitt 8: Meshy liefert nur die Form, Farbe, Skelett und Bewegungen kommen von uns.

1. **Form:** Meshy text-to-3d, `ai_model: meshy-t2`, `should_texture: false`, 1.500 Flächen (5 Credits). Anfrage: `meshy_anfrage.json`.
2. **Bauen:** `<blender-python> wolf_bau.py -- <roh.glb> <heidewolf.blend>`
   normiert (Höhe 0,95 m, Kopf nach -y), Palette 128 px nach Körperzonen, Skelett mit 19 Knochen, Gewichte, Bewegungen ruhe, gehen, laufen, angriff (Sprung-Biss, Treffer bei Bild 16), treffer, tod.
3. **Export:** `../bestien/vier_export.py -- <blend> <glb> <json>`, danach `hoehe` aus der JSON entfernen (Grundgröße 1,8 wie Steppen- und Frostwolf), Meshopt, `.mobil.glb` = gleiche Datei.
