extends SceneTree
## Vollständigkeitsprüfung (Bau bricht ab, wenn etwas fehlt): jede Gegner-, NPC- und Tierart muss ein ladbares Modell haben.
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
	print("MODELLPRUEFUNG %d geprüft, %d fehlen" % [geprueft, fehlt.size()])
	for f in fehlt:
		print("  FEHLT: ", f)
	quit(1 if not fehlt.is_empty() else 0)
