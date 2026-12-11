extends Node
## Testszene: Rucksack offen mit Aktionsmenü zu einem Gegenstand.
func _ready() -> void:
	var t = load("res://hud/test/testdaten.gd")
	t.fuellen(get_tree().root, "hud")
	var h = load("res://hud/hud.tscn").instantiate()
	add_child(h)
	await get_tree().create_timer(0.1).timeout
	h.fenster_oeffnen("inventar", "rucksack")
	await get_tree().create_timer(0.15).timeout
	h.fenster_oeffnen("aktionsmenue", "aktionsmenue", {"x": 1620.0, "y": 380.0, "gruppen": [{"kopf": "Eidschwert", "farbe": Color("ff9a2e"), "aktionen": [{"text": "Ausrüsten", "sym": "🛡️", "tat": Callable(), "haupt": true}, {"text": "Fallen lassen", "sym": "⬇️", "tat": Callable()}]}]})
