# Prototypen (noch ohne Verwendung im Spiel)

Vom Nutzer am 14.12.2026 geliefert, zum Merken abgelegt („Merk sie dir in einem Prototyp-Zweig“). Noch nicht geriggt, keine Bewegungen, keine Rolle im Spiel festgelegt.

| Modell | Original | Hier abgelegt | Empfehlung |
|---|---|---|---|
| Krieger (Glatzkopf mit Schulterplatte, Schädel am Gürtel) | 428.118 Dreiecke, 18,9 MB | `krieger/krieger_3000.glb`, `krieger_5000.glb` | 3.000 |
| Wildschwein (aufrechter Eberkrieger) | 148.393 Dreiecke, 9,5 MB | `wildschwein/wildschwein_2000.glb`, `wildschwein_4000.glb` | 2.000 |

- Reduziert mit `fabrik/reduzieren_stufen.py`: erst doppelte Punkte zusammenführen (die Quelle war in lose Stücke zerlegt), dann Decimate (Collapse); Original-UVs und -Textur bleiben, Texturen auf 1024² verkleinert.
- Grenzen: Krieger ab ~2.000 wird das Gesicht grob, unter 1.500 bricht er; Wildschwein bei 1.000 wird der Kopf eckig (`vorschau_reduktion.jpg`).
- Fehlt fürs Spiel: Skelett, Bewegungen, Meshopt-Komprimierung, Rolle/Werte.
- Die Originaldateien liegen nicht im Repo (Größe).
