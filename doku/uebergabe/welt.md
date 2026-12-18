# Übergabe Worldbuilding (Rolle `rolle:welt`)

> **Hinweis (Leitstelle, 18.12.2026):** `ausgabe/naechste` und der Ausgaben-Ablauf sind abgeschafft. Einziger Zielzweig ist `feature/realtime-engine` (PR, nur die Integration mergt). Gespielt wird in der Godot-App (`godot/`), der Web-Client ist eingefroren. Abschnitte, die `ausgabe/naechste` nennen, sind Verlauf. Aktuell gilt `doku/STAND.md` und `CLAUDE.md`.

Stand: 08.12.2026. Verfasst von der bisherigen Welt-Sitzung (Zweig `claude/mythara-world-pipeline-z4ynx5`).
Alle Pfade relativ zum Repo; Skripte werden **im Ordner `realtime/`** aufgerufen.

## 1. Grundprinzip
Die Welt ist **Daten + Skripte**. Jede Region liegt als Quelle in `realtime/welt/regionen/<region>/`; die Skripte unter
`realtime/werkzeug/welt/` erzeugen daraus (wiederholbar!) Orte, Objekte, Wege, Gegnerplätze. Fast jedes Skript entfernt zuerst seine
eigenen Objekte (feste ID-Mengen) und baut sie neu – darum darf man die Kette beliebig oft laufen lassen. **Nie Objekte
von Hand in `objekte.json` löschen/ändern, die ein Skript besitzt** – sie kommen beim nächsten Lauf zurück.

## 2. Die Kette (Reihenfolge ist wichtig)
Vollständige Kette: `kette.sh` (lag im Scratchpad der Sitzung; die Befehle stehen hier). Im Ordner `realtime/`, `set -e`:

```
python3 werkzeug/welt/verdichten.py --entfernen | tail -1
python3 werkzeug/welt/kleinorte_bauen.py --entfernen
python3 werkzeug/welt/wegumleitung.py --entfernen
python3 werkzeug/welt/sperren.py
for s in beleben hochlande wegenetz grenzland fahleweiten fahleweiten_fuellen glutsande kueste kielmund ockerlande sueden zunfthaeuser; do node werkzeug/welt/$s.mjs; done
python3 werkzeug/welt/festland.py
node werkzeug/welt/ostufer.mjs
node werkzeug/welt/baumdichte.mjs --zuruecksetzen
for s in orte sammelstellen lichtungen naehte baumdichte; do node werkzeug/welt/$s.mjs; done
python3 werkzeug/welt/kleinorte_bauen.py
python3 werkzeug/welt/warnschilder.py
python3 werkzeug/welt/bankkisten.py
python3 werkzeug/welt/marktstaende.py
python3 werkzeug/welt/etappe1.py
python3 werkzeug/welt/waelle_bib.py                 # Bibliothek: Wall-Bauteile (PR #333, 3,3 m) – vor waelle.py
python3 werkzeug/welt/inselbruecke.py                # Inselbrücke (Kulisse, Lore-Haken) in fl_231_211
python3 werkzeug/welt/waelle.py                     # Wälle (09.12.): welt/waelle.json → wl_-Objekte; vorher am Anfang der Kette: waelle.py --entfernen
python3 werkzeug/welt/ankerholm.py --live
python3 werkzeug/welt/lichtergrotte.py ; python3 werkzeug/welt/skillingbosse.py     # Etappe 2, OHNE --eingang = Zugänge aus
python3 werkzeug/welt/verdichten.py
python3 werkzeug/welt/wegumleitung.py
for s in bauen bedienstellen; do node werkzeug/welt/$s.mjs; done
node werkzeug/welt/questkampforte.mjs
python3 werkzeug/welt/gegnerplaetze.py             # seit 09.12. ohne Wirkung auf die Kampfwelt (welt/lager.json ersetzt #130 und #143)
python3 werkzeug/welt/streifgebiete.py
python3 werkzeug/weltzonen.py                       # erzeugt shared/weltzonen.ts (Kampfraster)
python3 werkzeug/welt/weltkarte.py --px 32          # Weltkarte
node --max-old-space-size=6000 werkzeug/welt/drei.mjs   # 3D-Chunks echtzeit/welt3d
npx tsc --noEmit -p . ; node build.mjs              # Typen + Spiel bauen
python3 werkzeug/welt/kraeuter.py                   # danach (Kräuterstandorte)
```
Varianten: `kette-hotfix.sh` (nur Hotfix-Umfang), `kette-e1.sh` (Etappe 1: ohne `lichtergrotte.py`). Danach Tests (Abschnitt 5).

**Einzelschritte, die man oft braucht**
| Ziel | Befehl |
|---|---|
| Region für das Spiel bauen (ausrichten, Formprüfung, Gehraster, Chunk-Dateien, Minikarte) | `node werkzeug/welt/bauen.mjs [region …]` (`--mit-boden` backt zusätzlich Bodenbilder, nur für 2D-Ersatzwelt) |
| Boden einer Region backen | `python3 werkzeug/welt/boden.py <region> [--nur cx_cy] [--vorschau]` → `echtzeit/welt/<cx>_<cy>.webp` |
| Minikarte | `python3 werkzeug/welt/karte.py` (schreibt `echtzeit/welt/karte-<region>.webp`; bauen.mjs ruft es mit auf) |
| Weltkarte | `python3 werkzeug/welt/weltkarte.py --px 32` |
| 3D-Chunks | `node --max-old-space-size=6000 werkzeug/welt/drei.mjs` → `echtzeit/welt3d/index.json`, `<cx>_<cy>.json` |
| Kampfraster | `python3 werkzeug/weltzonen.py` → `realtime/shared/weltzonen.ts` (**erzeugt, nicht committen** außer Integration) |
| Bibliothek prüfen / Katalog | `python3 werkzeug/welt/katalog.py` (Maße gegen Asset-Standard `doku/world-pipeline/03-asset-standard.md`) |
| Bodentexturen ableiten | `python3 werkzeug/welt/texturen.py` |

## 3. Etappen, Schalter, Etappe-Skripte
- **Etappe 1** (live 14.12.): `etappe1.py` – Orte/Objekte/Splittersteine/Jagdtafeln, gekoppelt an `ETAPPE1_AN`. Objekte mit `ausbau: "etappe1"`
  (Pseudo-Stadt in `shared/stadtstufen.ts`, Schalter `etappe1_an`) erscheinen erst mit dem Schalter. Questsplitter: Stufen `splitterstein_<id>`.
  Interaktionen mit `objekt`-Feld erben die Stufe des Objekts (`bau.ts`), sofern sie keine eigene `ausbau` setzen.
  `markeDa` funktioniert nur für Stufen, die in `STAEDTE` (`shared/stadtstufen.ts`) registriert sind.
  Branch `claude/etappe1-welt` (c87b4fa0) – Integration baut `echtzeit/` selbst.
- **Etappe 2** (vorerst nicht weiterbauen, Zugänge AUS): 
  - `lichtergrotte.py` – Region `lichtergrotte` (64×32 bei 12320|9600, Untergrund, Biom `hoehle`). Mit `--eingang`: Zugang an (6375|6726), Grottenmund, Lichttruhe, Bankkiste, Liam-Platz; verdrängter Bewuchs wird in `welt/lichtergrotte_bewuchs.json` gesichert und ohne Flag zurückgesetzt. Schreibt `welt/lichtergrotte.json`.
  - `skillingbosse.py` – Arenen `kernbaum_hain` (Chunk 387|300, draußen, Zugang Erlengrund 6415.5|7016.6) und `bohrwurm_kaverne` (388|300, Untergrund, Zugang Steinhag-Zunftstollen 11848.5|9618.2). Platzhalter-Boss `holz_kernbaum_01`. Nur mit `--eingang` werden die Zugänge gesetzt. Schreibt `welt/skillingbosse.json` für Systeme (Instanz-Rechtecke `feld`).
  - `--entfernen` löscht Region(en) und Zugänge restlos.
  - Test-Zweig mit eingeschalteten Zugängen auf Wunsch von Systeme (~14.12.): Kette mit `--eingang` bei beiden Skripten laufen lassen.
- **#242** (Figuren, Deko-Bäume): in `claude/hotfix-242` (06e42be5), Integration setzt am 15.12. live. Bibliothek: `realtime/welt/bibliothek/objekte.json`, Bäume mit `modell3d` (Deko-glb unter `img/objekte3d/deko/`, `massstab` bleibt 1 – der Client skaliert die Höhe selbst über `groesse[1]/48 × 0.85`).

## 4. Dateiformate und Ablage
- `realtime/welt/regionen/<region>/`: `region.json` (id, name, untertitel, `ursprung` in Chunks, `chunks` [b,h], `biom`, `stufe` ≤ 20, `ebene` draussen|untergrund, optional `entwurf`), `gelaende.txt` (ein Zeichen je Feld, 32 Felder je Chunk), `objekte.json` (Liste `{id, objekt, x, y, s?, ausbau?, ausbau_bis?}`, Region-Koordinaten in Feldern), `spiel.json` (`start`, `figuren`, `spawnzonen`, `ausgaenge`, `kollision{sperren,freigeben}`, `interaktionen`).
- Interaktion `art: eingang`: `daten{text, tat, knopf, ziel:[weltx,welty]}`, `abgleich: keiner`, `radius`.
- Weltkoordinaten = Chunk×32 + Feld. Ein Weltfeld = ein Rechenfeld = 48 Bildpunkte, 1 m.
- Bibliothek `welt/bibliothek/objekte.json`: `id, name, kategorie, bild, groesse[px], anker, massstab` (Weltgröße = px/48 × massstab), `kollision` (`kreis`/`rechteck`/`gebaeude` – gebaeude braucht `tueren`), `tiefe`, `modell3d{url, farbton, saett, hell, wind, fest}`. `bauen.mjs` normalisiert diese Datei (z. B. rastet den Menhir auf .5).
- `realtime/welt/*.json` (Ortlisten je Gebiet: `*_orte.json`, `orte.json`, `sperren.json`, `gegnerplaetze.json`, `streifgebiete.json`, `sammelstellen.json`, `bankkisten.json`, `marktstaende.json`, `skillingbosse.json`, `lichtergrotte.json` …) sind **Ein-/Ausgaben der Skripte** – Skript-Kopfkommentare erklären jeweils das Format.
- Instanzen (Systeme): `InstanzDef` in `shared/bosse.ts`, Rechteck `feld` in Weltfeldern.
- Docs: `doku/world-pipeline/01–13`, `QUELLEN.md`.

## 5. Tests
Im Ordner `realtime/`:
- Welt-Tests (auch von der Pipeline geprüft): `node test/welt-daten.test.mjs`, `welt-raster`, `welt-grenzen`, `welt-bau`, `kreuzwald`; Wege: `welt-wegsicher`, `welt-waldmark` u. a.
- Alles: `GLEICHZEITIG=6 node test/parallel.mjs`.
- **Bekannte, nicht-Welt Fehlschläge**: `modelle-mobil` (Figuren: held.mann.v003 und 7 NPCs, mobile Fassungen), `seo-kopf` (auch live rot), `weltglb-ui` (Schrein).
- `welt-wegsicher` schlägt fehl, wenn `shared/weltzonen.ts` veraltet ist → `python3 werkzeug/weltzonen.py` neu laufen lassen (kein Weltfehler).

## 6. Stolperfallen
1. **Erzeugte Dateien nicht committen** (`echtzeit/*.html|js`, `animationen-liste.json`, `download-*.json`, `shared/weltzonen.ts`). Vor jedem Commit: `git checkout -- echtzeit/*.html echtzeit/*.js echtzeit/animationen-liste.json echtzeit/download-liste.json echtzeit/download-stand.json realtime/shared/weltzonen.ts` – Welt committet `echtzeit/welt` und `echtzeit/welt3d`. Danach ggf. `weltzonen.py` wieder laufen lassen.
2. `massstab` > 1 bei Deko-Bäumen sprengt `welt-waldmark` (Bildkronen decken Bank/Scheune). Immer 1.
3. `kollision: gebaeude` verlangt `tueren`; Objekte ohne Tür (z. B. Felsbogen) `kollision: null`.
4. `region.stufe` max 20.
5. Alte Objekt-IDs eines Skripts, die man umbenennt, bleiben stehen → in die ID-Menge des Skripts (z. B. `IDS_RM`) aufnehmen, sonst liegen Reste im Weltstand (Beispiel: `lichtergrotte_fels_2/3`).
6. Skript-Objekte in Zugängen/Wegen: Assert-Fehler „kein Boden bei …“ heißt, das Objekt steht auf Fels – Punkt verschieben, nicht Gelände ändern.
7. Wald-/Weg-Konflikte: `wegfrei.py`/`wegsicher.py` prüfen, dass Wege frei bleiben; Verdichten (`verdichten.py`) setzt Bäume neu und braucht `--entfernen` davor.
8. Merge mit stark geänderten Weltdaten: Konflikte nicht von Hand lösen, sondern Quellen übernehmen und die Kette neu laufen lassen.
9. Pushen: Zweig `claude/hotfix-wald` und `claude/etappe1-welt` waren von Integration freigegeben; keine Änderung an `main`, keine Migrationen.
10. GitHub nur per `gh api` REST (GraphQL ist gesperrt).

## 7. Offene Punkte
- **Lichtergrotte / Arenen**: gebaut, Zugänge aus (Etappe 2, Leitstelle 7.12. „vorerst nicht weiterbauen“). Boss-Modelle vom Nutzer fehlen (Platzhalter). Kommen sie nicht bis ~15.12., rücken die Bosse in Etappe 3.
- **#242** live am 15.12. (Integration).
- **Etappe-1-Kacheln / Schalter-Kopplung**: `etappe1.py` auf `claude/etappe1-welt` ist die Referenz; mein Branch trägt dieselbe Änderung (55342d41). Nächste Kette auf dem neuen Zielzweig neu bauen.
- **Test-Zweig Etappe 2 mit Zugängen** auf Wunsch von Systeme (~14.12.).
- **Idee, wartet auf Entscheidung des Nutzers**: Hofmauer-Baukasten und Welt-Baukasten (Zip, Fertighäuser, Palisaden, Zäune, Wachturm; 3452 Dreiecke Beispielszene). Begehbare Häuser gehen besser über den vorhandenen Gebäude-Baukasten (`gebaeude.py`, `bauplaene.json`, Dach ausblenden in `client/src/welt3d/bauten.ts`) als über die neuen einseitigen Wände. Erst nach Etappe 1.
- Mein Zweig hat `origin/ausgabe/naechste` nie gemerged – er ist veraltet; nicht als Basis nehmen. Neuer Stand: `feature/realtime-engine`.
