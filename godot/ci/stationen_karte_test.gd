extends Node
## Test (godot --headless --path godot res://ci/stationen_karte_test.tscn): Kartensymbole (hud/daten/karte.json) und Werkstätten (netz/handwerk.json) stimmen überein.
## Befund Build 114 (Osthof): Symbol Werkbank an der neuen Stelle, die Werkbank selbst noch an der alten – netz/handwerk.json war nach dem Umsetzen nicht neu erzeugt (ci/stationen_neu.sh).
func _ready() -> void:
	var k: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://hud/daten/karte.json"))
	var h: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://netz/handwerk.json"))
	var namen: Dictionary = k.get("symbolNamen", {})
	var fehler: Array = []
	var geprueft := 0
	for w in h.get("werkstaetten", []):
		var st := String(w.get("station", ""))
		if not namen.has(st):
			continue
		geprueft += 1
		var p := Vector2(float(w["x"]) + 6400.0, float(w["y"]) + 6400.0)
		var da := false
		for s in k.get("symbole", []):
			if String(s.get("s", "")) == st and Vector2(float(s["x"]), float(s["y"])).distance_to(p) < 1.5:
				da = true
				break
		if not da:
			fehler.append(String(w.get("id", "")))
	print("STATIONEN_KARTE geprüft %d, ohne passendes Symbol: %s" % [geprueft, str(fehler)])
	get_tree().quit(0 if fehler.is_empty() else 1)
