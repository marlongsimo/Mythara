# Gehen und Laufen (Meshy, kostenlos mit dem Rig) auf dem v4-Skelett

Stand 11.12.2026, Figuren. **Nur Vorschau, nicht im Spiel, kein PR.** Nutzungsrechte (Meshy-Plan) nicht geprüft.

- `gehen.glb`: 1,07 s, 32 Bilder, Schleife. `laufen.glb`: 0,63 s, 19 Bilder, Schleife. Beide 30 Bilder/s, nur Skelett und Bewegung (v4-Skelett, 43 Knochen).
- Beide laufen **auf der Stelle** (Hüfte am Ende wie am Anfang, Laufen 2 cm vor). Die Fortbewegung muss das Spiel liefern.
- `gehen_meshy.gif`, `laufen_meshy.gif`: gerüsteter Held, keine Waffe, Hände mit der Bewegung von Meshy.
- Herkunft: `basic_animations` des Meshy-Rigs (Walking, Running, ohne Credits), übertragen per `fabrik/v4_bewegung_umlegen.py` (`NOFAUST=1`, Waffe `-`).
- Anfangs- und Endbild sehen in den Standbildern gleich aus (Schleife). Fußkontakt/Gleiten habe ich nicht gemessen.
