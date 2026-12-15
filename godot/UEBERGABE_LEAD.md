# Übergabe Godot-Lead (Stand 15.12.2026, abends)

Für den neuen Godot-Spiel-Chat. Ergänzt `ARCHITEKTUR.md` (Aufbau), `LIESMICH.md` (Bedienung, Testargumente), `ci/INHALTE.md` (Nachladen), `PARITAET.md` und `LUECKENLISTE.md` (was das Web kann und Godot noch nicht). Kurz: Godot ersetzt komplett das Web-Spiel (WebView ist abgeschafft, nur Godot-HUD).

## Regeln, die gelten
- Alles per PR auf `feature/realtime-engine`, **nur die Integration mergt**. Nie direkt auf `feature/realtime-engine` oder `main`. Eigener Zweig `claude/<thema>`; **vorher prüfen, ob der Name schon vergeben ist** (`git ls-remote origin claude/<name>`): `claude/salon-nia` gehört einer anderen Rolle, ich musste auf `claude/salon-nia-godot` ausweichen. Fremde Zweige nie überschreiben.
- Commits mit `[skip ci]` im Text; Builds und Veröffentlichungen startet nur die Leitstelle. „Godot prüfen“ (`.github/workflows/godot-pruefen.yml`) läuft deshalb nicht von allein: von Hand starten (`gh api -X POST repos/marlongsimo/mythara/actions/workflows/godot-pruefen.yml/dispatches -f ref=<zweig>`) und **darauf achten, dass `ref` der eigene Zweig ist**.
- Julian entscheidet nur über Inhalt und Richtung; Technisches klären die Rollen. Meldungen kurz: Ergebnis, PR, geprüft / nicht geprüft.
- Immer ehrlich melden, was **nicht** geprüft wurde (online mit Server, iPhone, Pakete gebaut).
- Keine geheimen Schlüssel; nichts auf `main` löschen; keine Castle-Grounds-Dateien; Pakete enthalten **keinen Code** (Apple); R2-Upload nur unter `godot/…`, nie Bestehendes überschreiben.
- Erzeugtes nicht von Hand ändern: `godot/daten/` ist erzeugt, aber eingecheckt; `godot/modelle/`, `godot/build/`, `.godot/` sind erzeugt und gitignored.

## Was gilt (Stand)
- **Nachladen**: Inhalte kommen als `.pck`-Pakete ohne Code über R2 (`autoload/Inhalte.gd`, `ci/pakete.json`, `ci/pakete_bauen.py`, Workflow `godot-inhalte.yml` von Hand, `hochladen=ja`). **Nur Daten und Modelle gehen so, GDScript braucht einen neuen Build.** Zuletzt aktuell: #486 (Weltdaten), #495 (Deko-Bäume), #502 (Häuser-Hüllen), #505 (Zäune, Mauern, Props), #506 (Waldmark-Kleinteile).
- **Welt**: Oberwelt (`daten/welt`) und Untergrund (`daten/untergrund`) kommen aus `bauen_welt.py <gebackene Weltdaten>`; die gebackenen Weltdaten liegen im Repo unter `echtzeit/welt3d` (von der Welt-Rolle gepflegt). Waldmark-Szene: `bauen_daten.py`. Skilling: `export/skilling_dump.mjs` → `welt/skilling_quelle.json` → `bauen_skilling.py`. Stationen und Bank: `ci/stationen_neu.sh`.
- **Neue Modelle des Design-Overhauls (#433)**: `stilobj.py` liest `img/objekte3d/stil/huellen.json` (`objekte`, `gebiete`, `plaene`) wie das Web (`client/src/welt3d/stilhaus.ts`). Bäume, Reihen (Zäune, Mauern) und Props: `bauen_welt.py` (Typ `n:<Art>[@<Stil>]`, Modelle nach `modelle/stil/obj`, Paket `stil_objekte`). Häuser-Hüllen: `haus/huelle_lesen.py` + `haus/bauten_klar.py` (Varianten `<plan>__<stil>.glb`, kompaktes Format `klar_bau.glb2(kompakt=True)`; abschalten mit `OHNE_HUELLEN=1`). **Ausgenommen**: Brücken und Stege (Godots eigene Stegdaten); die 152 Mauer-/Brückenarten aus #499 sind noch **nicht** im Godot-Datenbau (Welt setzt sie noch nicht).
- **Reihen drehen** (Zäune, Mauern, Palisaden): Die Drehung aus den Nachbarn wie `reihe.ts` rechnet der Datenbau (`bauen_welt.py`) und schreibt sie in die Platzierung, weil `welt.gd` die Nachbarregel nur für Namen `dorf_zaun…` kennt. Kollisionsrechtecke drehen mit.
- **Stationen** (Werkbank, Herd, Bankschalter …): `skripte/skilling.gd` zeichnet sie aus den Listen (`stationsdaten()`, Kollision aus `daten/welt/stationen_modelle.json` = Werkstatt-Lieferung #473), Ursprung am Boden, Originalmaßstab. Bank öffnet über Schalter **und** Bankier-NPC.
- **Salon nur über Nia** (#510, braucht Build 106): `main.gd _npc_antippen`, `Netz._npcs_setzen` reicht `salon` durch, Salontür öffnet nichts mehr. Test `ci/salon_nia_test.tscn`.
- **Erststart-Absturz** (Build 104, #496): Ursache **nicht** bestätigt. `Inhalte.phase()` schreibt `user://inhalte/phase.txt` (Phase + Speicher); der nächste Start zeigt im Diag „VORIGER START ENDETE IN: …“. Wenn ein Absturzbericht (App Store Connect) vorliegt, dort ansetzen.

## Offen (Reihenfolge nach Wert)
1. **CI-Test Erststart** mit frischem Nutzerordner (Paket-Download, Einhängen, `main.tscn` laden, Phase-Datei prüfen). Gedacht als eigener PR mit lokalem HTTP-Server und kleinem Testmanifest (`ci/inhalte_test.gd` ist ein Anfang).
2. **Workflow „Welt → Godot“**: nach jedem Merge, der `echtzeit/welt3d`, `img/objekte3d` oder `realtime/welt` berührt, automatisch `bauen_welt`/`bauen_skilling`/`bauen_daten`/`stationen_neu.sh`, Pakete bauen und `godot-inhalte.yml` mit `hochladen=ja` anstoßen. Bisher von Hand; Weltdaten waren deshalb einmal veraltet.
3. **Fernstufe der Häuser (LOD)**: Häuser mit Hülle haben 5000–15000 Dreiecke, `bauten` roh 241 MB. Auf dem iPhone beobachten; Abhilfe: vereinfachte Fernfassung oder weniger Details je Entfernung (`welt.gd`), Paketgröße im Auge behalten.
4. **Dachausblenden beim Betreten prüfen**: Die Gruppe `dach` blendet sich beim Betreten aus. Mit den Hüllen (Dach als eigene Gruppe) ist das **nicht im Spiel getestet**; ebenso, ob man drinnen hinter Hüllenwänden hängt. Bild und Test im Haus nötig.
5. **Waldmark-Szene `bauen_daten.py`**: nutzt Bäume aus `huellen.json`, aber Häuser/Brunnen/Stände der alten Szene (`daten/welt.json`) sind Godots eigene; prüfen, ob die Szene noch gebraucht wird.
6. **Figuren-PRs prüfen**: #485 (Held-Bewegungen: Schleifen heißen `<name>-loop`, neu: treffer, springen, rückwärts, seitwärts, aufheben, winken, jubeln, sitzen) und #490 (Gegnermodelle: Skelett im Quaternius-Schema, Körpernetz `koerper`, Waldgolem 2,6 m). Nach dem Merge in Godot ansehen und die Bewegungsnamen in `figuren/`/`darsteller.gd` abgleichen.
7. **Skilling-Quelle**: `welt/skilling_quelle.json` stammt aus `shared/*.ts` (Listen seit 09.12. unverändert); falls die App noch alte Bäume/Erze zeigt, liegt es an Paketen oder dem Build, nicht an dieser Datei.
8. Weitere Lücken: `LUECKENLISTE.md` (u. a. Spezial-Effekte `claude/kampf-effekte`, Splitterstein-Menü, 5 fehlende Objektarten, Server-Kollision für Stationen bei Systeme).

## Wo liegt was
- Skripte: `skripte/` (`main.gd` Spielschleife, `welt.gd` Chunks, `orte.gd` Bank/Türen/Interaktionen, `skilling.gd`, `darsteller.gd`, `gelaende.gd`), Netz `autoload/Netz.gd` + `netz/` (npcs, handwerk, bank, salon als JSON), HUD `hud/` (eigene Rolle), Start `start.gd`, Nachladen `autoload/Inhalte.gd`.
- Datenbau (alles aus `godot/`): `bauen_*.py`, `haus/` (`bauten_klar.py`, `kleinteile_klar.py`, `props_klar.py`, `sperren.py`, `huelle_lesen.py`), `export/` (Skilling-, Bank-Dumps), `ci/` (Paketbau, Prüfungen, `stationen_neu.sh`, `daten_bauen.sh` als Gesamtablauf).
- Prüfungen: `pruefe_modelle.gd` (jede Gegner-/NPC-Art braucht ein Modell), `ci/skripte_laden.gd` (alle Skripte ladbar), Start `godot --path godot -- offline n=0` und `offline`, `ci/salon_nia_test.tscn`. Testargumente (`dkarte`, `dziele`, `dfisch`, `darsteller dheld`, `held=<x>,<z> dist= pitch= yaw=`) stehen in `LIESMICH.md`.

## Fallen, in die ich gelaufen bin
- **Godot-Import nie abbrechen** (kein `timeout`, kein `pkill` während des Imports): das erzeugt kaputte `.import`-Dateien und „fehlende“ Modelle. Lange Läufe im Hintergrund starten und warten. Nach jedem Ändern oder Neuanlegen von Modellordnern (z. B. `modelle/stil/obj` wird vom Datenbau gelöscht und neu geschrieben) **erneut importieren**, sonst fehlen die Modelle im Bild.
- Datenbau mit lokalem gltf-transform: `export GLTF_TRANSFORM=/tmp/gt/node_modules/.bin/gltf-transform` (sonst startet jeder Aufruf `npx`, `bauen_daten.py` dauert dann eine Stunde).
- Die Cloud hat keine GPU: Bilder per `--write-movie` + `ffmpeg`, langsam; der HUD-Test `salonrede_test` bricht dort mit einem Speicherfehler ab (auch auf unverändertem feature).
- Die Skripte zum Bildermachen (`shot.sh`) liegen im Scratchpad der Sitzung und gehen verloren; Aufruf: `godot --path godot --write-movie x.avi --fixed-fps 30 --quit-after 90 -- offline n=0 dist=14 pitch=35 held=<x>,<z>` und dann `ffmpeg -sseof -0.2 -i x.avi -frames:v 1 x.png`.
- GDScript: Parameter-Lambdas nach mehrzeiligem Lambda mit `, false)` sind ungültig; `ResourceLoader.load` liefert bei Parse-Fehler ein Script (darum prüft `ci/skripte_laden.gd` mit `can_instantiate()`); `--check-only` kennt Autoloads nicht (Fehlalarme).
- Nach jedem Hand-Merge von `Netz.gd`/`main.gd` die Startprüfung laufen lassen und nach `SCRIPT ERROR|Parse Error|Compile Error` suchen.
- Das Web legt Objekte/Häuser zur **Laufzeit** über die gebackenen Weltdaten (`huellen.json`); Godot muss das im Datenbau nachbilden. Neue Welt-Features der Welt-Rolle daher immer gegen `client/src/welt3d/*.ts` prüfen, nicht nur gegen `echtzeit/welt3d/index.json`.
