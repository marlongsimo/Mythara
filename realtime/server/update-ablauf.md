# Update-Ablauf: Ablaufplan für Integration (#209)

Konzept und Entscheidungen: `doku/konzepte/update-ablauf.md`. Ein Update (alles außer Bugfixes) geht fest um **19:00 Uhr** live. Davor läuft für alle ein Countdown von 15 Minuten. Der Spielserver macht alles, was im Spiel passiert, selbst. Integration setzt den Zeitpunkt, und die Pipeline stellt den neuen Stand live.

## Was der Spielserver macht (`realtime/server/src/update.ts`)

| Zeit | Was passiert |
|---|---|
| −15 min | Nachricht `update` (stufe `countdown`) an alle, Chatzeile „Update um 19:00 Uhr – in 15 Minuten …“ |
| −10 / −5 / −1 min | Erinnerung (stufe `erinnerung`, `minuten`), Chatzeile |
| ab −10 min | keine neuen Instanzen oder Durchgänge (Hinweis im Chat). Laufende Kämpfe gehen weiter. |
| 0 | Angefangene Durchgänge erstatten (Eintritt zurück), offenen Handel abbrechen (beide behalten ihre Sachen), alle Inventare speichern, stufe `live` an alle, alle Verbindungen schließen (Code **4503**). Der Browser geht auf `willkommen.html?grund=update`. |
| danach | Bis der neue Stand läuft (höchstens 30 min), weist der alte Server Anmeldungen ab (stufe `laeuft`, 4503). |
| Neustart nach 19:00 | Der neue Stand findet den Plan in der Vergangenheit, löscht ihn, und Anmeldungen sind wieder offen. |

Bugfixes gehen weiter ohne Plan einzeln live.

## Einmalig einrichten

1. **Migration 054** (`supabase/054_rpg_update.sql`) in Supabase einspielen. Damit übersteht der Plan einen Neustart des Servers. Ohne sie hält der Server ihn nur im Speicher; ein Neustart vor 19:00 verliert ihn dann.
2. **Render:** Umgebungsvariable `UPDATE_SCHLUESSEL` am Dienst `mythara-echtzeit` setzen, mit einem langen zufälligen Wert. **Nie in eine Datei schreiben.** Ohne diese Variable nimmt der Server keinen Plan an.
3. **GitHub:** denselben Wert als Repository-Secret `UPDATE_SCHLUESSEL` anlegen, für die Workflows unten.

## Je Ausgabe

### 1. Zeitpunkt setzen (am besten am Vortag, mit dem Newsfeed-Eintrag)

```bash
curl -X POST https://mythara-echtzeit.onrender.com/update \
  -H "Authorization: Bearer $UPDATE_SCHLUESSEL" -H "content-type: application/json" \
  -d '{"um": "19:00", "text": "Nias Salon, Helden v4"}'
```

- `um`: `"19:00"` bedeutet die nächste 19:00 Uhr Berliner Zeit (Sommer- und Winterzeit). Ebenso geht eine ISO-Zeit wie `"2026-12-01T19:00:00+01:00"`.
- Der Zeitpunkt muss in der Zukunft liegen und höchstens 14 Tage entfernt sein.
- `text`: kurz (höchstens 200 Zeichen). Er erscheint in der ersten Chatzeile als „Neu: …“ und im Band.
- **Prüfen:** `curl https://mythara-echtzeit.onrender.com/update` (öffentlich). Antwort: `plan` (um, zeit, text), `stand` (läuft der Countdown?), `sperre`.
- **Absagen:** `-d '{"absagen": true}'`.

Vorschlag, damit niemand den Schlüssel von Hand braucht: ein Workflow „Update planen“ mit `workflow_dispatch` (Eingaben `um` und `text`), der genau diesen `curl` mit `secrets.UPDATE_SCHLUESSEL` ausführt.

### 2. Live stellen um 19:00 (Pipeline)

Vorschlag für einen Workflow „Ausgabe live“ (`.github/`, Sache von Integration):

```yaml
on:
  schedule:
    - cron: "1 17 * * *"   # 17:01 UTC = 19:01 MESZ (Sommer)
    - cron: "1 18 * * *"   # 18:01 UTC = 19:01 MEZ (Winter)
```

1. Nur weitermachen, wenn es in Berlin gerade 19:00–19:30 Uhr ist (`TZ=Europe/Berlin date +%H`) und der Server einen fälligen Live-Gang meldet: `GET /update` liefert `stand.stufe == "laeuft"`. Dann hat der alte Server alle sauber getrennt und speichert nichts mehr.
2. `ausgabe/naechste` in `feature/realtime-engine` zusammenführen. Hetzner ("Hetzner ausspielen") stellt daraus den neuen Server nach.
3. Das Spiel bauen und nach `main` stellen, wie bisher (`welt-live.sh`).
4. Warten, bis `GET /` den neuen `stand` (Commit) meldet. Dann ist der neue Server da, der Plan ist gelöscht und die Anmeldung offen.

Die Reihenfolge ist wichtig: **erst trennt der alte Server (19:00:00), dann kommt der neue Stand.** Kommt der Push früher, startet Render den Server mitten im Countdown neu. Mit Migration 054 lädt der neue Server den Plan dann wieder, und der Countdown läuft weiter. GitHub-Cron kann ein paar Minuten zu spät starten; das ist kein Problem, weil der Server um 19:00 schon getrennt hat.

## Für die Oberfläche (Countdown-Band, Willkommensseite)

- **Ereignis `ez-update`** im Browser (`client/src/welt.ts`). `detail`:
  - `stufe`: `countdown`, `erinnerung`, `live` oder `laeuft`
  - `um`: Zeitpunkt (ms)
  - `rest`: Restzeit (ms)
  - `text`
  - `minuten`: nur bei Erinnerungen
  - `sperre`: keine neuen Instanzen mehr
- **`updateJetzt()`** liefert denselben Stand mit frischer Restzeit nach der Uhr des Servers, für das sekundengenaue Herunterzählen. Gibt es keinen Countdown, ist es `null`.
- **Chatzeilen** kommen vom Server, die Oberfläche muss sie nicht bauen.
- **Willkommensseite:**
  - `?grund=update` heißt „Riftmere wird aktualisiert …“.
  - `GET https://mythara-echtzeit.onrender.com/update` zeigt, ob noch der alte Stand läuft (`stand.stufe == "laeuft"`) oder schon der neue (kein `stand`).
  - Daraus lässt sich auch „Update heute um 19:00“ zeigen (`plan`).

## Tests

- `test/update.test.mjs`: Logik, Zeitpunkte (Sommer- und Winterzeit), Stufen, Sperre, Neustart mitten im Countdown.
- `test/update-welt.test.mjs`: echter Server mit vorgespulter Uhr – Schlüssel, Datenbank, Countdown, Erinnerungen, Handel abgebrochen, Trennen mit 4503, Abweisen danach, Neustart vor und nach dem Zeitpunkt, Absagen.
- `supabase/tests/054_rpg_update_test.sql`: Migration 054 mit Rückbau.
