# Anonyme Meldungen zu Inhaltsupdates

Der optionale Empfänger läuft mit Python 3.10+ und der Standardbibliothek auf `127.0.0.1:8976`. Er benötigt keine Zugangsdaten. Er nimmt ausschließlich Ergebnisse für ausdrücklich angegebene Teilfreigaben an. Die App sendet bei konfigurierter `mess_url` und erteilter Einwilligung.

## Betrieb

Ein Beispiel für zwei gleichzeitig aktive Plattformen

```sh
python3 godot/ci/inhalte_messung.py --ordner /var/lib/riftmere/messung \
  --stufe ios:20261218000000-aabbccd:10 \
  --stufe android:20261218000000-aabbccd:25
```

- Nur ein Prozess pro privatem, lokalem Verzeichnis. Den Dienst mit einem eigenen unprivilegierten Benutzer ausführen. Für jeden Wechsel der Stufen den Prozess mit der neuen Liste und einem frischen Verzeichnis starten. Den alten Datenbestand anschließend löschen. Ohne aktive Stufe den Dienst abschalten.
- Erlaubt sind ios, android, macos und windows mit jeweils genau einer Version und einem Anteil von 1 bis 99 Prozent. Die Version hat 14 Ziffern und optional einen Bindestrich mit 7 bis 40 kleinen Hexadezimalzeichen.
- Vor den Dienst gehört ein TLS-Reverse-Proxy. Nur `POST /inhalte/messung` durchlassen. Anfragen vollständig puffern, auf 512 Byte begrenzen und mit Content-Length weiterleiten. Kurze Zeitlimits und eine vorgeschaltete Anfrageratenbegrenzung verwenden. Keine Zugriffsprotokolle, IP-Adressen, Cookies, Anmeldedaten oder Anfrageinhalte in Logs, Traces oder Fehlerberichten behalten. Weitergeleitete Clientadressen entfernen. Das Messverzeichnis bleibt außerhalb des Webroots.
- Bei einer öffentlichen Adresse wie `https://updates.example.org/inhalte/messung` genau diese vollständige URL als `mess_url` hinterlegen. Vor produktivem Betrieb TLS, Datenschutzangaben und Einwilligungsablauf prüfen.

Ein gültiger Anfragekörper für `Content-Type: application/json`

```json
{"plattform":"ios","version":"20261218000000-aabbccd","rollout":10,"ergebnis":"ok"}
```

`ergebnis` erlaubt `ok` oder `fehler`. Erfolg liefert HTTP 204. Unbekannte oder doppelte Felder, unpassende Stufen und ungültiges JSON ergeben 400, zu große Meldungen 413, falsche Kodierung oder falscher Medientyp 415. Der Dienst verarbeitet höchstens 60 POST-Anfragen je Sekunde insgesamt (429). Bei Schreibfehlern liefert er 503 und behält den letzten Stand.

## Aussagekraft und Aufbewahrung

Der Prozess zählt pro Plattform ab dem ersten Bericht in festen 15-Minuten-Fenstern. Die erste Meldung nach Ablauf oder Neustart beginnt bei eins. Je akzeptierter Meldung ersetzt er atomar `<ordner>/<plattform>.json`. Bei ausbleibenden Meldungen bleibt die Datei mit dem bisherigen Unix-Zeitstempel liegen. Sie wird beim Ablesen nicht aufgefrischt.

```json
{"quelle":"client","plattform":"ios","version":"20261218000000-aabbccd","rollout":10,"zeit":1797609600,"starts":32,"fehler":1,"abstuerze":null}
```

`starts` zählt empfangene Meldungen. Wiederholungen und fingierte Meldungen lassen sich ohne Identifikatoren nicht zuverlässig erkennen. Die Stichprobe ist freiwillig und erreicht den Server nur bei funktionierender Verbindung. Die Absturzquote bleibt unbekannt. Für Freigaben sind unabhängige Messungen erforderlich. Der Empfänger führt keine Freigabe und keinen Rollback aus und greift nie auf R2 zu.

Lokaler Test mit isoliertem Verzeichnis und echtem Loopback-Port

```sh
python3 -B godot/ci/inhalte_collector_test.py
```
