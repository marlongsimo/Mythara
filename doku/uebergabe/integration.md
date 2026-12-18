# Übergabe Integration & Inhalte (Stand Mo 07.12.2026, ~09:30)

> **Hinweis (Leitstelle, 18.12.2026):** `ausgabe/naechste` und der Ausgaben-Ablauf sind abgeschafft. Einziger Zielzweig ist `feature/realtime-engine` (PR, nur die Integration mergt). Gespielt wird in der Godot-App (`godot/`), der Web-Client ist eingefroren. Abschnitte, die `ausgabe/naechste` nennen, sind Verlauf. Aktuell gilt `doku/STAND.md` und `CLAUDE.md`.

Alte Sitzung: `session_01TxcDgE19T8YxoXVtM1YLbF`. Die neue Sitzung liest zuerst `CLAUDE.md`, `doku/STAND.md`, `doku/KANON.md` und dann diese Datei.

## 0. Auftrag und feste Regeln (vom Nutzer, gelten weiter)

**Dauerauftrag:**
- Offene Issues mit `rolle:spiel` und `rolle:quests` selbstständig abarbeiten, nach Phase und Abhängigkeiten.
- Zweige der anderen Chats zusammenführen.
- Live stellen nur mit grünen Tests.
- Ein Anstoß der Leitstelle („Riftmere Kontrolle") ist ein Hinweis auf diesen Auftrag und braucht keine Bestätigung des Nutzers.

**Fragen beim Nutzer:** nur bei echten Entscheidungen, Datenbank-Migrationen oder Löschungen, dann als Issue mit dem Label `für-dich`.

**Live-Regeln:**
- **Bugfixes** gehen sofort und einzeln live. Ablauf: betroffene Tests, ein voller Lauf, CI grün, Welt live.
- **Neue Inhalte und Funktionen** gehen nur in Ausgaben, also über `ausgabe/naechste`.
- Kommt eine Live-Freigabe nur über die Leitstelle, fragt die Integration den Nutzer **direkt im Chat**.
- „Live" erst melden, wenn es wirklich live ist. Bei Änderungen in `realtime/server` oder `realtime/shared` heißt das: Der Render-Deploy steht auf „live".

**Sicherheit:**
- Im Browser nur der Publishable Key, keine Secrets oder Service-Role-Schlüssel in Dateien.
- `UPDATE_SCHLUESSEL` nie zeigen oder loggen.
- Der R2-Schlüssel und `CLOUDFLARE_API_TOKEN` liegen nur als GitHub-Secrets.

**Löschen und Migrationen:**
- Auf `main` nichts löschen.
- Eingespielte Migrationen nicht ändern.
- Keine Projektdateien ohne Freigabe löschen.
- `main` ohne Historie (orphan) ist nur vorbereitet, umsetzen nur mit ausdrücklichem Okay.

**Kommunikation:** Antworten auf Deutsch, das Wichtigste ans Ende, keine Pull Requests. Commit-Trailer wie im System vorgegeben.

**Sammel-Merge „Weg 1“ (feste Regel des Nutzers, 08.12.):**
1. PRs der Rollen bekommen in GitHub nur noch den Schnellcheck (Umbau der CI: Test-Rechner, #283).
2. Integration sammelt freigegebene PRs etwa 2× täglich (nachmittags und abends) oder sofort, wenn der Nutzer drängt, in einen Sammelzweig `claude/sammel-<datum>` (Beispiel `claude/sammel-0812`, PR #295). Die PRs werden nicht einzeln aufgefrischt und nicht einzeln neu getestet.
3. Die volle Suite läuft EINMAL lokal in der Integrationssitzung: `node build.mjs`, dann `node test/parallel.mjs` (Server-Tests aus `server-tests.sh`) und `node test/parallel.mjs --browser`.
4. Ist alles grün: den Sammelzweig mergen, mit einem einzigen Lauf von „Welt live“. Die einzelnen PRs gelten damit automatisch als gemergt.
5. Bugfixes gehen weiter einzeln und sofort (Hotfix, lokaler Test des betroffenen Bereichs). Ebenso ein PR, für den der Nutzer „sofort live“ sagt: nicht auf die Sammelrunde warten, allein lokal testen und mergen.
6. Im Merge-Kommentar steht kurz, welche lokalen Tests grün waren.
7. Wartende oder veraltete Läufe in Actions abbrechen (`POST actions/runs/<id>/cancel`), damit das Gratis-Kontingent nicht verstopft.

## 1. Pipelines und Werkzeuge

### Welt live (Bugfixes und Einzel-Live)

**Workflow:** `.github/workflows/welt-live.yml`, Eingaben `quellen` (Zweig) und optional `ohne_testpruefung=1`.

**Start:**
```
gh api -X POST repos/marlongsimo/Mythara/actions/workflows/welt-live.yml/dispatches \
  -f ref=claude/welt3d -f 'inputs[quellen]=<zweig>'
```
- `ref=claude/welt3d` ist Pflicht, denn das Skript von **welt3d** ist das aktuelle (`.github/scripts/welt-live.sh` mit R2 und `cf_pages`).
- Alle Läufe teilen die Sperre `welt-live`: Ein zweiter Lauf wartet, bis der erste fertig ist.

**Ablauf des Skripts:**
1. Quelle in `feature/realtime-engine` mergen.
2. Bauen, mit dem Commit „Automatisch: Kampfraster und Spiel neu gebaut".
3. R2 hochladen.
4. Push auf feature. Damit baut Render den Server neu, aber nur bei Änderungen in `realtime/server|shared`, `package*.json` oder `build.mjs` (`buildFilter` in `render.yaml`).
5. Push auf `main` mit den `MAIN_PFADE` (`echtzeit img UI wiki schau .github/scripts`).
6. `cf_pages` lädt auf Cloudflare Pages hoch.

**Prüfschranke:** Ändert die Quelle `realtime/` oder `supabase/` (`GETESTET='^(realtime|supabase)/'`), muss der CI-Job **„server"** am Quell-Commit `success` sein.
- Den Sammeljob „server" abwarten, nicht „server 1/8".
- Wird CI von Hand angestoßen, ist der erste Lauf oft abgebrochen. Den alten Fehlschlag dann nicht als Rot lesen.

**Nur `.github`-Änderungen** (z. B. `claude/cf-ausgabe`) starten Render nicht neu.

### Ausgabe live

**Workflow:** `.github/workflows/ausgabe-live.yml` **auf main**. Gestartet wird er von „Update planen" mit `um` und `quellen=ausgabe/naechste`.
- Er wartet bis zum Termin und prüft `/update` (`stufe == "laeuft"`).
- Danach führt er `welt-live.sh` aus, und zwar die Fassung von main, die über `MAIN_PFADE` aus feature kommt.

**Seit 07.12. ist die Lücke nach dem Cloudflare-Umzug geschlossen:**
- `main:.github/workflows/ausgabe-live.yml` hat die Umgebungsvariable `CLOUDFLARE_API_TOKEN` und `timeout-minutes: 75` (Commit bd73121f1e).
- feature und main haben `welt-live.sh` mit `cf_pages` (Zweig `claude/cf-ausgabe`, Lauf 47757177227).
- **Wichtig:** Workflow-Dateien kommen **nicht** über die Pipeline auf main. Ändert sich `ausgabe-live.yml`, muss es direkt auf main committet werden (mit eigenem Index und `commit-tree`, nichts löschen).

### Cloudflare R2 (Spieldaten, `daten.mythara-dungeon.de`, Bucket `riftmere-daten`)

**Stufe A, Pakete:** `r2_pakete`.

**Stufe B1+2, Daten:** `r2_daten` liest `datenMuster` aus der gebauten `echtzeit/download-liste.json`. Muster: `img/`, `echtzeit/(welt|welt3d|musik)/` und die B1-Muster.

**Hochladen:**
- Nur geänderte Dateien, der Stand steht in `r2-daten-stand.json`.
- aws mit 64 parallelen Uploads, `.glb` mit Inhaltstyp `model/gltf-binary`.
- Reihenfolge: R2 **vor** feature und main.

**CORS und Cache:**
- Transform-Regel `Access-Control-Allow-Origin: *` auf `daten.mythara-dungeon.de` (vom Nutzer eingerichtet).
- Nach Änderungen an Regeln: Cache leeren (Purge).
- In CORS steht noch `riftmere.pages.dev`, siehe Aufräumen am 09.12.

### Cloudflare Pages (`riftmere.de` und `www`, seit 05.12.)

**Projekt `riftmere`:** Nameserver `becky`/`vern.ns.cloudflare.com`. GitHub Pages bleibt als Rückfall.

**`cf_pages()` in `welt-live.sh`:**
- Erstellt einen `git archive` des main-Stands. Ohne `CF_OHNE`, also ohne welt, welt3d, musik und Repo-Dateien (rund 5.300 Dateien).
- Schreibt `_headers`: no-cache für HTML, Service Worker und Liste; `img` mit `max-age=300`.
- Schreibt eine `404.html`. Ohne sie liefert Pages die Startseite mit Status 200 aus.
- Schreibt `_redirects`:
  - rund 790 Umschreibungen `x.html → x 200`, weil Pages sonst per 308 umleitet.
  - `/echtzeit/{welt,welt3d,musik}/* → R2 302`.
- Hochladen mit `npx --yes wrangler@3 pages deploy … --project-name riftmere --branch main`.
- Konto ist `R2_ACCOUNT_ID`.
- Ohne Token: „aus".

**Service Worker:**
- Höchstens 6 parallele Anfragen an Pages, mit Backoff (Hotfix 429).
- Navigation speichert nur bei passender Prüfsumme. Grund war das Beacon-Skript von Cloudflare Web Analytics (Fix baeaa2e2e7).

### Tests

**Volle Läufe:**
- Alle Tests: `cd realtime && node test/parallel.mjs`. Dauer rund 12 min, 177 Tests, bis zu 6 gleichzeitig.
- Einzelne Tests: `node test/parallel.mjs <name> <name>`, Logs mit `TEST_LOGS=<ordner>`.

**Testlisten (gehören der Integration):**
- `realtime/test/server-tests.sh`
- `realtime/test/browser-tests.txt`
- `realtime/test/wackler.txt`

Neue Tests der anderen Rollen dort eintragen. Am 07.12. kamen `gegner-hoehe`, `satzwahl-ui` und `handy` dazu.

**Kette für Hotfix oder Ausgabe:** `bash doku/uebergabe/integration-kette.sh <zweig> "<einzeltests>" [live]`.

**Belegte Ports:** Nie zwei volle Läufe gleichzeitig starten, die Tests haben feste Ports. Eine zweite Kette so starten, dass sie wartet, bis die erste ihr `voll=` geschrieben hat.

**Vor dem Push:**
- `echtzeit/` mit `git checkout -- echtzeit` zurücksetzen. Die Pipeline baut es neu.
- Modelle prüfen mit `NODE_PATH=realtime/node_modules node .github/scripts/glb-pruefen.mjs`, sonst wird CI `glb-pruefen` rot.
- Unkomprimierte Modelle packen: `cd realtime && node werkzeug/modelle_komprimieren.mjs`.
- `modelle-mobil` verlangt zu jeder `.mobil.glb` die volle Fassung.

### Wiki und Sitemaps

**Wiki:**
- Bau: `realtime/wiki/bauen.mjs`, die Pipeline baut es mit (`wiki/` in `MAIN_PFADE`).
- Vorlagen: `realtime/wiki/vorlagen.mjs`.
- 78 Ortsseiten aus `welt/regionen/*/region.json`.
- Beutetabellen je Wurf, nach der Logik in `sim.ts`.
- Brüche mit `bruch()`: 1/N nur bei N ≥ 2.

**Kartenbilder:**
- Werkzeug: `python3 realtime/werkzeug/wiki_karten.py` (Pillow, lokal).
- Ergebnis `img/wiki/orte/<slug>.webp` wird eingecheckt.
- Neu ausführen, wenn sich Regionen ändern.

**Sitemaps:**
- `seite/sitemap.xml` mit 8 URLs, dazu die Wiki-Sitemap mit rund 758 Einträgen.
- Test `seo-kopf` (erlaubt `wiki/`, `bestenliste`, `wiki/ort/`, `wiki/levelguide/`).
- `seite/robots.txt`: `Disallow /schau/`.

**Filmszenen:** `schau/szenen.json` kommt von Figuren (`bauen.mjs`). In der Wache gibt es dafür den Reiter „Filmszenen".

### Render

- Dienst `mythara-echtzeit` (`srv-dbvnti6k1f9s73fcasog`), `https://mythara-echtzeit.onrender.com`.
- Deploy-Stand über das Render-MCP mit `list_deploys` prüfen.
- Status `live` mit dem automatischen Commit der Pipeline heißt: Der Server läuft. Gilt nur, wenn `realtime/server|shared` geändert wurde.

## 2. Offene Aufgaben (Stand 07.12.)

### `ausgabe/naechste` (f535c0c935): Inhalt der nächsten Ausgabe, noch nicht live

| Commit | Inhalt |
|---|---|
| 993403466e, 4a20900b40 | Holzfällerei: neue Bäume (#239, Höhen 5,25–5,75 m) + 12 Baum-glbs mit Meshopt (73f4030884) |
| 5d822e405d | #241 Holzfällen: Figur steht mittig auf dem N/O/S/W-Feld, ohne Stammabstand (**Entscheidung des Nutzers 07.12.**, gehört in KANON) |
| a9a41d8394 | Bandit-Baukasten: bandit_dolch/pluenderer = messerstecher, schlaeger = schwertkaempfer, spaeher = bogenschuetze, armbrust = armbrustschuetze (Schwarzer Ole bleibt) |
| 786879a9ff | Handy-Fassungen von Figuren: 40 Bogen- und Armbrustteile + `held4mann/held4frau.mobil` (ohne `steingolembogen.mobil`, die volle Fassung fehlt noch) |
| aef6d7d6e2, f535c0c935 | Test `handy` repariert und in die Liste aufgenommen |

Moorleiche, `deserteur3d`, `wuestenkaempfer3d` und #240 sind **schon live** (siehe unten), in der Ausgabe stecken sie nur mit.

**Offen vor der Ausgabe:**
- Sichtprüfung **auf dem Handy**: Bogen spannen (Hand und Sehne), Haarfarbe (Tönung), Bandit-Varianten (nur die eigene Waffe sichtbar?).
- Die alten Bandit-Dateien (`bandit3d*`, außer Schwarzer Ole) will Figuren „auf Zuruf" löschen. **Nur mit Freigabe des Nutzers.** Erst nachdem die Ausgabe live ist, denn bis dahin nutzt das Live-Spiel sie noch.
- Bei den Aufgaben #16, #17 und #18 der alten Sitzung (Gastzugang-Schalter, Essen/Trank-Takte, Heckenhof pflückbar, Hotfix #227/#229) ist der Stand unklar. Bitte in den Issues und auf `ausgabe/naechste` nachsehen, ob sie schon drin oder live sind.

### Etappe 1 „Die Wacht ruft" (live **Mo 14.12. 19:00**)

- Zweig `claude/etappe1-inhalt` (b7fd7dfe1c), lokaler Worktree `/home/user/w-e1` (Zweig `e1-lokal`).
- Enthält unter anderem Welt 598b8267, 565f5d39, 64d2423c und c8f97cfb, die Splitternetz-Oberfläche, das Gründer-Begleittier, Federamulett und Söldnerring als mythisch 1:400.
- **11.12.:** voller Lauf auf dem Stand von `ausgabe/naechste` + Etappe 1.
- **14.12.:** Schalter `ETAPPE1_AN` (`shared/etappe1.ts`) umlegen. Live als Ausgabe über „Update planen" um 19:00.
- Der Teaser ist seit 07.12. live: `n-etappe1-teaser`, Lauf 47775960611, main 7ecc03cdcc.

### Weitere Termine und Aufgaben

**#242 Deko-Bäume:**
- Erst **nach** dem 14.12. (Vorgabe des Nutzers).
- Figuren: c9f85c1436 (`baum-deko-akazie.glb`). Welt: `a9adefa2` für die Ausgabe (06e42be5 wäre die Einzel-Live-Fassung, nicht nehmen).
- Erinnerung am 15.12. (siehe 3.).

**09.12. Aufräumen nach dem Cloudflare-Umzug** (Erinnerung der Leitstelle): Der Nutzer entfernt `riftmere.pages.dev` aus den Supabase-Redirect-URLs und der R2-CORS-Regel, wenn keine Probleme aufgetreten sind.

**Offene Entscheidungen des Nutzers:**
- Cloudflare Web Analytics abschalten oder in die Datenschutzerklärung aufnehmen.
- MX-Eintrag `mx1.improvmx.com` empfohlen.
- Bäume #239: Frage zum zufälligen Größenfaktor.

**Etappe 2:** Handschuhe und Schuhe (#235). Teaser-Erinnerung der Leitstelle am 21.12.

**Später:** Bergbau-Boss Steinbohrer (Systeme), `steingolembogen` (#236, volle und mobile Fassung zusammen).

## 3. Zeitpläne und Erinnerungen

Von dieser Sitzung angelegt (bitte umhängen):

| Trigger-ID | Zeit | Inhalt |
|---|---|---|
| `trig_01XMqiscHcMi5BYSHJ6ycbEH` | 15.12.2026 09:13 Berlin (08:13 UTC), einmalig | #242 Akazien-Deko (Figuren c9f85c1436) + Welt a9adefa2 in `ausgabe/naechste` übernehmen, testen |

Bereits abgelaufen: `trig_01NJJ4taZpsTcbVQUPh7EcXD` (Teaser Etappe 1, 07.12., erledigt).

Die übrigen aktiven Erinnerungen gehören der Leitstelle (Wiki-Indexierung 11.12., Aufräumen 09.12., Fehlermeldungen alle 12 h, Teaser Etappe 2–5).

## 4. Eigenheiten und Stolperfallen

**Platte und Worktrees:**
- Worktrees liegen unter `/home/user/w-*`. `node_modules` verlinken: `ln -sfn /home/user/w-int/realtime/node_modules realtime/node_modules`.
- **Die Platte läuft voll.** Erledigte Worktrees entfernen (vorher prüfen, ob ihr Stand auf GitHub liegt) und `/tmp/tests-*` löschen.
- `git worktree add` schlägt bei voller Platte still fehl. Dann landen Befehle im falschen Ordner.

**Gebaute Dateien:** Die Stop-Hook-Meldung „uncommitted changes" kommt während eines Testlaufs von den gebauten `echtzeit/*`. Diese nicht committen.

**Kein Rosinenpicken auf `ausgabe/naechste`:** Commits, die auf feature aufsetzen, lassen sich dort nicht einfach übernehmen. Erst `origin/feature/realtime-engine` mergen.

**Getrennter Einzel-Live-Zweig:** Ein Live-Zweig für eine einzelne Lieferung wird ab feature gebaut. Dateien mit `git checkout <commit> -- <pfade>` holen, Code-Commits rosinenpicken. So bleibt der übrige Inhalt der Ausgabe draußen.

**Gegnermodelle:**
- `GEGNER3D` in `realtime/client/src/welt3d/held3d.ts`.
- `modellHoehe` gilt vor json `hoehe`.
- Treffpunkt aus json `aktionen.<x>.mehr.treffer`.
- `variante` oder `teile` (#240) blendet Waffenteile ein und aus.
- `namen` bildet Ruhe- und Gehen-Clips ab.
- Statistiken zählen je Gegnertyp, nicht je Datei.

**Unzuverlässige Tests:**
- `arbeit-ui` war einzeln rot und im vollen Lauf grün. Grund war der Stammabstand, behoben mit #241.
- Bei Abweichungen einzeln gegen feature prüfen.

**Proxy:** Die Sitzung erreicht `riftmere.de` und `daten.mythara-dungeon.de` nicht (403 vom Proxy). Prüfen über `git show origin/main:…`, die Pipeline-Logs oder Render.

**GitHub:**
- Nur `gh api` (REST) funktioniert, kein `gh pr` und kein `gh issue`.
- Issue anlegen: `gh api repos/marlongsimo/Mythara/issues -f title=… -F body=@datei -f 'labels[]=rolle:…'`.
- Jeder Beitrag auf GitHub endet mit der Zeile „Generated by Claude Code".

**Lange Läufe:** Hintergrundläufe haben eine Zeitgrenze. Lange Ketten mit `timeout` bis 2 h starten, sonst bricht die Kette beim CI-Warten ab.

## 5. Zweige und wichtige Commits

| Zweig | Rolle | Stand |
|---|---|---|
| `feature/realtime-engine` | Live-Stand (Render) | |
| `main` | Webseite | befüllt nur die Pipeline |
| `ausgabe/naechste` | nächste Ausgabe | siehe 2. |
| `claude/welt3d` | trägt das gültige `welt-live.sh` und `welt-live.yml` | `ref` beim Start der Pipeline |
| `claude/etappe1-inhalt` | Etappe 1 | |
| `claude/figuren-int` | Arbeitszweig der Integration für Figuren-Lieferungen | = `ausgabe/naechste` |
| `claude/tender-heisenberg-bruby2` | Zweig von Figuren | |
| `claude/systeme` | Zweig von Systeme | |
| `claude/bugs`, `claude/holz-241`, `claude/handy-test` | Zweige von Bugs | |

**Heute live (07.12.):**
- Bosse v002 mit Treffpunkt (`claude/boss-bewegungen`, Lauf 47760891101; Render-Deploy 5d032735c2 live 06:14 UTC).
- Satzwahl-Hotfix (47761045541, main 55fc91967f).
- Moorleiche, Deserteure und Karawanenräuber mit #240 (`claude/live-figuren`, 47767963027, main 6c3fe3b5c3).
- Teaser Etappe 1 (47775960611, main 7ecc03cdcc).
- Cloudflare-Lücke der Ausgabe geschlossen (bd73121f1e, 47757177227).

**Neue Issues 07.12.:** #240 (erledigt von Systeme 779793f3e9), #241 (erledigt von Bugs 5d822e405d), #242 (Deko, nach 14.12.).

**Kontakte zu den anderen Sitzungen** (`send_message` an die Sitzungs-IDs):

| Rolle | Sitzung |
|---|---|
| Leitstelle | `session_01TxcDgDBfCJUBmFcgn7wFuD` |
| Systeme | `session_01TxcDgE5j3LqSdTzrgFQR7Y` |
| Bugs | `session_01TxcDgCbmWBUtRdqteuxHgV` |
| Figuren | `session_01TxcDgCBymSgCktFtp5hokG` |
| Welt | `session_01TxcDgCGDXB5iarBWHVLHjr` |
