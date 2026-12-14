# NPC-Frisuren und Bärte (Heldenkopf v4)

Stand 12.12.2026, Figuren. **Nicht im Spiel, vom Nutzer nicht abgenommen.** Gebaut mit `fabrik/npc_frisuren.py` (Stand 12.12. nachts, neu gebaut: geschlossene Haube als Gitter über die Schädelform, Rand läuft auf der Haut aus, Haarstrom-Rippen; Langhaar als doppelwandiger, geschlossener Vorhang mit unregelmäßigem Saum; Büschel als Schindelreihen. Vorher: einlagige, schwebende Kappe mit flachen Strähnen, das sah nach Lappen aus und war unten offen).

- `mann/frisuren_npc/quelle.glb`: 7 Frisuren (`Hair_Kurz`, `Hair_Scheitel`, `Hair_Kranz`, `Hair_Wuschel`, `Hair_Lang`, `Hair_Zopf`, `Hair_Buerste`), 140 bis 500 Dreiecke (Kurz 400, Scheitel 440, Kranz 228, Wuschel 500, Lang 320, Zopf 240, Bürste 140).
- `mann/baerte_npc/quelle.glb`: 5 Bärte (`Beard_Schnurrbart`, `Beard_Spitzbart`, `Beard_Vollbart`, `Beard_Vollbart_lang`, `Beard_Backenbart`), 19 bis 196 Dreiecke.
- `frau/frisuren_npc/quelle.glb`: 7 Frisuren (`Hair_Dutt`, `Hair_Zopf`, `Hair_Seitenzopf`, `Hair_Bob`, `Hair_Lang`, `Hair_Kurz`, `Hair_Haarkranz`), 160 bis 356 Dreiecke (Dutt 160, Zopf 220, Seitenzopf 220, Bob 356, Lang 320, Kurz 280, Haarkranz 340).
- Wie die v4-Frisuren: graues Material, mit der Haarfarbe zu multiplizieren, doppelseitig. Gewicht am `Head`; lange Frisuren laufen zur oberen Brust (`UpperChest`) aus.
- Einträge in `inhalt.json` unter `mann.frisuren_npc`, `mann.baerte_npc`, `frau.frisuren_npc`. Vorschau je Ordner `vorschau.png` (vorn, 3/4, Seite, hinten).
- Mit Kopf (400), Händen (717) und Kleidung (1.650 bis 2.250) plus Frisur (140 bis 500) liegt ein NPC bei etwa 2.900 bis 3.870. Über 3.500 geht es bei großen Kombinationen (Jäger, Wache, Adel mit Kurz, Scheitel oder Wuschel): dann Hände auf etwa 300 verkleinern.

## Offen
- Frauenfrisuren sind noch glatt wie eine Haube; Bob und Lang haben kaum Strähnenstruktur, bei Dutt und Zopf wirkt die Stirn hoch (Haarlinie 26°).
- Kranz sitzt nur hinter den Ohren; das Haar über den Ohren fehlt.
- Backenbart ist sehr klein, Bärte sind unverändert aus dem ersten Wurf (nur dünner Rand).
- Keine Kombination mit Hüten geprüft (Hut und Frisur überlagern sich).
- Beim Gehen/Laufen nicht geprüft: Haarvorhang folgt dem Kopf und der oberen Brust, kein eigenes Schwingen.
