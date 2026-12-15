extends Control
## Testszene: HUD mit leuchtendem Splitterstein-Schein (Steinlicht, mitten im Schein fotografiert)
func _ready() -> void:
	Einstellungen.debug_hud = false
	set_anchors_preset(Control.PRESET_FULL_RECT)
	var bg := ColorRect.new()
	bg.color = Color("3f6a1c")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	var hud = load("res://hud/hud.tscn").instantiate()
	add_child(hud)
	await get_tree().process_frame
	Steinlicht.leuchten(hud)
