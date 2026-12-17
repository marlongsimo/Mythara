extends Node
## Test (godot --headless --path godot res://ci/weltwechsel_test.tscn): nach einem Weltenwechsel direkt beitreten (17.12.), sonst Willkommen
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	var S = load("res://start.gd")
	Spielzustand.helden = [{"id": "h1", "klasse": "schildwaechter"}]
	Spielzustand.konto = {}
	_pruef(not S.direkt_beitreten(), "normaler Start: Willkommen (kein Merker)")
	Engine.set_meta("welt_wechsel", true)
	_pruef(S.direkt_beitreten(), "nach Weltenwechsel mit Held: direkt beitreten")
	_pruef(not S.direkt_beitreten(), "Merker gilt nur einmal")
	Engine.set_meta("welt_wechsel", true)
	Spielzustand.helden = []
	_pruef(not S.direkt_beitreten(), "ohne Held: Willkommen (Figurenerstellung)")
	Engine.set_meta("welt_wechsel", true)
	Spielzustand.helden = [{"id": "h1"}]
	Spielzustand.konto = {"agb_offen": true}
	_pruef(not S.direkt_beitreten(), "neue Nutzungsbedingungen offen: erst zustimmen")
	print("WELTWECHSEL: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
