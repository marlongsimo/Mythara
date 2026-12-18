# Wahrzeichen, Lieferung 2: Vogtsburg (Baukasten) und Leuchtturm-Mole

Stand 16.12. · Wunschliste der Leitstelle, Punkte 2 und 3.
Code: `burg.py`, `mole.py`, `export_wz3.py`, `render_wz.py` (dazu `wz_basis.py`, `gruppe2.py`, `karawane.py` aus Lieferung 1)

Es gelten dieselben Regeln wie in Lieferung 1:
- Ein Netz je Stück. Leucht- und Bewegungsteile als Knoten `<Name>.<teil>`.
- Kollision als `-convcolonly`-Hüllen.
- Materialien `Props_Matt`, `Props_Metall`, `Props_Glut` und `Props_Glas`.
- Jedes Stück hat eine Fernstufe `_Fern` ohne Kollision.

## 2. Vogtsburg (`vogtsburg/`)
Granit wie das Steinhag-Kontor im Quaderverband, Schieferdächer, Kupferhauben mit Patina, Banner in Blau und Bronze.

**Raster:** Der Wehrgang (Mauerkrone) liegt überall auf **z = 8**. Mauern laufen entlang x mit der Feldseite −Y und der Hofseite +Y, Dicke 2,5 m (y −1,25 … 1,25).

| Stück | Dreiecke nah / fern | meshopt nah | Maße B × T × H | Knoten / Punkte |
|---|---|---|---|---|
| Burg_Mauer_10m | 1.652 / 24 | 22 KB | 10 × 2,9 × 9,7 m | Zinnen außen, Brüstung innen, Scharten, Sockelschräge |
| Burg_Mauer_5m | 915 / 24 | 15 KB | 5 × 2,9 × 9,7 m | wie oben |
| Burg_Torhaus | 3.006 / 660 | 50 KB | 15,5 × 10,8 × 12,7 m | `.fallgitter` (hebt sich um 5,3 m in +Z), Ecktürmchen mit Patinahauben, Banner |
| Burg_Eckturm | 1.557 / 224 | 32 KB | Ø 7,6 m, 17 m hoch | Zinnenkranz mit Lücken für die Wehrgänge nach +X und +Y, Aufsatz mit Tür, Kegeldach |
| Burg_Bergfried | 6.159 / 200 | 78 KB | 9 × 9 m, 24,5 m hoch | Plattform auf 16 m mit Zinnen, Aufsatz mit Kupferhaube, Banner |
| Burg_Palas | 10.765 / 156 | 128 KB | 11 × 21 m, First 15,5 m | `.dach` (für den Innenblick ausblendbar), `.fluegel_l` und `.fluegel_r` (Tür), `.lichter` (8 Wandleuchten) |

- **Torhaus:**
  - Durchfahrt 4 × 5,2 m entlang y. Das Torhaus steht 1,5 m vor der Mauerflucht vor.
  - Die Mauern schließen bei x = ±6 an, der Wehrgang läuft durch.
  - Punkte: `durchfahrt_aussen`, `durchfahrt_innen`, `fallgitter_oben`.
- **Eckturm:**
  - Steht an der Außenecke; Mauern laufen nach +X und +Y und enden im Turm.
  - Für die anderen Ecken um 90°, 180° oder 270° drehen.
- **Palas und Thronsaal:**
  - Tür vorn (−Y), Thron hinten auf einem zweistufigen Podest (Punkt `thron`).
  - Im Saal: blauer Läufer, drei Banner an der Stirnwand, je vier Spitzbogenfenster mit Glas an den Seiten, Rundfenster in beiden Giebeln, Zugbalken.
  - Die Wände haben innen eigene Quaderflächen, der Saal ist also auch ohne Dach fertig.
- **Beispielanlage im Bild:** Torhaus, 2 × Mauer vorn, 2 Ecktürme, 4 Mauern seitlich, Bergfried, Palas. `render_wz.py`, Funktion `gruppe_burg` zeigt die Platzierung als Vorlage für Welt & Werkstatt.

## 3. Leuchtturm-Mole von Kielmund (`mole/`)
**Konvention wie im Hafenbaukasten:** Lauffläche z = 0, Kaimauer mit Böschung bis −4 m (tiefster Punkt also −4, nicht 0). Die Mole läuft entlang x, das Land liegt auf −x, Breite 6 m. Die Seeseite (+y) hat eine Brüstung, die Hafenseite (−y) Poller und Festmachringe.

| Stück | Dreiecke nah / fern | meshopt nah | Inhalt |
|---|---|---|---|
| Mole_Anfang | 770 / 32 | 21 KB | Stoß ans Land bei x = −5, Treppe zum Wasser an der Hafenseite (bis −2,4), Laterne mit Licht-Knoten `.licht` |
| Mole_Mitte | 1.314 / 32 | 25 KB | 10 m zum Wiederholen, Anker an der Brüstung, Taurolle, 2 Poller, 2 Ringe |
| Mole_Ende | 3.813 / 509 | 78 KB | runder Kopf Ø 12 m, Leuchtturm 18 m rot-weiß mit Umgang und Geländer, Feuerschale aus Bronze, Flamme als Knoten `.flamme` (nachts heller), Tür zur Landseite |

- **Stöße:** Alle Stücke stoßen bei x = ±5 aneinander: Anfang bei 0, Mitte bei 10, 20 …, Ende danach. Stirnflächen sind geschlossen und liegen im Stoß gegenläufig, also kein Z-Fighting.
- **Wegstein-Platz:** Auf dem Molenkopf vor dem Turm liegt ein dunkles Plattenrund mit hellem Ring. Darin steht der Wegstein mit grünem Zeichen als Knoten `Mole_Ende.wegstein`, davor der Punkt **`binden`**.
- **Farbe:** Heller Kalkstein, nasse dunkle Zone mit Algen unter etwa −1,2 m (Wasserlinie), Salzflecken.

## Prüfung (alle 18 Stücke bestanden)
- Z-Fighting exakt: 0. Ausgenommen sind nur die Türflügel gegen sich selbst.
- Rückseiten von außen (1.700–3.800 Strahlen je Stück): 0
- Tiefster Punkt: Burg 0, Mole −4 (Hafenkonvention).
- Dreiecke im Budget (nah ≤ 12.000, fern ≤ 3.500)

## Offen
- **Treppen auf den Wehrgang:** Es gibt keine Hoftreppe. Welt & Werkstatt kann die vorhandenen Treppenmodule nehmen, oder ich baue ein Treppenstück dazu.
- **Bergfried:** Die Tür ist geschlossen, innen gibt es keinen Raum.
- **Leuchtturm:** Er ist nicht begehbar, die Tür ist geschlossen.
