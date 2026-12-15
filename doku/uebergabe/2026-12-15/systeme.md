# Übergabe Rolle **Systeme** → neuer Chat „Server & Systeme“ (Stand 15.12.2026, nach Build 106)

Bisherige Sitzung: `session_01TxcDgD1WWMr3RapebrCS9c`. Ältere Übergaben: `doku/uebergabe/systeme.md` (07.12.), Vorgänger auf `claude/systeme`.

## 1. Bereich und wichtige Dateien
- Server `realtime/server/src`: `welt.ts` (Nachrichten: salon, rede/antwort, bank …), `quests.ts` (Gespräche, Nia `salon_nia`), `adminstand.ts`, `mitspieler.ts`, `aussehen.ts`, `umstellung_robe.ts`.
- Systeme in `realtime/shared`:
  - **Daten-Overlays der Werkstatt:**
    - `stationen_orte.ts` liest `welt/stationen_orte.json`. Dort gilt: `ws_` legt neu an, `null` löscht, ein fehlender Schlüssel behält den Code-Wert; Salons stehen unter `salons`.
    - `npc_orte.ts` liest `welt/npc_orte.json`.
  - `handwerk.ts` (WERKSTAETTEN, `werkstattErreichbar` = Wandprüfung), `bank.ts` (Schalter und Bankier; `nahAnBank`/`nahAnBankkiste` mit Wandprüfung), `salon.ts` (SALONS, SALON_FIGUREN), `aussehen.ts` (Helden v5: FRISUREN_V5, OBERTEILFARBEN, Standard „leinen“).
  - `kartensymbole.ts` (SPIEL_SYMBOLE): Stationen und Skilling (Holz, Erz, Kräuter, Seelenlicht, Fanggrund) kommen aus den Daten. Gleiche Symbole werden gebündelt: Stationen im Umkreis 6, Banken 12, Skilling 10. `SPIEL_ARTEN` blendet die gebackenen Holz- und Minensymbole aus.
  - `karten.ts`: Werte je Lager gehen vor die Werte der Region.
- Werkzeuge:
  - `werkzeug/welt/stationen_verweise.mjs` erzeugt `welt/stationen_verweise.json` (verweise, objekte, geloescht) und `welt/skilling_verweise.json`; `--pruefen` vergleicht nur.
  - `werkzeug/karte_godot.mjs` schreibt `godot/hud/daten/karte.json`; Godot hängt das in `stationen_neu.sh` ein.
  - `werkzeug/weltzonen.py`: Lager je Lager über `radius`, `wandern` und `leine`; für Tests gibt es die Umgebungsvariablen `LAGER_DATEI` und `WELTZONEN_AUS`.
- Supabase: Migration 064 (Helden v5, Spalte `oberteil`) ist eingespielt.

## 2. Was gilt (Nutzerentscheidungen, soweit nicht in KANON)
- Die Werkstatt setzt, verschiebt und löscht Stationen und Skilling-Stellen über Daten, ohne Code. Vor dem Löschen warnt sie mit den Verweise-Listen.
- Es gibt kein Bankgebäude mehr, die Bank ist der Schalter (`<stadt>_bankschalter`, verschiebbar). Die Bank öffnet am Schalter und beim Bankier im Dialog. Durch Wände geht nichts (Bugfix 15.12.).
- Kartensymbole: Dicht stehende gleiche Stationen oder Stellen ergeben ein Symbol in ihrer Mitte. Ist die letzte Stelle weg, ist auch das Symbol weg.
- Nia steht als Figur am Salon. Die Salontür öffnet nichts mehr, das macht Godot.
- Das Web ist eingefroren: nur Bugfixe, keine neuen Funktionen im Web-Client.

## 3. Offen
- **Kollision an Stationen** (Entscheidung des Nutzers: nach Build 104, eigener PR): Die Felder unter Station und Modell sollen im Server-Raster (`karten.ts` weltRaster und `welt/raster.ts`) gesperrt werden, der Stehplatz bleibt frei.
  - Die Maße liefert `img/objekte3d/stationen_modelle.json` (#473).
  - Bei Schaltern und Kesseln ist x/y der Stehplatz, bei Werkstätten das Modell.
  - Risiko: Die Weg-Tests zu Stationen (werkstattErreichbar, Quest-Wege) können dadurch rot werden.
- Den **Tresen im Bank-Bauplan** entfernt die Rolle Welt.
- **#315 Etappe 2** (`claude/etappe2`) wartet auf das Wort des Nutzers. Danach kommt Task „Boss-Ansage: art und weite mitschicken“.
- `salon-ui` (Web-Browser-Test, „Nia begrüßt …“) ist auch ohne Änderungen rot. Das Web ist eingefroren, also nicht anfassen.

## 4. Stolperfallen
- Ein Test, der eine Stations-id fest nennt, braucht `node werkzeug/welt/stationen_verweise.mjs`, sonst wird `stationen-neu` rot. Das passierte bei #480.
- Die volle Suite (`node test/parallel.mjs`, ~13 Min) baut nach `echtzeit/` und `shared/weltzonen.ts`. Diese Dateien nie committen (`git checkout -- echtzeit/ realtime/shared/weltzonen.ts`). Während die Suite läuft, nicht den Zweig wechseln; lieber eine eigene Arbeitskopie mit `git worktree` nehmen.
- Browser-Tests brauchen `LANG=de_DE.UTF-8`, sonst schlagen Textprüfungen an englischen Texten fehl.
- In Tests, die per esbuild bündeln, gehört je Bündel ein eigener Dateiname, sonst liefert `import()` das alte Modul.
- Die CI zeigt oft ein rotes „server“ nur wegen eines abgebrochenen Doppellaufs („Server: cancelled“). Das ist kein echter Fehler. Die Integration fährt Sammelprüfungen, abgebrochene Läufe dort nicht selbst neu starten.
- Wackler unter Last: `betreten-ui`, `e4b-welt` (#467 hat ihn robuster gemacht), `quest01-ui` (zählt jetzt nur das Gelb des „!“).
- Migrationen: Immer eine neue Datei mit Rückbau und Test (`supabase/tests/0xx_*_test.sql`). Lokal mit Postgres 16 prüfen: Nachbildung plus Migrationen 001 bis n. Einspielen macht der Nutzer bzw. die Leitstelle.

## 5. Zweige
Gemergt, können weg:
- `claude/npc-orte`, `stationen-orte`, `stationen-neu`, `aussehen-v5`, `e4b-robust`, `bank-wand`, `skilling-symbole`, `skilling-verweise`, `lager-einstellbar`, `salon-nia`
- `trainingshose`, `herkunft-godot-app`, `position-konto`, `kontakt`, `lager-nachwachsen`, `rucksack-voll`, `quest-umrechnung`, `admin-bosskammern`

Behalten:
- `claude/etappe2` (#315 offen).
- `claude/systeme` (alte Übergabe und Hetzner-Vorbereitung, nicht in feature; vor dem Löschen prüfen).
- `claude/uebergabe-systeme` (diese Datei).
