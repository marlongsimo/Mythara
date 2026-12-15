extends Node
## Parse-Prüfung ALLER Skripte im Projektrahmen (Autoloads stehen): godot --path . res://ci/skripte_pruefen.tscn
## Gibt je kaputtem Skript eine Zeile „SKRIPTFEHLER <Pfad>“ aus und am Ende „SKRIPTPRUEFUNG n geprüft, m Fehler“. (Einzelprüfung mit --check-only kennt die Autoloads nicht und meldet falsch.)
func _gd(pfad: String, aus: Array) -> void:
	var d := DirAccess.open(pfad)
	if d == null:
		return
	for n in d.get_directories():
		if n.begins_with(".") or n == "build" or n == "export":
			continue
		_gd(pfad.path_join(n), aus)
	for f in d.get_files():
		if f.ends_with(".gd"):
			aus.append(pfad.path_join(f))

func _ready() -> void:
	var liste: Array = []
	_gd("res://", liste)
	var fehler := 0
	for p in liste:
		var s = ResourceLoader.load(p, "", ResourceLoader.CACHE_MODE_IGNORE)
		if s == null or (s is GDScript and not (s as GDScript).can_instantiate() and not (s as GDScript).is_tool() and false):
			print("SKRIPTFEHLER ", p)
			fehler += 1
		elif s is GDScript:
			var e := (s as GDScript).reload()
			if e != OK:
				print("SKRIPTFEHLER ", p, " (", e, ")")
				fehler += 1
	print("SKRIPTPRUEFUNG ", liste.size(), " geprüft, ", fehler, " Fehler")
	get_tree().quit()
