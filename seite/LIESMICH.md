# Dateien für die Wurzel von main

Die Pipeline „Welt live“ (`.github/scripts/welt-live.sh`, `MAIN_DATEIEN`) legt diese Dateien an die Wurzel von `main`:

| Quelle | auf main |
|---|---|
| `realtime/client/startseite.html` (Rolle Oberfläche) | `index.html` |
| `seite/manifest.webmanifest` | `manifest.webmanifest` (alte App-Installationen starten in `echtzeit/`) |
| `seite/spiel.html` | `spiel.html` (früher das Würfelspiel; leitet nach `echtzeit/` weiter, für alte App-Installationen) |
| `seite/robots.txt` | `robots.txt` (#218: Spielseiten nicht sperren, sie tragen noindex) |
| `seite/sitemap.xml` | `sitemap.xml` (#218: nur öffentliche Seiten; bei neuen öffentlichen Seiten ergänzen) |
| `seite/weiterleitung.html` | `echtzeit/index.html`, `anmelden.html`, `willkommen.html`, `held.html` (19.12.: Browser-Client abgeschaltet; die Seiten leiten zur Download-Seite; nur auf `main`, auf feature bleiben die Quellen bis zum Aufräumen) |

Einmalige Löschung auf `main` (#157, Freigabe des Nutzers 27.11.2026): erledigt am 27.11. (main 8abfbb68, 673 Dateien); die Liste `.github/main-loeschen.txt` ist danach wieder entfernt. Für eine neue Löschung braucht es wieder die Freigabe des Nutzers.
