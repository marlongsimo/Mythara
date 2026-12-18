# Jagdmeisterinnen (Runa, Thora, Kaja) – v5-Modelle mit Kapuze und Rüstung (16.12.2026)

Auftrag des Nutzers über die Leitstelle: Thora als **Ritterin** (Knight-Outfit), Runa und Kaja mit **Kapuze** (Ranger-Outfit mit `Head_Hood`). Kopfbedeckung ist hier ausdrücklich gewünscht (Ausnahme von „NPCs ohne Kopfbedeckung“).
Die drei Modelle ersetzen `img/figuren-echt3d/npc5/npc.runa.glb`, `npc.thora.glb`, `npc.kaja.glb` (gleiche Namen, gleiches Rig: 65 Knochen, Bewegungen `ruhe`/`gehen`, ein Netz, meshopt + WebP, je ≈ 4.990 Dreiecke).

- `rezepte_jagd.json` – Rezepte (Ids `jagd_*`, beim Kopieren in `npc.<runa|thora|kaja>` umbenannt). Thora: Knight oben und unten, ohne Stachelschulter und Schal. Runa: Ranger oben (Variante 1), Peasant unten, Kapuze. Kaja: Ranger Variante 3 (braun), Peasant unten, Kapuze. Beide mit kurzem Haar „BuzzedFemale“ (deckt den Scheitel unter der Kapuze; sonst schaut der kahle Kopf durch).
- `katalog.json` – Katalog der Outfit-Teile (Name → Datei, Geschlecht, Slot, Outfit), aus den Namen der glTF-Dateien des Pakets „Modular Character Outfits – Fantasy“ gewonnen (`bau_npc.py` liest ihn als `katalog.json`; er lag bisher nicht im Repository).
- Bau: `bau_npc.py` mit Umgebungsvariablen `NPC_S` (Ordner mit `vgl/ual1.glb` = `UAL1_Standard.glb`), `NPC_KATALOG`, `NPC_ROH` (entpackte Pakete). Lauf mit `bpy` (pip) oder Blender:
  `ZIEL_AUS=1 EXPORT=<ordner> SPALTEN=3 python bau_npc.py -- rezepte_jagd.json <ordner>/j`, danach `gltf-transform webp … --slots "*" --quality 85` und `gltf-transform meshopt … --level high`.
- Pfade im Skript: `base/…` (Universal Base Characters) und `outfits/…` (Modular Character Outfits) statt `ubc/` und `mco/`, dort ggf. anpassen. Die Rohpakete (CC0, Quaternius) liegen nicht im Repository.
- Hinweis: Die Farbtönung der Kleidung (`farben`) kommt bei der glTF-Ausgabe nicht an (Blend-Modus „Farbe“ wird nicht exportiert); die Farbe kommt deshalb aus der Textur-Variante.
Herkunft: Quaternius „Universal Base Characters“, „Modular Character Outfits – Fantasy“, „Universal Animation Library“ (alle CC0 1.0).
