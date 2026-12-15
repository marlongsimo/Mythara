extends Control
## Testszene: Willkommen mit Abmelde-Meldung (Umgebungsvariable GRUND = ruhe | anderes | bereits, REST = Sekunden)
func _ready() -> void:
	Engine.set_meta("vorspann_hinten", true)
	load("res://hud/willkommen.gd").test_grund = {"grund": OS.get_environment("GRUND"), "rest": int(OS.get_environment("REST")) if OS.get_environment("REST") != "" else -1}
	add_child(load("res://hud/willkommen.tscn").instantiate())
