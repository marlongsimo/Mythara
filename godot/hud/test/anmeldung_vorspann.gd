extends "res://hud/anmeldung.gd"
## Testszene: Anmeldung mit durchsichtigem Grund (wie hinter dem 3D-Vorspann); ein Farbfeld ersetzt den Vorspann.
func _ready() -> void:
	Engine.set_meta("vorspann_hinten", true)
	var bg := ColorRect.new()
	bg.color = Color("5a7a3a")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	get_parent().add_child.call_deferred(bg)
	get_parent().move_child.call_deferred(bg, 0)
	super._ready()
