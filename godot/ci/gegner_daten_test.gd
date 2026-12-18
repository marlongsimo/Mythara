extends Node
## Test (godot --headless --path godot res://ci/gegner_daten_test.tscn): Grundsatz „ohne Build“ (18.12.) – kein Gegner steht fest in main.gd FIG,
## alle kommen aus daten/welt/gegner.json (Quelle figuren/gegner3d.json); die früher festen Arten behalten ihre Größe und ihr Tempo.
var _f := 0
func _pruef(ok: bool, was: String) -> void:
	print(("ok      " if ok else "FEHLER  ") + was)
	if not ok: _f += 1
func _ready() -> void:
	var gj: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/gegner.json"))
	var typen: Dictionary = gj["typen"]
	var m = load("res://skripte/main.gd").new()
	var fest: Array = []
	for k in m.FIG:
		if typen.has(k):
			fest.append(k)
	m.free()
	_pruef(fest.is_empty(), "keine Gegnerart fest in FIG (%s)" % str(fest))
	var soll := {"wildschwein": [1.458, 1.7], "fuchs": [1.042, 2.0], "mooshocker": [2.0, 0.8], "waldgolem": [2.792, 0.8],
		"bandit_dolch": [2.0, 1.5], "bandit_spaeher": [2.0, 1.6], "wegelagerer_knueppel": [2.0, 1.5], "wegelagerer_schleuder": [2.0, 1.5]}
	for k in soll:
		var t: Dictionary = typen.get(k, {})
		_pruef(is_equal_approx(float(t.get("h", 0)), soll[k][0]) and is_equal_approx(float(t.get("tempo", 0)), soll[k][1]) and is_equal_approx(float(t.get("basis", 0)), 1.8),
			"%s: Größe und Tempo wie bisher aus den Daten" % k)
	_pruef(String(typen.get("bandit_spaeher", {}).get("ruhe", "")) == "ruhe_bogen", "Späher: Ruhe mit Bogen aus den Daten")
	print("GEGNER_DATEN: " + ("ok" if _f == 0 else "FEHLER"))
	get_tree().quit(1 if _f else 0)
