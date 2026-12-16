# Lore-Film „Riftmere“

Ein Film von 4:40 über die Vorgeschichte von Riftmere: Seelenstern, Mythara, die Wacht, der Himmelsriss, der Ruf, der Splittersturm und Ankerholm. Grundlage ist die freigegebene Lore `doku/konzepte/lore-riftmere-v2.md`, der Ablauf steht in `DREHBUCH.md`.

Format: MP4 (H.264 + AAC), 1920×1080, 30 fps, ca. 200 MB. Die Datei ist zu groß für das Repo (`*.mp4` steht in `.gitignore`) und wurde dem Nutzer direkt gegeben.

## Inhalt des Ordners
| Datei | Zweck |
|---|---|
| `DREHBUCH.md` | Szenenliste mit Zeiten, Bildern und Texttafeln |
| `szenen.json` | Szenenlisten für das Bau-Skript (`roh` = Rohfassung, `ganz` = ganzer Film) |
| `bauen.py` | baut den Film: 3D-Szenen rendern, Texttafeln überblenden, Szenen aneinanderreihen, Musik anlegen |
| `3d/` | eigenes kleines Godot-Projekt nur für die erzählten 3D-Szenen (Meer, Schiff, Stern, Türme, Karte …), Skript `film.gd` |
| `zeichnung/szenen.html`, `tafel.cjs` | Texttafeln (Schrift Cinzel, Farben wie im HUD) |
| `zeichnung/texturen.html`, `texturen.cjs` | erzeugen `3d/karte.jpg` und `3d/wappen.png` |
| `probebild_*.png` | erste Stilproben |

## Neu bauen
Voraussetzungen: Godot 4.6.2 (Pfad über `GODOT`, Standard `~/godot/Godot_v4.6.2-stable_linux.x86_64`), `xvfb-run`, Vulkan (in der Cloud lavapipe unter `/opt/lavapipe`), Node mit Playwright, ffmpeg.

```
FILM_ARBEIT=/tmp/lorefilm python3 doku/film/bauen.py ganz riftmere_lorefilm.mp4
FILM_ARBEIT=/tmp/lorefilm python3 doku/film/bauen.py roh rohfassung.mp4 --musik-ab 140
```
Rechenzeit ohne Grafikkarte: etwa 1,1 s pro Bild, der ganze Film rund 2 Stunden. Fertige Bilder werden wiederverwendet. Ist eine Szene geändert, ihren Ordner unter `$FILM_ARBEIT/bilder/<szene>` und `$FILM_ARBEIT/clips` löschen.

Einzelne Szene ansehen: `godot --path doku/film/3d --write-movie aus/f.png --fixed-fps 30 --quit-after 60 -- szene=sturm t0=6`

## Spielszenen
Die Szenen aus dem Spiel (Waldmark, Nacht am Splitterstein, Ankerholm-Strand, Skilling, Kampf, Leuchtturm, Hafen Kielmund) wurden mit dem Godot-Client im Offline-Modus aufgenommen, in einer Arbeitskopie von `godot/` mit einem eigenen Aufnahme-Skript (Kamerafahrten, HUD aus, Licht für Tag/Nacht/Abend). Am Spiel wurde nichts geändert. Die Clips liegen nicht im Repo; `szenen.json` erwartet sie unter dem dort genannten Pfad.

## Quellen und Rechte
- **Musik:** „Sanctuary of the Ancient“ (`echtzeit/musik/heiligtum.mp3`), eigenes Werk des Nutzers. Der Film ist länger als das Stück; der ruhige Anfang wird am Schluss weich angehängt.
- **Schrift:** Cinzel und Cormorant Garamond (SIL Open Font License, siehe `fonts/OFL-Cinzel.txt`).
- **Logo:** `godot/hud/theme/riftmere-logo.png` aus dem Spiel.
- **Alles andere** (3D-Szenen, Karte, Banner, Texttafeln) ist für diesen Film per Code erzeugt. Spielszenen zeigen die Modelle und Welt von Riftmere.
- Keine Namen, Bilder oder Musik anderer Spiele.
