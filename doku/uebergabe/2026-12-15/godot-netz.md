# Übergabe Godot-Darsteller / Netz (15.12.2026)

Rolle geht in „Godot-Spiel“ auf. Alles Folgende liegt unter `godot/` (Autoloads `Netz.gd`, `Konto.gd`, `Spielzustand.gd`; Figuren `figuren/`, `skripte/`; Netz-Hilfen `netz/`). Ausführlich: `godot/netz/LIESMICH.md` (je Paket ein Abschnitt) und `godot/paritaet/netz.md` (Stand teils veraltet).

## 1. Was da ist
- **Netz** (alles live gegen den Server getestet, je Paket ein Test unter `godot/netz/test/`): Welt-Verbindung, Kampfkanal, Folgen/Gegner-Info/Bank, Spezialangriff, Spielerliste (`welt_spieler`, Arbeit/Pet anderer), Kampfwelten und Boss-Instanzen, Soziales (Freund-Anfrage live, zu Freund), Status (Update-Band, Etappen, Stufe, Film), Salon, Pets, Admin-Welt (Befehle, Ziele, Teleport), Gebet, Gerätesperre und Inaktivität.
- **Datenskripte** `netz/werkzeug/*.mjs` erzeugen die `netz/*.json` aus `realtime/shared/*.ts` (nicht von Hand ändern). In einem frischen Worktree: `ln -s <Hauptrepo>/realtime/node_modules realtime/node_modules` (nie `git add`).
- **Kampfdarstellung:** `figuren/kampf.gd` (Angriffs-/Treffer-Clip, Drehung zum Ziel über `blick_ziel`/`blick_bis`), angewendet in `figuren/figuren.gd`; Trefferzahlen/Lebensbalken `hud/ueberkopf.gd`. Kampfstil und Autoangriff schickt `Netz.kampfeinstellungen_senden()` bei „hallo“ und Waffenwechsel (liest `user://hud_kampf.cfg` des HUD).
- **Animationen:** Held-v5-Körper `img/figuren-echt3d/held5/`, Clips in einer Bibliothek. Gehen/Laufen wählt `figuren._bewegungsclip` nach geglätteter Geschwindigkeit (2 Felder/s gehen, 4 Sprint, Schwelle 3). Kampfclips: `stich`, `hieb1h`, `hieb2h`, `bogen`, `zauber_stab`, `angriff`, `treffer`.

## 2. Was gilt (Nutzerentscheidungen)
Kein Gast-Modus, keine Emotes, Bestenliste nur auf der Website, Kampagnen bleiben aus, Gruppen gestrichen. Inaktivität wie im Web: 5 Minuten, danach Willkommensseite (Konto bleibt angemeldet, Welt-Verbindung getrennt). Ein Konto, ein Gerät (Server `sitz.ts`, Code 4410). Je Konto ein Held (Klasse aus der Startwaffe). Kein Held-Wechsel im Spiel. Nur die Integration mergt; Godot-PRs nur mit grünem „Godot prüfen“.

## 3. Offen
- **Vertagt (Nutzer):** Sammelbuch (Netz fertig auf `claude/netz-sammelbuch`, PR #455 offen, nicht mergen), Jagdaufträge, Splitterstein/Schmuck (Etappe 1).
- **Liegengeblieben bis „weiter“:** Quest-Schritt-Texte in `quests.json`, Fertigkeiten-/Berufe-Anzeigewerte, Messwerte/Telemetrie (`bildzeit`, `ladezeit`, `leben`).
- **Nicht live belegt:** gefüllte Kapelle (Questschalter), echter Boss-Eintritt, Admin mit Admin-Konto, Spielstil-Wirkung auf XP (Server meldet den Stil nicht zurück), echter Handy-Hintergrundlauf, Import der Held-v5-GLBs aus #485 im gebauten Spiel (hier nicht importierbar).

## 4. Stolperfallen
- **Float-IDs:** `JSON.parse_string` liefert Zahlen als Float. `Dictionary.has(12.0)` trifft den Schlüssel `12` NICHT, und `str(12.0)` ist `"12.0"` (Knoten `Gegner_12.0` gibt es nicht). Server-IDs immer mit `int()` umwandeln (Ursache der fehlenden Angriffsanimation, Blickrichtung und Trefferzahlen in Build 104).
- **Server-Blick** ist `atan2(dy, dx)`; Godot braucht `rotation.y = atan2(cos, sin)` (`blick_rot` in `Netz._eintrag`).
- **`-loop`-Clips:** Dauer-Clips heißen im GLB `<name>-loop`; Godot entfernt das Suffix beim Import und setzt den Loop-Modus (in 4.6.2 nachgewiesen), der Code nutzt weiter `ruhe`, `gehen` …
- **Inaktivität:** Spieluhr (`get_ticks_msec`) steht auf Handys im Schlaf; `Netz._untaetig_ms()` nimmt zusätzlich die Wanduhr. Im Hintergrund KEINE `pos`-/`da`-Lebenszeichen (sonst hält der Client die Verbindung offen); `puls` zählt beim Server nicht. Abmelden nur mit Close-Grund `abmelden`, sonst bleibt das Konto bis zur Frist belegt.
- **Merge-Fallen:** Netz.gd/Spielzustand.gd werden von vielen berührt; einmal zerriss ein Merge den `match` (Parse-Fehler, #447). Vor jedem Push `godot --headless --path . --quit` und den eigenen Test. Commits mit `[skip ci]` lösen „Godot prüfen“ NICHT aus – für PRs weglassen.
- **Test-Aufbau Cloud:** `node godot/netz/test/relais.mjs 8788` (Relais zum Server), Tests mit `-- --server=ws://localhost:8788/r1`; zwei Geräte = zwei Prozesse mit eigenem `XDG_DATA_HOME`. Held nur mit frau/pferdeschwanz/ohne/dunkelbraun/hell erstellbar. Testkonten am Ende löschen. Worktrees sind groß (3,5 GB): fertige entfernen.

## 5. Offene Zweige
- `claude/netz-sammelbuch` (PR #455, vertagt, liegen lassen).
- `claude/darsteller` (Web-Client, Darsteller-Schnittstelle bis `1ca28a15`, gepusht, nie als PR; nur auf ausdrückliches Nutzerwort). Lokal ungepusht liegt im Hauptcheckout eine ungetestete Web-Änderung „Arbeit als Dauerzustand“ (4 Dateien unter `realtime/client/src/welt3d/`): auf Anweisung der Leitstelle NICHT pushen.
- Alle übrigen Netz-Zweige sind gemergt und können gelöscht werden.
