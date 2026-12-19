extends Node
## Test (godot --headless --path godot res://ci/gegner_daten_test.tscn): Grundsatz „ohne Build“ (18.12.) – kein Gegner steht fest in main.gd FIG,
## alle kommen aus daten/welt/gegner.json (Quelle figuren/gegner3d.json); die früher festen Arten behalten Größe und Tempo –
## außer Wildschwein und Fuchs: Web-Größe 2,31 bzw. 1,89 (Entscheidung des Nutzers 18.12.).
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
	var soll := {"wildschwein": [2.31, 1.7], "fuchs": [1.89, 2.0], "mooshocker": [2.0, 0.8], "waldgolem": [2.792, 0.8],
		"bandit_dolch": [2.0, 1.5], "bandit_spaeher": [2.0, 1.6], "wegelagerer_knueppel": [2.0, 1.5], "wegelagerer_schleuder": [2.0, 1.5]}
	for k in soll:
		var t: Dictionary = typen.get(k, {})
		# basis = Modellhöhe: bei den neuen Banditen-Modellen (#731) 1,85, sonst 1,8 – Größe im Spiel ist h
		_pruef(is_equal_approx(float(t.get("h", 0)), soll[k][0]) and is_equal_approx(float(t.get("tempo", 0)), soll[k][1]) and float(t.get("basis", 0)) > 1.7,
			"%s: Größe und Tempo wie bisher aus den Daten" % k)
	var sp: Dictionary = typen.get("bandit_spaeher", {})
	# altes Baukasten-Modell braucht die Bogen-Ruhe aus den Daten; das neue Modell (#731) hat ruhe/gehen selbst
	_pruef(String(sp.get("ruhe", "")) == "ruhe_bogen" or not String(sp.get("pfad", "")).contains("baukasten"), "Späher: Ruhe passt zum Modell")
	# Abspieltempo (nachladbar): automatisch Kontakt nach kampf.kontakt_ziel, nie länger als der Takt; Einstellung überschreibt
	var K = load("res://figuren/kampf.gd")
	_pruef(is_equal_approx(K.gegner_tempo({"kontakt": 1.0}, "x", "angriff", 1.5), 2.0), "Angriff automatisch: Kontakt 1,0 s → Tempo 2 (Kontakt nach 0,5 s)")
	_pruef(is_equal_approx(K.gegner_tempo({"kontakt": 0.2}, "x", "angriff", 2.4), 2.0), "Angriff automatisch: Clip 2,4 s nie länger als Takt 1,2 s")
	_pruef(Netz.gegner_takt("bandit_dolch") > 0.0 and is_equal_approx(K.gegner_tempo({}, "bandit_dolch", "angriff", Netz.gegner_takt("bandit_dolch") * 1.5), 1.5), "Takt vom Server (gegner_info.json): Clip 1,5 × Takt läuft ×1,5")
	_pruef(is_equal_approx(K.gegner_tempo({}, "x", "angriff", 0.6), 1.0), "Kurzer Angriff ohne Kontakt: Tempo 1")
	_pruef(is_equal_approx(K.gegner_tempo({"angriff_tempo": 1.3}, "x", "angriff", 1.5), 1.3), "gegner.json angriff_tempo gilt")
	_pruef(is_equal_approx(K.gegner_tempo({}, "x", "treffer", 0.9), 2.0), "Treffer passt in 0,45 s")
	Werte.setzen({"kampf": {"gegner_tempo": {"x": {"tod": 0.8, "angriff": 1.7}}}})
	_pruef(is_equal_approx(K.gegner_tempo({"angriff_tempo": 1.3}, "x", "angriff", 1.5), 1.7) and is_equal_approx(K.gegner_tempo({}, "x", "tod", 2.0), 0.8), "einstellungen kampf.gegner_tempo überschreibt (nachladbar)")
	Werte.setzen(null)
	print("GEGNER_DATEN: " + ("ok" if _f == 0 else "FEHLER"))
	get_tree().quit(1 if _f else 0)
