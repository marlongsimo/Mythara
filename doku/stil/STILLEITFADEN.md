# Stil-Leitfaden Riftmere

Stand 9.12.2026, Figuren. **Entwurf, gilt nach Freigabe durch Julian für alle neuen Modelle.**
Das Angleichen bestehender Modelle ist ein eigener Auftrag (Liste in Abschnitt 9).

## 1. Grundcharakter

> **Riftmere ist warme, handgemachte Low-Poly-Fantasy.** Sichtbare Facetten, gemalte Flächen in gedeckten Erdtönen, klare Umrisse, die man auch auf dem Handy erkennt.
> Kräftige, leuchtende Farbe gibt es nur, wo Magie im Spiel ist: Splitter, Elemente, Seltenheit.
> Die Welt wirkt bewohnt und abgenutzt, nicht neu, nicht niedlich und nicht fotografisch.

Vorbild sind unsere eigenen Gegner aus dem Baukasten (Bär, Skorpion, Eisgolem, Splittergnom, die Bosse). Sie sind heute die größte und eindeutigste Familie.

## 2. Bestandsaufnahme

Alle Bilder sind mit dem Licht des Spiels gerendert (`motor.ts`: Sonne `#ffdcae` 2,9, Himmel `#c6dcff`/Boden `#5a4a30` 1,1, ACES-Tonemapping 1,12) und je Modell auf die gleiche Größe gebracht. Zahl = Dreiecke.

![Bestand](bilder/bestand.webp)

![Abweichler](bilder/abweichler.webp)

![Bewuchs](bilder/bewuchs.webp)

**Was wir haben** (206 Figuren, 502 Weltobjekte gezählt):

| Familie | Anteil Figuren | Merkmale | Passt? |
|---|---|---|---|
| **A Baukasten facettiert** (Gegner, Bosse, Pets) | ~70 | Facetten, kleine gemalte Palettentextur (128–512 px), gedeckte Farben, matt | **Ja, das ist der Stil** |
| **B Menschen (NPCs, Helden)** | ~65 | glattere Körper, gemalte Texturen, 1.300–2.000 Dreiecke (NPCs) | Ja, mit Ausnahme der hochpoligen |
| **C Hochpolig fotonah** | 38 (17 benannte NPCs, Banditen-Altmodelle, Helden v3) | 12.000–235.000 Dreiecke, fotonahe Texturen | **Nein** |
| **D Comic flach** | 34 (davon 27 im Spiel) | Kugelformen, Stockbeine, große Glanzaugen, reine Farben, teils glänzend | **Nein** |

**Wo es auseinanderläuft:**
- **Form:** Familie D wirkt wie Spielzeug (Ente, Hase, Krabben, Heidewolf) neben den kantigen, bedrohlichen Gegnern aus A. Heidewolf und Frostwolf stehen in derselben Welt, sehen aber aus wie aus zwei Spielen.
- **Farbe:** D nutzt reine, gesättigte Grundfarben (Fuchs-Orange, Glutgeist-Rot, Entengrün). A und B bleiben in gebrochenen Erdtönen.
- **Glanz:** D ist teils glatt-glänzend (Glanzpunkte auf Augen und Kopf), A ist durchgehend matt.
- **Leuchten:** Glutgeist, Irrlicht und Grünlicht leuchten am ganzen Körper. Bei A leuchten nur Kern, Augen und Splitter.
- **Detailgrad:** C hat 10- bis 100-mal mehr Dreiecke als ein NPC aus B, dazu fotonahe Haut und Stoffe.
- **Bäume:** Deko-Bäume und Holzfäller-Bäume passen zueinander. Die Holzfäller-Bäume haben aber blau leuchtende Adern im Stamm, auch Eiche und Eibe. Das passt nur zum Kernbaum.

## 3. Proportionen und Größen

![Größen](bilder/groessen.webp)

| Klasse | Höhe | Kopf : Körper | Hinweis |
|---|---|---|---|
| Held / Heldin | 1,84 / 1,75 m | 1 : 7 | Maßstab für alles |
| NPC Mensch | 1,70–1,85 m | 1 : 7 | Kinder 1,1–1,3 m |
| Gnom | 1,2–1,3 m | 1 : 4 | große Hände, große Werkzeuge |
| Kleintier (Hase, Ente, Vogel) | 0,3–0,6 m | – | Kopf groß lassen, Augen klein |
| Normalgegner Tier (Wolf, Eber) | 0,8–1,1 m Schulter | – | Beine mit Gelenken, keine Stöcke |
| Großgegner (Bär, Golem) | 1,6–2,6 m | – | breiter als hoch wirken |
| Boss | 2,3–3,7 m Modell | Menschen 1 : 6 | im Spiel ggf. per `mass` größer |

Regeln:
- **Umriss vor Detail:** Jede Figur muss als schwarzer Schattenriss in 64 px erkennbar sein. Waffen, Hörner, Mähnen und Umhänge sind ruhig 10–20 % übergroß.
- **Hände und Füße** etwas größer als echt (gut lesbar beim Greifen und Laufen).
- **Augen:** klein, tief liegend, ohne Glanzpunkt. Leuchtende Augen nur für magische Wesen und Bosse.

## 4. Detailgrad und Budgets

| Klasse | Dreiecke (Computer) | Handy | Textur |
|---|---|---|---|
| Held: Grundkörper | Bestand (Tripo, 32–54 Tsd., KANON 29.11.) | Bestand | 1024 + Teile 512 |
| Held: Rüstungs-/Waffenteil | ≤ 1.500 | ≤ 1.000 | in Teile-Atlas |
| NPC | 1.300–2.000 | gleich | 512 × 256 |
| Kleintier, Vogel | 300–800 | gleich | 128 |
| Normalgegner | 800–1.500 | gleich | 128–256 |
| Großgegner | bis 3.000 | bis 2.000 | 256–512 |
| Boss | 3.000–3.500, höchstens 5.500 | ≤ 3.500 | 512 × 256 + Leuchtmaske |
| Pet | ≤ 3.000 | ≤ 1.500 | 256 |
| Weltobjekt klein (Kiste, Werkzeug) | 150–600 | gleich | keine / 128 |
| Weltobjekt mittel (Brunnen, Tisch, Zelt) | 600–2.000 | gleich | keine / 512 |
| Gebäude, Bauteil | 500–3.000 | gleich | keine / 512 |
| Deko-Baum, Busch (instanziert) | 35–100 | gleich | 128 |
| Holzfäller-Baum | ≤ 400 | gleich | 128–256 |

Immer: ein Material je Figur, wo es geht. Alles läuft durch Meshopt (`glb-pruefen`).

## 5. Flächen, Farben, Licht am Modell

![Vorher/Nachher](bilder/vorher_nachher.webp)

- **Facetten sichtbar:** flache Schattierung oder harte Kanten. Keine weich geglätteten Kugeln.
- **Gemalte Fläche statt Foto:** Figuren bekommen eine kleine Palettentextur mit wenigen Farbfeldern und leichten Pinselstrichen. Weltobjekte dürfen reine Materialfarben haben, mit leichter Helligkeitsstreuung je Fläche (±8 %), damit sie nicht wie Plastik wirken.
- **Gedeckte Farben:** Flächenfarben aus den Paletten (Abschnitt 6). Faustregel: Sättigung höchstens etwa 65 %, Akzente höchstens 85 %. Kein reines Weiß (über 92 % Helligkeit) und kein reines Schwarz für große Flächen.
- **Matt:** Rauheit 0,8–1,0. Glanz nur für Metall (Rauheit 0,4–0,6, Metall höchstens 0,6), Eis, Wasser und Glas. Keine Metall- oder Normalmaps aus Meshy übernehmen.
- **Kanten:** eine leichte Fase oder ein hellerer Rand an wichtigen Kanten (Holzbretter, Steinquader, Rüstungsränder). Keine schwarzen Umrisslinien.
- **Leuchten nur für Magie:** Splitter, Runen, Elementar-Kerne, Bossaugen, verzauberte Waffen ab Episch. Leuchten ist ein Akzent (unter 10 % der Fläche). Ein Feuerwesen hat einen glühenden Kern und dunkle, glimmende Ränder, es leuchtet nicht am ganzen Körper.
- **Abnutzung:** Kanten heller, Vertiefungen dunkler; Holz mit Maserung in 2–3 Tönen; Stoff mit Flicken oder Saum. Nicht sauber-neu.

## 6. Farbpaletten

![Paletten](bilder/paletten.webp)

- **Grundtöne und Stoffe** gelten überall. Die Hauswerte stammen aus den Gebäuden (`bauten.ts`, Wände und Dächer).
- **Regionen:** Jede Region nimmt die Grundtöne und mischt ihre 5 Leitfarben dazu. Eine Figur oder ein Bau aus der Region trägt mindestens eine Leitfarbe.
- **Elemente** = Ansagefarben der Bosse und Spezialeffekte (`ELEMENT_FARBE` in `spezialfx.ts`): Eis blau, Sand gelb, Geist grün, Stein braun, Feuer orange, Wind weiß, Normal rot. **Splitter bleiben violett** (`#9a5cff`).
- **Seltenheiten** = Seltenheitsfarben in `gegenstaende.ts`. Waffen tragen die Stufenfarbe an Griff, Stein oder Rille. Leuchten erst ab Episch.
- Elemente-, Splitter- und Seltenheitsfarben sind **für Magie reserviert** und tauchen nicht als normale Kleidung oder Gelände auf.

## 7. Licht, Himmel und Nebel (Hinweis für Welt)

Heute gilt überall dasselbe Licht (Sonne warm `#ffdcae`, Nebel `#b9cfe0` 60–150 m). Vorschlag je Region, gleiches Prinzip „warmes Licht, kühler Schatten“:

| Region | Sonne | Nebel/Himmel | Stimmung |
|---|---|---|---|
| Grenzland | `#ffdcae` (wie heute) | `#b9cfe0` | klarer Frühsommer |
| Smaragdküste | `#fff0d0` | `#a8d4d0`, dichter über dem Wasser | salzig, hell |
| Fahle Weiten | `#f4e2b8` | `#d0cbb8`, weit | staubig, flach |
| Glutsande | `#ffd08a`, stärker | `#e8d2a8`, Hitzedunst | grell, kurze Schatten |
| Ockerlande | `#ffc890` | `#d8b890` | Abendrot |
| Hochlande | `#fff4e4` | `#c4d0dc`, Nebel in Tälern | kühl, klar |
| Frostkrone | `#e8f0ff`, schwächer | `#d8e4f0`, dicht | still, blau |
| Drachenarm | `#ffb070` | `#6a5a58`, Asche | dunkel, glühend |
| Moor | `#e8dcc0`, schwach | `#8a9488`, dicht und nah | feucht, gedämpft |

## 8. Meshy- und Tripo-Modelle nachbearbeiten

Jedes Modell aus Meshy oder Tripo läuft durch diese Schritte, bevor es ins Spiel geht:

1. **Nur die Form erzeugen** (Entscheidung Julian, 9.12.): Meshy **ohne Textur** (`should_texture: false`, Modell `meshy-t2`, `target_polycount` = Budget). Das kostet 5 statt 15 Credits, und die Farben kommen sicher aus unserer Palette.
   **Konkreter Form-Prompt** statt Stilwörtern: Haltung, Proportionen, welche Teile groß und kantig sind (Kopf, Mähne, Pfoten, Waffe), Gelenke, Größe in Metern, dazu „big sharp flat facets, no smooth surfaces, no fine detail“. Kein „realistic“, kein „cute“.
2. **Dreiecke reduzieren** auf das Budget aus Abschnitt 4 (Bohrkopf, Gesicht und Hände zuletzt).
3. **Färben:** Flächenfarben aus der Palette nach Körperzonen (Rücken dunkler, Bauch und Kehle hell, Beine und Pfoten dunkel, Nase, Akzente), ±8 % Streuung je Fläche, Rauheit 0,9, Metall 0 (`fabrik/meshy_faerben.py`). Kommt doch ein Modell mit Textur: auf 128–512 px verkleinern, an die Palette angleichen, Metall-, Rauheits- und Normalmaps entfernen.
4. **Facetten:** flach schattieren (Normalen je Fläche).
5. **Leuchten** nur über eine eigene Leuchtmaske für Augen, Splitter und Runen.
6. **Skelett und Bewegungen** über den Gegner-Baukasten (`fabrik/gegner_baukasten/VORGEHEN.md`).
7. **Prüfen:** Render neben zwei bestehenden Modellen derselben Region unter Spiel-Licht. Passt der Umriss? Passt die Farbe? Erst dann Vorschau an Julian.

## 9. Was wir nicht machen

- keine fotorealistischen Texturen, Hautporen oder Stoff-Fotos
- keine weichen, glänzenden Comic-Kugeln mit großen Glanzaugen
- keine Neonfarben außerhalb von Magie; keine Regenbogen-Seltenheit ohne Grund
- keine schwarzen Comic-Umrisse und kein Cel-Shading
- kein Leuchten als Dekoration (z. B. leuchtende Adern in normalen Bäumen)
- kein Nachahmen des Looks anderer Spiele, keine bekannten Figuren oder Wappen
- keine Modelle weit über dem Budget „weil es schöner aussieht“: Der Stil lebt vom einheitlichen Detailgrad

## 10. Angleich-Liste

Sortiert nach Auffälligkeit im Spiel. „Im Spiel“ heißt: als Gegner oder NPC eingebunden.

| # | Modelle | Problem | Vorschlag |
|---|---|---|---|
| 1 | **Heidewolf, Graupelz, Rudelführer** | Stockbeine, flach, direkt neben Frost- und Steppenwolf | **neu bauen** auf der Steppenwolf-Grundform, Heide-Fell |
| 2 | **Ente, Feldhase, Schaf** | Comic: Kugeln, große Glanzaugen, Stockbeine | **neu bauen** (Ente: Facetten, Farbe und Augen genügen, siehe Bild) |
| 3 | **Strandkrabbe, Riesenkrabbe, Schlickkrebs, Glutskorpion** | Kugelaugen, Strichbeine, reines Rot | **neu bauen** nach Art des Sandskorpions |
| 4 | **Glutgeist, Irrlicht, Grünlicht** | leuchten am ganzen Körper, glatt | **Material**: Leuchten nur im Kern, Facetten, dunklere Ränder |
| 5 | **17 benannte NPCs** (Wigand 76 Tsd., Liam, Runa, Thora, Nalia, Mette …) | fotonah, 12–76 Tsd. Dreiecke | **neu bauen** auf dem NPC-Grundkörper (1.300–2.000) mit eigener Kleidung |
| 6 | **Wildschwein, Fuchs** | flach; Fuchs grell orange | **Farbe + Facetten**, Beine mit Gelenk |
| 7 | **Mangrovenlurch, Sandkriecher, Wildbienen** | flach, reine Farben | **Farbe + Facetten** |
| 8 | **Holzfäller-Bäume** Eiche, Eibe, Moorweide | blaue Leuchtadern im Stamm | **nur Material**: Adern nur beim Kernbaum |
| 9 | **Krähe, Moorrabe, Seevogel, Splitterreiher** | flach, sehr einfach | **Farbe + Facetten** (klein, fällt wenig auf) |
| 10 | **Kuh** | Meshy-PBR mit 3 × 1024-px-Texturen, Metall- und Normalmap | **nur Material** (spart Speicher, Aussehen bleibt) |
| 11 | **Kornsack, Zielscheibe** | flach, aber unauffällig | **Farbe** an Palette |
| 12 | **Busch und Baum „stil/lowpoly“** in `objekte3d/` | grelles Grün | nicht im Spiel, **aufräumen** |

Nicht angleichen: Helden v4 (KANON 29.11., abgenommen), Alte Unke und Alwine (nicht im Spiel), alte v3-Helden und Banditen-Altmodelle (nicht mehr eingebunden, gehören in die Aufräumliste).

## Werkzeug

Die Renderbögen entstehen mit three.js und dem Licht des Spiels (Playwright): `fabrik/stil_bogen.mjs` (siehe Kopf der Datei). Damit lässt sich jedes neue Modell gegen den Bestand prüfen.
