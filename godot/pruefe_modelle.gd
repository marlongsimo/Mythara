extends SceneTree
## Vollständigkeitsprüfung (Bau bricht ab, wenn etwas fehlt): jede Gegner-, NPC- und Tierart sowie jede Objektart der Welt mit eigenem glb muss ein ladbares Modell haben.
## Aufruf: godot --headless --path . -s pruefe_modelle.gd   (Exit-Code 1 bei Lücken)
func _initialize() -> void:
	var fehlt: Array = []
	var geprueft := 0
	var gj = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/gegner.json"))
	var pfade := {}
	for a in gj["typen"]:
		pfade[a] = String(gj["typen"][a].get("pfad", ""))
	var nj = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/npcs.json")) if FileAccess.file_exists("res://daten/welt/npcs.json") else null
	var d := DirAccess.open("res://modelle/figuren")
	if d != null:
		for f in d.get_files():
			if f.begins_with("npc") and f.ends_with(".glb"):
				pfade["npc:" + f] = "res://modelle/figuren/" + f
	for a in pfade:
		var p: String = pfade[a]
		geprueft += 1
		var ps = load(p) if p != "" else null
		if not (ps is PackedScene) or (ps as PackedScene).instantiate() == null:
			fehlt.append("%s -> %s" % [a, p])
	# Werkstatt-Arten (handwerk.ts + Kochstellen): jede braucht ein ladbares Modell oder einen einfachen Körper (darsteller.gd)
	var dk: Dictionary = (load("res://skripte/darsteller.gd") as GDScript).get_script_constant_map()
	for st in ["esse", "amboss", "werkbank", "schneidertisch", "bindestein", "brunnen", "feuer", "herd", "kessel", "raeucherhuette", "backofen"]:
		geprueft += 1
		if (dk["WERKSTATT_MODELLE"] as Dictionary).has(st):
			var ps2 = load(String(dk["WERKSTATT_MODELLE"][st][0]))
			if not (ps2 is PackedScene):
				fehlt.append("Werkstatt %s -> %s" % [st, dk["WERKSTATT_MODELLE"][st][0]])
		elif not (dk["WERKSTATT_KOERPER"] as Array).has(st):
			fehlt.append("Werkstatt %s: weder Modell noch Körper" % st)
	# Objektarten der Welt mit eigenem glb (Stil-Modelle aus bauen_stilmodelle.py, übrige aus bauen_glb.py): jedes Modell muss unter modelle/ liegen.
	# Fehlte bis Build 106 im Bau: Palisaden u. a. der Waldmark unsichtbar. Bibliotheks-Geometrie (daten/szene.json „bib“) braucht kein glb.
	var sj = JSON.parse_string(FileAccess.get_file_as_string("res://daten/szene.json")) if FileAccess.file_exists("res://daten/szene.json") else {}
	var szene_bib: Dictionary = sj.get("bib", {}) if sj is Dictionary else {}
	for wf in ["res://daten/welt/objekte.json", "res://daten/untergrund/objekte.json"]:
		if not FileAccess.file_exists(wf):
			continue
		var oj = JSON.parse_string(FileAccess.get_file_as_string(wf))
		var glbs: Dictionary = oj.get("glb", {}) if oj is Dictionary else {}
		for k in glbs:
			var q := String(glbs[k])
			if q == "" or szene_bib.has(k):
				continue
			var mp := "res://modelle/" + q.replace("img/objekte3d/", "")
			geprueft += 1
			if not (load(mp) is PackedScene):
				fehlt.append("Objektart %s -> %s" % [k, mp])
	print("MODELLPRUEFUNG %d geprüft, %d fehlen" % [geprueft, fehlt.size()])
	for f in fehlt:
		print("  FEHLT: ", f)
	quit(1 if not fehlt.is_empty() else 0)
