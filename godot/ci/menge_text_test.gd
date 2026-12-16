extends Node
## Test (godot --headless --path godot res://ci/menge_text_test.tscn): Mengen auf Fächern in Rucksack und Bank (Bhl.menge_text)
func _ready() -> void:
	var fehler := 0
	var faelle := [[1, "1", "1"], [99_999, "99999", "99999"], [100_000, "100k", "100k"], [125_400, "125k", "125k"], [9_999_999, "9999k", "9999k"],
		[10_000_000, "10M", "10M"], [12_500_000, "12,5M", "12.5M"], [12_999_999, "12,9M", "12.9M"], [99_950_000, "99,9M", "99.9M"], [125_000_000, "125M", "125M"]]
	for sp in ["de", "en"]:
		Einstellungen.sprache = sp
		for f in faelle:
			var t := String(Bhl.menge_text(int(f[0]))[0])
			var soll: String = f[1] if sp == "de" else f[2]
			if t != soll:
				push_error("MENGE %s %d: %s statt %s" % [sp, f[0], t, soll]); fehler += 1
	Einstellungen.sprache = "de"
	print("MENGE_TEXT: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
