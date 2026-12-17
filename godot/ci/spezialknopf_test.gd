extends Node
## Test (xvfb-run godot --path godot res://ci/spezialknopf_test.tscn): Spezialknopf-Zustände und Info-Blase (Build 120, Nutzer 17.12.).
## Ohne Spezial ausgeblendet; nicht bereit halb durchsichtig mit Füllring und Grund; bereit voll mit Aufleuchten; Gedrückthalten → Blase.
## BILD=<ordner>: speichert Bilder (bereit, zu wenig Energie, nicht geladen, Blase).
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _knopf(w: Node) -> Button:
	for b in w.find_children("*", "Button", true, false):
		if b.has_meta("spezial_knopf"): return b
	return null

func _setzen(waffe: String, spz: Dictionary, ladungen: int) -> void:
	Spielzustand.held = {"waffe": waffe, "spezial": spz, "skills": {}}
	Spielzustand.inventar = {"ausgeruestet": {"waffe": waffe}, "roh": {"angelegtD": {"waffe": {"ladungen": ladungen}}}}

func _bild(name: String) -> void:
	var o := OS.get_environment("BILD")
	if o == "": return
	await get_tree().create_timer(0.3).timeout
	get_viewport().get_texture().get_image().save_png(o.path_join(name + ".png"))

func _ready() -> void:
	var S = load("res://hud/fenster_stil.gd")
	S.test_spezial = true
	Spielzustand.etappen = [1]
	# reine Zustandslogik
	var Z: Dictionary = S.spezial_zustand("ritterschwert", {"energie": 80.0, "kann": false}, true, 0, false)
	_pruef(not Z["zeigen"], "Waffe ohne Spezial: ausgeblendet")
	Z = S.spezial_zustand("waldgottstab", {"energie": 80.0, "kann": false}, true, 0, false)
	_pruef(Z["zeigen"] and not Z["bereit"] and "nicht geladen" in Z["grund"], "keine Ladung: nicht bereit, „nicht geladen“ (%s)" % Z["grund"])
	Z = S.spezial_zustand("waldgottstab", {"energie": 80.0, "kann": false}, true, 0, true)
	_pruef(not ("nicht geladen" in Z["grund"]), "Admin-Welt: nie „nicht geladen“ (%s)" % Z["grund"])
	Z = S.spezial_zustand("waldgottstab", {"energie": 30.0, "kann": true}, true, 5, false)
	_pruef(not Z["bereit"] and "Zu wenig Energie" in Z["grund"] and "30" in Z["grund"], "30 %%: zu wenig Energie (%s)" % Z["grund"])
	Z = S.spezial_zustand("waldgottstab", {"energie": 70.0, "kann": true}, true, 5, false)
	_pruef(Z["bereit"] and Z["grund"] == "" and Z["name"] == "Rankengriff" and "Ranken halten" in Z["wirkung"], "70 %%: bereit, Name und Wirkung aus dem Gegenstandstext (%s)" % Z["name"])
	# im HUD
	var z = load("res://hud/test/fenster_zeigen.tscn").instantiate()
	add_child(z)
	await get_tree().create_timer(0.5).timeout
	var hud = z._hud
	_setzen("ritterschwert", {"energie": 80.0, "kann": false}, 0)
	hud.fenster_oeffnen("stil", "stil")
	await get_tree().create_timer(0.3).timeout
	var w = hud._fenster_rf
	_pruef(w != null and _knopf(w) == null and w.find_children("SpezialRing", "", true, false).is_empty(), "HUD: Ritterschwert – kein Spezialfeld")
	_setzen("waldgottstab", {"energie": 30.0, "kann": true}, 5)
	Spielzustand.held_geaendert.emit()
	await get_tree().process_frame
	await get_tree().process_frame
	var k := _knopf(w)
	var sp_alpha := -1.0
	for p in w.find_children("*", "Panel", true, false):
		if p.theme_type_variation == "Spezial": sp_alpha = p.modulate.a
	_pruef(k != null and k.disabled and absf(sp_alpha - Werte.zahl("spezial.halb", 0.45)) < 0.01 and not w.find_children("SpezialRing", "", true, false).is_empty(), "30 %%: halb durchsichtig (%.2f), Füllring, gesperrt" % sp_alpha)
	await _bild("spezial_zu_wenig")
	_setzen("waldgottstab", {"energie": 60.0, "kann": true}, 5)
	Spielzustand.held_geaendert.emit()
	await get_tree().process_frame
	await get_tree().process_frame
	var leuchtet := false
	for p in w.find_children("*", "Panel", true, false):
		if p.has_meta("aufleuchten"): leuchtet = true
	_pruef(not _knopf(w).disabled and leuchtet, "wird bereit: Knopf frei und Aufleuchten")
	await get_tree().create_timer(0.8).timeout
	await _bild("spezial_bereit")
	Spielzustand.held_geaendert.emit()
	await get_tree().process_frame
	leuchtet = false
	for p in w.find_children("*", "Panel", true, false):
		if p.has_meta("aufleuchten"): leuchtet = true
	_pruef(not leuchtet, "bleibt bereit: kein erneutes Aufleuchten")
	# Gedrückthalten → Blase
	var kn := _knopf(w)
	var mitte: Vector2 = kn.get_global_rect().get_center()
	var ev := InputEventMouseButton.new(); ev.button_index = MOUSE_BUTTON_LEFT; ev.pressed = true; ev.position = mitte; ev.global_position = mitte
	w._input(ev)
	await get_tree().create_timer(Werte.zahl("spezial.halten_s", 0.45) + 0.2).timeout
	var bl = w.find_child("SpezialBlase", true, false)
	var texte: Array = bl.find_children("*", "Label", true, false).map(func(l): return l.text) if bl else []
	_pruef(bl != null and "Rankengriff" in texte and texte.any(func(t): return "50 %" in t) and texte.any(func(t): return "12" in t or "5" in t), "Gedrückthalten: Blase mit Name, Kosten, Ladungen: %s" % str(texte))
	_setzen("waldgottstab", {"energie": 80.0, "kann": false}, 0)
	Spielzustand.held_geaendert.emit()
	await get_tree().create_timer(0.2).timeout
	texte = bl.find_children("*", "Label", true, false).map(func(l): return l.text) if is_instance_valid(bl) else []
	_pruef(texte.any(func(t): return "nicht geladen" in t), "Blase zeigt den Grund (nicht geladen) und bleibt beim Neuzeichnen offen")
	await _bild("spezial_blase")
	var los := InputEventMouseButton.new(); los.button_index = MOUSE_BUTTON_LEFT; los.pressed = false; los.position = mitte
	w._input(los)
	await get_tree().process_frame
	_pruef(w.find_child("SpezialBlase", true, false) == null or not is_instance_valid(w.find_child("SpezialBlase", true, false)), "Loslassen: Blase weg")
	S.test_spezial = false
	print("SPEZIALKNOPF: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
