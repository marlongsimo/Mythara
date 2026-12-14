extends CanvasLayer
## Debug-Anzeige des Netzes (nur bei Einstellungen.debug_hud): Spieltakt, Jitter, Ruckler, Abweichung der Heldposition (netz/messung.gd).

var _l := Label.new()

func _ready() -> void:
	layer = 99
	_l.position = Vector2(12, 120)
	_l.add_theme_font_size_override("font_size", 13)
	_l.add_theme_color_override("font_outline_color", Color.BLACK)
	_l.add_theme_constant_override("outline_size", 4)
	add_child(_l)

func _process(_dt: float) -> void:
	visible = Einstellungen.debug_hud
	if visible:
		_l.text = "Netz · Puffer %s\n%s" % ["Web (1,25 Ticks)" if Netz.darstell_puffer < 0 else "%.2f s" % Netz.darstell_puffer, Netz.messung.text()]
