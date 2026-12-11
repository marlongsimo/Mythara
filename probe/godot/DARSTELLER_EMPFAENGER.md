# Darsteller-Empfänger (Rolle C, Vorbereitung – noch nichts umgestellt)

Quelle: `probe/godot/webansicht/darsteller.ts` auf `claude/godot-webview` (42a272c9c). Umgestellt wird erst nach Gerätewerten und „umstellen“ des Nutzers.

## Ist-Stand
Die Welt-Module lesen heute `Spielzustand` (Netz.gd füllt ihn) und zeichnen daraus: `figuren/figuren.gd` (Held, Spieler, Gegner, NPCs), `skripte/skilling.gd` (Stellen), `boden.gd` (Beute), `geschosse.gd`, `tiere.gd`, `orte.gd`, `quests.gd`. Tippen läuft in `main.gd` (Strahl/Bildschirmabstand).

## Plan: ein Empfänger `skripte/darsteller.gd`
Er nimmt `{b:[…]}` von der WebView und schreibt in dieselben Datenstrukturen, die die Module schon lesen (kein Umbau der Darstellung):

| Nachricht | Ziel in Godot | Lücke |
|---|---|---|
| `fig`/`fs`/`fb`/`fz`/`fsicht`/`fweg` | `Spielzustand.spieler/gegner/npcs` bzw. `figuren.knoten` (Art aus `FigurArt` → `aussehen.art_fuer`/`_art_fuer`) | Figur-ID-Schema (String-IDs) auf `Spieler_<id>`/`Gegner_<id>` abbilden |
| `fa` (angriff, einmal, spezial, beil, werken, angeln, trinken, sterben, teleport, ankunft) | `figuren/kampf.gd` + Animationsnamen | Angeln/Aufladen/Teleport-Clips prüfen; Rückgabe Clip-Längen → `fertig` |
| `st`/`stz`/`stweg` | `skilling.gd` (Objekt-Array `[Art, Modell, x, z, …]`, Leer-Zustand) | Stellen heute aus `daten/welt/skilling.json` fest; neu dynamisch anlegbar machen |
| `bd`/`bdweg` | `boden.gd` (`Spielzustand.boden`) | passt |
| `marke` | neu (kleiner Ring) | fehlt |
| `gesch` | `geschosse.gd` (`Spielzustand.geschosse`) | von/nach als Figur-ID auflösen |
| `fx`, `wackeln`, `wetter` | Effekte | fehlen weitgehend (Wetter/Tageszeit ✗ in LUECKENLISTE) |
| `karte` | Minikarte in Rechteck | HUD-Seite (D) |
| `start`/`springen`/`mitte`/`stimmung`/`dach`/`ausbau` | `main.gd` (Kamera, Chunks, `Einstellungen.daecher_aus`) | Stimmung Oberwelt/Untergrund fehlt (Untergrund ✗) |

Godot → Seite: `bild({g,n,a,kam})` je Bild aus der Kamera (`gieren`, `neigen`, `abstand`, View-Projektion), `tipp`/`lang` mit Treffer-Paket (Boden-Punkt per Strahl + Figuren per Bildschirmabstand wie in `main.gd`), `fertig` (Clip-Längen aus `AnimationPlayer`), `geladen`.

## Reihenfolge, wenn „umstellen“ kommt
1. Treffer-Paket + `bild()` (Tippen/Kamera), 2. Figuren, 3. Stellen/Beute, 4. Geschosse/Effekte, 5. Rest. Netz.gd/Konto/HUD bleiben als Ausweichlösung lauffähig.
