# Übergabe Rolle „Figuren & 3D“ (Stand 7.12.)

Zweig: `claude/tender-heisenberg-bruby2`. Zuständig: `fabrik/`, `img/figuren-*`, `img/objekte3d/`. Fremde Bereiche nur per Issue.
Sitzungen: Integration `session_01TxcDgE19T8YxoXVtM1YLbF`, Leitstelle `session_01TxcDgDBfCJUBmFcgn7wFuD`, Welt `session_01TxcDgCGDXB5iarBWHVLHjr`.

## 1. Werkzeuge und Befehle
**Blender-Python:** pip-`bpy` (Blender 5.x). In der alten Sitzung lag es im Scratchpad (`…/scratchpad/bl/bin/python`) – in der neuen Sitzung neu anlegen: `python3 -m venv bl && bl/bin/pip install bpy pillow scipy`. Schreibweise unten: `$BL`.
**Meshopt:** `npx -y @gltf-transform/cli@4 meshopt <ein> <aus>` (komprimieren, Pflicht für CI `glb-pruefen`); `… copy <ein> <aus>` entpackt (Blender liest kein Meshopt). Alles auf einmal: `cd realtime && node werkzeug/modelle_komprimieren.mjs`. Nicht parallel mit `copy` auf dieselbe Ordnerstelle (Datei ging einmal verloren). CI `modelle-mobil`: jede `.mobil.glb` braucht die volle `.glb`.
- **fabrik-Pipeline (Bild → 2D-Blätter):** siehe `fabrik/README.md` (referenz → anmalen → rig → rendern → packen → pruefung; `spiel_export.py`). Für die jetzigen 3D-Figuren kaum noch gebraucht.
- **Helden-Baukasten v4:** Quellen `fabrik/assets/helden.v4/` (Mann/Frau, `UEBERGABE.md`, `inhalt.json`). Alle Spieldateien in einem Lauf: `BL=$BL fabrik/v4_spiel.sh <arbeitsordner> [img/figuren-echt3d]` → `held4mann/frau.glb/.json/.teile/`, Hauttexturen, `.mobil.glb`; danach Meshopt. Weitere: `v4_bauen.py`, `v4_bewegungen.py`, `v4_waffen*.py`, `v4_stufe(n).*`, `v4_bogen_stufen.py`.
- **Handy-Fassungen (.mobil.glb):** `$BL fabrik/mobil_figuren.py -- <quelle.glb>… [ziel=3500] [textur=512] [--zaehlen]` (Budget je Ebene). Bögen/Armbrüste mit Formschlüssel `Draw`: `$BL fabrik/bogen_mobil.py -- <zielordner> <quelle.glb>… [budget=600]` (Quelle entpackt!). Haare/Bärte/Hände im Körper: `$BL fabrik/haar_flach.py -- <quelle> <ziel> [haar=350] [bart=200] [textur=128] [haende=300 nur_haende]`. Angewendet: Bögen (40 Dateien), Haar 350/Bart 200/Hände 300 → held4mann.mobil ≈5200 Dreiecke/1,14 MB, held4frau ≈4300/1,24 MB. `fabrik/ruestung_flach.py` (Modus `textur`) bleibt Entwurf, **nicht angewendet** (Nutzen zu klein).
- **Bosse einbauen:** `fabrik/boss_einbauen.py` (v002 aus Nutzer-Zip) und von Hand: `img/figuren-echt3d/<name>3d.glb` + `.mobil.glb` (gleiche Datei) + `.json` ersetzen, Quelle in `fabrik/assets/gegner.<x>/v003/` ablegen, Meshopt, committen, Integration melden. Ergänzte Bewegungen: `fabrik/boss_bewegung_v3.py`, `boss_bewegung_neu.py`, `boss_sturmschwinge_neu.py`, `boss_grumhold_ruf.py`. JSON: `teile`, `aktionen` {bilder, rate 24, schleife, `mehr`}, `punkte`, `varianten`, `hoehe` (m; Spiel skaliert mit (mass||hoehe)/1,8).
- **Bandit-Baukasten:** `img/figuren-echt3d/bandit_baukasten3d.*` (1729 Dreiecke, Varianten schwertkaempfer/messerstecher/bogenschuetze/armbrustschuetze), Quelle `fabrik/assets/bandit3d/v003/`. Verdrahtung = Issue #240 (Systeme/Integration, Teilsichtbarkeit je Variante).
- **Hände der Meshy-Modelle:** `node fabrik/haende_umhaengen.mjs umhaengen <ein.glb> <aus.glb>` (Fingerpunkte an Handknochen hängen; braucht `@gltf-transform/core@4`, `extensions@4`, `meshoptimizer` per `npm i` im Arbeitsordner). Auch Prüfmodus (siehe Kopf der Datei).
- **schau/-Szenen:** `schau/LIESMICH.md`; Start `npx serve .` im Repo-Wurzelordner, `http://localhost:3000/schau/<name>?auto=1&format=quer|hoch`, Ende `window.SZENE_FERTIG`. Szenen: fern, holz, schmiede, grumhold, rabe, reise, angeln, welt, fuchs_*, aufbruch, hinterhalt, riss, markt, montur, pet, kreuzwald(_film) (`schau/szenen.json`).
- **Animationslisten:** je Modell `<name>.json` `aktionen`; Helden-Bewegungen in `fabrik/v4_bewegungen.py`/`werk_bewegungen.py`/`angel_bewegungen.py`/`brau_bewegungen.py`.
- **Deko-Modelle:** `$BL fabrik/baum_deko.py -- <zielordner> [vorschau.png]` erzeugt `baum-deko-{laub,tanne,birke,tot,moor,akazie}` und `busch-deko-{rund,hoch,heide}`; 128-px-Palette, Blattwerk im Texturviertel links oben, ≤120 Dreiecke (Akazie 90, 5,6 m). Danach Meshopt, nach `img/objekte3d/deko/`.

## 2. Offene Aufgaben (Stand)
- **#242 Deko-Bäume:** Akazie fertig (c9f85c1436), Integration übernimmt am 15.12. `wald_baum1–5` = `baum-deko-laub.glb` + Farbton + Skalierung ~1,3 (kein neues Modell); Welt stellt Bibliothek um. Nichts mehr von mir offen, außer der Nutzer will ein eigenes `baum-deko-wald`.
- **Steingolembogen:** `waffe.steingolembogen.mobil.glb` (654 Dreiecke) liegt auf meinem Zweig, Integration hat sie ausgelassen, weil die volle `.glb` fehlt. Liefern, sobald der Bogen geplant ist (voll + mobil zusammen).
- **Steinbohrer (Bergbau-Boss):** Einbau wartet, bis Integration den Eintrag in `bosse.ts` nennt (Erzteile erz.1–6).
- **Hände/Finger-Gewichte übriger Meshy-Modelle (Task #28):** Liste ging am 4.12. an Leitstelle; Werkzeug `haende_umhaengen.mjs` vorhanden; Rest noch nicht durchgearbeitet.
- **Neue Boss-Zips** vom Nutzer: eingebaut sind Grumhold, Frostwitwe, Oberster Rabenpriester, Sturmschwinge, Grauer Hauptmann, Sandmutter, Rotmantel (`banditenboss3d`), Tjark, Federmutter, Wrackkapitän, Moorleiche, Deserteur, Wüstenkämpfer, Bandit-Baukasten. Weitere abwarten.
- Schwächen: Wrackkapitän `geisterflut` fehlt in der neuen Version; Rabenpriester `trinken` schwach (auf Wunsch nachbauen). Waldgott (Baumboss) noch nicht gebaut.
- Weitere Aufträge: NPCs aus dem Baukasten ersetzen (#21, `fabrik/npc_baukasten.py`, UV-Naht-Problem beim vereinfachten Baukasten); Nischenwaffen 40–65 (#23, ab 8.12., bis 5.1.: 7 Waffen als Teile + Spezialbewegungen); Etappe 2 ist abgeschlossen.
- Alte Banditen-/Deserteur-Dateien (`bandit3d*`, `deserteur_schwert3d`, `deserteur_armbrust3d`) **nicht löschen** ohne Zustimmung des Nutzers (live in Gebrauch).
- Prüfung am Handy durch Integration/Nutzer: Bogen-Spannen und Haartönung der neuen Handy-Fassungen.

## 3. Zeitpläne / Erinnerungen
Keine eigenen laufenden Zeitpläne dieser Sitzung. Integration hat sich eine Erinnerung zum 15.12. gestellt (Deko-Bäume aus #242 in `ausgabe/naechste`). Etappe-1-Live-Gang: 14.12.

## 4. Stolperfallen
- Blender liest kein Meshopt → vorher `copy`. Formschlüssel + Decimate-Modifier geht nicht (daher `bogen_mobil.py`).
- Meine Zählung „Held mobil“ muss die unsichtbaren Haare/Bärte weglassen (nur je eins sichtbar), sonst ~2× zu hoch.
- Waffenteile als eigene `waffe.*`/`schild.*`-Netze mit `platz` (hand_r, hand_l, arm_l); Sturmschwinge fliegt über Knochen `boden`, y≈1,73.
- Palette-pro-Dreieck für Rüstung wirkte fleckig → verworfen. sRGB/linear beim Pixel-Umrechnen beachten.
- Sicherheitsprüfung blockt `rm` mit Platzhaltern → frische Ausgabeordner nehmen.
- Gebaute Dateien (`echtzeit/…`, `weltzonen.ts`, `dist/`) nicht committen. Nie Schlüssel in Dateien.
- Stop-Hook meldet nicht eingecheckte Dateien → Skripte jeweils committen.

## 5. Zweig und Commits
`claude/tender-heisenberg-bruby2`. Wichtig: c9f85c1436 Akazie; 044dcb1c79 Hände 300; 440168a71d Haare/Bärte; f0f0c4d80a Bögen mobil; 2e189f07ac Bandit-Baukasten; fe2b0df2da Moorleiche/Deserteur/Wüstenkämpfer; bogen_mobil 04082d0873; haar_flach 4317d69603.
Kontext: Anweisungen stehen in `CLAUDE.md`, Konzept `doku/konzepte/ki-3d-asset-pipeline.md`, Arbeitsweise `doku/ARBEITSWEISE.md`.
