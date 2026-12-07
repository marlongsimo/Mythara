# Übergabe Rolle **Systeme** (Stand 07.12.2026)

Alte Sitzung: `session_01TxcDgE5j3LqSdTzrgFQR7Y`, Zweig `claude/systeme`. Regeln stehen in `CLAUDE.md` und `doku/ARBEITSWEISE.md`, Entscheidungen des Nutzers in `doku/KANON.md`.
Aufträge kommen als Nachrichten anderer Sitzungen (Leitstelle `session_01TxcDgDBfCJUBmFcgn7wFuD`, Integration `session_01TxcDgE19T8YxoXVtM1YLbF` u. a.) oder als Issues mit dem Label `rolle:systeme`. Bis Mo 7.12. galt der Wunsch des Nutzers: sparsam arbeiten, kurze Meldungen.

---

## 1. Architektur und Werkzeuge

Alle Pfade gelten ab `realtime/`. Gebaut wird mit `node build.mjs`; das erzeugt `echtzeit/` (Client) und `server/dist/server.js`. **Vor jedem Test bauen**, sonst läuft der Test gegen alten Code.
Typprüfung: `npx tsc --noEmit -p .`

| Bereich | Dateien | Kurz |
|---|---|---|
| Spielserver | `server/src/index.ts` (Verbindungen, Konto `nutzerAus`), `welt.ts` (Weltnachrichten: Wegstein, Splitterstein, Jagd, Schmuck, Fallen …), `inventar.ts` (Inventar, Bank, Pets, Merker), `sammeln.ts` (Berufe, Moment nur nach Erfolg), `sammelbuch.ts`, `gruender.ts`, `jagd.ts`, `statistik.ts` | Node, WebSocket, Supabase über REST (service_role) |
| Simulation / Kampf | `shared/sim.ts` (Ticks, Aggro, Ansagen, Ereignisse `hieb`/`ansage`/`aushol` …), `shared/config.ts` (MONSTER, `aggroBisStufe`), `shared/bosse.ts` | Server und Client nutzen denselben Code |
| Questmotor | `shared/questbau.ts`, `shared/questmotor.ts` (Struktur, Systeme) – Questinhalte `shared/quest*.ts` gehören Quests | |
| Etappe 1 | `shared/etappe1.ts` (`ETAPPE1_AN`), `lagerschein.ts`, `splitternetz.ts`, `schmuck.ts`, `jagd.ts`, `pets.ts` (GRUENDER), `wegstein.ts` (`REISE_OHNE_PAUSE = ETAPPE1_AN`) | Server-Umgebung schaltet einzeln: `LAGERSCHEIN`, `SPLITTERNETZ`, `SCHMUCK`, `JAGD`, `GRUENDER`, `REISE_OHNE_PAUSE` = an/aus |
| Service Worker / Erst-Download | `client/src/sw.ts`, `client/src/download.ts`, Liste: `werkzeug/download-liste.mjs` (schreibt `echtzeit/download-liste.json` und `download-stand.json`) | Pakete (`echtzeit/pakete/*.rpk`, Plan B: ganze Pakete im Cache `rift-pakete`), `paketBasis` und `datenBasis` = R2, an Pages höchstens 6 Abrufe zugleich (`seiteFetch`, Pause bei 429/503) |
| R2 / Datenquelle | `client/src/daten.ts` (`DATEN_MUSTER`, `datenUrl`, `datenFetch`, `datenZurueck`, `datenOrdner`, `datenPruefen`) | Basis aus dem esbuild-define `__DATEN_BASIS__` (Bau: `DATEN_BASIS`) oder `?daten=pages\|https…`. Für den Service Worker gilt `DATEN_MUSTER_SW` in download-liste.mjs (zusätzlich img/ und Weltdaten). R2 = `https://daten.mythara-dungeon.de/`, Probe `daten-probe.json` |
| 3D-Figuren | `client/src/welt3d/held3d.ts` (Held3D: Helden v4 und Gegner, `GEGNER3D`, `gegnerModellHoehe`, `modellJsonLesen` → Höhe, Treffpunkte, Varianten), `held4.ts` (Verzeichnis v4), `amulett.ts` (#234), `gltf.ts` (Lader + URL-Modifier für R2) | |
| 3D-Welt | `client/src/welt3d/motor.ts` (Chunks, `dinge()`, Detailstufe `lodAb`), `spielwelt.ts`, `natur.ts`, `weltglb.ts` (#231 glb-Weltobjekte), `deko3d.ts` (Bewuchs instanziert, `DEKO_ORDNER` img/objekte3d/deko/, `dekoMass`) | |
| Migrationen | `../supabase/NNN_*.sql` + `_rueckbau.sql` + `tests/NNN_*_test.sql` | **Nie selbst einspielen**: Die Leitstelle spielt sie nach Freigabe des Nutzers ein. Eingespielte Migrationen nie ändern |

**Tests** (`test/*.test.mjs`, je Datei `node test/<name>.test.mjs` nach `node build.mjs`):
- Alle Server-Tests: `node test/parallel.mjs` im Hintergrund starten. Mit `timeout 590` lief nur ein Teil durch, das war früher ein falsches „alles grün“.
- Nacheinander: `bash test/server-tests.sh`.
- Wichtig für meine Bereiche:
  - Download: `download-sw`, `download-ratelimit`, `update-r2` (Messung: Update mit 6.700 Chunks, `N=` setzt die Zahl), `daten`, `download-willkommen-ui`.
  - 3D und Gegner: `deko3d`, `gegner-hoehe` (Höhe, Treffpunkt, Varianten), `held4`, `held4-teile`.
  - Etappe 1: `gruender`, `reise-pause`, `sammelbuch`, `splitterbinden-welt`.
  - Sonstiges: `aggro-osrs`, `gehraster`, `ladezeit`, `arbeit-ui`.
- Messung Handy-Profil: `ORT="x,y" BAEUME=1 DREIECKE=1 FOTO3D=pfad.png node test/messen-handy.mjs`. Der Testbrowser rendert per Software, die Werte taugen nur zum Vergleichen.
- Dreiecke in glb-Dateien zählen: `python3 werkzeug/glb-dreiecke.py <dateien>`.

Nach jedem Bau vor dem Commit von der Wurzel aus: `git checkout -- echtzeit && git clean -fdq echtzeit/`. Nie `git commit -am`.

---

## 2. Offene Aufgaben und Issues

- **Etappe 2 (live 30.12.), Mechanik für die Beute der Skilling-Bosse.** Ab Di 8.12. beginnen. Details stehen in KANON unter „Skilling-Bosse – Beute im Detail“.
  - **Set-Berufsvorteil:** je Teil +0,5 % XP (Holzfällerei bzw. Bergbau), volles Set +3 unsichtbare Berufslevel.
  - **Spezialenergie wie in OSRS:** +10 % alle 50 Ticks, Spezialangriff kostet 50 % und eine Ladung (auch bei Fehlschlag). Aufladen am Bindestein, braucht Splitterbinden etwa 60. Trefferwert +15 % relativ.
    - Der Knopf **markiert nur den nächsten regulären Angriffstakt** (Entscheidung des Nutzers).
  - **Waldgottstab:** Spezialtreffer macht 75 % Schaden und hält 4 s mit Ranken fest, auch Bosse.
  - **Steingolembogen:** Reichweite über dem Langbogen, einen Tick langsamer, mehr Schaden. Spezialtreffer senkt alle Verteidigungen 10 s um 15 %, ohne Stapeln, voller Schaden.
  - Werte kommen von Konzept. Hinter einen Schalter, mit Tests.
  - Animationen sind fertig: `spezial_stab` und `spezial_bogen` in held4mann/held4frau, 6 Effekte in `img/objekte3d/effekte/` (Figuren, Commit c4ec34ba8 auf `claude/tender-heisenberg-bruby2`). Zeiten, Ankerpunkte und Skalierung stehen in **Issue #236**.
- **#240 Gegner-Teile je Variante: erledigt.** Struktur in Commit 779793f3e9, liegt auf feature. Integration trägt die Einträge `deserteur_*` und `karawanenraeuber_*` ein. Ein Kommentar steht im Issue. Schließen, sobald Integration bestätigt.
- **Splitterstein-Meldung:** Für das Binden gibt es zwei Wege.
  - Mein eigener Weg ist zurückgenommen (a7086efaf0). Es gilt `steinAntippen` der Oberfläche (`client/src/splitternetz.ts` auf `claude/etappe1-inhalt`).
  - Hinweis an Integration ist raus: In `steinBinden` (welt.ts dort) fehlt `stelleMelden()` vor `senden`. Sonst prüft der Server den Abstand mit einer veralteten Stelle („zu weit weg“).
  - Prüfen, ob es nachgezogen ist.
- **Etappe 1 (live 14.12.):** Von Systeme ist alles fertig, hinter `ETAPPE1_AN=false`. Die Commits liegen auf `claude/etappe1-inhalt` (Integration): Gründer-Regel c8093367a8, Reisen ohne Pause 2df653cdf1, held4-Tests 4536002df8.
  - `SCHMUCK_HERSTELLBAR` bleibt aus. Schmuck gibt es nur als Drop.
- **Stufe B1b (nicht beauftragt, Extra):** 2D-Figurenbilder `img/figuren-fabrik` über R2 für die Seite ohne Service Worker. Bilder, die auf eine Zeichenfläche (Canvas) kommen, brauchen `crossOrigin` (held.ts bildLaden, figurleinwand.ts, modulfigur, figurstufe).
  - Musik nutzt Range-Anfragen, die gehen am Service Worker vorbei direkt an die Seite. Unkritisch.
- **weltglb-ui ist rot:** „Bildstock fehlt“ bei 6490,5|5882. Das liegt am Weltinhalt, nicht am Code. Gemeldet. Den Test anpassen (Integration) oder den Bildstock prüfen (Welt).
- **levelguides.json:** nachziehen, wenn Welts Schwachstellen-Änderungen live sind.

Offene Issues mit `rolle:systeme`, älter und ohne aktuellen Auftrag:
- #215 alte 2D-Teile entfernen
- #212 Filmmodus
- #186 Sperren Drachenarm/Frostkrone
- #179 Kielmund-Stadtstufe
- #172 Ockerlande
- #171 Fahle Weiten
- #156 und #155 (Block E/F)
- #141 Bewohner Haferstedt/Netzbucht/Sandquell

Vor der Arbeit daran die Leitstelle fragen.

---

## 3. Zeitpläne und Erinnerungen

Diese Sitzung hat **keine eigenen** geplanten Aufgaben angelegt. Bestehende geplante Aufgaben gehören der Leitstelle bzw. Integration:
- Fehlermeldungen alle 12 h
- Teaser je Etappe
- Aufräumen nach dem Cloudflare-Umzug am 09.12.
- #242 Akazien-Deko am 15.12.

---

## 4. Eigenheiten und Stolperfallen

- **Commit-IDs nie aus dem Kopf melden.** Erst die Ausgabe von `git log` abwarten. Dreimal ging eine falsche ID raus und musste berichtigt werden.
- **Integration pickt Commits einzeln.** Für Eilsachen den Commit direkt auf `origin/feature/realtime-engine` bauen. Das geht mit einem sparsamen Arbeitsbaum, sonst dauert das Auschecken wegen der vielen Bilddateien zu lange:
  - `git worktree add --no-checkout --detach <pfad> origin/feature/realtime-engine`
  - `git sparse-checkout set --no-cone /realtime/client /realtime/shared /realtime/test /realtime/werkzeug /realtime/package.json /realtime/tsconfig.json`
  - `git checkout`
  - Danach den Commit in `claude/systeme` mergen und die ID melden.
- **`git stash` nie in einen Hintergrundbefehl packen.** Einmal blieb der Stash danach hängen. Gebaute Dateien unter `echtzeit/` vorher zurücksetzen.
- **Ports in Tests:** 87xx sind vergeben (`grep -ho "listen(87[0-9]*" test/*.mjs`). Messungen auf 18779 o. Ä. Lokale HTTP/1.1-Dienste begrenzen Chromium auf 6 Verbindungen, das verfälscht Download-Messungen.
- **Cloudflare (riftmere.de)** fügt bei echten Seitenaufrufen ein Web-Analytics-Skript in die HTML ein. Darum legt der Service Worker Navigationen nur ab, wenn die Prüfsumme zur Liste passt (baeaa2e2e7).
- **R2 braucht CORS** (riftmere.de und www). Die Apps laden alle von https://riftmere.de, iOS ist geprüft. Fehlt eine Datei auf R2, holt `datenFetch` bzw. der Service Worker sie von der Seite. Ordner, die nicht mehr auf Pages liegen (welt/, welt3d/, musik/), haben **keinen** Rückfall.
- **`werkzeug/welt/drei.mjs` erzeugt `echtzeit/welt3d/index.json` neu**, schon beim Import. Lokale Test-Zuordnungen im Index gehen dadurch verloren.
- **Gegnermodelle:** Skalierung = (mass ‖ MONSTER.hoehe) / (modellHoehe ‖ json.hoehe ‖ 1,8). Nicht mit Box3 messen, weil Effektnetze bis −8 m unter dem Boden liegen. Treffpunkte stehen in json `aktionen.<n>.mehr.treffer` (Bild bei `rate`). Kampf und Schaden bleiben streng im Tick-Takt, nur die Darstellung verschiebt sich.
- **Bewuchs:** Nur Modelle aus `img/objekte3d/deko/` mit höchstens 400 Dreiecken werden instanziert. Die alten Bäume haben rund 2.000 Dreiecke und werden nicht einmal geladen. Die Höhe folgt der Bildhöhe (`dekoMass`). `massstab` in der Bibliothek nicht ändern, sonst wachsen Bild und Verdeckung mit.
- **Aggro wie OSRS:** `aggroBisStufe` = 2 × Stufe, `aggressiv:false` → 0, Bosse immer. Die Karte der Waldmark hat Aggro 0; Tests deshalb auf `welt_obstwiesen`.
- **Holz- und Bergbau-Welttests** warten 40 s (Moment nur nach Erfolg).
- **Kein Hook schreibt Commits.** Der Stop-Hook meldet nicht committete `echtzeit/`-Dateien: zurücksetzen, nicht committen.

---

## 5. Wichtige Commits (claude/systeme)

| Commit | Was | Stand |
|---|---|---|
| d87ab26b6 | Sammelbuch, Migration 058 | eingespielt, live |
| 855bf45d2 | Gehraster als Uint8Array | live |
| 9c6a29f15 / be6cc31ab | Aggro wie OSRS | live |
| 27de8ceff / cfffbaa36 | Download mit 32 zugleich, Plan B Pakete | live |
| f8a9eca48 | Stufe B1: Modelle von R2, daten.ts | live |
| a9a390de2c | Hotfix Pages-Rate-Limit (6 zugleich, Pause) | live |
| 52f8d71bcc | Service Worker: img/ und Weltdaten von R2, Update-Pakete ab ¼ | live |
| 9dcf0d06c3 | Weltdaten und Musik auch ohne Service Worker von R2 (Cloudflare-Umzug) | live |
| baeaa2e2e7 | Navigation nur in der Fassung der Liste (Cloudflare-Beacon) | live |
| bd9cd4dd4e / e20d578c5f | Bewuchs instanziert (deko3d), Höhe wie alter Wald | live |
| b6de6e5a09 / 05feb71d5d / 21fd88b023 | Gegnergröße (modellHoehe/json), Treffpunkt aus json | live seit 07.12. 06:14 UTC |
| 779793f3e9 | #240 Gegner-Teile je Variante | liegt auf feature |
| c8093367a8 | Gründer-Pet: Held bis 31.12. + in der Welt gewesen, nicht fallen lassen, im Sammelbuch | etappe1-inhalt |
| 2df653cdf1 | REISE_OHNE_PAUSE hängt an ETAPPE1_AN | etappe1-inhalt |
| 4536002df8 | held4-Tests: Amulett-Ebenen | etappe1-inhalt |
| a7086efaf0 | eigener Splitterstein-Weg zurückgenommen | – |

Hilfsskript neu: `werkzeug/glb-dreiecke.py`. Die übrigen Mess-Skripte dieser Sitzung waren Wegwerf-Abwandlungen von `test/arbeit-ui.test.mjs` und `test/messen-handy.mjs`. Ihre Erkenntnisse stehen oben.
