# Fehlerliste Godot-App (Rolle Godot-Bugs)

Format je Eintrag: Befund · Ursache · Zuständig · Stand · Build.

## F1 – „Sprechen: Anselm“ bei Tipp auf freien Boden (Waldmark-Markt)
- **Befund:** Build 87. Tipp auf freien Boden links neben einem Marktstand → Aktion „Sprechen: Anselm“, der Held läuft in die andere Richtung. Anselm steht am anderen Ende des Dorfs.
- **Ursache:** noch nicht belegt. Geprüft und ausgeschlossen (Quelltext): Koordinaten Godot↔Seite (±6400, `_css`/`_aus_css`), Treffer-Paket-Abgleich `figurenAm` (gleicher px/py, Toleranz 2), Bodenpfad `anStelle(b)` (Quest-Radius 1,3 Felder, Anselm weit weg). Übrig: Die Liste `fig` des Treffer-Pakets enthält `npc:<Anselm>`, weil Godots Figur dieser id dort steht bzw. ein Rahmen sie trifft, während die Seite sie am anderen Ende führt (Godot-Figur und Seitenstelle gehen auseinander), oder die Brücke legt ein Paket für falsche Koordinaten ab. Entscheidet das Treffer-Log (siehe Stand).
- **Zuständig:** offen (Godot-Lead, wenn die Godot-Figur falsch steht; Brücke/Darsteller, wenn die Seite die Stelle falsch führt).
- **Stand:** Diagnose erweitert (Zweig `claude/godot-bugs`): `tipp`/`lang` melden jetzt je getroffener Figur den Godot-Ort (`id@x,z`); die Brücke meldet die Seitenstelle und den Abstand zum Boden-Treffer (`Treffer …` in `__rmTreffer()`). Ein Tipp auf die Stelle genügt, danach beide Zeilen vergleichen.
- **Build:** 87 (Fehler); Diagnose ab nächstem Build.

## F2 – Rüstung/Helm am eigenen Helden nicht sichtbar (seit Build 84, auch 89)
- **Befund:** Held zeigt nur Grundkleidung plus Schwert und Schild, keine angelegte Rüstung, kein Helm.
- **Ursache (belegt):** Die Seite schickt `teile = angelegteEbenen()` = die `ebenen`-Namen der Gegenstände (z. B. `ruestung.brust.eisenwacht`). `Aussehen.ausr_aus_teilen` verlangte aber, dass ALLE Teile-Dateinamen aus `daten/ausruestung.json` gesendet wurden (z. B. `ruestung.brust.plattenpanzer.selten`; die Datei trägt die „ersetzt“-aufgelösten Namen). Abgleich aller 64 Gegenstände mit Ebenen aus `shared/gegenstaende.ts` (@f63b1e252) gegen die json: 14 passen nicht (lederpanzer, magiepanzer, eisenwacht + Helm + Beinschienen, jäger*, magier*, raben*), alle anderen (Eid-Waffen, Plattenpanzer.mythisch …, Name gleich) passen. Die Selbsttests liefen mit den Teile-Namen und blieben deshalb grün.
- **Zuständig:** Godot-Lead (Empfänger/Werkzeug, `figuren/aussehen.gd`, `bauen_ausruestung.py`).
- **Behoben (Zweig `claude/godot-bugs`):** `bauen_ausruestung.py` schreibt je Gegenstand zusätzlich `ebenen`; `ausr_aus_teilen` nimmt einen Gegenstand an, wenn alle seine Ebenen ODER alle seine Teile-Namen gesendet wurden. `daten/ausruestung.json` entsprechend nachgetragen (die Pipeline erzeugt sie ohnehin neu). Simulation über alle Gegenstände: jeder wird einzeln erkannt; Volloutfit Eisenwacht+Schwert+Schild ergibt Brust, Beine, Kopf, Waffe, Nebenhand.
- **Stand:** Fix liegt vor, nicht auf dem Gerät getestet (kein Godot im Container). Prüfung am Gerät: Eisenwacht-Set anlegen.
- **Build:** 84–89 betroffen.

## F3 – Erster Takt beim Sammeln ohne Hieb-Animation
- **Befund:** Gibt es an einer Sammelstelle sofort im ersten Takt Ertrag, läuft keine Hieb-Animation.
- **Ursache (belegt):** Die Reihenfolge ist richtig: Server sendet je Takt zuerst `hieb`, dann den Ertrag (`sammeln.ts:136`); die Seite schickt bei `hieb` `fa{beil}`. Der Ertrag ändert das Inventar → `ez-inventar` → `figur.ausruesten(...)`. Der Empfänger baute den Helden bei JEDEM `ausruesten` neu (`_fweg` + `_fig_bauen`), auch ohne Änderung der Teile: laufender Hieb und Werkzeug in der Hand gehen verloren. Im Web gibt es das nicht (three-Figur liest die Quelle selbst).
- **Zuständig:** Godot-Lead (`darsteller.gd` `_fa` „ausruesten“).
- **Behoben (Zweig `claude/godot-bugs`):** Ist der berechnete Figurenschlüssel (`_art_key`) unverändert, wird nicht neu gebaut.
- **Stand:** Fix liegt vor, nicht auf dem Gerät getestet. Prüfung: Baum fällen, Ertrag im ersten Takt, Hieb sichtbar.
- **Build:** alle mit Darsteller-Betrieb.
