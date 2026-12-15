extends Control
## Testszene: Bank mit daten = {"kiste": true} – muss die normale Bank (Reiter, Suche, Platzhalter) mit den Live-Daten aus Spielzustand.inventar zeigen.
func _ready() -> void:
	Spielzustand.inventar = {"roh": {"bank": [["eisenbarren", 40], ["holz", 120], ["kupfererz", 15], ["brot", 8]], "bankTabs": {"holz": 1}, "bankPlatzhalter": true}}
	var f: Control = load("res://hud/fenster_bank.gd").new()
	f.daten = {"kiste": true}   # Option ohne Wirkung: normale Bank, live
	add_child(f)
	f.position = Vector2(300, 150)
