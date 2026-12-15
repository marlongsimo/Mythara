extends Control
## Testszene: Bankkiste (daten = {"kiste": true}) – Bank kommt live aus Spielzustand.inventar, nur Einzahlen/Abheben, keine Reiter/Suche/Platzhalter.
func _ready() -> void:
	Spielzustand.inventar = {"roh": {"bank": [["eisenbarren", 40], ["holz", 120], ["kupfererz", 15], ["brot", 8]], "bankTabs": {"holz": 1}, "bankPlatzhalter": true}}
	var f: Control = load("res://hud/fenster_bank.gd").new()
	f.daten = {"kiste": true}
	add_child(f)
	f.position = Vector2(300, 150)
