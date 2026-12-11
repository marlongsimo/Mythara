class_name Skala
extends Control
## Wurzel eines Bildschirms: legt einen festen Entwurfsmaßstab fest (Entwurfshöhe in Einheiten), skaliert alles auf die Fensterhöhe
## und gibt `size` in Entwurfseinheiten. Start-Bildschirme: 923 (Web-Referenz 2000×923), HUD: 390. Besitzer: HUD.
@export var entwurf_hoehe := 390.0
signal neu_angeordnet

func _ready() -> void:
	set_anchors_preset(Control.PRESET_TOP_LEFT)
	get_viewport().size_changed.connect(_anpassen)
	_anpassen()

func _anpassen() -> void:
	var v := get_viewport().get_visible_rect().size
	var k := v.y / entwurf_hoehe
	scale = Vector2(k, k)
	position = Vector2.ZERO
	size = v / k
	neu_angeordnet.emit()
