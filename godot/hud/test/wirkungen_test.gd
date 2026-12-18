extends Control
## Testszene: HUD mit drei laufenden Wirkungen unter der Minikarte (wirkanzeige.ts).
func _ready() -> void:
	Einstellungen.debug_hud = false
	set_anchors_preset(Control.PRESET_FULL_RECT)
	var bg := ColorRect.new()
	bg.color = Color("3f6a1c")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	var jetzt := Time.get_ticks_msec()
	Spielzustand.wirkungen = [
		{"id": "fischsuppe", "name": "Fischsuppe", "text": "Defense +2", "symbol": "img/objekte3d/skilling/symbole/kochen_klein.webp", "bis": jetzt + 272000},
		{"id": "leichtfuss_trank", "name": "Leichtfuß", "text": "Laufen +10 %", "symbol": "img/objekte3d/kraeuterkunde/symbole/leichtfuss_trank.webp", "bis": jetzt + 95000},
		{"id": "steinhaut_stark", "name": "Steinhaut", "text": "Defense +5", "symbol": "img/objekte3d/kraeuterkunde/symbole/steinhaut_stark.webp", "bis": jetzt + 600000}]
	add_child(load("res://hud/hud.tscn").instantiate())
