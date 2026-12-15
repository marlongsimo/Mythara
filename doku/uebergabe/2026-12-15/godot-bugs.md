# Übergabe Godot-Bugs (15.12.2026)

Hauptübergabe: `godot/FEHLERLISTE.md` (Übersichtstabelle oben: Ursache, Zuständig, Stand, PR). Hier nur Arbeitsweise und Stolperfallen.

## Fehler eingrenzen
- **Ursache belegen, nicht raten.** Erst im Code/den Daten messen (Web-Code unter `realtime/client/src`, Server unter `realtime/server/src` und `shared/`). Beispiele: B1 per Rechnung (alle 12 Innenfelder im Radius der Lesetexte), Jori per Durchlauf der echten `questbau.ts` mit esbuild (`realtime/node_modules/.bin/esbuild x.ts --bundle --platform=node`).
- **Godot im Container:** 4.6.2 Linux laden, headless: `godot --headless --path godot res://ci/<test>.tscn`. Nach neuen Dateien/`class_name`: einmal `--import`, sonst melden Parse-Prüfungen „Identifier not declared“ (Klassen-Cache).
- **Ganzes Projekt prüfen:** `godot --headless --path godot --quit-after 90 -- offline` und auf `SCRIPT ERROR`/`Parse` filtern.
- **Tests ohne Server:** Tests unter `godot/ci/` (Muster: Szene + Skript, `get_tree().quit(fehler)`), HUD-Attrappen mit `fenster_oeffnen`, Autoloads direkt füttern (`Spielzustand.held = {...}; held_geaendert.emit()`), `Netz._npcs_setzen()` liest nur Dateien. Ohne Verbindung kein Server-Antwortweg: Serverlogik separat mit esbuild prüfen.
- Gerätechecks (Optik, Touch) kann der Container nicht; im Bericht „am Gerät prüfen“ vermerken.

## Stolperfallen
- Weltkoordinaten: Godot-Felder = Welt − 6400 (Netz) bzw. Minikarte = Held + (5952, 4960).
- JSON-Zahlen können Float sein (Ids): vor Schlüsselvergleich `int()`.
- Zweisprachige Godot-Texte „DE | EN“: nur über `Tx.t`/`Tx.wahl` anzeigen.
- `orte.gd`-Treffer: Reihenfolge in `main._ziel_setzen` (Gegner, Stellen, NPC, Quests, Orte, Boden) – ein früher Treffer schluckt den Bodentipp.
- Zweige immer von `origin/feature/realtime-engine` anlegen und nicht losgelöst (detached) committen (Verlust von #476: nur der Eintrag kam an). Vor PR `git branch --show-current` und `git log` prüfen.
- Generierte Daten (`godot/daten/`, `netz/*.json`) nicht von Hand; `netz/werkzeug/haendler.mjs` erzeugt `netz/haendler.json` + `hud/texte/haendler.json` (braucht `realtime/node_modules`).

## Offene Zweige/Punkte
- `claude/fehlerliste-fa-fb`: veraltet (Inhalt in #479/#509 aufgegangen), kann weg.
- Offen laut Liste: Jori „Hier ist niemand.“ (nicht reproduziert), F2–F5 (Godot-Lead), alte Tresen/Weltdaten (Lead), Gerätechecks F-A, B6, B7-Optik, Gehörprüfung Schritte „Holz“ und Dorf-Mix (Ton).
- Ton: nur CC0; `godot/ton/QUELLEN.md` pflegen.
