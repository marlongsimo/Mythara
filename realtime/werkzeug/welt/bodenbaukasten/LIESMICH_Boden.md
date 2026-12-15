# Riftmere – Bodenbaukasten (Bodentexturen für die 3D-Welt)

Stand: 15.12.2026, erste Fassung.

> **Stand im Repo (Julian, 15.12.):** Erst einmal nur für die Werkstatt. Im Spiel ist der Baukasten noch **nicht** eingebaut: `motor.ts` ist unverändert, `boden3d.ts` liegt hier im Werkzeugordner. Die Bilder liegen unter `img/echtzeit/boden3d/`, die Schichtliste ist `boden_schichten.json` in diesem Ordner. Die Werkstatt baut daraus ihre Godot-Fassung. `motor.ts.diff` zeigt den späteren Einbau ins Spiel (Stand der Kopie vom 04.12., bei Bedarf von Hand übernehmen).

## Wozu

Bisher hat der Boden der 3D-Welt nur Eckfarben je Bodenart, multipliziert mit einer grauen Pinselstruktur (`motor.ts`, `BODEN`). Der Baukasten ersetzt das durch echte Bodenschichten mit Halmen, Steinen, Fugen, Rissen, Laub und Schnee.

**Was gleich bleibt:**
- dein Kachelraster (1 m je Feld, Zeichen aus `gelaende.json`)
- deine Farben: Jede Schicht wird auf die bisherige Farbe der Art getönt
- deine Helligkeit
- ein Material, ein Draw-Call je Chunk

Mit `?boden=alt` in der Adresse siehst du den alten Boden zum Vergleich.

## Inhalt des Zips

| Ordner / Datei | Inhalt |
|---|---|
| `spiel/client/src/welt3d/boden3d.ts` | Material, Lader, Shader (Zusätze zum `MeshLambertMaterial`) |
| `spiel/client/src/welt3d/boden_schichten.json` | Schichtliste: Kachelmaß, Mittelfarbe |
| `spiel/client/src/welt3d/motor.ts` | deine `motor.ts` mit Einbau (Stand der Kopie in `Riftmere-Tests` vom 04.12.) |
| `spiel/motor.ts.diff` | dieselbe Änderung als Diff (69 Zeilen) |
| `spiel/img/echtzeit/boden3d/` | `boden_farbe_256.webp`, `boden_hoehe_256.webp` (Handy) sowie `boden_farbe_512.webp`, `boden_hoehe_512.webp` (Rechner) |
| `bilder/` | Vorher/nachher, Handyansicht 256 px, alle Schichten |
| `qa_boden.json` | Prüfbericht |
| `quelle/` | `texturen.py` (Generator), `qa_boden.py`, `render.py`, Testwelt `web/src/test.ts` |

## Einbau (4 Schritte)

1. `boden3d.ts` und `boden_schichten.json` nach `client/src/welt3d/` kopieren.
2. Die vier Bilder so ablegen, dass sie unter `../img/echtzeit/boden3d/` erreichbar sind, also wie `img/echtzeit/leiste/`. Ein anderer Ort geht auch, dann den Pfad in `motor.ts` anpassen.
3. `motor.ts` ersetzen oder die Änderungen von Hand übernehmen. Es sind 9 Stellen:
   - zwei Importe
   - nach `const farbe = …`: `BODEN_AN` und `BODEN3D` anlegen
   - nach `BODEN.map = pinsel();`: Texturen parallel laden (`bodenFertig`)
   - nach `this.ix = await …`: `await bodenFertig;`
   - in `gelaende()`:
     - `art3d` und `BP` anlegen
     - Eckfarbe nur noch Helligkeit (`[j·hell, j·hell, j·hell]`)
     - `scharf` nur noch beim alten Boden
     - je Feld `BODEN3D.feld(…)`
     - am Netz `BODEN3D.anhaengen(g, BP)`
     - Material `BODEN3D.material`
4. Bauen wie gewohnt (`npm run build`). Die JSON-Datei wird mitgebündelt, wie schon `gelaende.json`.

Wenn sich deine `motor.ts` seit dem 04.12. geändert hat, übernimm die Stellen aus dem Diff von Hand. Es sind kleine, einzelne Einfügungen.

`welt3d.ts` (der alte Prototyp) ist nicht umgebaut.

## Die 16 Schichten

| Nr. | Schicht | Kachelmaß | Bild |
|---|---|---|---|
| 0 | gras | 7 m | dichte, gemalte Halme, gelbliche Flecken |
| 1 | gras_trocken | 7 m | Strohgras mit kahlen Erdstellen |
| 2 | gras_blumen | 7 m | Gras mit Blütengruppen (weiß, gelb, lila, rosa) |
| 3 | waldboden | 4 m | Laub, Nadeln, Zweige, Moos |
| 4 | erde | 3 m | festgetretener Trampelpfad, Kiesel, Trittspuren |
| 5 | lehm_rissig | 4 m | vertrocknet, Schollen mit aufgebogenen Rändern |
| 6 | schlamm | 4 m | nass, Pfützen, Schlieren |
| 7 | sand | 5 m | Rippel, Körnung |
| 8 | kies | 2,5 m | runde Steine (Geröll, Höhlenboden) |
| 9 | kopfstein | 3,4 m | Pflaster im Läuferverband, Fugen mit Moos |
| 10 | steinplatten | 4,2 m | große unregelmäßige Platten, Grasfugen |
| 11 | fels | 7 m | liegende Bänke, Absätze, Klüfte, Flechten |
| 12 | schnee | 6 m | weiche Wehen, bläuliche Schatten, Glitzer |
| 13 | eis | 5 m | Risse, Luftblasen, tiefe Stellen |
| 14 | dielen | 2 m | Bretter 0,2 m mit Stößen und Nägeln |
| 15 | acker | 4 m | Furchen, Schollen, Stoppeln |

Kachelmaß heißt: So viele Meter Boden deckt ein Bild ab. Die Schichten sind auf neutrale Mittelfarben angelegt, die Tönung macht daraus die Farbe der Art.

## Welche Bodenart welche Schicht bekommt (`boden3d.ts`, `STANDARD`)

| Zeichen | Art | Schicht | Rand |
|---|---|---|---|
| `.` `j` | Wiese, Dschungel | gras | weich |
| `,` | Blumenwiese | gras_blumen | weich |
| `v` `y` `T` | Moorwiese, Steppe, Tundra | gras_trocken | weich |
| `f` `t` | Waldboden, Torf | waldboden | weich |
| `m` `o` | Schlamm, Grund unter Moorwasser | schlamm | weich |
| `e` | Erdweg / Trampelpfad | erde | scharf |
| `l` | Lehm | erde | weich |
| `L` | Lehm, rissig | lehm_rissig | weich |
| `a` | Acker | acker | scharf |
| `s` `u` `~` `w` `M` | Sand, Düne, Grund unter Wasser | sand | weich |
| `g` `h` | Geröll, Höhlenboden | kies | weich |
| `p` | Pflaster | kopfstein | scharf |
| `k` | Steinweg | steinplatten | scharf |
| `d` | Dielen | dielen | scharf |
| `F` `X` | Fels, Leere | fels | scharf |
| `S` | Schnee | schnee (hangfest 0,7) | weich |
| `i` `I` | Eis | eis | scharf |

Die Farbe kommt weiter aus `FARBE` in `motor.ts` bzw. aus `gelaende.json`. Torf wird also dunkler Waldboden, Tundra graues Strohgras.

## Neue Arten, z. B. Steinweg in anderen Farben

In `gelaende.json` eine Art mit Zeichen und Farbe anlegen, dazu optional `boden3d`:

```json
{ "id": "pflaster_sand", "name": "Pflaster, Sandstein", "zeichen": "Q", "kategorie": "weg", "begehbar": true,
  "farbe": "#b39d76", "boden3d": { "schicht": "kopfstein", "rand": "scharf" } }
```

**Felder von `boden3d`:**
- `schicht`: eine der 16 Schichten
- `rand`: `scharf` oder `weich`
- `toenung`: zusätzlicher Farbfaktor als Hex
- `mass`: eigenes Kachelmaß in Metern
- `hangfest`: 0–1

In der Testwelt stehen vier Beispiele:

| Zeichen | Farbe | Schicht |
|---|---|---|
| `Q` | `#b39d76` | Pflaster Sandstein |
| `R` | `#9a6a56` | Pflaster rot |
| `D` | `#55575c` | Steinplatten Basalt |
| `K` | `#b8ab8c` | Steinplatten hell |

Die Zeichen sind noch frei. Die 2D-Karte braucht für neue Zeichen ihre eigene Kachel; das gehört nicht zu diesem Baukasten.

Ohne `boden3d` gilt die Tabelle oben. Unbekannte Zeichen werden Wiese. Arten mit Randart `hart` oder `steine` in `gelaende.json` bekommen automatisch einen scharfen Rand.

## So arbeitet der Shader

**Mischen der Nachbarfelder:**
- Jedes Feld trägt in seinen Ecken die Arten seiner 3 × 3 Nachbarn (3 × 3 Byte) und seine Feldecke (`bz0`, `bz1`, `bz2`, `bzt`).
- Je Pixel werden die vier nächsten Feldmitten gemischt, wie bisher die Eckfarben, aber nach Höhe: Steine stehen aus dem Gras, Gras wächst in die Fugen.
- **Weicher Rand:** Der Übergang zieht sich über ein Feld (Wiese/Wald, Sand/Gras).
- **Scharfer Rand:** Die Kante liegt an der Feldkante. Sie ist um etwa ±0,12 m unruhig und hat etwa 4 cm Übergang. Die Ecken sind leicht gerundet, Treppenkanten bei schrägen Wegen werden weicher.

**Fels am Hang:**
- Ab einer Neigung von Normale.y < 0,8 kommt Fels durch, ab 0,62 ist er voll.
- Er wird von der Seite projiziert, damit er an steilen Wänden nicht verzerrt.
- Schnee ist `hangfest`: Er bleibt am Hang liegen, nur Felsbänke schauen durch.
- Abschalten: `BODEN3D.hangFels(false)`. Schwellen ändern: `hangFels(true, 0.85, 0.65)`.

**Abdunkeln:** Das Unterwelt-Abdunkeln (`hell`) und das Zufallsflimmern je Ecke (`j`) bleiben über die Eckfarbe erhalten.

**Laden:**
- Bis die Bilder da sind, zeigt jede Schicht ihre Mittelfarbe. Der Boden sieht dann aus wie früher einfarbig.
- Fehlen die Bilder, bleibt es dabei. Es gibt nur eine Warnung in der Konsole, das Spiel läuft weiter.

## Handy

| | Handy (256 px) | Rechner (512 px) |
|---|---|---|
| Download | 846 KB | 1,57 MB |
| Grafikspeicher mit Mipmaps | 5,3 MB | 21,3 MB |
| Texturzugriffe je Pixel, einheitliche Fläche | 1 | 1 |
| Texturzugriffe je Pixel, Übergang | 4 | 4 |
| Texturzugriffe je Pixel, Steilhang | +1 | +1 |

- Die Wahl richtet sich nach `HANDY` in `motor.ts` (grober Zeiger).
- Die Bilder sind ein 4 × 4-Raster mit Rand je Zelle. Der Lader schneidet die Ränder ab. So zieht die WebP-Kompression keine Nachbarschicht in die Kachel.
- Weitere Ersparnis wäre möglich: KTX2/Basis (komprimiert im Grafikspeicher, etwa 1/4) oder 128 px für sehr schwache Geräte.

## Prüfung (`qa_boden.py` → `qa_boden.json`): bestanden

| Prüfung | Ergebnis |
|---|---|
| Nahtlos, Generator (verlustfrei): Kante gegen Nachbarspalten | alle 16 Schichten ≤ 1,19 (Grenze 1,3; Inneres ≈ 1) |
| Gegenprobe: um 5 % beschnittene Kachel | 16 von 16 erkannt (kleinster Wert 3,49) |
| Nahtlos, Ausgabe WebP 512 und 256, Farbe und Höhe (64 Kacheln) | kein Kantensprung über Sichtgrenze und natürlicher Schwankung |
| Shader übersetzt im Browser (WebGL2, 512 und 256) | ohne Fehler und Warnungen |
| Nachbarwahl im Shader: Prüfmaterial zeigt die Art jeder der 4 Feldmitten, 7 Stellen je Feld, 96 × 64 Felder | 172.032 Proben, 0 falsch |
| Gegenprobe: Nachbarreihen vertauscht | 15.153 falsch, also erkannt |
| Helligkeit neu gegen alt (gleiche Ansicht) | Platz 1,00, Wald 1,02, Süden 0,99; Berg 0,90 (Absicht: Fels am Hang) |
| TypeScript streng (`boden3d.ts`) | ohne Fehler |

**Im Lauf gefunden und behoben:**
- OpenCV schneidet Striche am Bildrand ab und rundet neu. Dadurch gab es eine leichte Naht bei Gras, Waldboden und Erde. Lösung: Jeder Strich wird einmal auf eine dreifache Fläche gezeichnet, die zurückgefaltet wird.
- Rauschen war nicht periodisch, wenn 512 nicht durch die Stützstellenzahl teilbar war. Lösung: kubisch über `remap`.
- WebP-Ränder:
  - Die Zellen bluteten ineinander. Lösung: Rand je Zelle.
  - Die Kachelkante lag auf einer 16er-Blockgrenze. Lösung: Rand 24 bzw. 12 px.
- Der Hangfels verdeckte die Schneekappe. Lösung: `hangfest`.

## Offen / Schwächen

- **Kein Test auf einem echten Handy:** Geprüft wurde in Chrome mit Software-WebGL2 (SwiftShader). Bildrate und Wärme auf schwachen Geräten bitte selbst ansehen.
- **Kein Normal-Mapping:** Der Boden bleibt Lambert. Die Höhe dient nur zum Mischen, Licht und Schatten der Steine sind ins Bild gemalt.
- **Kachelwiederholung:** Sie bricht nur über das bestehende Eckflimmern (`j`) auf. Auf großen einheitlichen Wiesen sieht man aus 40–60 m das 7-m-Muster leicht. Abhilfe wäre ein zweiter, gedrehter Zugriff (kostet einen Texturzugriff mehr).
- **Hangfels:** Er hat eine Projektion je Pixel (die stärkere Seitenrichtung). Wo ein Hang genau diagonal liegt, kann eine Kante im Fels sichtbar werden.
- **Neue Zeichen:** Sie brauchen Unterstützung im Welt-Editor und in der 2D-Karte.
- **Flache `F`-Felder:** Fels von oben sieht aus wie Felsplatten.
- **Nicht umgebaut:** `welt3d.ts` (Prototyp).

## Neu erzeugen

```
python3 texturen.py out        # etwa 7 s, schreibt Bilder und boden_schichten.json
python3 qa_boden.py            # Prüfung, braucht Chrome und Playwright sowie web/ mit three, esbuild, typescript
python3 render.py '<ansichten-json>' <ordner> [256|512]   # Bilder aus der Testwelt
```
