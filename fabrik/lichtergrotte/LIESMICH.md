# Lichtergrotte: Modelle (Figuren, 08.12.2026)

Alles nur für die Admin-Welt, nichts in den normalen Welten. Konzept: `doku/konzepte/lichtergrotte.md` (Abschnitt 3 Lichter, Abschnitt 7 Stimmung).

## Was hier liegt

| Datei | Zweck |
|---|---|
| `ladenteile.mjs` | Handschuhe und Schuhe (Liams Laden) aus den ArmorSet-GLBs ins Spielformat: voll (Textur ≤ 1024) und `.mobil` (vereinfacht, Textur ≤ 512), Meshopt + WebP |
| `baukasten.mjs`, `modelle.mjs` | Modellbaukasten ohne Blender und die 28 Grottenmodelle (erzeugen `img/objekte3d/lichtergrotte/*.glb`) |
| `bibliothek-eintraege.json` | fertige Einträge (`lg_<id>`) für `realtime/welt/bibliothek/objekte.json`, nicht platziert; Welt trägt sie ein |
| `vorschau/` | Sichtprüfung und Ersatzbilder (Playwright + three): `sheet.cjs` (Kontaktbogen), `sprite.cjs` (Bild mit Alpha) |
| `liste.json` | Dreiecke je Modell |

Neu bauen: `NODE_PATH=<Ordner mit @gltf-transform/core extensions functions meshoptimizer sharp three> node fabrik/lichtergrotte/modelle.mjs .`

## Kennungen und Zustände (Modelldatei = `img/objekte3d/lichtergrotte/<id>.glb`)

| Kennung | Bedeutung |
|---|---|
| `seelenlicht_irrlicht`, `_nebellicht`, `_mondlicht`, `_sternlicht` | die vier Stufen; unterscheiden sich in Farbe, Größe **und Umriss** (Kugel mit Schweif, Dunstwolke mit Fahnen, Kugel mit Ring, Stern mit Strahlen), damit man sie am Handy aus der Ferne trennt |
| `seelenlicht_nebellicht_gesperrt`, `_mondlicht_gesperrt`, `_sternlicht_gesperrt` | wie oben, blasser, mit Schloss (Abschnitt 3.2: höhere Lichter sind sichtbar, aber nicht aufnehmbar) |
| `kristall_irrlicht` … `kristall_sternlicht` | Kristall je Stufe (Farbe der Stufe) |
| `laterne_hell`, `laterne_schwach`, `laterne_aus` | Bernstein, matt-orange, dunkel (Zustand je Helligkeit: hell ab ca. 40 %, schwach darunter, aus bei 0) |
| `bindestein_dunkel`, `_glimmt`, `_hell` | inaktiv, glimmt (5 s vor dem Wechsel), aktiv; grüner Kern, keine Runen |
| `lichtmarke` | Münze mit Lichttropfen; Symbol für Rucksack: `img/objekte3d/symbole/lichtmarke.webp` (256 × 256) |
| `irrwisch` | grau-gelber Dunst mit müden Augen, ca. 1,1 Felder hoch (große Treffer­fläche zum Antippen) |
| `lichtkiste` | Lohnkiste mit leuchtender Fuge und Funken |
| `fels_klein`, `_mittel`, `_gross`, `moos`, `pilz_klein`, `pilz_gruppe`, `pilz_gross` | Grottenschmuck (Pilze glimmen blaugrün, Moos ist dunkel; das leuchtende `leuchtmoos` gibt es schon) |
| `lichtschweif` | kosmetische Funkenspur (Beute 0,2 %), liegt hinter dem Helden (−z) |

Regeln für alle: Maße in Feldern (Held = 2,0), Maßstab 1, Unterkante bei y = 0, Vorderseite = +z, flach schattiert, höchstens ca. 450 Dreiecke, keine Textur (Vertexfarben). Die Lichter, Kristalle, Flammen, Funken und der Irrwisch bringen den Clip `leben` mit (Schleife, `weltglb.ts` spielt Clip 0).

## Für Welt und Systeme

- **Leuchten:** `lambert()` in `weltglb.ts` macht aus jedem Material ein Lambert-Material und lässt `emissive` weg. Die Modelle tragen deshalb helle Vertexfarben und sehen auch so richtig aus. Setzt `lambert()` zusätzlich `emissive` und `emissiveIntensity` aus dem Quellmaterial, leuchten Lichter, Laternen und Kern im Dunkeln wirklich (eine Zeile).
- **Alt gegen neu:** Auf dem Welt-Zweig gibt es schon `grotten_laterne_hell/_aus`, `grotten_bindestein_hell/_dunkel`, `lichttruhe` (Figuren 65a0a6ed). Deren Glanz ist hell-lila, das Konzept verlangt Bernstein bei den Laternen und Grün bei den Bindesteinen („nie violett“). Die neuen Modelle (`laterne_*`, `bindestein_*`, `lichtkiste`) liegen unter anderen Namen und Pfaden, es gibt also keinen Zusammenstoß; Welt kann umstellen, wann sie will. Auch die vorhandenen Seelenlicht-Modelle (`wz_seelenlicht_*`, Meshy) haben andere Farben (Splitterlicht ist violett) und 3.200 Dreiecke.
- **Liam:** gebacken mit dem neuen NPC-Baukasten (`fabrik/npc_baukasten_neu/`, Rezept `liam` in `rezepte.json`): `img/figuren-echt3d/npc.liam.glb`, `.mobil.glb`, `.json` (1.741 Dreiecke, 31 Knochen, Bewegungen ruhe, gehen, reden, winken; 1,80 m). Kennung im Quest `lichterhueter_liam`, Modell bisher `npc.wanderer` – auf `npc.liam` umstellen. Stock und Laterne fehlen noch.
