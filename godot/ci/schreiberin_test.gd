extends Node
## Test (godot --headless --path godot res://ci/schreiberin_test.tscn): Kontor-Schreiberinnen verkaufen den Ring der Waage (16.12.):
## Langdruck zeigt „Laden ansehen“ (Laden kontor_sandwaage / kontor_steinhag), nur mit Etappe 1 (Schmuck)
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	var F = load("res://hud/figurenmenue.gd")
	var samira := {"name": "Samira Hadad", "rolle": "Schreiberin", "kontor": "sandwaage_schalter_1"}
	var wilda := {"name": "Wilda Kupfer", "rolle": "Schreiberin", "kontor": "steinhag_schalter_1"}
	var haendler := {"name": "Händler", "rolle": "Händler", "kontor": "sandwaage_schalter_2"}
	var alt: Array = Spielzustand.etappen.duplicate()
	Spielzustand.etappen = [1]
	_pruef(F.kontor_laden(samira) == "kontor_sandwaage", "Samira Hadad → kontor_sandwaage")
	_pruef(F.kontor_laden(wilda) == "kontor_steinhag", "Wilda Kupfer → kontor_steinhag")
	_pruef(F.kontor_laden(haendler) == "", "Kontor-Händler: kein Schreiberinnen-Laden")
	Spielzustand.etappen = []
	_pruef(F.kontor_laden(samira) == "", "ohne Etappe 1 (Schmuck aus): kein Laden")
	Spielzustand.etappen = alt
	print("SCHREIBERIN: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
