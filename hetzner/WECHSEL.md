# Serverwechsel Render → neuer Server (one.com) – Checkliste

Stand 07.12.2026. Vorbereitet, nichts umgeschaltet. Live nur auf das Wort des Inhabers.

## Der Schalter
Eine Stelle: `realtime/client/server-ziel.js` (wird als `echtzeit/server-ziel.js` ausgeliefert).
- Heute: `wss://mythara-echtzeit.onrender.com` (Render).
- Neu: `wss://welt.riftmere.de/r1`.
- `?server=…` in der Adresse hat Vorrang (zum Testen im eigenen Browser).
- Zurück: Zeile wieder auf Render stellen und ausliefern.

## Vor dem Umschalten
1. Neuer Server hat dieselbe Ausgabe wie Render (Workflow „Hetzner ausspielen“, Welt riftmere1, Quelle feature/realtime-engine).
2. Test im Browser mit Admin-Spielstand: `…/echtzeit/anmelden.html?server=wss://welt.riftmere.de/r1`.
3. Zeitpunkt wählen, Update-Ansage mit Countdown (damit niemand mitten im Spiel hängt).
4. **Immer nur ein Server mit Spielern.** Zwei Server gleichzeitig sind zwei getrennte Welten, und die Gerätesperre gilt je Server (kein automatischer Rückfall nach Render!).
5. SSH nur mit Schlüssel (derzeit Passwort-Login an), Überwachung (Erreichbarkeit) und tägliche Schnappschüsse beim Anbieter einrichten.
6. Cloudflare: Eintrag `welt` auf orange Wolke erst nach erfolgreichem Test (WebSockets laufen durch, Ping alle 25 s).

## Beim Umschalten
1. `server-ziel.js` auf `wss://welt.riftmere.de/r1` stellen und ausliefern.
2. **Update-Ansage und Prüfung zeigen noch auf Render** und müssen mit: `SERVER` in `.github/workflows/ausgabe-live.yml` (2×) und `update-planen.yml`, außerdem `.github/scripts/welt-live.sh`/`render.yaml`-Rückfall. Sonst erreicht der Countdown die Spieler nicht.
3. Apps: `app/capacitor.config.json`, `app/www/index.html`, `desktop/src-tauri/src/main.rs` nennen den Render-Host. Prüfen, ob `welt.riftmere.de` dort erlaubt werden muss (neue App-Version, bei iOS mit Prüfung).
4. Tests mit der Render-Adresse: `realtime/test/konto.test.mjs`, `weltenwahl-ui.test.mjs` (Routen) – sie laufen weiter, solange das Standardziel Render bleibt.

## Rückweg
`server-ziel.js` zurück auf Render. Render bleibt eine Woche daneben stehen und wird erst danach abgeschaltet.

## Messwerte (Lasttest 07.12., Kampfwelt, Spieltakt, Server one.com Cloud server M, 4 vCPU)
- 250 Spieler: Takt sauber (p99 547 ms bei 500 ms Soll).
- 500 Spieler: p99 995 ms, spielbar.
- 1000 Spieler (alle im selben Gebiet): Takt gerät stark ins Wanken.
- Empfohlene Grenze je Welt: 250–300.
