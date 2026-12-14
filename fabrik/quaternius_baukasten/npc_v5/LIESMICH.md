# NPCs auf Quaternius-Mix-and-Match (v5) – Vorschau-Stand

Entscheidungen des Nutzers (14.12.2026): NPCs nehmen die Quaternius-Outfits im Mix-and-Match, Kinder werden skaliert, Budget 5.000 Dreiecke je NPC.

- `rezepte_v5.json` – 82 NPCs, abgeleitet aus `fabrik/assets/npc.baukasten.v4/rezepte.json` (Körper, Haut 0–4, Frisur, Haarfarbe, Bart, Kleidungsfarben). Kinder: junge und maedchen 0,72, junger_knecht 0,92.
- `bau_npc.py` – baut NPCs aus den Rezepten (Blender): Oberteil/Unterteil/Kopfteil je aus einem Outfit, Kleidungsfarben per Farbüberlagerung, Haut und Haare per Multiplikation, Verkleinerung auf das Budget. Aufruf: siehe Kopf der Datei.
- Zuordnung (Entwurf): tunika/hemd → Peasant, weste → Ranger, kleid → Noble (Frau), rock/kleid unten → Wizard, Wachen → Knight (Stoff), hut → Ranger-Kapuze.
- Noch nicht abgedeckt: kappe, kopftuch, schuerze, tasche, armbaender, guertel (keine Gegenstücke im Quaternius-Set).
Stand 14.12.: alle 82 NPCs gebaut und als Bogen angesehen; keine Kopfbedeckungen (Wort des Nutzers), Farben kräftiger und je NPC gestreut, Textur-Variante je NPC. Kein Export, nicht in Godot geprüft.
