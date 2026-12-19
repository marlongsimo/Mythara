extends Node
## Test (godot --headless --path godot res://ci/inhalte_test.tscn -- inhalte): holt Pakete, schreibt Version, Marker-Datei und Eingehängtes.
const CLIP := "res://effekte/probe_clip.res"

func _clip_probe() -> String:
	if not FileAccess.file_exists(CLIP):
		return "fehlt"
	var clip := ResourceLoader.load(CLIP, "Animation", ResourceLoader.CACHE_MODE_IGNORE) as Animation
	if clip == null or clip.get_script() != null or clip.get_track_count() != 1:
		return "ungültig"
	if clip.track_get_type(0) != Animation.TYPE_POSITION_3D or clip.track_get_path(0) != NodePath("."):
		return "falsche Spur"
	# Echt abspielen und die Bewegung am Ziel messen, unabhängig von der Bildrate.
	var figur := Node3D.new()
	add_child(figur)
	var spieler := AnimationPlayer.new()
	figur.add_child(spieler)
	var bibliothek := AnimationLibrary.new()
	bibliothek.add_animation("probe", clip)
	spieler.add_animation_library("", bibliothek)
	spieler.play("probe")
	spieler.advance(0.25)
	var start := figur.position
	spieler.advance(0.5)
	var ende := figur.position
	figur.free()
	if start.is_equal_approx(Vector3.RIGHT) and ende.is_equal_approx(Vector3(3, 0, 0)):
		return "abgespielt"
	return "Bewegung falsch"

func _ready() -> void:
	print("CLIP vorher: ", _clip_probe())
	print("HUD vorher: ", Werte.leistenabstand())
	print("INHALTE vorher: Version '", Inhalte.version, "', eingehängt ", Inhalte.eingehaengt.size(), ", Marker ", FileAccess.file_exists("res://netz/test_inhalt.json"))
	Inhalte.fortschritt.connect(func(a: float, t: String): print("INHALTE Fortschritt ", snappedf(a, 0.01), " ", t))
	await Inhalte.aktualisieren()
	Werte.neu_laden()
	print("CLIP nachher: ", _clip_probe())
	print("HUD nachher: ", Werte.leistenabstand())
	print("INHALTE nachher: Version '", Inhalte.version, "', eingehängt ", Inhalte.eingehaengt.size(), ", Marker ", FileAccess.file_exists("res://netz/test_inhalt.json"), ", Fehler '", Inhalte.letzter_fehler, "'")
	if FileAccess.file_exists("res://netz/test_inhalt.json"):
		print("INHALTE Marker-Inhalt: ", FileAccess.get_file_as_string("res://netz/test_inhalt.json").strip_edges())
	get_tree().quit()
