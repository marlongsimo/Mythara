extends Control
## Testszene: HUD mit Update-Band (Argument „rot“ für die letzte Minute) – Spielzustand.update wie UpdateStand aus welt.ts.
func _ready() -> void:
	Einstellungen.debug_hud = false
	set_anchors_preset(Control.PRESET_FULL_RECT)
	var bg := ColorRect.new()
	bg.color = Color("3f6a1c")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	Spielzustand.set("update", Updateband.testdaten(45 if OS.get_environment("UB") == "rot" else 872))
	add_child(load("res://hud/hud.tscn").instantiate())
