# Prototypen (noch ohne Verwendung im Spiel)

Meshy-Modelle des Nutzers, zum Merken abgelegt („Merk sie dir in einem Prototyp-Zweig“, 14.12.; „Ja, alle im Prototyp Zweig ablegen“, 15.12.2026). Noch nicht geriggt, keine Bewegungen, keine Rolle im Spiel festgelegt.

| Ordner | Modell | Original (Dreiecke) | Abgelegt | Grenze |
|---|---|---|---|---|
| `krieger/` | Krieger (Glatzkopf, Schulterplatte) | 428.118 | 3.000, 5.000 | Gesicht ab ~2.000 grob |
| `wildschwein/` | Eberkrieger | 148.393 | 2.000, 4.000 | Kopf bei 1.000 eckig |
| `sentinel/` | Shadowed Sentinel | 5.232 | 2.000 | 1.500 geht noch |
| `elderwood/` | Elderwood Guardian | 2.959 | 2.000 | darunter grob |
| `viajero/` | El Viajero (Kapuzenmantel) | 517.907 | 3.000 | 1.500 Mantel zackig |
| `scout/` | Scout (Waldläufer) | 11.278 | 2.000 | 1.500 fast wie Original |
| `rogue/` | Rogue (zwei Dolche) | 15.559 | 4.000, 5.000 | ab 2.000 zerfällt er |
| `golem/` | Golem | 862.545 | 2.000, 4.000 | 1.500 noch sauber |
| `wanderer/` | Patchwork Wanderer | 469.073 | 2.000, 4.000 | 1.500 geht noch |
| `kriegsherr/` | Ironclad Warlord | 1.238.254 | 3.000, 5.000 | Brustplatte ab 2.000 verschmiert |
| `eisenwaechter/` | The Iron Warden | 1.620.823 | 3.000, 5.000 | Kopf ab 2.000 klotzig |
| `schattenwaechter/` | Umbra Warden (Flügel) | 1.180.924 | 5.000 | zerfällt ab 3.000 |
| `gruener_ritter/` | Verdant Knight | 986.569 | 5.000 | bricht ab 3.000 ein |
| `heldenschwert/` | Heroic Fantasy Sword | 212.586 | 1.500 | auch bei 1.500 gut |
| `waffen_gruen/` | Verdant Armory (≈25 Waffen in einem Netz) | 31.059 | 5.000 | müsste in Einzelwaffen zerlegt werden |
| `waffen_alt/` | Armory of the Ancients (≈30 Teile in einem Netz) | 30.167 | 5.000 | müsste in Einzelwaffen zerlegt werden |

- Reduziert mit `fabrik/reduzieren_stufen.py` (GLB oder Meshy-FBX samt `_roughness/_metallic/_normal/_emission`-Bildern): doppelte Punkte zusammenführen (Meshy-Netze sind in lose Stücke zerlegt), dann Decimate (Collapse); Original-UVs bleiben, Texturen 1024², danach Meshopt + WebP.
- Vergleichsbilder: `vorschau_reduktion*.jpg` (Spalten: Original, dann die Stufen absteigend).
- Fehlt fürs Spiel: Skelett, Bewegungen, Rolle/Werte. Laut Entscheidung des Nutzers bleiben die Waffen im Spiel die alten.
- Die Originaldateien liegen nicht im Repo (Größe).
