# Arbeitsweise – viele Claude-Threads an einem Spiel

Stand: 8.12.2026. Kurzfassung in `CLAUDE.md` (liest jede Sitzung beim Start). Diese Datei ergänzt, was dort nicht hineinpasst.

## 1. Der Weg einer Änderung

1. **Auftrag**: Julian sagt dem Koordinator, was er will. Der Koordinator startet pro Aufgabe einen Thread (oder Julian beauftragt direkt einen).
2. **Umsetzung**: Der Thread legt `claude/<thema>` von `feature/realtime-engine` an, setzt um und lässt die Tests des eigenen Bereichs laufen.
3. **PR** auf `feature/realtime-engine`. Die CI („Tests“) läuft; der Job `server` ist die Freigabe.
4. **Merge** durch den Thread selbst, sobald `server` grün ist (Wackler: einmal automatisch wiederholt, siehe `CLAUDE.md`).
5. **Ausliefern** geschieht automatisch: Server nach Hetzner (`hetzner-ausspielen`), Spiel nach `main` (`welt-live`). Größere Neuerungen können über „Update planen“ / „Ausgabe live“ auf einen Termin gelegt werden.
6. **Stand nachführen**: `doku/STAND.md` und `doku/KANON.md` (Konzept-Thread).

Bei Konflikten mit einem anderen Thread: `feature/realtime-engine` in den eigenen Zweig holen, Konflikt lösen, Tests, weiter. Es wartet niemand auf eine Zusammenführung durch einen Dritten.

## 2. Tests (vor dem Push)

Alle Befehle im Ordner `realtime/`, nach `node build.mjs` (Integration) bzw. `npm ci` beim ersten Mal.

| Rolle | Mindestens |
|---|---|
| Integration & Inhalte, Systeme | alle Server-Tests **gleichzeitig**: `node test/parallel.mjs` (ca. 2 min statt 8; nacheinander: `bash test/server-tests.sh`); bei Änderungen an Oberfläche oder 3D zusätzlich nur die **betroffenen** `*-ui.test.*` |
| Quest-Autor | `node test/questbau.test.mjs` (Prüfer über alle Quests) und der Welt-Test der Quest (`test/questNN-welt.test.mjs`, neu anlegen) |
| Figuren & 3D | `node test/figuren3d.test.mjs`; Sichtprüfung in `echtzeit/figurentest.html` |
| Worldbuilding | `node test/welt-daten.test.mjs`, `welt-raster`, `welt-grenzen`, `welt-bau`, `kreuzwald` (dieselben prüft auch die Pipeline) |

GitHub führt nach jedem Push auf einen `claude/…`-Zweig und auf `feature/realtime-engine` die Server-Tests aus (Workflow „Tests“, `.github/workflows/tests.yml`).
**Seit 8.12. („Weg 1“):** GitHub macht im PR nur einen schnellen **Server-Check** (nur die betroffenen Tests, Doku-/Modell-/fabrik-PRs ohne Tests, Ziel unter 5 Minuten). Die **volle Suite inkl. Browser** läuft lokal bei der Integration vor jedem Sammel-Merge. Die Browser-Suite läuft auf GitHub nur auf Handstart (Actions → Tests → „Run workflow“, Haken „browser“) und einmal nachts auf `feature/realtime-engine` (Anstoß durch „Welt live“). Der Check `server` meldet immer.
Das Ergebnis steht auf GitHub unter **Actions** und als Haken/Kreuz neben dem Commit.

Die Tests der anderen Bereiche (Quest-Prüfer, Figuren, Welt) stehen jeweils als `test/*.test.mjs` im Ordner `realtime/`; GitHub führt sie nach jedem Push auf einen `claude/…`-Zweig aus (Workflow „Tests“, `.github/workflows/tests.yml`).

## 3. Übergaben

Braucht ein Thread etwas aus einem fremden Bereich, legt er ein GitHub-Issue dafür an (z. B. neues Quest-Ereignis → Systeme, neue Figur → Figuren, neuer Ort → Welt). Muss Julian etwas tun (Migration einspielen, im Spiel testen, entscheiden), bekommt das Issue das Label `für-dich`.

## 4. Was Julian tut

- Über Inhalt und Richtung entscheiden (Issues `für-dich`, Rückfragen des Koordinators).
- Supabase-Migrationen einspielen, wenn ein Issue das verlangt.
- Im echten Spiel testen (Handy und PC), wenn der Koordinator darum bittet.
- Geheime Schlüssel und das Löschen auf `main` bleiben bei ihm.
