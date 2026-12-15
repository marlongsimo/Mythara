extends Node
## Prüfung: Überblenden – Held leeren → schwarz, Held wieder da → blendet auf (Aufruf: godot --headless res://hud/test/ueberblende_pruefung.tscn)
func _ready() -> void:
	Spielzustand.verbindung = "im_spiel"
	Spielzustand.held_setzen({"id": 1, "pos": Vector2(10, 10)})
	var u := Ueberblende.new()
	add_child(u)
	await get_tree().process_frame
	Spielzustand.held_setzen({})
	await get_tree().create_timer(0.3).timeout
	print("UEB leer: alpha=", u.modulate.a)
	Spielzustand.held_setzen({"id": 1, "pos": Vector2(500, 500)})
	await get_tree().create_timer(0.7).timeout
	print("UEB zurück: alpha=", u.modulate.a)
	get_tree().quit()
