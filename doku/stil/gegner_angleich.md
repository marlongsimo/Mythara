# Gegner an den Stil angleichen: Liste nach Dringlichkeit

Stand 9.12.2026, Figuren. Grundlage: `doku/stil/STILLEITFADEN.md`, alle Gegner aus `GEGNER3D` (`held3d.ts`) mit Stufe aus `config.ts`.
**Dringlichkeit** = wie stark das Modell abweicht × wie früh und oft Spieler es sehen (niedrige Stufe = Startgebiete = alle Spieler).

Bestand: 75 eingebundene Gegnertypen. **49 passen schon** (Baukasten facettiert), **24 sind Comic-Flachmodelle**, 2 haben nur Materialfehler.

Vorgehen „neu bauen“ = Meshy T2 nur Form + Palette + Skelett wie der Heidewolf (#348), etwa 5 Credits je Modell.
„Facetten + Farbe“ = vorhandene Form behalten, flach schattieren, Farben aus der Palette, Glanz weg, Augen klein.

## Stufe A – sofort (Startgebiete, Stufe 1–20)

| # | Gegner | Stufe | Problem | Vorschlag |
|---|---|---|---|---|
| 1 | Schaf | 1 | Kugel auf vier Stockbeinen | neu bauen |
| 2 | Ente | 1 | Comic-Kopf, große Glanzaugen | Facetten + Farbe, Augen klein (Beispiel im Leitfaden) |
| 3 | Feldhase | 3 | Comic, große Augen, Stockbeine | neu bauen |
| 4 | Krähenschwarm | 4 | flach, sehr einfach | Facetten + Farbe |
| 5 | Wildbienen-Schwarm | 8 | grelles Gelb, Kugeln | Facetten + Farbe (gedecktes Ocker) |
| 6 | Fuchs | 14 | grelles Orange, Stockbeine | neu bauen (Grundform des neuen Heidewolfs, kleiner) |
| 7 | Wildschwein | 18 | Kasten auf Stockbeinen | neu bauen |

## Stufe B – bald (Stufe 21–40)

| # | Gegner | Stufe | Problem | Vorschlag |
|---|---|---|---|---|
| 8 | Strandkrabbe | 22 | Kugelaugen, Strichbeine, reines Rot | neu bauen |
| 9 | Seevogel | 26 | flach, sehr einfach | Facetten + Farbe |
| 10 | Der Graupelz (Anführer) | 30 | flach, Stockbeine | neu bauen auf Grundform des neuen Heidewolfs, größer, grau |
| – | ~~Heidewolf~~ | 32 | – | **erledigt (#348)** |
| 11 | Riesenkrabbe | 34 | wie Strandkrabbe | neu bauen (gleiche Grundform wie Nr. 8, größer) |
| 12 | Rudelführer | 36 | flach, Stockbeine | neu bauen auf Grundform des neuen Heidewolfs |
| 13 | Mangrovenlurch | 38 | glatt, reine Farben | Facetten + Farbe |

## Stufe C – später (Stufe 41+ und Sonderfälle)

| # | Gegner | Stufe | Problem | Vorschlag |
|---|---|---|---|---|
| 14 | Sandkriecher | 42 | glatte Ringe, flach | Facetten + Farbe |
| 15 | Schlickkrebs | 45 | Comic-Krebs | neu bauen (Krabben-Grundform) |
| 16 | Glutskorpion | 48 | Strichbeine, Kugelaugen | neu bauen wie Sandskorpion, Glutkern leuchtet |
| 17 | Splitterreiher | 50 | flach | Facetten + Farbe, Splitter violett leuchtend |
| 18 | Glutgeist | 56 | leuchtet am ganzen Körper | Leuchten nur im Kern, Facetten (Beispiel im Leitfaden) |
| 19 | Grünlicht | 60 | Vollleuchten, glatt | Leuchten nur im Kern |
| 20 | Irrlicht | – | Comic-Gesicht, Vollleuchten | Leuchten nur im Kern, Gesicht weg |
| 21 | Moorrabe | – | flach, sehr einfach | Facetten + Farbe |
| 22 | Kornsack, Zielscheibe | – | Übungsziele, flach | nur Farbe (unauffällig) |

## Nur Material (kein sichtbarer Unterschied, spart Speicher)

| Gegner | Stufe | Problem | Vorschlag |
|---|---|---|---|
| Kuh | 1 | Meshy-PBR: 3 × 1024-px-Texturen, Metall- und Normalmap | Farbtextur 256 px, Metall/Normal weg |
| Waldgolem | – | Meshy-PBR mit Metall- und Normalmap | wie Kuh |

## Nicht angleichen

- Alte Unke und Alwine (hochpolig, laut Julian nicht im Spiel).
- Alle 49 Baukasten-Gegner und Bosse: passen zum Stil.

## Aufwand

- Neu bauen: 11 Modelle × 5 Credits ≈ 55 Credits. Fuchs, Graupelz und Rudelführer teilen sich die Wolfsform, die drei Krabben eine Krabbenform.
- Facetten + Farbe und Leuchten: 11 Modelle, ohne Credits.
