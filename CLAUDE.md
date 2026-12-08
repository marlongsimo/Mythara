# Riftmere (Mythara) – Regeln für alle Claude-Sitzungen

Viele Claude-Threads arbeiten parallel; ein Koordinator verteilt die Aufgaben, jeder Thread liefert seine Arbeit **selbst per Pull-Request** aus.
Stand der Regeln: 8.12.2026. Ausführlicher: `doku/ARBEITSWEISE.md`.

## Vor jeder Arbeit
1. `doku/STAND.md` (wo stehen wir) und `doku/KANON.md` (Namen, Entscheidungen) lesen.
2. Schauen, was es schon gibt (Modelle, Orte, Gegenstände, Bausteine, Tests), und darauf aufbauen, bevor etwas Neues entsteht.
3. Einen eigenen Zweig `claude/<thema>` von `feature/realtime-engine` anlegen.

## Ein Zielzweig
- **`feature/realtime-engine` ist der einzige Zielzweig.** Alles geht per PR dorthin – Bugfixes, neue Funktionen, Inhalte, Workflows (`.github/`).
- Nie direkt auf `feature/realtime-engine` oder `main` pushen. `ausgabe/naechste` ist abgeschafft.
- Ein Merge auf `feature/realtime-engine` stellt den Server automatisch auf Hetzner (`welt.riftmere.de`) nach, das gebaute Spiel geht automatisch nach `main`. Niemand wartet auf eine „Integration“.

## Mergen
- **Grüne Tests = der Thread darf seinen PR selbst mergen.** Keine Rückfrage an Julian nötig.
- Rot: erst reparieren. Tests nie überspringen, abschalten oder auskommentieren.
- Wackelnde Tests (stehen in `realtime/test/wackler.txt`): die CI wiederholt sie bei Rot einmal. Ist der Lauf danach grün, ist der PR frei. Wackelt ein Test immer wieder, ist das ein eigener Fehler: reparieren oder mit kurzer Begründung in `wackler.txt` eintragen – nicht bei Julian um eine Ausnahme bitten.
- Browser-Tests (Job `browser`) zählen seit 8.12.2026 für die Freigabe: der Job `server` ist nur grün, wenn Server- und Browser-Teile grün sind.
- Vor dem Push die Tests des eigenen Bereichs lokal laufen lassen (`doku/ARBEITSWEISE.md`, Abschnitt Tests).

## Wer was ändert
Jede Datei hat einen Bereich; wer in einem fremden Bereich etwas braucht, schreibt ein GitHub-Issue statt selbst zu ändern, außer die Änderung ist klein und der PR sagt es offen.

| Bereich | Ordner |
|---|---|
| Server und Spielsysteme | `realtime/server/src`, System-Dateien in `realtime/shared`, `supabase/` (neue Migrationen) |
| Oberfläche | `realtime/client/index.html` (HUD, Fenster; Dateien in `doku/konzepte/hud.md`) |
| Inhalte und Quests | Inhaltsdaten in `realtime/shared` (Gegner, Beute, Läden, Karten, Gegenstände), `shared/quest*.ts`, `doku/quests/` |
| Figuren und 3D | `fabrik/`, `img/figuren-*`, `img/objekte3d/` |
| Welt | `realtime/welt/`, Weltkarte, Gelände |
| Konzepte | `doku/` |
| Pipeline | `.github/`, Test-Werkzeuge in `realtime/test/` |

## Erzeugte Dateien
`echtzeit/spiel.js`, `echtzeit/index.html`, `realtime/shared/weltzonen.ts`, `realtime/server/dist/`, `realtime/test/sim.gebaut.mjs` und andere gebaute Dateien nicht von Hand committen. Die Pipeline („Welt live“) baut sie.

## Arbeiten und Abgeben
- Kleine Commits, Nachricht auf Deutsch: was und warum.
- Im PR kurz schreiben, was sich ändert und wie getestet wurde.
- Entscheidungen von Julian gehören in `doku/KANON.md` (der Konzept-Thread pflegt sie; andere schreiben sie in den PR).
- Julian entscheidet nur über Inhalt und Richtung (was ins Spiel kommt). Alles Technische klären Threads und Koordinator selbst.

## Nie
- Geheime Schlüssel (Supabase Secret, Service-Role, Meshy-API-Key, Hetzner-Zugang …) in Dateien oder Logs schreiben. Im Browser steht nur der öffentliche Publishable Key (`verbindung.js`).
- Auf `main` etwas löschen. `main` ist die Webseite und wird nur von der Pipeline befüllt.
- Supabase-Migrationen ändern, die schon eingespielt sind – immer eine neue Migration mit Rückbau und Test. Einspielen ist Sache von Julian.
- Einen Zweig löschen oder mit Gewalt (force) überschreiben, den ein anderer Thread angelegt hat.
