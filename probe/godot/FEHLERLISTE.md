# Fehlerliste Godot-App (Rolle Godot-Bugs)

Format je Eintrag: Befund · Ursache · Zuständig · Stand · Build.

## F1 – „Sprechen: Anselm“ bei Tipp auf freien Boden (Waldmark-Markt)
- **Befund:** Build 87. Tipp auf freien Boden links neben einem Marktstand → Aktion „Sprechen: Anselm“, der Held läuft in die andere Richtung. Anselm steht am anderen Ende des Dorfs.
- **Ursache:** noch nicht belegt. Geprüft und ausgeschlossen (Quelltext): Koordinaten Godot↔Seite (±6400, `_css`/`_aus_css`), Treffer-Paket-Abgleich `figurenAm` (gleicher px/py, Toleranz 2), Bodenpfad `anStelle(b)` (Quest-Radius 1,3 Felder, Anselm weit weg). Übrig: Die Liste `fig` des Treffer-Pakets enthält `npc:<Anselm>`, weil Godots Figur dieser id dort steht bzw. ein Rahmen sie trifft, während die Seite sie am anderen Ende führt (Godot-Figur und Seitenstelle gehen auseinander), oder die Brücke legt ein Paket für falsche Koordinaten ab. Entscheidet das Treffer-Log (siehe Stand).
- **Zuständig:** offen (Godot-Lead, wenn die Godot-Figur falsch steht; Brücke/Darsteller, wenn die Seite die Stelle falsch führt).
- **Stand:** Diagnose erweitert (Zweig `claude/godot-bugs`): `tipp`/`lang` melden jetzt je getroffener Figur den Godot-Ort (`id@x,z`); die Brücke meldet die Seitenstelle und den Abstand zum Boden-Treffer (`Treffer …` in `__rmTreffer()`). Ein Tipp auf die Stelle genügt, danach beide Zeilen vergleichen.
- **Build:** 87 (Fehler); Diagnose ab nächstem Build.

## F2 – Held gleitet nach einigen Schritten ohne Lauf-Animation (Godot-Lead)
- **Befund:** Build 89. Der Held läuft ein paar Schritte mit Animation, dann gleitet er ohne Animation weiter.
- **Ursache:** `main.gd _anim` stellte nur die beiden Standard-Clips `ruhe`/`lauf` der Figur auf Schleife. Der Darsteller wählt aber je Waffenklasse Varianten (`gehen_2h`, `gehen_bogen`, `gehen_buch`, `laufen`, `laufen_*`); die liefen einmal durch (~1 s) und standen dann. Dazu konnte eine Einmal-Bewegung (`ueber`, z. B. angriff) die Geh-Animation überdecken, solange die Figur noch fuhr.
- **Fix:** Alle Clips mit Präfix gehen/laufen/ruhe/hieb/angeln/werk_/schild_laufen/block laufen in Schleife; solange die Seite die Figur bewegt (Ziel offen oder 260 ms Nachlauf), hat die Geh-/Lauf-Animation Vorrang vor jeder Einmal-Bewegung.
- **Beleg:** Selbsttest `dfix` – „Clips ohne Schleife nach _anim: keine (ok)“; „während Gehen läuft Clip gehen“ (trotz gesetztem `angriff`).
- **Stand:** behoben, Build 92.

## F3 – Hieb-Animation (Bergbau) startet zu früh (Godot-Lead)
- **Befund:** Build 89. Beim Bergbau startet die Hieb-Animation schon beim Losgehen, vor dem Ankommen an der Ader.
- **Ursache:** Godot spielte `fa{was:"beil"|"werken"|"angeln"}` sofort, auch wenn die Seite den Befehl noch während der Anlaufphase schickt.
- **Fix:** `fa` beil/werken/angeln wird ignoriert, solange die Figur mehr als 0,35 Felder vom Ziel entfernt ist (unterwegs); am Standplatz spielt er im Takt der Server-Befehle. Kein Werkzeug in der Hand beim Anlaufen.
- **Beleg:** `dfix` – „beil unterwegs → Werkzeug in der Hand: false“, „beil am Standplatz → true“.
- **Stand:** behoben, Build 92. Falls die Seite den Befehl SELBST zu früh schickt (vor dem Ankommen), liegt der Rest bei Brücke/Darsteller – dann bitte Sende-Zeitpunkt der Seite prüfen.

## F4 – Gefällter Baum: Stumpf so groß wie der Baum (Godot-Lead)
- **Befund:** Build 89. Der Stumpf ist so breit wie die Baumkrone und mannshoch.
- **Ursache:** `skilling.gd _bauen` skalierte das Leer-Modell auf die SOLL-Höhe des Baums (2,47 m). Im Web bekommt es den Maßstab des vollen Modells (`sammeln3d.ts`: gleicher Faktor f).
- **Fix:** Leer-Modell übernimmt `inst.scale` des vollen Modells (gilt auch für leere Erzadern/Pflanzen).
- **Beleg:** `dfix` – „Baum 2,47 m, Stumpf 0,85 m“.
- **Stand:** behoben, Build 92.

## F5 – Beschriftungen am Boden überlagern sich („TRAININGS“ über „LEDERPANZER“, „EICHENSTAMM“ über SOLO-Knopf)
- **Befund:** Build 89 (Screenshot des Nutzers).
- **Ursache:** Godot zeichnet keine Boden-Beschriftungen; die Namen kommen von der Seite (Boden-Beutelisten/Anzeigen der Seite, `bd`). Godot meldet nur `bd`-Stellen.
- **Zuständig:** Brücke/Godot-Bugs: Anordnung der Seitenbeschriftung bei Godot-Betrieb (Web ordnet sie über die Bildschirmprojektion an; die Godot-Kamera-Matrix `kam[16]` kommt jede 2. Frame). Prüfen: Position der Namen nach `aufEbene()` und ob Höhen `fig:{id:y}` auch für Bodenstellen gesendet werden müssten.
- **Stand:** offen.
