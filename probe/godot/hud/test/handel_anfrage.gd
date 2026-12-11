extends Node
## Testszene: HUD mit Handelsanfrage (Spielzustand.handel = {anfrage_von}).
func _ready() -> void:
	var h = load("res://hud/hud.tscn").instantiate()
	add_child(h)
	await get_tree().create_timer(0.4).timeout
	Spielzustand.handel_setzen({"anfrage_von": "Mira"})
