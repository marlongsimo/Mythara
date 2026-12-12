# Fehlerliste Godot-App (Rolle Godot-Bugs)

Format je Eintrag: Befund · Ursache · Zuständig · Stand · Build.

## F1 – „Sprechen: Anselm“ bei Tipp auf freien Boden (Waldmark-Markt)
- **Befund:** Build 87. Tipp auf freien Boden links neben einem Marktstand → Aktion „Sprechen: Anselm“, der Held läuft in die andere Richtung. Anselm steht am anderen Ende des Dorfs.
- **Ursache:** noch nicht belegt. Geprüft und ausgeschlossen (Quelltext): Koordinaten Godot↔Seite (±6400, `_css`/`_aus_css`), Treffer-Paket-Abgleich `figurenAm` (gleicher px/py, Toleranz 2), Bodenpfad `anStelle(b)` (Quest-Radius 1,3 Felder, Anselm weit weg). Übrig: Die Liste `fig` des Treffer-Pakets enthält `npc:<Anselm>`, weil Godots Figur dieser id dort steht bzw. ein Rahmen sie trifft, während die Seite sie am anderen Ende führt (Godot-Figur und Seitenstelle gehen auseinander), oder die Brücke legt ein Paket für falsche Koordinaten ab. Entscheidet das Treffer-Log (siehe Stand).
- **Zuständig:** offen (Godot-Lead, wenn die Godot-Figur falsch steht; Brücke/Darsteller, wenn die Seite die Stelle falsch führt).
- **Systematischer Versatz geprüft (Leitstelle, 12.12.):** (1) Maßstab/(2) Ursprung: Treffer-Rechtecke und Tipp-Punkt entstehen beide in Godots Viewport-Koordinaten (stretch canvas_items/expand, Viewport = Fensterseitenverhältnis, kein Letterbox); CSS-Wert (`_css`) dient nur dem Abgleich px/py mit der Seite → kein Einfluss auf die Trefferwahl. (4) `stelleAmSchirm` im App-Betrieb rechnet nicht mit kam[16], sondern nutzt `figurenAm`; kam[16] betrifft nur Schilder und `kampfAmSchirm`/`spielerBei`. Offen (3): Rechteckgröße der Stellen (Union der 8 Modellecken, +10 px) – die Diagnose meldet jetzt `id[BreitexHöhe]`, dazu pos/css/vp/fenster/seite.
- **Fix (Leitstelle: Angleichen ans Web):** Trefferflächen für Figuren und Stellen sind jetzt die Säule am Fußpunkt wie in `stelleAmSchirm`/`kampf3d.amSchirm` (Breite min. 20 CSS-px, Radius, 0,35/0,4·Höhe; Ränder oben −8/unten +12 CSS-px; NPC 2,2 hoch r 0,45; Stellen Modellhöhe ≤6, r 0,8), Maße in CSS-Pixel über Viewport/Seitenbreite in Godot-Bildpunkte umgerechnet. `darsteller.gd` `_saeule()`. Nicht am Gerät geprüft.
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
- **Befund Godot-Bugs:** Die Seite platziert die Namen im Godot-Betrieb wie im Web: `schildAn(nm, d, x, hoehe+0.75, y)` über `aufEbene()` (kam[16]); CSS `.ez-name3d` ist `nowrap`, kein Umbruch. Eine Überlappungsvermeidung gibt es auch im Web nicht: liegen mehrere Gegenstände auf demselben Feld (Training-Set), stehen ihre Schilder an derselben Stelle übereinander. Godot ist unbeteiligt. Vorschlag (Darsteller, `spielwelt.ts` bodenZeichnen): Schilder je Feld nach Reihenfolge um ~0,3 Höhe staffeln. „EICHENSTAMM über SOLO-Knopf“ ist ein HUD-Z-Order-Thema (Schilderebene über HUD): Prüfung bei der Brücke.
- **Z-Order (Brücke):** Nach den Stapelregeln liegt die Schilderebene unter dem HUD (`.ez-ebene3d` z=1 in `#ez-feld`, fixed; `#ez-kampfart` z=6/3 danach); belegt im Chromium-Test. Messung am Gerät fehlt: im Bau `web.js("__rmStapel(x,y)")` am SOLO-Knopf abfragen (Zeile an Brücke). Bis dahin keine Änderung.
- **Stand:** Überlappung: Fix bei Darsteller offen. Z-Order: wartet auf Gerätemessung.

## F6 – Rüstung/Helm am eigenen Helden nicht sichtbar (seit Build 84, auch 89)
- **Befund:** Held zeigt nur Grundkleidung plus Schwert und Schild, keine angelegte Rüstung, kein Helm.
- **Ursache (belegt):** Die Seite schickt `teile = angelegteEbenen()` = die `ebenen`-Namen der Gegenstände (z. B. `ruestung.brust.eisenwacht`). `Aussehen.ausr_aus_teilen` verlangte aber, dass ALLE Teile-Dateinamen aus `daten/ausruestung.json` gesendet wurden (z. B. `ruestung.brust.plattenpanzer.selten`; die Datei trägt die „ersetzt“-aufgelösten Namen). Abgleich aller 64 Gegenstände mit Ebenen aus `shared/gegenstaende.ts` (@f63b1e252) gegen die json: 14 passen nicht (lederpanzer, magiepanzer, eisenwacht + Helm + Beinschienen, jäger*, magier*, raben*), alle anderen (Eid-Waffen, Plattenpanzer.mythisch …, Name gleich) passen. Die Selbsttests liefen mit den Teile-Namen und blieben deshalb grün.
- **Zuständig:** Godot-Lead (Empfänger/Werkzeug, `figuren/aussehen.gd`, `bauen_ausruestung.py`).
- **Behoben (Zweig `claude/godot-bugs`):** `bauen_ausruestung.py` schreibt je Gegenstand zusätzlich `ebenen`; `ausr_aus_teilen` nimmt einen Gegenstand an, wenn alle seine Ebenen ODER alle seine Teile-Namen gesendet wurden. `daten/ausruestung.json` entsprechend nachgetragen (die Pipeline erzeugt sie ohnehin neu). Simulation über alle Gegenstände: jeder wird einzeln erkannt; Volloutfit Eisenwacht+Schwert+Schild ergibt Brust, Beine, Kopf, Waffe, Nebenhand.
- **Stand:** Fix liegt vor, nicht auf dem Gerät getestet (kein Godot im Container). Prüfung am Gerät: Eisenwacht-Set anlegen.
- **Build:** 84–89 betroffen.

## F7 – Erster Takt beim Sammeln ohne Hieb-Animation
- **Befund:** Gibt es an einer Sammelstelle sofort im ersten Takt Ertrag, läuft keine Hieb-Animation.
- **Ursache (belegt):** Die Reihenfolge ist richtig: Server sendet je Takt zuerst `hieb`, dann den Ertrag (`sammeln.ts:136`); die Seite schickt bei `hieb` `fa{beil}`. Der Ertrag ändert das Inventar → `ez-inventar` → `figur.ausruesten(...)`. Der Empfänger baute den Helden bei JEDEM `ausruesten` neu (`_fweg` + `_fig_bauen`), auch ohne Änderung der Teile: laufender Hieb und Werkzeug in der Hand gehen verloren. Im Web gibt es das nicht (three-Figur liest die Quelle selbst).
- **Zuständig:** Godot-Lead (`darsteller.gd` `_fa` „ausruesten“).
- **Behoben (Zweig `claude/godot-bugs`):** Ist der berechnete Figurenschlüssel (`_art_key`) unverändert, wird nicht neu gebaut. Zusätzlich: ein wegen „unterwegs“ ignorierter Hieb (beil/werken/angeln) wird gemerkt (1,5 s) und beim Ankommen nachgeholt.
- **Stand:** Fix liegt vor, nicht auf dem Gerät getestet. Prüfung: Baum fällen, Ertrag im ersten Takt, Hieb sichtbar.
- **Build:** alle mit Darsteller-Betrieb.
