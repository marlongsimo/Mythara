extends Node
## Test (godot --headless --path godot res://ci/bank_wand_test.tscn): Bank nicht durch die Wand (skripte/orte.gd am_schalter).
## Waldmark, Schalter links (57,6 / 27,1): drinnen am Schalter = ja; draußen vor der Südwand, ebenso nah = nein; zu weit weg = nein.
var _fehler := 0

func _pruef(ok: bool, was: String) -> void:
	print(("OK    " if ok else "FEHLER ") + was)
	if not ok:
		_fehler += 1

func _ready() -> void:
	var gel = load("res://skripte/gelaende.gd").new()
	gel.daten(JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/welt.json")))
	var o = load("res://skripte/orte.gd").new()
	o.gel = gel
	var bank: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/bank.json"))
	var s: Dictionary = {}
	for x in bank["schalter"]:
		if String(x["id"]) == "bankschalter_links":
			s = x
	_pruef(not s.is_empty(), "Waldmark-Schalter in bank.json")
	var ort := Vector2(float(s.get("x", 57.6)), float(s.get("z", 27.1)))
	_pruef(o.am_schalter(Vector2(57.5, 27.5), ort), "drinnen am Schalter: Bank geht auf")
	_pruef(not o.am_schalter(Vector2(57.5, 29.5), ort), "draußen hinter der Wand (2,4 Felder): Bank geht nicht auf")
	_pruef(not o.am_schalter(Vector2(57.5, 31.5), ort), "zu weit weg: Bank geht nicht auf")
	_pruef(not o.am_schalter(Vector2.INF, ort), "ohne Heldenlage: nein")
	o.free()
	print("BANK_WAND: ", "ok" if _fehler == 0 else "FEHLER")
	get_tree().quit(_fehler)
