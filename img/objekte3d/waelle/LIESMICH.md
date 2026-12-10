# Wall-Bauteile (Wälle um Ortschaften, Plan: doku/welt/waelle/plan.md)

Gebaut mit `fabrik/waelle.py`, Stil und Textur wie der Hofmauer-Baukasten (`stein` 128 px = 2 m, Farbtafel `farben`), aber höher:
**3,3 m mit Abdeckung**. Wunsch des Nutzers: mindestens das 1,5-Fache der Spielergröße von 2,0 m. Tore haben 4,4 m Durchfahrtshöhe, keine Flügel.

## Raster
- 1 = 1 m, Kachel 2 m. Die Mauer läuft durch die Kachelmitte entlang x und endet auf der Kachelkante.
- Außen = -y (Blender) bzw. +z im glb.
- Ursprung: Mitte Boden.
- Bei geraden Kachelzahlen (`mauer_lang`, 2 Kacheln) liegt der Ursprung auf der Kachelgrenze.

## Steinteile
Je Farbe ein Ordner: `grau/`, `sandstein/`, `dunkelstein/`, `lehm/`, `moosig/`, dazu für die Regionen (10.12.): `kalkweiss/` (Küste, Schieferkappe), `hochland/` (Hochlande, Schieferkappe), `prachtstein/` (Blumeninsel, rote Kappe, goldener Bogen), `feldstein/` (Kahle Berge, Strohkappe). Texturen: `fabrik/assets/waelle_texturen/`.

| Teil | Dreiecke | Kacheln | Inhalt |
|---|---|---|---|
| mauer_gerade | 26 | 1 | 2 m, Stirnseiten geschlossen |
| mauer_lang | 26 | 2 | 4 m |
| mauer_ecke | 52 | 1 | Schenkel nach +x und +y |
| torhaus | 152 | 5 | x = -5 … 5: Tortürme 2 × 2 m (6 m hoch, Zeltdach), offener Durchgang 6 m (Haupttor) |
| torbogen | 226 | 3 | x = -3 … 3: Rundbogen, Durchgang 4 m (Nebentor); in `sandstein/` der Sandstein-Torbogen |
| durchlass_stein | 100 | 1 | 2 m mit Wasserdurchlass 1,2 × 0,9 m (Sohle 0,4 m unter z = 0) und Eisengitter (Kielmund) |

## Holzteile (Hauptordner)

| Teil | Dreiecke | Kacheln | Inhalt |
|---|---|---|---|
| planken_gerade | 52 | 1 | Treibholz-Planken 2 m (Rotbucht) |
| planken_ecke | 50 | 1 | Ecke, Schenkel nach +x und +y |
| planken_tor | 104 | 3 | offenes Hafentor 6 m: Pfähle, Querbalken, Netzboje |
| durchlass_palisade | 108 | 1 | Palisade 2 m mit Wasserdurchlass (Weidenhain), Stil der Splitterstadt-Palisade |
