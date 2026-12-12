extends "res://hud/willkommen.gd"
## Testszene: Willkommen mit Weltenliste wie sie ein Admin vom Server bekommt (Riftmere 1 + Riftmere Admin, mit Spielerzahl).
func _ready() -> void:
	_welten_liste = [{"id": "beta", "name": "Riftmere 1", "online": 3}, {"id": "admin", "name": "Riftmere Admin", "online": 1}]
	super._ready()
