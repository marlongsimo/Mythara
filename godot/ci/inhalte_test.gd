extends Node
## Test (godot --headless --path godot res://ci/inhalte_test.tscn -- inhalte): holt Pakete, schreibt Version, Marker-Datei und Eingehängtes.
func _ready() -> void:
	print("HUD vorher: ", Werte.leistenabstand())
	print("INHALTE vorher: Version '", Inhalte.version, "', eingehängt ", Inhalte.eingehaengt.size(), ", Marker ", FileAccess.file_exists("res://netz/test_inhalt.json"))
	Inhalte.fortschritt.connect(func(a: float, t: String): print("INHALTE Fortschritt ", snappedf(a, 0.01), " ", t))
	await Inhalte.aktualisieren()
	Werte.neu_laden()
	print("HUD nachher: ", Werte.leistenabstand())
	print("INHALTE nachher: Version '", Inhalte.version, "', eingehängt ", Inhalte.eingehaengt.size(), ", Marker ", FileAccess.file_exists("res://netz/test_inhalt.json"), ", Fehler '", Inhalte.letzter_fehler, "'")
	if FileAccess.file_exists("res://netz/test_inhalt.json"):
		print("INHALTE Marker-Inhalt: ", FileAccess.get_file_as_string("res://netz/test_inhalt.json").strip_edges())
	get_tree().quit()
