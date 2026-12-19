# Riftmere (Mythara) – Regeln für alle Claude-Sitzungen

Mehrere Claude-Sitzungen arbeiten parallel, jede mit einer festen **Rolle**: Leitstelle (Koordination), Integration, Systeme, Oberfläche, Bugs, Quests, Figuren, Welt.
Jede Rolle liefert ihre Arbeit **per Pull-Request** auf `feature/realtime-engine`; **nur die Integration mergt**.
Stand der Regeln: 8.12.2026 (Rückkehr zu den Rollen-Chats), Oberfläche 18.12.2026 auf die Godot-App umgestellt. Grundsätze für Server statt App-Code, Nachladen und Aufräumen stehen in `doku/KANON.md` (17./18.12.). Ausführlicher: `doku/ARBEITSWEISE.md`.

## Vor jeder Arbeit
1. `doku/STAND.md` (wo stehen wir) und `doku/KANON.md` (Namen, Entscheidungen) lesen.
2. Schauen, was es schon gibt (Modelle, Orte, Gegenstände, Bausteine, Tests), und darauf aufbauen, bevor etwas Neues entsteht.
3. Einen eigenen Zweig `claude/<thema>` von `feature/realtime-engine` anlegen.

## Ein Zielzweig
- **`feature/realtime-engine` ist der einzige Zielzweig.** Alles geht per PR dorthin – Bugfixes, neue Funktionen, Inhalte, Workflows (`.github/`).
- Nie direkt auf `feature/realtime-engine` oder `main` pushen. `ausgabe/naechste` ist abgeschafft.
- Ein Merge auf `feature/realtime-engine` stellt den Server automatisch auf Hetzner (`welt.riftmere.de`) nach, das gebaute Spiel geht automatisch nach `main`.

## Mergen
- **Nur die Integration mergt** auf `feature/realtime-engine`. Die anderen Rollen stellen PRs und melden sie der Integration.
- **Bugfixe:** bei grünen Tests mergt die Integration sofort.
- **Inhalte und Sichtbares** (neue Funktionen, Gegenstände, Gegner, Welt, Oberfläche): erst nach Vorschau und **Wort des Nutzers** – direkt oder über die Leitstelle.
- Rot: erst reparieren. Tests nie überspringen, abschalten oder auskommentieren.
- Wackelnde Tests (stehen in `realtime/test/wackler.txt`): die CI wiederholt sie bei Rot einmal. Ist der Lauf danach grün, ist der PR frei. Wackelt ein Test immer wieder, ist das ein eigener Fehler: reparieren oder mit kurzer Begründung in `wackler.txt` eintragen – nicht bei Julian um eine Ausnahme bitten.
- Freigabe seit 19.12.2026 (Web-Client abgeschaltet, #747): Es zählen die Server-Tests (Job `server`) und „Godot prüfen“. Der Job `browser` läuft nur noch, wenn die Repository-Variable `BROWSER_TESTS=1` gesetzt ist, und zählt nicht für die Freigabe.
- Vor dem Push die Tests des eigenen Bereichs lokal laufen lassen (`doku/ARBEITSWEISE.md`, Abschnitt Tests).

## Wer was ändert
Jede Datei hat einen Bereich; wer in einem fremden Bereich etwas braucht, schreibt ein GitHub-Issue statt selbst zu ändern, außer die Änderung ist klein und der PR sagt es offen.

| Bereich | Ordner |
|---|---|
| Server und Spielsysteme | `realtime/server/src`, System-Dateien in `realtime/shared`, `supabase/` (neue Migrationen) |
| Oberfläche | App: `godot/hud/` (Fenster, HUD, Werte nachladbar in `godot/netz/einstellungen.json`). Der Web-Client `realtime/client` ist eingefroren. |
| Inhalte und Quests | Inhaltsdaten in `realtime/shared` (Gegner, Beute, Läden, Karten, Gegenstände), `shared/quest*.ts`, `doku/quests/` |
| Figuren und 3D | `fabrik/`, `img/figuren-*`, `img/objekte3d/` |
| Welt | `realtime/welt/`, Weltkarte, Gelände |
| Konzepte | `doku/` |
| Pipeline | `.github/`, Test-Werkzeuge in `realtime/test/` |
| Godot-Client (neu, Umzug 14.12.2026) | `godot/` (Pfade der Skripte über `godot/pfade.py` bzw. `pfade.mjs`) |

## Erzeugte Dateien
`echtzeit/spiel.js`, `echtzeit/index.html`, `realtime/shared/weltzonen.ts`, `realtime/server/dist/`, `realtime/test/sim.gebaut.mjs` und andere gebaute Dateien nicht von Hand committen. Die Pipeline („Welt live“) baut sie. **Ausnahme Godot:** `godot/daten/` (Welt-Schnappschuss, 21 MB) ist erzeugt, aber eingecheckt, weil der Welt-Dump den laufenden Server braucht; `godot/modelle/`, `godot/build/` und `.godot/` sind erzeugt und stehen in `.gitignore`.

## Arbeiten und Abgeben
- **Tokensparend arbeiten** (Dauerregel des Nutzers): gezielt lesen statt ganzer Dateien oder Verläufe. Meldungen nur bei Ergebnis, Frage an den Nutzer oder Fehler – kurz im Format AUFGABE/ERGEBNIS/PR/LIVE/PRÜFEN/OFFEN. Keine Zwischenstände, keine reinen Bestätigungen.
- Kleine Commits, Nachricht auf Deutsch: was und warum.
- Neue deutsche Spieltexte bekommen gleich die englische Fassung mit (siehe `doku/sprache/LIESMICH.md`). Fehlendes zieht die Rolle Englisch nachts per kleinem PR nach; ein fehlender englischer Text blockiert keinen Merge (Entscheidung des Nutzers 09.12.).
- Im PR kurz schreiben, was sich ändert und wie getestet wurde.
- Entscheidungen von Julian gehören in `doku/KANON.md` (die Leitstelle bzw. Konzept pflegt sie; andere schreiben sie in den PR).
- Julian entscheidet nur über Inhalt und Richtung (was ins Spiel kommt). Alles Technische klären die Rollen und die Leitstelle selbst.

## Nie
- Geheime Schlüssel (Supabase Secret, Service-Role, Meshy-API-Key, Hetzner-Zugang …) in Dateien oder Logs schreiben. Im Browser steht nur der öffentliche Publishable Key (`verbindung.js`).
- Auf `main` etwas löschen. `main` ist die Webseite und wird nur von der Pipeline befüllt.
- Supabase-Migrationen ändern, die schon eingespielt sind – immer eine neue Migration mit Rückbau und Test. Einspielen ist Sache von Julian.
- Einen Zweig löschen oder mit Gewalt (force) überschreiben, den eine andere Rolle angelegt hat.
