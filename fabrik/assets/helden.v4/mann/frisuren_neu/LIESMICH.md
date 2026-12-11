# Neue Frisuren Mann, Versuch (11.12.2026)

Vom Nutzer als Meshy-Dateien geliefert, vier Stück (alle low-poly, 756 bis 854 Dreiecke, ohne Textur, UVs und Skelett, auf ±0,5 normiert):
`quelle.glb` hat 4 Netze + das v4-Skelett, `vorschau.png` zeigt jede Frisur von vorn, Seite, hinten, beim Gehen und beim Laufen auf dem v4-Mann (Haarfarbe zur Ansicht eingefärbt).

| Netz | Datei | Dreiecke | Skala x / y / z | Kippung | Deckung | Beschreibung |
|---|---|---|---|---|---|---|
| `Hair_ChestnutCascade` | Chestnut_Cascade | 794 | 0,285 / 0,286 / 0,263 | -0,8° | 83 % | schulterlang, Mittelscheitel, geschlossenes Netz |
| `Hair_ChestnutCrest` | Chestnut_Crest | 756 | 0,252 / 0,241 / 0,257 | -3,2° | 74 % | kurz, Stacheln oben, Nacken frei |
| `Hair_PhantomPonytail` | Chestnut_Phantom_Ponytail | 826 | 0,332 / 0,338 / 0,330 | -5,3° | 85 % | Seiten nach vorn wie eine Kapuze, Zopf hinten oben |
| `Hair_WildwoodMane` | Wildwood_Mane | 854 | 0,281 / 0,298 / 0,264 | -2,6° | 83 % | kurz, wilde Strähnen |

Anpassung (`frisuren_anpassen.py`, Ergebnis `anpassung.json`, 4 Sekunden):
- Je Frisur werden Maßstab je Achse, Kippung vor/zurück und Lage so gesucht, dass (1) Scheitel, Hinterkopf und Seiten oberhalb der Ohren von Haar bedeckt sind (Strahlen von der Kopfhaut nach außen treffen das Haar, „Deckung“), (2) kein Haar in die Kopfhaut sticht (im Mittel unter 1 mm) und (3) das Haar eng anliegt (mittlerer Abstand etwa 9 bis 12 mm, Phantom Ponytail 22 mm, weil es wie eine Kapuze absteht).
- Die Stirn bleibt frei: Haar unter der Augenbrauenlinie (1,745 m) vor dem Gesicht wird bestraft, die Strähnen dürfen die Brauen nicht verdecken.
- Der Einbau (`frisuren_bauen.py`) liest `anpassung.json`.

Einbau:
- Gewichte: oben 100 % Knochen `Head`, unter 1,50 bis 1,62 m gleitend zu `UpperChest` (lange Strähnen folgen den Schultern).
- Eckpunktfarbe `COLOR_0` aus dem Abstand zur Kopfhaut (Wurzel dunkel, Spitzen hell), Grundton grau (0,78) zum Einfärben, Material doppelseitig.
- Harte Kanten (Winkel über 55°) bleiben scharf, sonst glatt.

Vergleich mit den früheren vier Dateien (Hair_Medium_Wavy_3D, Warrior_Undercut, Short_Rugged_3D, Viking_Braid_3D): Die haben nur 417 bis 684 Dreiecke und sind dünne offene Hüllen mit Löchern und Splittern (150 bis 240 offene Kanten), die neuen sind deutlich voller und geschlossener (Cascade ganz geschlossen).

Offen: Nur Mann, auf die Frau müssten die Netze neu gepasst werden (gleiches Verfahren). Textur und Farbvarianten wie bei den v4-Frisuren stehen noch aus. Crest lässt den Nacken frei, das gehört zur Form. Die Deckung wurde nur an der Kopfform des v4-Mannes ohne Rüstung und Helm gemessen, unter einem Helm sind die Frisuren verdeckt.
