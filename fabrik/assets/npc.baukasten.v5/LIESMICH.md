# NPC-Baukasten v5 (Quaternius, Mix-and-Match) – Vorschau-Stand zum Testen in Godot

Stand 14.12.2026. **Noch nicht im Spiel**: Die Spieldateien unter `img/figuren-echt3d/npc.*.glb` sind unverändert. Diese Dateien liegen hier zum Testen (Godot-Import, Größe, Material, Bewegungen).

Entscheidungen des Nutzers: Quaternius-Outfits im Mix-and-Match, keine Kopfbedeckung bei NPCs (vorerst), Kinder skaliert, Budget 5.000 Dreiecke, Farben der Outfits dürfen von v4 abweichen, vorerst keine Handy-Fassung.

- `glb/npc.<id>.glb` – 82 NPCs, je **ein Netz** (mehrere Materialien) an **einem Skelett mit 65 Knochen** (Quaternius/UE-Namen, gleich wie Helden v5 und die Rüstungen), Bewegungen **`ruhe`** (Idle_Loop) und **`gehen`** (Walk_Loop) aus der Quaternius-Animationsbibliothek, auf das jeweilige Skelett gebacken (Finger auf 35 % gebeugt). 4.620–4.996 Dreiecke, Texturen 512 px WebP, Meshopt komprimiert (346–487 KB je Datei, zusammen 33 MB). Kinder (junge, maedchen 0,72; junger_knecht 0,92) sind im Skelett-Knoten verkleinert.
- `rezepte_v5.json` – Rezepte (Outfit oben/unten mit Textur-Variante, Kleidungsfarben, Haut, Frisur, Bart, Skalierung), abgeleitet aus `npc.baukasten.v4/rezepte.json`.
- `bau_npc.py` – Blender-Skript, das aus den Rezepten baut und exportiert (`EXPORT=<ordner>`). Braucht die Quaternius-Pakete (CC0), die nicht im Repository liegen.

Geprüft: alle 82 Dateien automatisch (1 Netz, 1 Skelett, 65 Knochen, beide Bewegungen); 12 davon im Browser (three.js mit Meshopt-Decoder) beim Gehen angesehen. **Nicht in Godot geprüft.**
Offen: Röcke (Frauen mit Kleid/Rock tragen die Zauberer-Hose), Schürze/Tasche/Armbänder/Gürtel aus v4 fehlen, einzelne NPCs sehen sich ähnlich (Agnes, Alma, Hedda).
Herkunft: Quaternius „Universal Base Characters“, „Modular Character Outfits – Fantasy“, „Universal Animation Library“ (alle CC0 1.0).

## Zubehör (15.12.2026)
`zubehoer.py` baut Gürtel (mit Schnalle), halbe Schürze, Tasche mit Riemen (linke Schulter → rechte Hüfte, vorn und hinten) und Armbänder direkt auf die Kleidung des NPCs (Strahlen von außen, 1–2 cm Abstand) und übernimmt die Knochengewichte der Kleidung darunter; die Schürze folgt oben dem Becken, unten den Oberschenkeln. Rezeptfeld `zubehoer`: Liste `[art, farbe]`, übernommen aus den v4-Rezepten (68 NPCs: 52 Gürtel, 18 Schürzen, 10 Armbänder, 5 Taschen).
