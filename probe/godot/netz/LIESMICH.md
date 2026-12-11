# netz/ – Godot-Netz (Besitzer: Godot-Netz, Zweig `claude/godot-netz`)

Verbindung, Anmeldung und Spieltakt der Godot-Fassung. Gleiche Nachrichten wie der Web-Client; Server und `realtime/` bleiben unverändert.

| Datei | Inhalt |
|---|---|
| `../autoload/Konto.gd` | Supabase per HTTP (Publishable Key): Anmelden (Benutzername oder E-Mail), Registrieren (wie `anmelden.html`), Sitzung verschlüsselt in `user://sitzung.cfg`, Token auffrischen, Abmelden, Konto löschen (`POST /konto/loeschen` wie `willkommen.html`) |
| `../autoload/Netz.gd` | WebSocket `?welt=1`, Kampfwelt der Region als Kanal (`K`/`K!`), Zustände im Spieltakt → `Spielzustand`, Laufen (`gehe_zu` → `{t:"lauf"}`), Stelle an die Welt (`pos`) |
| `delta_leser.gd` | Änderungen `{t:"zd"}` → voller Zustand (wie `shared/zdelta.ts`, Stufe 1) |
| `gleiten.gd` | Gleiten zwischen zwei Ticks, 1:1 wie `client/src/welt/gleiten.ts` (1,25 Ticks, Lauf-Nachlauf 1,6 Ticks, Sprung ab 6 Feldern) |
| `messung.gd`, `netz_anzeige.gd` | Takt-/Lauf-Messung und Debug-Anzeige (nur bei `Einstellungen.debug_hud`) |

**Für Welt/Figuren:** Jeder Eintrag in `Spielzustand.held/spieler/gegner` hat `pos` (Serverfeld), `von`, `t0`. Gezeigt wird eine Figur bei
`Netz.darstell_pos(eintrag)`, Laufanimation solange `Netz.laeuft(eintrag)`. Der Client sagt nichts voraus; Weg und Stelle rechnet der Server.
Darstellungs-Puffer: `Netz.darstell_puffer` (< 0 = wie Web, sonst 0,15/0,3/0,5 s, KANON 476).

## Test (ohne Hetzner)
Die Cloud lässt keine WebSockets nach außen, darum läuft der echte Server lokal gegen eine Supabase-Attrappe (Token-Prüfung geht ans echte Supabase):
```
cd realtime && npm ci && npx esbuild server/src/index.ts --bundle --platform=node --format=cjs --outfile=/tmp/server.js --external:bufferutil --external:utf-8-validate
node ../probe/godot/netz/test/supabase_attrappe.mjs &
PORT=8787 SUPABASE_URL=http://localhost:8799 SUPABASE_SERVICE_KEY=sb_secret_test SPIELTAKT=an node /tmp/server.js &
cd ../probe/godot && GT_NAME=<Testkonto> GT_PW=<Passwort> godot --headless --path . res://netz/test/netz_test.tscn -- --server=ws://localhost:8787/r1 [--jitter=250] [--puffer=0.3]
```
Zugangsdaten nur aus der Umgebung, nie in Dateien.
