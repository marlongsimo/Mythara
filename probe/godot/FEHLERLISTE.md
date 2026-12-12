# Fehlerliste Godot-App (Rolle Godot-Bugs)

Format je Eintrag: Befund · Ursache · Zuständig · Stand · Build.

## F1 – „Sprechen: Anselm“ bei Tipp auf freien Boden (Waldmark-Markt)
- **Befund:** Build 87. Tipp auf freien Boden links neben einem Marktstand → Aktion „Sprechen: Anselm“, der Held läuft in die andere Richtung. Anselm steht am anderen Ende des Dorfs.
- **Ursache:** noch nicht belegt. Geprüft und ausgeschlossen (Quelltext): Koordinaten Godot↔Seite (±6400, `_css`/`_aus_css`), Treffer-Paket-Abgleich `figurenAm` (gleicher px/py, Toleranz 2), Bodenpfad `anStelle(b)` (Quest-Radius 1,3 Felder, Anselm weit weg). Übrig: Die Liste `fig` des Treffer-Pakets enthält `npc:<Anselm>`, weil Godots Figur dieser id dort steht bzw. ein Rahmen sie trifft, während die Seite sie am anderen Ende führt (Godot-Figur und Seitenstelle gehen auseinander), oder die Brücke legt ein Paket für falsche Koordinaten ab. Entscheidet das Treffer-Log (siehe Stand).
- **Zuständig:** offen (Godot-Lead, wenn die Godot-Figur falsch steht; Brücke/Darsteller, wenn die Seite die Stelle falsch führt).
- **Stand:** Diagnose erweitert (Zweig `claude/godot-bugs`): `tipp`/`lang` melden jetzt je getroffener Figur den Godot-Ort (`id@x,z`); die Brücke meldet die Seitenstelle und den Abstand zum Boden-Treffer (`Treffer …` in `__rmTreffer()`). Ein Tipp auf die Stelle genügt, danach beide Zeilen vergleichen.
- **Build:** 87 (Fehler); Diagnose ab nächstem Build.
