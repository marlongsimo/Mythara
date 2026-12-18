extends Node
## Test (godot --headless --path godot res://ci/werte_test.tscn): nachladbare Einstellwerte (netz/einstellungen.json, hud/werte.gd).
## Jeder im Code benutzte Schlüssel steht in der Datei, Zahlen/Schalter-Standardwerte im Code stimmen mit netz/einstellungen_standard.json überein (nicht mit der Datei:
## die Werkstatt ändert die Werte), und ein geänderter Wert wirkt. Beschreibungen (einstellungen_texte.json) gehören zu bekannten Schlüsseln.
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1
func _dateien(ordner: String, aus: Array) -> void:
	var d := DirAccess.open(ordner)
	if d == null: return
	for f in d.get_files():
		if f.ends_with(".gd"): aus.append(ordner.path_join(f))
	for u in d.get_directories():
		if not u.begins_with(".") and u != "werkstatt" and u != "test": _dateien(ordner.path_join(u), aus)
func _ready() -> void:
	var j = JSON.parse_string(FileAccess.get_file_as_string("res://netz/einstellungen.json"))
	_pruef(j is Dictionary, "netz/einstellungen.json lesbar")
	Werte.setzen(null)
	var dateien: Array = []
	_dateien("res://", dateien)
	var stdj = JSON.parse_string(FileAccess.get_file_as_string("res://netz/einstellungen_standard.json"))
	_pruef(stdj is Dictionary and (stdj as Dictionary).has("werte"), "netz/einstellungen_standard.json lesbar")
	var std_werte: Dictionary = (stdj as Dictionary).get("werte", {}) if stdj is Dictionary else {}
	var rx := RegEx.create_from_string("Werte\\.(zahl|ganz|an|liste|tabelle|wert)\\(\"([^\"]+)\"(\\s*\\+)?,?\\s*([^)\\n]*)\\)")
	var fehlt: Array = []
	var anders: Array = []
	var n := 0
	for f in dateien:
		if String(f).ends_with("werte.gd") or String(f).ends_with("werte_test.gd"): continue
		for m in rx.search_all(FileAccess.get_file_as_string(f)):
			n += 1
			var pfad := m.get_string(2)
			var dyn := m.get_string(3) != ""
			if dyn: pfad = pfad.trim_suffix(".")
			if Werte.wert(pfad, null) == null:
				fehlt.append("%s (%s)" % [pfad, String(f).get_file()])
				continue
			var std := m.get_string(4).strip_edges()
			if dyn or m.get_string(1) == "tabelle" or m.get_string(1) == "liste": continue
			if not std_werte.has(pfad):
				anders.append("%s: fehlt in einstellungen_standard.json (python3 ci/einstellungen_standard.py)" % pfad)
				continue
			var v = (std_werte[pfad] as Dictionary).get("standard")
			if std.is_valid_float() and not is_equal_approx(float(v), float(std)): anders.append("%s: Code %s, Standarddatei %s" % [pfad, std, str(v)])
			if (std == "true" or std == "false") and str(v) != std: anders.append("%s: Code %s, Standarddatei %s" % [pfad, std, str(v)])
	_pruef(n >= 20, "%d Stellen im Code lesen Einstellwerte" % n)
	_pruef(fehlt.is_empty(), "alle Schlüssel stehen in der Datei %s" % str(fehlt))
	_pruef(anders.is_empty(), "Standardwerte im Code = einstellungen_standard.json %s" % str(anders))
	# Beschreibungen gehören zu bekannten Schlüsseln, jeder Schlüssel der Datei hat einen Standard
	var tj = JSON.parse_string(FileAccess.get_file_as_string("res://netz/einstellungen_texte.json"))
	var ohne: Array = []
	for k in (tj.get("werte", {}) as Dictionary):
		if not std_werte.has(k): ohne.append(k)
	_pruef(ohne.is_empty(), "einstellungen_texte.json: nur bekannte Schlüssel %s" % str(ohne))
	# Rückfall und Wirkung
	Werte.setzen({})
	_pruef(is_equal_approx(Werte.zahl("tipp.figur", 60.0), 60.0) and Werte.an("ui.grotte_leiste", true), "ohne Datei: Standardwerte aus dem Code")
	Werte.setzen({"dialog": {"groesse": [300, 150]}, "haltung": {"art": {"Stab": {"ruhe": "ruhe_aufrecht"}}}})
	_pruef(load("res://hud/fenster_dialog.gd").groesse() == Vector2(300, 150), "Dialoggröße aus der Datei")
	Werte.setzen(null)
	print("WERTE: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
