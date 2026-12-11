# Neue Frisuren Mann, Versuch (11.12.2026)

Vom Nutzer als Meshy-Dateien geliefert, vier Stück (alle low-poly, 756 bis 854 Dreiecke, ohne Textur, UVs und Skelett, auf ±0,5 normiert):
`quelle.glb` hat 4 Netze + das v4-Skelett, `vorschau.png` zeigt jede Frisur von vorn, Seite, hinten, beim Gehen und beim Laufen auf dem v4-Mann (Haarfarbe zur Ansicht eingefärbt).

| Netz | Datei | Dreiecke | Skala | Beschreibung |
|---|---|---|---|---|
| `Hair_ChestnutCascade` | Chestnut_Cascade | 794 | 0,28 | schulterlang, Mittelscheitel, geschlossenes Netz |
| `Hair_ChestnutCrest` | Chestnut_Crest | 756 | 0,25 | kurz, Stacheln oben |
| `Hair_PhantomPonytail` | Chestnut_Phantom_Ponytail | 826 | 0,30 | Seiten nach vorn, Zopf hinten oben |
| `Hair_WildwoodMane` | Wildwood_Mane | 854 | 0,25 | kurz, wilde Strähnen |

Einbau (`frisuren_bauen.py`):
- Auf die v4-Kopfmaße skaliert (der Schädel reicht bis 1,80 m, Haarkrone bei 1,845 m, mittig).
- Gewichte: oben 100 % Knochen `Head`, unter 1,50 bis 1,62 m gleitend zu `UpperChest` (lange Strähnen folgen den Schultern).
- Eckpunktfarbe `COLOR_0` aus dem Abstand zur Kopfhaut (Wurzel dunkel, Spitzen hell), Grundton grau (0,78) zum Einfärben, Material doppelseitig.
- Harte Kanten (Winkel über 55°) bleiben scharf, sonst glatt.

Vergleich mit den früheren vier Dateien (Hair_Medium_Wavy_3D, Warrior_Undercut, Short_Rugged_3D, Viking_Braid_3D): Die haben nur 417 bis 684 Dreiecke und sind dünne offene Hüllen mit Löchern und Splittern (150 bis 240 offene Kanten), die neuen sind deutlich voller und geschlossener (Cascade ganz geschlossen).

Offen: bei Cascade und Phantom Ponytail liegt am Hinterkopf ein Stück Kopfhaut frei. Phantom Ponytail verdeckt die Augenbrauen und Schläfen (Haarsträhnen fallen nach vorn). Beide zeigen eine Kahlstelle im Nacken. Nur Mann, auf die Frau müssten die Netze neu gepasst werden. Textur und Farbvarianten wie bei den v4-Frisuren stehen noch aus.
