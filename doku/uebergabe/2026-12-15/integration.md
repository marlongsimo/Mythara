# Übergabe Integration & Inhalte – Stand 15.12.2026

Verfasst von der Integrations-Sitzung für die Leitstelle. Nur Fakten aus dem Lauf des Tages; was ich nicht selbst geprüft habe, steht als „nicht geprüft“.

## 1. Rolle und Grenzen
- Ich merge. Nur ich (Rolle Integration) führe PRs in `feature/realtime-engine` zusammen, stoße „Welt live“ und „Hetzner ausspielen“ an und lege Workflow-Dateien auf `main`.
- Sichtbares (Figuren, Welt, Inhalte, App-Sichtbares) nur auf das Wort des Nutzers (meist über die Leitstelle zitiert). Wenn ein Wort nicht zitiert ist, frage ich nach.
- Konflikte in `.gd`, `.tres`, `.json` der Godot-Seite löse ich NICHT selbst. Grund: Am 15.12. hat meine „beides behalten“-Auflösung in `Netz.gd` Zweige des `match` verschoben (Parse-Fehler, behoben durch #447). Ab da: Autor soll feature einmergen und den Start prüfen. Markdown (z. B. `godot/FEHLERLISTE.md`) und reine Testlisten (`server-tests.sh`) löse ich selbst, beide Seiten behalten.
- Keine Castle-Grounds-Dateien im öffentlichen Repo (Lizenz, KANON 14.12.). #396 wurde deshalb durch #433 ersetzt; der Zweig `claude/mythara-world-pipeline-z4ynx5` enthält noch die Castle-Grounds-Stände und muss vom Nutzer in GitHub gelöscht werden (aus meiner Umgebung 403, auch `git push --delete`).

## 2. Merge-Regeln (so lief es am 15.12.)
1. Pfade prüfen (`gh api repos/<repo>/pulls/N/files`), Geheimnisse/auffällige Aufrufe grep (`token|secret|api_key|password|OS.execute|http`), Probe-Merge gegen den aktuellen feature-Kopf, dann Squash-Merge.
2. Squash, damit der Verlauf (Castle-Grounds-Stände, Zwischencommits) nicht auf feature landet. Gestapelte PRs, die den Zweig eines früher gemergten PR mitführen, sind nach dem Squash „dirty“ (Dubletten) → Autor merged feature ein.
3. Godot-PRs: nur mit grünem Workflow „Godot prüfen“ (Parse aller Skripte + Start offline). Hat der Zweig den Workflow noch nicht, per `workflow_dispatch` auf dem PR-Zweig starten: `gh api -X POST repos/<repo>/actions/workflows/godot-pruefen.yml/dispatches -f ref=<zweig>`.
4. Reine Bild-/Modell-PRs (img/, fabrik/): meshopt + Plan grün reicht, Server-Jobs wenn sie schon laufen.
5. Realtime-PRs (server, shared, client): Server-Jobs 1–4 grün; Browser nur, wenn nicht anders vereinbart. Seit „Web eingefroren“ (Nutzer) laufen Browser-Tests nicht mehr als Pflicht; trotzdem lokal die betroffenen Tests fahren.
6. Lokale Prüfung: im eigenen Arbeitsordner `python3 werkzeug/weltzonen.py && node build.mjs` in `realtime/` (sonst fehlen gebaute Dateien), dann `npx tsc --noEmit -p .` und `NUR_TESTS="a b" node test/parallel.mjs [--browser]`. `node_modules` muss im Arbeitsordner vorhanden sein (Symlink genügt), sonst scheitern 200+ Tests an fehlenden Modulen.
7. Vor jedem Merge den PR-Kopf gegen die geprüfte Kennung vergleichen; Autoren pushen oft nach.

## 3. Workflows und Live-Ablauf
- Workflow-Dateien, die von Hand startbar sein müssen, liegen auf `main` (`workflow_dispatch` liest die Datei vom gewählten Ref). Geänderte Workflows aus feature nach dem Merge einzeln auf main legen: `git checkout origin/feature/realtime-engine -- .github/workflows/x.yml`, YAML prüfen, committen, `git push origin HEAD:main`. Betroffen waren u. a. `werkstatt-macos.yml`, `godot-pruefen.yml`, `welt-live.sh`/`welt-live.yml`, `ios-godot-*.yml`, `android-godot.yml`, `godot-inhalte.yml`.
- Welt live (Workflow-ID 426256176, `ref=main`): baut Client/Welt/Kampfraster, pusht den Commit „Automatisch: Kampfraster und Spiel neu gebaut“ auf feature und „Automatisch live …“ auf main. Danach läuft „Hetzner ausspielen“ (ID 444706331) automatisch. Dauer insgesamt ca. 10–12 Minuten.
- Der Server meldet seinen Stand (`"stand":"<kürzel>"`) im Log des Hetzner-Laufs; dort prüfen, ob der erwartete Kopf live ist. `welt.riftmere.de` ist von hier aus gesperrt.
- Nur ein Welt-live-Lauf gleichzeitig; Änderungen an `realtime/shared` brauchen immer Welt live + Hetzner (Client und Server müssen zusammenpassen).
- Update planen (ID 436147150, `aktion=planen|pruefen|absagen`) startet „Ausgabe live“; Etappe 1 (`ETAPPE1_AN` in `realtime/shared/etappe1.ts`, Zweig `claude/etappe1-live`) ist seit 14.12. ohne Termin (Nutzer: verschoben).

## 4. Godot-Pakete (R2)
- Workflow „Godot Inhalte“ (ID 453931326), Eingaben `quelle=feature/realtime-engine`, `hochladen=ja|nein`. Baut Ressourcenpakete (.pck ohne Code) für iOS, Android, Windows, macOS und lädt nur unter `godot/…` nach R2; nichts wird überschrieben außer dem Zeiger `aktuell.json`, und der zuletzt. Bereits vorhandene Pakete werden übersprungen. Concurrency-Gruppe `godot-inhalte` (zweiter Lauf wartet).
- Ein Upload nötig, wenn Daten/Modelle in Paketen sich ändern (Weltdaten `godot/daten/welt3d`, Gegner, Bäume, Häuser, NPCs). Reiner Code (`.gd`) kommt über den App-Build, nicht über die Pakete.
- Läufe 15.12.: 12:30 (Weltdaten #486), 13:15 (Gegner #490 + Deko-Bäume #495), 14:11 (Häuser #502 + Nia #503), 14:31 (Waldmark-Kleinteile #505/#506). Manifest iOS ca. 202 MB; `gebaeude_*` = 14 Pakete, zusammen ca. 43,8 MB.
- Build 104 und Werkstatt-Release baut die Leitstelle; ich stoße sie nicht an.

## 5. Hetzner / Server
- Server läuft auf einem one.com-VPS, in den Workflows „Hetzner“ genannt. Umgebung wird im Workflow gesetzt (ETAPPE1_WELTEN, SPIELTAKT, BEUTE_DREI, LEDER aus `vars.LEDER`).
- Leder-Look ist standardmäßig an (Server-Schalter, Entscheidung des Nutzers 09.12.).

## 6. CI
- „Tests“ (`tests.yml`): Jobs plan, server 1–4/4, browser 1–3/3, meshopt. Server-Checkout ist sparse: `.github realtime echtzeit img UI supabase` (supabase seit 15.12., sonst scheitert `aussehen-v5`). Push-Läufe auf feature sind oft überholt/cancelled.
- „Godot prüfen“ (`godot-pruefen.yml`): schnelle Sperre gegen Parse-Fehler, läuft bei PRs mit `godot/**`.
- Runner sind bei vielen PRs überlastet (Läufe stehen 10–30 Minuten in der Queue). Veraltete Läufe gemergter PRs mit `gh api -X POST …/actions/runs/<id>/cancel` abbrechen.
- Bekannte Wackler unter Last (Web, eingefroren, nicht behoben): `anzeige-ui` (TypeError `isReady`), `betreten-ui`, `quest01-ui` (Zeitüberschreitung), `welt-kampf`, `e4b-welt` (Hauptmann-Zeitfenster, mit #467 robuster), `b4-welt` (Boss-Zeitfenster), `hintergrund-ui`. `welt-spielstart` ist ein veralteter, in keiner Liste geführter Test.

## 7. Stolperfallen
- Arbeitsordner sauber halten: gebaute Dateien (`echtzeit/*.html`, `spiel.js`) blockieren Branch-Wechsel; `git reset --hard && git clean -fdq` vor dem Wechsel. Nie zwei Test- und Merge-Läufe im selben Ordner gleichzeitig.
- Ein Skript-Ergebnis „Probe ok“ lesen, bevor man „gemergt“ meldet (am 15.12. einmal #479 fälschlich als gemergt gemeldet; korrigiert).
- Generierte Listen: Änderungen an `realtime/shared/bank.ts` oder Stationen verändern `welt/stationen_verweise.json`; dann `node werkzeug/welt/stationen_verweise.mjs` und die Datei mitcommitten (Test `stationen-neu`).
- Minikarte: neue gelbe Symbole zählt `quest01-ui` als Quest-„!“, wenn der Test nicht nur die Rufzeichenfarbe `#ffd23a` prüft (behoben in #450).
- Castle-Grounds-Herkunft prüfen (Materialnamen in GLBs, Hashes gegen `11910ebe10^`), bevor Weltmodelle aus Pipelines gemergt werden.
- Workflows aus PRs, die `.github/` ändern, danach einzeln auf main legen.

## 8. Offene PRs (Stand 15.12., 15:00)
- #455 Sammelbuch-Netz (Nutzer: vertagt, „gibt es noch nicht“) – nicht mergen.
- #393 NPC-Gesichter, #388 Namen/„Splitterlande“ raus, #385 Hintergrundbilder – warten auf das Wort des Nutzers.
- #315 Etappe 2 (nur Admin, erst nach Etappe 1), #296 CI „Weg 1“, #284 Trailer – unverändert offen.
- Folge-PR der Werkstatt (Platzhalter, Osthof, automatischer Regionswechsel) und Systeme-Stationen-Aufträge folgen laut Leitstelle.
- Zweig `claude/mythara-world-pipeline-z4ynx5` löschen (Nutzer, GitHub).

## 9. Zusammengeführt am 15.12. (Auswahl, feature-Kopf zuletzt `765ccc12c2`)
Godot: #415–#419, #421, #422, #425–#432, #440, #444–#446, #451, #458–#460, #463–#466, #468–#470, #472/#473, #476–#484, #486–#489, #492–#495, #498, #500–#504, #506–#511. Welt: #433, #474, #475, #499. Systeme: #439, #450, #465, #467, #471, #480, #488, #491, #493, #503. Figuren: #461, #462, #485, #487, #490. Infra: #441, #447, #448.
