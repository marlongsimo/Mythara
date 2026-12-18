extends SceneTree
## Parse-Prüfung ALLER Skripte im Projektrahmen (Autoloads sind registriert): godot --headless --path godot -s ci/skripte_laden.gd
## Jedes .gd wird geladen; lässt es sich nicht übersetzen, steht eine Zeile „SKRIPTFEHLER <Pfad>“ im Log; am Ende „SKRIPTPRUEFUNG n geprüft, m Fehler“ (Exit-Code 1 bei Fehlern).
## (--check-only je Skript kennt die Autoloads nicht und meldet falsch.)
func _sammeln(pfad: String, aus: Array) -> void:
	var d := DirAccess.open(pfad)
	if d == null:
		return
	for n in d.get_directories():
		if n.begins_with(".") or n in ["build", "export"]:
			continue
		_sammeln(pfad.path_join(n), aus)
	for f in d.get_files():
		if f.ends_with(".gd"):
			aus.append(pfad.path_join(f))

func _initialize() -> void:
	var liste: Array = []
	_sammeln("res://", liste)
	var fehler := 0
	for p in liste:
		var s = ResourceLoader.load(p, "", ResourceLoader.CACHE_MODE_REUSE)
		if s == null or (s is GDScript and not (s as GDScript).can_instantiate()):
			print("SKRIPTFEHLER ", p)
			fehler += 1
	print("SKRIPTPRUEFUNG ", liste.size(), " geprüft, ", fehler, " Fehler")
	quit(1 if fehler > 0 else 0)
