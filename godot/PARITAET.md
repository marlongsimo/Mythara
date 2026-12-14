# Parität Web ↔ Godot, Plattformen und Umzug (Stand 14.12.2026, Rolle Godot-Lead)

Entscheidung des Nutzers (14.12.): Riftmere wird komplett auf Godot umgestellt, das Web-Spiel fällt danach weg, dann folgt ein radikales Aufräumen des Repos.
Schritt 1 = „Godot vollständig machen“ (das Web läuft bis dahin weiter). Diese Datei sammelt: **A** die Funktionsliste, **B** die Plattformen, **C** den Umzug-Plan.
Alles ist am Quelltext und an Dokus beurteilt, NICHTS am Gerät geprüft (Ausnahme: ausdrücklich genannt). „fertig“ heißt: die Umsetzung steht im Godot-Code.

## A) Funktionsliste Web ↔ Godot

| Teil | Datei | fertig | teilweise | fehlt | Quelle |
|---|---|---|---|---|---|
| Welt, Figuren, Kampf, Skilling, Orte, Kamera, Effekte | `paritaet/welt.md` | 51 | 31 | 17 | Lead (Untersuchung von Quelltext und Dateiköpfen) |
| Ton, Einstellungen, Anzeige, Ansichten, Konto, Kampagne, Steuerung | `paritaet/sonstiges.md` | 14 | 23 | 17 | Lead |
| HUD-Fenster und -Elemente | `hud/PARITAET_HUD.md` | 34 | 9 | 9 | HUD-Chat (Commit f237336030) |
| Netz und Server-Nachrichten | `paritaet/netz.md` | 41 | 14 | 30 | Darsteller (A), Zweig claude/paritaet-netz @7ef1b382 |

Summe: **140 fertig · 77 teilweise · 73 fehlt** (davon Netz 41 · 14 · 30). Die Zeilen sind nicht überschneidungsfrei (Gefahrenfarbe, Sprint, Salon, Karten stehen in mehreren Teilen); als Größenordnung brauchbar.

### Die 10 größten Lücken (mit Netz-Teil; Netz-Lücken: Gruppen (Gründen/Code/Beitreten, L), Jagdaufträge (L), Admin-Menüs Teleport/Spielstand (L), Welt-Spielerliste mit Arbeit anderer Spieler (M), Etappen/Stadtstufen, Salon, Pet, Schmuck/Splitterstein, Boss-/Kampfwelt-Instanzen (je M); Emotes und Bestenliste fand der Darsteller im Web-Client nicht – offene Fragen)
1. **Ton und Musik fehlen ganz** (kein Audio-Code, keine Datei, kein Bus; Musik-Schalter wirkt ins Leere). Lead, M–L.
2. **Spezial-Effekte der Angriffe, Waffen-Aufladung, Amulett** (spezialfx/aufladung/amulett) fehlen. Lead, L.
3. **Kampagne** (Kampagnen, Bosswahl, Heldenhalle, Quest-Abschlussfenster). Darsteller/HUD, L.
4. **Etappenbrowser, Splitternetz-Anzeige, Jagdaufträge** („etappen“-Nachricht wird nicht gelesen). Darsteller/HUD, M.
5. **Untergrund, Höhlen, Türme, Orts-Ein-/Ausgänge** (keine Weltdaten, nur die Oberwelt; Innenräume nur Waldmark). Lead, L.
6. **Wetter und lebendige Welt** (Schneesturm, Türflügel, Windmühlen-Drehung, Fahnen/Fackeln, Baumwind, Handwerker mit Hammer). Lead, M.
7. **Skilling-Feinheiten** (Kernschlag/Riss/Tau/Glut-Schnellmomente, Wellenkreise beim Fischen, Späne/Werkzeug und fremde Arbeit im Netz-Betrieb). Lead/Darsteller, M.
8. **Update-Countdown-Band, Filmmodus, Adminmenü, Wirkungsschilder unter der Minikarte.** HUD, S–M.
9. **Überkopf- und Fremdansichten** (Sprechblasen, NPC-/Händler-Namen, Pet-Verhalten). HUD/Darsteller, M.
10. **Prüfung am Gerät:** Minikarte (iPhone), Kamera-Ruckeln, Werkzeuggröße, Heimteleport/Wegstein gegen den Server, Vorspann bei „Ins Spiel“ – gebaut, aber ungeprüft. Alle Rollen.

Hinweis: Die Lückenliste vom 11.12. (`LUECKENLISTE.md`) ist überholt; Schiffe, Geschosse, Leichen, XP-Drops, Tat-Anzeige und Gefahrenfarbe stehen inzwischen im Code.

## B) Plattformen: Android, macOS, Windows (zusätzlich zu iOS)

Alle drei Workflows sind NEU, nur von Hand startbar (`workflow_dispatch`), ohne Auslöser bei Push (kein Bau ohne Wort des Nutzers). Alle bauen den Stand `claude/godot-probe` (Eingabe `quelle`), holen Godot 4.6.2 und die Export-Vorlagen von github.com/godotengine/godot-builds, nutzen für den Datenbau das gemeinsame Skript `godot/ci/daten_bauen.sh` (dieselben Schritte wie `ios-godot-probe.yml`, Ansicht „spiel“ = Godot-HUD ohne WebView) und laden das Ergebnis als Artefakt hoch. **STAND: nicht ausgeführt, nichts getestet** (kein Android-SDK, kein Mac, kein Windows in der Entwicklungsumgebung); der jeweils erste Lauf wird Fehler zeigen.

| Plattform | Workflow | Export-Preset | Ergebnis | Läuft auf |
|---|---|---|---|---|
| Android | `.github/workflows/android-godot.yml` | „Android AAB“ (neu, `[preset.5]`, Paketname `de.riftmere.godot`) und „Android“ (APK zum Testen, `de.riftmere.godotprobe`) | `riftmere.aab`, `riftmere-probe.apk` | ubuntu-latest, Java 17, Android-SDK |
| macOS | `.github/workflows/macos-godot.yml` | „macOS“ (universal, vorhanden) | `Riftmere-Mac.zip` (signiert/notarisiert nur mit Schlüsseln) | macos-26 |
| Windows | `.github/workflows/windows-godot.yml` | „Windows“ (vorhanden, `modify_resources=false`, Export von Linux ohne Wine) | `Riftmere-Windows.zip` mit der .exe | ubuntu-latest |

### Fehlende Schlüssel (nichts davon steht in Dateien; alle freiwillig, ohne sie gibt es nur Testfassungen)
- **Android / Play Store:** `ANDROID_KEYSTORE` (Schlüsseldatei .jks, base64), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (Standard „riftmere“) – dieselben Namen wie im Desktop-Build. Ohne sie ist die AAB nur Test-signiert und der Play Store lehnt sie ab. Der Upload geschieht von Hand in der Play Console; für einen automatischen Upload fehlt ein Dienstkonto (`GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`) – noch nicht eingerichtet, und ich habe bewusst keine Drittanbieter-Action dafür eingebaut.
- **Android, vor dem ersten Upload zu klären:** der endgültige **Paketname** (jetzt Platzhalter `de.riftmere.godot`; er ist nach dem Upload nicht mehr änderbar) und der Anzeigename.
- **macOS:** `APPLE_CERTIFICATE` (Zertifikat **„Developer ID Application“** als .p12, base64) + `APPLE_CERTIFICATE_PASSWORD` + `APPLE_TEAM_ID`; für die Notarisierung `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` (die vom iOS-Lauf sind schon da). Das „Apple Development“-Zertifikat der iOS-Läufe reicht NICHT für den Direktvertrieb. Für den **Mac App Store** wäre ein anderes Zertifikat („Apple Distribution“/„3rd Party Mac Developer Installer“) und eine Sandbox nötig – noch nicht vorbereitet; sagt, ob das Ziel ist.
- **Windows:** `WINDOWS_CERTIFICATE` (Code-Signing-Zertifikat .pfx, base64) + `WINDOWS_CERTIFICATE_PASSWORD`. Ohne sie ist die .exe unsigniert (SmartScreen-Warnung bei jedem Download).
- **Hinweis Android-SDK:** der Workflow installiert `platforms;android-35`, `build-tools;35.0.1`, `ndk;28.1.13356709`, `cmake;3.10.2.4988404`. Verlangt Godot 4.6.2 etwas anderes, nennt der erste Fehler die richtige Version.

### Weitere offene Punkte Plattformen
- App-Symbole, Startbild, Berechtigungen und Store-Texte (Android/Mac/Windows) sind nicht vorbereitet; die Presets haben noch keine Symbole (`launcher_icons/*`, `application/icon` leer).
- Linux-Export-Preset ist vorhanden, aber ohne Workflow (nicht verlangt).
- `ios-godot-probe.yml` und der neue Daten-Skript `ci/daten_bauen.sh` doppeln einander; später soll iOS auf das Skript umgestellt werden (nicht jetzt: kein Eingriff in den laufenden iOS-Weg ohne Wort).

## C) Umzug-Plan: von `godot` auf `claude/godot-probe` in den Hauptstand (NOCH NICHT UMSETZEN)

### Ausgangslage (gemessen)
- Godot liegt **nur** auf dem Zweig `claude/godot-probe` im Ordner `godot/` (1455 eingecheckte Dateien, ca. 70 MB; davon `hud/` 1055 Dateien (Theme/Bilder), `daten/` 172 (Weltdaten/Texturen, erzeugt und eingecheckt), `netz/` 69, `haus/` 42, `skripte/` 32, `webansicht/` 22, `export/` 10).
- Der Zweig enthält den kompletten Stand von `feature/realtime-engine` (regelmäßig eingemergt, aktuell 0 Commits dahinter) und **außerhalb von `godot` nur die fünf Godot-Workflows** (`ios-godot-probe.yml`, `ios-godot-riftmere.yml`, `android-godot.yml`, `macos-godot.yml`, `windows-godot.yml`). Ein Merge `claude/godot-probe → feature/realtime-engine` fügt also nur einen neuen Ordner und fünf Workflow-Dateien hinzu: **keine Konflikte mit dem Web-Spiel**.

### Was den Web-Betrieb stören könnte – und warum es nicht tut
- `tests.yml` läuft nur bei Änderungen in `realtime/**`, `supabase/**`: Godot löst ihn nicht aus. `modelle.yml` prüft `img/**/*.glb`: die Godot-Modelle liegen unter `godot/modelle/` (nicht eingecheckt, in `.gitignore`). `welt-live.yml` (alle 15 Minuten) baut Server/Web nach `main`/Hetzner und liest `godot` nicht.
- Die Godot-Workflows haben **keinen Auslöser auf `feature/realtime-engine`** (Push-Auslöser nur `claude/godot-probe`, die neuen nur von Hand); sie müssen vor dem Merge so bleiben oder auf den neuen Pfad zeigen.
- **CLAUDE.md** verlangt „erzeugte Dateien nicht von Hand committen“: `godot/daten/` (172 Dateien) ist erzeugt, aber eingecheckt, weil der Welt-Dump (`export/dump.mjs`) den laufenden Server liest. Vor dem Umzug klären: entweder als „Quelle/Schnappschuss“ in CLAUDE.md erlauben (Ausnahme „Godot-Daten“) oder die Daten per Workflow erzeugen und nicht einchecken (mehr Arbeit, sauberer).

### Schritte
1. **Vorbereiten (auf `claude/godot-probe`, jeweils `[skip ci]`):**
   - Ein gemeinsames Pfad-Modul statt sechs Kopien von `WURZEL = …"..", ".."` (`bauen_*.py`, `haus/*.py`, `export/*.mjs`, `netz/werkzeug/*`): `pfade.py`/`pfade.mjs` sucht die Repo-Wurzel (Datei `CLAUDE.md` aufwärts), unabhängig von der Tiefe des Ordners. Damit ist der spätere Ortswechsel ein Einzeiler.
   - `ios-godot-probe.yml` auf `ci/daten_bauen.sh` umstellen (ein Datenbau für alle Plattformen).
   - Aufräumen: `godot/webansicht/` (WebView-Brücke, 22 Dateien) und der „web“-Zweig im iOS-Workflow entfallen mit dem Web-Spiel (erst NACH der Entscheidung zum Web-Ende löschen).
2. **Merge in den Hauptstand (ein PR, Integration mergt, Wort des Nutzers):** `claude/godot-probe → feature/realtime-engine`. Danach liegt Godot in `godot/` im Hauptstand; die Workflows laufen weiter von Hand bzw. bei Push auf den **neuen** Zweig (Auslöser anpassen: `branches: [feature/realtime-engine]`, `paths: ["godot/**", …]` oder bei neuem Ort).
3. **Ordner verschieben, EIN Schritt in einem eigenen PR:** `git mv godot godot`. Ich empfehle den Namen **`godot/`** auf der Wurzel. **`client/` würde mit `realtime/client` (Web-Client) verwechselt**, solange das Web nicht gelöscht ist; nach dem Web-Ende kann `godot/` in `client/` umbenannt werden, falls gewünscht. Dabei ändern sich:
   - alle `godot`-Pfade in den fünf Godot-Workflows (`paths`, `working-directory`, Artefaktpfade) – grob 40 Zeilen;
   - `WURZEL` in den Datenbau-Skripten (nur wenn Schritt 1 nicht gemacht wurde): Tiefe 2 → 1, `haus/*.py` 3 → 2;
   - `export_presets.cfg`/`project.godot` brauchen keine Änderung (alles `res://`);
   - Verweise in Dokus (`doku/`, `LIESMICH.md`, CLAUDE.md-Tabelle „Wer was ändert“: neue Zeile „Godot-Client | godot/“).
4. **Datenbau-Abhängigkeiten, die bleiben müssen, solange sie genutzt werden:** `realtime/shared` (TS-Quellen → `handwerk.json`, `gegnerstufen`, `schiffe` …, über esbuild aus `realtime/node_modules`), `realtime/welt` (Weltdaten, Gegner-/Tierplätze), `img/figuren-echt3d`, `img/objekte3d`, `img/echtzeit`, `echtzeit/welt3d` (Chunk-Dump der Welt). Wird beim „radikalen Aufräumen“ `realtime/client`/`echtzeit` gelöscht, müssen diese Quellen vorher in den Godot-Ordner kopiert werden (Weltdaten- und Modellquellen sind die wertvollen), oder der Datenbau liest sie aus einem verbleibenden Ordner (`quellen/`). Server (`realtime/server`) und `shared` bleiben ohnehin.
5. **Workflows nach dem Umzug:** Godot-Builds (iOS/Android/macOS/Windows) bleiben von Hand startbar; ein neuer Workflow „Godot-Tests“ (Startprüfung online/offline, Modellprüfung, `pruefe_werkzeug`, `dfix`/`dtreff`) kann bei jedem Push laufen. Die Pipeline „Welt live“ (Server + Web nach `main`) wird mit dem Web-Ende abgeschaltet oder auf das Godot-Spiel (statt `echtzeit/`) umgestellt – das ist eine eigene Entscheidung.
6. **Reihenfolge für das Aufräumen (Vorschlag):** (a) Godot vollständig machen (Schritt 1, diese Liste), (b) Plattform-Läufe gegenprüfen, (c) Merge in den Hauptstand, (d) Ordner verschieben, (e) Web abschalten (Server/Hetzner-Teil bleibt), (f) Repo-Aufräumen (`js/`, `css/`, `echtzeit/`, Phaser-Altbestand, `prototyp/`, `desktop/`, `app/` …), (g) `fabrik/` (2,4 GB) und `img/` (500 MB) in Quelle/Erzeugnis trennen.

### Risiken
- Der gemeinsame Zweig mischt ständig `feature/realtime-engine` ein; solange das Web-Spiel läuft, bleiben beide Zweige synchron (heute 0 Commits Abstand), ein Merge ist jederzeit konfliktarm.
- `daten/` (21 MB eingecheckt, regelmäßig neu erzeugt) und `hud/` (26 MB Bilder/Theme) bläht die Historie auf; vor dem Merge entscheiden (siehe oben).
- Gebaute Dateien und Geheimnisse bleiben draußen (Regeln aus CLAUDE.md gelten unverändert).

## Vor dem ersten Store-Release (von der Leitstelle, 14.12.)
- **Getrennte Nachlade-Kanäle:** Jeder iOS-Build setzt heute den Zeiger `godot/ios/aktuell.json` (`ci/hochladen.sh`, Schritt „Pakete dieses Builds nach R2“). Ein Probe-/Test-Build würde damit auch die Inhalte der echten App bei allen Spielern umstellen. Vorgesehen: `godot/ios/probe/aktuell.json` und `godot/ios/live/aktuell.json` (oder je Bundle-ID); die echte App liest nur den live-Zeiger, den nur die Riftmere-Fassung oder ein ausdrücklicher Lauf setzt. Nicht eilig, solange es nur die Probe gibt; Pflicht vor dem ersten Store-Release.
