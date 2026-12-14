extends Node
## Testszene: Tat-Anzeige „Fällen: Eiche“ (+ Gegnerlevel) oben Mitte.
func _ready() -> void:
	var h = load("res://hud/hud.tscn").instantiate()
	add_child(h)
	await get_tree().create_timer(0.1).timeout
	h.tat_zeigen("Eiche fällen")
