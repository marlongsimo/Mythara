# Alltagskleidung (mann) – Standardoutfit des Helden bei freien Slots

Stand 13.12.2026, **Vorschau-Stand, nicht im Spiel, nicht in Godot geprüft.** Vom Nutzer als Outfit des Helden vorgesehen, wenn die Slots Brust, Beine und Füße nicht belegt sind.

- `ruestung_alltag_mann.glb` – Skelett (65 Knochen, Quaternius/UE-Stil, T-Pose) + 3 Teile: `oberkoerper` (Hemd mit Gürtel), `unterkoerper` (Lederhose), `schuhe`. Ohne Kapuze und Handschuhe.
- `ruestung.json` – Teile, Dreiecke, `verdeckt`-Liste. Hände des Körpers bleiben sichtbar.
- `texturen/` – Normal, ORM und Albedo `natur`. **Die Farbe des Hemds kommt aus dem Heldeneditor** (Multiplikation auf `natur`); die Hose bleibt braun (Standard). Die fertigen Varianten schwarz, blau, rot sind nicht mehr nötig.
- `godot/ruestung_anlegen.gd` – Hilfsklasse (anlegen, abnehmen, Farbe tauschen).

Hinweise: Hemd und Hose liegen hauteng am Körper (Trikot-Optik, Muskelrelief). Dreiecke: siehe `ruestung.json` (Schuhe allein ca. 1,5k, für NPCs zu schwer). Schwarz per Multiplikation ergibt ein dunkles Graubraun (Leinen ist warm getönt).
Herkunft: Pipeline des Nutzers (`werk/pipeline.py --set alltag`), Körper Quaternius „Universal Base Characters“ (CC0 1.0).
