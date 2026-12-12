# NPC-Frisuren und Bärte (Heldenkopf v4)

Stand 12.12.2026, Figuren. **Nicht im Spiel, vom Nutzer nicht abgenommen.** Gebaut mit `fabrik/npc_frisuren.py` (Kappe aus der Kopfoberfläche, Ohren frei, kegelige Strähnen).

- `mann/frisuren_npc/quelle.glb`: 7 Frisuren (`Hair_Kurz`, `Hair_Scheitel`, `Hair_Kranz`, `Hair_Wuschel`, `Hair_Lang`, `Hair_Zopf`, `Hair_Buerste`), 77 bis 375 Dreiecke.
- `mann/baerte_npc/quelle.glb`: 5 Bärte (`Beard_Schnurrbart`, `Beard_Spitzbart`, `Beard_Vollbart`, `Beard_Vollbart_lang`, `Beard_Backenbart`), 19 bis 196 Dreiecke.
- `frau/frisuren_npc/quelle.glb`: 7 Frisuren (`Hair_Dutt`, `Hair_Zopf`, `Hair_Seitenzopf`, `Hair_Bob`, `Hair_Lang`, `Hair_Kurz`, `Hair_Haarkranz`), 87 bis 360 Dreiecke.
- Wie die v4-Frisuren: graues Material, mit der Haarfarbe zu multiplizieren, doppelseitig. Gewicht am `Head`; lange Frisuren laufen zur oberen Brust (`UpperChest`) aus.
- Einträge in `inhalt.json` unter `mann.frisuren_npc`, `mann.baerte_npc`, `frau.frisuren_npc`. Vorschau je Ordner `vorschau.png` (vorn, 3/4, Seite, hinten).
- Mit Kopf, Händen und Kleidung (2.100 bis 2.900) bleibt ein NPC mit Frisur unter 3.500 Dreiecken, wenn die Kleidung unter etwa 2.300 liegt; sonst Hände verkleinern.

## Offen
- Frauenfrisuren sitzen als kleine Kappe; bei Dutt und Zopf wirkt die Stirn hoch.
- Kranz hat noch scharfe Ränder an den Ohren; Backenbart ist sehr klein.
- Keine Kombination mit Hüten geprüft (Hut und Frisur überlagern sich).
