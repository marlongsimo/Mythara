# Übergabe Welt – 15.12.2026

Neuer Chat „Welt & Werkstatt“. Ältere Fassung: `doku/uebergabe/welt.md`. Leitfaden für Orte und Wege: `doku/world-pipeline/`.

## 1. Bereich und wichtige Dateien
**Weltdaten**
- `realtime/welt/` mit `regionen/*/{gelaende.txt,objekte.json,spiel.json}`, `bibliothek/{objekte,bauplaene,stile}.json`, `waelle.json`, `ortsnamen.json`, `gegnerplaetze.json`, `lager.json`, `bedienstellen.json`.

**Werkzeuge** in `realtime/werkzeug/welt/`:
- `bauen.mjs <regionen>`: Chunks bauen.
- `drei.mjs`: baut `echtzeit/welt3d/`. Arten kommen nur hinein, wenn sie gesetzt sind.
- `ordnen.py` und `ordnen_plaene.py`: Orte strukturiert ordnen.
- `hoefe_ordnen.py`, `hoefe_wirtschaft.py`: Gehöfte mit Feld (Hanf/Flachs) oder Kuhgehege.
- `wege_buendeln.py`: Wege konsolidieren.
- `waelle.py`: Mauerringe.
- `stile_erzeugen.py`: Stil je Region.

**Stil-Hüllen (Design-Overhaul)**
- `img/objekte3d/stil/huellen.json` mit Plänen je Stil (`id@stil`), Gebieten und Objektersatz.
- Dazu `stil/*.glb` und `stil/obj/*.glb`.
- Client: `realtime/client/src/welt3d/stilhaus.ts`.
- Quelle: `realtime/werkzeug/welt/stil_huellen/` (huelle.html, objekt_ersatz.json).
- Gebaut in einer Browser-Vorschau, die nur im Container lag. Neu bauen geht nur mit Julians Paketen.

**Baukästen (eigenes Werk Julians)**
- Hafen: `img/objekte3d/hafen/`.
- Mauern und Zäune: `img/objekte3d/mauern/` (48 Teile).
- Brücken und Wasser: `img/objekte3d/bruecken/` (104 Teile).
- Generator: `realtime/werkzeug/welt/baukaesten/einlesen.mjs`.
- Boden: `realtime/werkzeug/welt/bodenbaukasten/`.
- Bibliotheksfelder: `gruppe`, `raster.laenge` (Achse x, Ursprung Mitte), `lauf` für begehbare Decks.

**Skilling-Modelle**: `img/objekte3d/skilling/{holzfaellerei,bergbau}`.

**Lagerplan**: `welt/lager.json` und `gegnerplaetze.json`.
- Kein Gegnerplatz in Ortschaften.
- Questlager sind fest.
- Ausnahmen stehen unter `ausnahmen`.

## 2. Was gilt (KANON / Julian)
**Orte und Wege**
- Orte sind strukturiert gebaut, nicht wahllos.
- Wenige Wege, lieber Kreuzungen, möglichst in Richtung N/O/S/W statt schräg.
- Jedes Gehöft hat entweder ein Feld (Hanf oder Flachs) oder ein Kuhgehege.
- Holzfäller- und Bergbaustellen liegen außerhalb der Mauern.
- Werkbank und Schneidertisch stehen immer in einem Haus, nie beide im selben.
- Waldmark hat ein Osttor mit Weg nach Osthof. Die Region heißt „Waldlande“.

**Stil**
- Ein Stil je Region, Häuser darin einheitlich (Wand und Dach).
- Grenzland hat Ziegeldach, die Küste weiße Häuser.

**Herkunft der Modelle**
- Castle-Grounds-Dateien kommen nie wieder ins Repo, auch nicht auf Arbeitszweige.
- Gebaut wird mit Julians eigener Pipeline und Quaternius Nature/Props (CC0).

**Vom Tisch**
- Grenzberg und Blumeninsel werden nicht gebaut.

**Baukästen**
- Mauer- und Zaunfelder sperren genau ihre Strecke.
- Tore sperren nicht.
- Brückendecks, Trittsteine und Floß sind begehbar. Das Mittelstück mit Loch ist es bewusst nicht.

## 3. Offen
**Fragen an Julian**
- Sollen die bestehenden Palisadenringe (`waelle.py` lässt bei Palisaden nur Lücken) mit den neuen Toren `palisade_tor_4m/6m/8m` geschlossen werden? Er hat noch nicht geantwortet.
- Wo sollen die Häfen für die Schiffslinien hin? Das hat er noch nicht entschieden.

**Andere Rollen**
- Werkstatt: Palette nach `gruppe` und „Anhängen“ sind in Arbeit.
- Godot-Lead: Die 152 neuen Arten fehlen noch im Godot-Datenbau. Die Godot-App nutzt außerdem eine alte Kopie `godot/daten/welt3d` und hat deshalb alte Skilling-Modelle.

**Offene Issues `rolle:welt`**
- #344: Abkürzungen sind noch nicht gesetzt.
- #187 Brücken.
- #185 Sperren/Häfen.
- #181 Drachenarm.
- #172 Ockerlande.
- #171 Fahle Weiten.
- #169.
- #155 Glutsande.
- #152 Graufurt.
- #13 gemalter Boden.
- Bei einigen ist ein Teil schon erledigt. Vor der Arbeit den Stand prüfen.

**Weitere offene Punkte**
- Alte `hand_werkbank_01` und `wz_bindestein` sind normale Objekte und in der Werkstatt löschbar. Die Werkbänke in Graufurt und Weidenhain sind aber aktive Bedienstellen.
- Die Bilder der Baukasten-Teile in der 2D-Vorschau sind noch Platzhalter.

## 4. Stolperfallen
- **Minikarte:** Gelbe oder goldene Modelle oder Symbole in Questnähe färben Pixel wie ein Quest-„!“. Das hat quest01-ui schon rot gemacht (Heuballen, Kochstelle). Neue Modelle nicht kräftig gelb machen.
- **Erzeugte Dateien:** `echtzeit/welt/` und `echtzeit/welt3d/` committet Welt selbst, die Pipeline baut sie nicht. `echtzeit/*.js|html`, `shared/weltzonen.ts` und `sim.gebaut.mjs` nie committen. Nach dem lokalen Bauen `git checkout -- echtzeit/*.* realtime/shared/weltzonen.ts` ausführen.
- **Tests lokal:**
  - Vorbereiten: `ln -sfn <node_modules> realtime/node_modules; python3 werkzeug/weltzonen.py; node build.mjs; node test/parallel.mjs <tests>`.
  - Weltnahe Tests: welt-daten, welt-bau, welt-stile, welt-baukaesten, welt-sammelstellen, welt-wegfrei, welt-wegsicher, welt-sperren, welt-gegnerdichte, waldland-welt, quest01-ui.
- **CI:** Läufe, die die Integration abbricht, nicht selbst neu starten. Nach einem Merge auf `feature` baut welt-live/Hetzner automatisch.
- **Speicher:** `drei.mjs` braucht `--max-old-space-size=6000`.
- **Fremde Pakete:** Nur in eigene Ordner entpacken und mit `python3 -I` lesen. Rohpakete nie ins Repo.

## 5. Offene Zweige
- Alle Welt-PRs sind gemergt (#396, #433, #454, #474, #475, #499).
- Die Zweige `claude/welt-*` und `claude/mythara-world-pipeline-z4ynx5` sind erledigt. Sie zeigen nur Squash-Reste und können bleiben oder weg, wenn Julian das will.
- Kein offener PR.
