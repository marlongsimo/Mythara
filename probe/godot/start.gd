extends Node
## Start der App: Anmeldung -> Figurenwahl -> Welt (main.tscn). Besitzer: Lead. Siehe ARCHITEKTUR.md.
## Mit dem Startargument „offline“ (oder dem Knopf „Offline-Test“ bei eingeschaltetem Debug-HUD) startet die Welt ohne Server.

var _bild: Control

func _ready() -> void:
	if "offline" in OS.get_cmdline_user_args():
		_spiel()
		return
	Spielzustand.verbindung_geaendert.connect(_wechsel)
	if Spielzustand.verbindung == "angemeldet":
		_zeigen("res://hud/willkommen.tscn")   # zurück aus dem Spiel (Verbindung endgültig getrennt): Willkommen mit „Ins Spiel“
	else:
		_zeigen("res://hud/anmeldung.tscn")
	if Einstellungen.debug_hud:
		var b := Button.new()
		b.text = "Offline-Test (Debug)"
		b.custom_minimum_size = Vector2(0, 56)
		b.position = Vector2(16, 16)
		b.pressed.connect(_spiel)
		var cl := CanvasLayer.new()
		cl.layer = 10
		cl.add_child(b)
		add_child(cl)

func _zeigen(pfad: String) -> void:
	if _bild != null:
		_bild.queue_free()
	_bild = load(pfad).instantiate()
	add_child(_bild)

func _wechsel(v: String) -> void:
	match v:
		"angemeldet":
			_zeigen("res://hud/willkommen.tscn")
		"im_spiel":
			_spiel()
		"getrennt":
			_zeigen("res://hud/anmeldung.tscn")

func _spiel() -> void:
	get_tree().change_scene_to_file("res://main.tscn")
