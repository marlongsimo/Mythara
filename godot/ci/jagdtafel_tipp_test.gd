extends Node
## Test (godot --headless --path godot res://ci/jagdtafel_tipp_test.tscn): Jagdtafel Weidenhain gegen die Mühlentür daneben (Fehler Build 2.2, 18.12.).
## Echte Lage (daten/welt/interaktionen.json, netz/jagd.json): Tafel-Modell 60,5/290,5, Tafel-Interaktion 60,5/290,5 (seit #716 auf dem Brett), Mühlentür 60,4/289,2.
## Vorher: Tipp aufs Brett traf die Mühlentür („Muehle tuer“ → Lesen → Jagdmeisterin → Jagd-Laden), die Tafel war praktisch nicht antippbar.
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	var O = load("res://skripte/orte.gd").new()
	var alle = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/interaktionen.json"))
	O.interaktionen = alle if alle is Array else alle.get("liste", [])
	var name_bei := func(x: float, z: float) -> String:
		var ia = O._interaktion_bei(Vector3(x, 0, z))
		return String(ia[0]) if ia != null else "-"
	_pruef(name_bei.call(60.5, 290.5) == "jagdtafel_weidenhain", "Tipp aufs Tafel-Modell (60,5/290,5): Jagdtafel (war: Mühlentür)")
	_pruef(name_bei.call(60.5, 289.8) == "jagdtafel_weidenhain", "Tipp oben aufs Brett, Boden dahinter (60,5/289,8): Jagdtafel")
	_pruef(name_bei.call(60.5, 291.7) == "jagdtafel_weidenhain", "Tipp auf den Interaktionspunkt vor der Tafel: Jagdtafel")
	_pruef(name_bei.call(60.4, 289.2) == "muehle_tuer", "Tipp genau auf die Mühlentür (60,4/289,2): bleibt die Mühlentür")
	var unter: Array = O._interaktionen_bei(Vector3(60.5, 0, 289.9)).map(func(ia): return String(ia[0]))
	_pruef(unter.size() >= 2 and unter[0] == "jagdtafel_weidenhain" and "muehle_tuer" in unter, "Langdruck zwischen beiden: beide im Menü, Tafel zuerst: %s" % str(unter))
	var muehle = O.interaktionen.filter(func(ia): return String(ia[0]) == "muehle_tuer" and absf(float(ia[3]) - 289.2) < 0.1)[0]
	_pruef(O.lese_name(muehle) == "Die Wassermühle am Mühlgraben", "Name statt „Muehle tuer“: %s" % O.lese_name(muehle))
	_pruef(O.besonders(["jagdtafel_x"]) and not O.besonders(["muehle_tuer"]), "Jagdtafel gilt als besonders (Tipp führt die Handlung aus, nicht nur Text)")
	# nachladbar (Grundsatz 18.12.): Namen, Versatz, Radius, Regeln aus einstellungen.json
	var D: Dictionary = (Werte._daten() as Dictionary).duplicate(true)
	D["interaktion"]["namen"] = {"muehle_tuer": "Wassermühle | Water mill"}
	Werte.setzen(D)
	_pruef(O.lese_name(muehle) == Tx.wahl("Wassermühle | Water mill"), "interaktion.namen: fester Anzeigename")
	D["interaktion"]["versatz"] = {"jagdtafel_weidenhain": [0.0, 0.3]}
	D["interaktion"]["regeln"] = [{"wenn": {"praefix": "jagdtafel_"}, "radius": "eng", "vorrang": 0.0, "tipp": "text"}, {"wenn": {}, "radius": "eng", "tipp": "text"}]
	Werte.setzen(D)
	_pruef(name_bei.call(60.5, 290.5) == "jagdtafel_weidenhain" and not O.besonders(["jagdtafel_x"]), "Regeln und Versatz ersetzbar: Tafel per Versatz verschoben, kurzer Tipp nur Text")
	D["interaktion"]["radius"] = {"muehle_tuer": 0.0}
	Werte.setzen(D)
	_pruef(name_bei.call(60.4, 289.4) != "muehle_tuer", "interaktion.radius je Objekt (0 = praktisch nicht antippbar)")
	Werte.setzen(null)
	O.free()
	print("JAGDTAFEL_TIPP: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
