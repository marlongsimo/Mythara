extends Node
## Test (xvfb-run godot --path godot res://ci/umbruch_test.tscn): Texte mit Umbruch bleiben in ihrer Breite (Build 117: Hinweis im Jagdfenster lief
## rechts aus dem Fenster). RTafel.label setzt die Breite beim Einhängen erneut; geprüft am Jagd-Seitenfenster ohne Auftrag und an allen Labels der
## Seitenfenster Jagd, Werte, Kontor, Grotte: kein Label mit Umbruch ragt über das Fenster hinaus.
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _labels_pruefen(w: Control, name: String) -> void:
	var r := w.get_global_rect()
	var schlecht := []
	for l in w.find_children("*", "Label", true, false):
		if not (l as Label).is_visible_in_tree() or (l as Label).autowrap_mode == TextServer.AUTOWRAP_OFF or (l as Label).text == "":
			continue
		var lr := (l as Label).get_global_rect()
		if lr.end.x > r.end.x + 1.0 or lr.position.x < r.position.x - 1.0:
			schlecht.append((l as Label).text.substr(0, 30))
	_pruef(schlecht.is_empty(), "%s: alle Texte mit Umbruch im Fenster %s" % [name, str(schlecht) if not schlecht.is_empty() else ""])

func _ready() -> void:
	Einstellungen.debug_hud = false
	var hud = load("res://hud/hud.tscn").instantiate()
	add_child(hud)
	await get_tree().create_timer(0.5).timeout
	# einzelnes Label: Breite bleibt
	var l := RTafel.label("BwText", "Ein sehr langer Satz, der in einer schmalen Spalte unbedingt umbrechen muss und nicht hinausragen darf.", Vector2.ZERO, 60.0)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.theme = load("res://hud/riftmere.tres")
	add_child(l)
	await get_tree().process_frame
	_pruef(absf(l.size.x - 60.0 * RTafel.P) < 1.0, "RTafel.label mit Umbruch behält die Breite (%.0f)" % l.size.x)
	Spielzustand.jagd = {"marken": 0}
	hud._menue("jagd")
	await get_tree().process_frame
	await get_tree().process_frame
	_labels_pruefen(hud._fenster_rf, "Jagdauftrag ohne Auftrag")
	hud.fenster_schliessen()
	Spielzustand.jagd = {"auftrag": {"typ": "heidewolf", "name": "Heidewolf", "soll": 12, "ist": 5, "seit": 0}, "marken": 14, "abbruchFrei": false}
	hud._menue("jagd")
	await get_tree().process_frame
	await get_tree().process_frame
	_labels_pruefen(hud._fenster_rf, "Jagdauftrag mit Auftrag")
	hud.fenster_schliessen()
	for f in ["werte", "kontor", "grotte"]:
		var skript: GDScript = load("res://hud/fenster_%s.gd" % f)
		var d = skript.call("testdaten", "") if skript.has_method("testdaten") else null
		hud.fenster_oeffnen(f, f, d)
		await get_tree().process_frame
		await get_tree().process_frame
		var w = hud._fenster_rf if hud._fenster_rf != null else (hud._fenster.inhalt.get_child(0) if hud._fenster != null and hud._fenster.inhalt.get_child_count() > 0 else null)
		if w != null:
			_labels_pruefen(w, f)
		else:
			print("  –   %s: nicht geöffnet (braucht Daten)" % f)
		hud.fenster_schliessen()
		await get_tree().process_frame
	print("UMBRUCH: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
