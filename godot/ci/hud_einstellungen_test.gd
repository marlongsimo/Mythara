extends SceneTree
# godot --headless --path godot -s ci/hud_einstellungen_test.gd
var fehler := 0

func _initialize() -> void:
	call_deferred("_test")

func _pruefe(ok: bool, text: String) -> void:
	if not ok:
		fehler += 1
		push_error(text)

func _test() -> void:
	for name in ["hud", "fenster_bank", "fenster_handel", "fenster_laden", "fenster_aktionsmenue", "figurenmenue"]:
		var skript: GDScript = load("res://hud/%s.gd" % name)
		_pruefe(skript != null and skript.can_instantiate(), name)
	Werte.setzen({})
	_pruefe(Werte.leistenabstand() == 6.0, "Standardabstand")
	Werte.setzen({"fenster": {"leistenabstand": 13, "tipp": {"dauer": -1, "breite": "falsch"},
		"karte": {"zoom_welt": 88, "zoom_gegend": 0.1, "zoom_nah": NAN}},
		"dialog": {"pad_l": 16, "bild": 900}})
	_pruefe(Werte.leistenabstand() == 13.0, "Geänderter Abstand")
	var tipp = load("res://hud/fenster_tipp.gd").new()
	_pruefe(tipp._zeit == 3.0 and tipp.BREITE == 360.0, "Grenze und Standard der Tippkarte")
	tipp.free()
	var karte = load("res://hud/fenster_karte.gd").new()
	_pruefe(karte.STUFEN == [0.7, 0.8, 4.0], "Zoomstufen bleiben geordnet, ungültige Werte fallen zurück")
	karte.free()
	var dialog = load("res://hud/fenster_dialog.gd").new()
	_pruefe(dialog.PAD_L == 16.0 and dialog.BILD == 96.0, "Einzug und Porträtgröße")
	dialog.free()
	Werte.setzen({"weltbild": {"flammen_radius": 45, "flammen_halten": 20,
		"flammen_max_lichter": 0, "tueren_dauer": 0, "welt_fern_ab": "falsch",
		"vorspann_rollen": 0, "skilling_radius": 200, "tiere_radius": 45, "orte_radius": 60}})
	var faelle := {
		"flammen": {"_radius": 45.0, "_halten": 46.0, "_max_lichter": 0},
		"tueren": {"_dauer": 0.1}, "welt": {"_fern_ab": 48.0}, "vorspann": {"_rollen": 0.0},
		"skilling": {"_radius": 120.0}, "tiere": {"_radius": 45.0}, "orte": {"_radius": 60.0}
	}
	for name in faelle:
		var instanz = load("res://skripte/%s.gd" % name).new()
		for feld in faelle[name]:
			_pruefe(instanz.get(feld) == faelle[name][feld], name + "." + feld)
		instanz.free()
	Werte.setzen(null)
	print("HUD_EINSTELLUNGEN: ", "ok" if fehler == 0 else "FEHLER")
	quit(fehler)
