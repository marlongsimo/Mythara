> **Ablage (7.12.2026):** Hofmauer-Baukasten, vom Nutzer als ZIP geliefert (`Hofmauer_Baukasten.zip`) und hier **nur abgelegt**. Nicht in die Welt eingebaut, keine Bibliotheks-/Stehbilder, nicht an Welt oder Integration weitergegeben (Entscheidung des Nutzers).
> Inhalt: `teile/` (13 Teile als glb + json mit Anschlusspunkten und Kollision), `varianten/<farbe>/` (sieben Farbvarianten: grau, sandstein, dunkelstein, rotziegel, moosig, verputzt, lehm; Teile der Grundvariante sind `teile/`), `texturen/` (Stein- und Farbtafeln als webp, ohne die png-Duplikate), `quelle/` (bau.py, faerben.py, bild.py, alle.sh – Blender-Skripte des Nutzers, nur zur Ansicht), Vorschaubilder `szene.png`, `teile.png`, `farben.png`, `dreiecke.json`. Die glb sind mit Meshopt komprimiert (CI glb-pruefen); sonst unverändert.

# Hofmauer-Baukasten

Umfassungsmauern für Höfe: Bauernhof, Gutshof, Stadthaus, Burghof. Die Mauern sind 2,4 m hoch und 0,5 m dick, haben keine Zinnen und keinen Wehrgang. Oben sitzt eine Abdeckung mit kleinem Satteldach.
Der Hof in `szene.png` hat zusammen **868 Dreiecke**. Er besteht aus 4 Ecken mit Pfeilern, Hoftor, Pforte, Durchgang, eingestürztem Stück, Innenmauer mit Ende und Gartenmauer mit Zaun.

## Teile

| Teil | Dreiecke | Kacheln | Inhalt |
|---|---|---|---|
| hofmauer_gerade | 26 | 1 | 2 m, Stirnseiten geschlossen (steht auch allein) |
| hofmauer_lang | 26 | 2 | 4 m, gleich teuer wie ein kurzes Stück – wo möglich nehmen |
| hofmauer_ecke | 38 | 1 | Ecke, Schenkel nach +x und +y; innen und außen gleich |
| hofmauer_t | 45 | 1 | Abzweig nach +y |
| hofmauer_ende | 39 | 1 | Mauerende mit Pfeiler |
| pfeiler | 20 | – | Einzelpfeiler 0,64 × 2,8 m, für Kachelkanten und Ecken; verdeckt Stöße |
| tor_holz | 54 | 2 | zwei Pfeiler, Sturz, Ziegeldach; Flügel `tor.links` und `tor.rechts` (je 12) |
| pforte | 50 | 1 | kleine Tür 0,9 × 1,9 m, Knoten `pforte.tuer` (8) |
| durchgang | 40 | 1 | offene Lücke von 1,1 m zwischen zwei Pfeilern |
| niedrig | 22 | 1 | Gartenmauer 1 m hoch, 0,4 m dick, mit Abdeckplatte |
| kaputt | 54 | 1 | gezackte Bresche mit Schutt |
| stufe | 45 | 1 | für Hänge: rechte Hälfte 0,5 m höher |
| zaun_aufsatz | 38 | 1 | Holzlattenzaun, sitzt auf `niedrig` |

`teile.png` zeigt alle Teile mit Zahl. Jede `teile/<teil>.json` enthält:
- Dreiecke je Knoten
- Kacheln
- Ursprung
- Anschlusspunkte
- Kollisionsrechteck
- Knoten und Animationshinweis

## Raster und Stecken
- **Einheit:** 1 = 1 Feld = 1 m. **Raster:** 2 m, eine Geländekachel.
- **Verlauf:** Die Mauern laufen durch die Kachelmitte und enden auf der Kachelkante.
- **Ursprung:** Mitte der Grundfläche am Boden. Bei `hofmauer_lang` und `tor_holz` liegt er auf der Grenze zwischen den beiden Kacheln.
- **Ausrichtung:** Vorne/außen ist in Blender -Y und im glb +Z. Bei Drehung 0° läuft die Mauer Ost–West.
- **Stirnseiten:** Alle Mauerstücke haben **geschlossene Stirnseiten**. Jedes Stück sieht also auch allein fertig aus.
  - Das kostet 7 Dreiecke je Ende.
  - Dafür gibt es keine Löcher, und die Stücke lassen sich frei kombinieren.
- **Pfeiler** passen auf jede Kachelkante, jede Ecke und jedes T. Sie verdecken Stöße und lockern lange Mauern auf.
- **Gartenmauer mit Zaun:** `zaun_aufsatz` auf dieselbe Kachel und mit derselben Drehung wie `niedrig` setzen.
- **Hanglage mit `stufe`:** Das nächste Stück rechts davon 0,5 m höher setzen. Für weitere Stufen wieder `stufe` nehmen.
- **Tore und Türen:** Die Flügel und die Tür drehen sich um ihren Ursprung (Scharnier) um die Hochachse. Animationen sind nicht dabei.

## Umfärben
Es ist dasselbe System wie beim Burgmauer-Baukasten. Jedes glb hat zwei Bilder:

**`stein`** ist kachelbares Mauerwerk, 128 px = 2 m.
- Die UVs sind an Weltmaßen ausgerichtet. Fugen laufen über Teilgrenzen hinweg weiter.

**`farben`** ist eine Farbtafel mit 8 Spalten:
- `holz`, `holz_dunkel`, `metall`
- `kappe` (Mauerabdeckung, Pfeilerkappen, Tordach)
- `akzent`, `dach`
- `schatten`
- `kante` (Abdeckplatte der Gartenmauer)

**Fertige Varianten** liegen unter `varianten/<variante>/<teil>.glb`: grau, sandstein, dunkelstein, rotziegel, moosig, **verputzt** (weißer Putz mit abgeplatzten Stellen, rote Ziegelkappe) und **lehm** (Lehmputz, Strohkappe).
- Es sind dieselben Netze; `faerben.py` hat nur die beiden Bilder ausgetauscht.

**Eigene Variante:**
1. In `bau.py` unter `VARIANTEN` einen Eintrag anlegen:
   - `hell`, `dunkel`, `fuge` für das Mauerwerk
   - `block` für die Steingröße in px
   - `moos` von 0 bis 1
   - `putz` als Farbe oder None
   - dazu die Tafelfarben
2. `./alle.sh` laufen lassen.

Oder eigene `texturen/stein_x.png` und `farben_x.png` malen und danach `python3 faerben.py x` aufrufen.

**Zur Laufzeit:** `material.map` von `stein` bzw. `farben` tauschen.
- Für `stein` NearestFilter und RepeatWrapping verwenden.
- Ein einfaches Tönen geht über `material.color`. Weil `weltglb.ts` Materialien teilt, muss das Material für eine Tönung je Objekt vorher geklont werden.
- Die Vertexfarben (COLOR_0) tragen das eingebackene Licht und bleiben beim Umfärben erhalten.

## Bauen
```bash
./alle.sh     # bau.py (Blender) -> faerben.py -> bild.py -> szene.png, teile.png, farben.png, Zip
```

## Bekannte Schwächen
- **Ecke und T:** Die Abdeckung wird auf Gehrung geschnitten, das Satteldach knickt sauber ab. Beim T durchdringt das Abzweigdach das Hauptdach nur. Ein Pfeiler obendrauf sieht schöner aus.
- **Kappe ohne Unterseite:** Die Unterseite des Abdeckungsüberstands fehlt, das spart Dreiecke. Von unten, also in Augenhöhe direkt an der Mauer, sieht man einen 7 cm schmalen Spalt.
- **Kaputt:** Es hat keine Abdeckung. Grenzt es an eine ganze Mauer, endet deren Kappe mit geschlossener Stirn.
- **Stufe:** Sie ist nur für eine Höhe (0,5 m) gebaut. Steileres Gelände braucht mehrere Stufen.
- **Kollisionsrechtecke** in den json sind Vorschläge in Blender-Koordinaten. Spieldateien (`engine/`, `mythara/`) wurden nicht angefasst.
- **Dateigröße:** Die `stein`-Textur ist in jedem glb eingebettet, rund 22 KB je Teil.
