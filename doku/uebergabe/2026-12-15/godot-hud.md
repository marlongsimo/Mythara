# Übergabe Godot-HUD (15.12.2026)

Rolle „Godot-HUD“ geht in „Godot-Spiel“ auf. Alles unter `godot/hud/`. Alle meine PRs (bis #501) sind gemergt, offen ist keiner.

## 1. Aufbau und Dateien
- **Fenster:** `hud/fenster_<name>.gd`, geöffnet mit `hud.fenster_oeffnen(datei, schluessel, daten)` (`hud/hud.gd`). `static func frei()` = Fenster platziert sich selbst, `testdaten(variante)` = Daten für Fototests. Überlagerungen (`aktionsmenue`, `tipp`) liegen über offenen Fenstern.
- **Theme:** `hud/riftmere.tres` wird NIE von Hand geändert, sondern aus `hud/theme/bauen.gd` erzeugt: `godot --headless --path godot -s res://hud/theme/bauen.gd` (Ausgabe „gespeichert riftmere.tres 0“). Rahmen/Knöpfe/Schriften/Farben als Varianten (`Wk…`, `Bank…`, `Jg…`). Bilder aus dem Web-Original liegen gebacken in `hud/theme/` und `hud/bilder/`; neue Bilder per Playwright aus `realtime/client` backen (Skripte nicht eingecheckt).
- **Maße:** Web-CSS-Punkte × 3 = Bildpunkte (`P := 3.0`), Entwurfshöhe 923 (`Skala`). `RTafel` (rtafel.gd) = Bausteine (label/knopf/panel/zierlinie).
- **Startbildschirme:** `willkommen.gd`, `figurenwahl.gd` (Heldeneditor, Basis für `fenster_salon.gd`), `anmeldung.gd`. `held_vorschau.gd` = 3D-Vorschau der Figur (baut selbst, spiegelt `main.gd _figur_bauen`).
- **Texte DE/EN:** `hud/texte/*.json` (Schlüssel = deutscher Text). Neue Texte gleich mit EN eintragen.
- **Daten:** `hud/daten/` (karte.json kommt jetzt von Systeme `karte_godot.mjs`, quest_texte.json von `hud/werkzeug/quest_texte.mjs`).

## 2. Was gilt
- Alles nur im **Querformat**. Vorbild ist ausschließlich das Riftmere-Original (`realtime/client`), nichts erfinden; Logik (rahmen.ts, aktionsmenue.ts …) mit übernehmen.
- **Keine Namensschilder** über Köpfen im Spiel; Name/Stufe/Gefahrenfarbe nur beim Ziel (Aktionsklick/Langdruck). Gefahrenfarbe wie `gefahr.gd`.
- **Langdruck/Rechtsklick** öffnet das Aktionsmenü (`figurenmenue.gd`, Format `{x,y,gruppen:[{kopf,farbe,aktionen:[{text,sym,tat,haupt}]}]}`). Handy-tauglich, große Ziele.
- Trefferzahlen über der Lebensleiste, XP-Drops nicht hinter dem Chat. Keine Wechselsperre der Ausrüstung im Kampf anzeigen. Abmelden gesperrt im Kampf + 15 s (`kampfzeit.gd`).
- **Bankkiste öffnet die normale Bank** (Entscheidung Nutzer), Salon nur über Nia (`salonrede.gd`).
- Edit nur kleine Änderungen in fremden Dateien (`main.gd`, `orte.gd`, `Netz.gd`); sonst Issue/Absprache mit Lead bzw. Darsteller.

## 3. Offen
- Quest-Abschluss-Rest (Großansicht Wahl, „Rucksack voll“), Todeshaufen-Restzeit, Tooltip/„Benutzen auf“, Pets (ohne Etappe), Wischen in Gruppe.
- Jagd (Fenster `fenster_jagd.gd`, Branch `claude/hud-jagd`, nur lokal) vertagt; Spezialangriff, Schmuck, Splitterstein, Gründer-Pet = Etappe 1, nicht gebaut.
- Bildsymbole für die Frisuren und Bärte (Editor zeigt nur Pfeile + Namen) – erst nach „weiter“ des Nutzers.
- Nia: Tipp in `main.gd _npc_antippen` und Salontür in `orte.gd` (Lead). Mehrere Salons: `Salonrede` nutzt immer die Daten von Nia.
- Sammelbuch vertagt, Heldenhalle gestrichen.
- Nichts davon wurde auf dem Gerät getestet, nur per Foto-Test und Startprüfung.

## 4. Stolperfallen
- **Startprüfung vor jedem Commit** (nach `godot --headless --import`): `xvfb-run -a godot --path godot --audio-driver Dummy --rendering-driver opengl3 --rendering-method gl_compatibility --quit-after 150 [-- offline n=0]`, Ausgabe nach „SCRIPT ERROR|Parse Error“ muss leer sein. „Variant inferred“ = Parse-Fehler → Typen schreiben.
- **Fotos:** `SICHER="99,0,99,19" WARTE=20 hud/test/foto.sh <szene.tscn> out.png 2532 1170 de [hud:<fenster>_<variante>]`. Fenster in Testszenen erst öffnen, wenn das HUD fertig ist (sonst zweiter Aufbau, siehe `salonrede_test.gd`). Gespeicherte Sitzung (`~/.local/share/godot/app_userdata/*/sitzung.cfg`) vor Start-Fotos löschen.
- **Merge-Konflikte:** `riftmere.tres` mit `--theirs` nehmen und neu erzeugen; `bauen.gd` beide Blöcke behalten; JSON-Textdateien Marker entfernen, Kommas prüfen, mit Python gegenprüfen.
- **Label** bricht in Containern nicht um → `RichTextLabel` oder `custom_minimum_size`.
- **Held v5-Modelle** sind meshopt-komprimiert; lokal mit `npx @gltf-transform/cli dequantize` entpacken. Oberteil-Texturen kopiert `bauen_daten.py` ins Paket.
- Godot-Importartefakte (`.uid`, `.import`) fremder Dateien nicht in eigene PRs legen.

## 5. Offene Zweige
Alle PRs gemergt. Lokal/nur gepusht ohne PR: `claude/hud-jagd` (nur lokal, WIP). Die übrigen `claude/hud-*` auf origin sind gemergt und können von der Integration aufgeräumt werden (`hud-abmelden`, `-admin`, `-aktionsmenue`, `-bankkiste`, `-bosswahl`, `-held5`, `-held5-editor`, `-langdruck`, `-leder`, `-nia`, `-npc-schilder`, `-quest-texte`, `-salon`, `-spielerkarte`, `-ueberblenden`, `-vorschau-fix`, `-willkommen-meldung`, `-wirkungen`).
