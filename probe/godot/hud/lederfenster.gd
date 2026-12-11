class_name LederFenster
extends Control
## Fenster im Leder-Look des Live-Spiels (.seitentab bei body.leder): Leder, Randringe, gestrichelte Naht, Goldzier oben/unten,
## Titel (Cinzel), Zähler rechts, punktierte Zierlinie, roter Schließknopf. Inhalt kommt in `inhalt` (Control, Entwurfseinheiten).
## Besitzer: HUD. Entwurf 2000×923 wie die Web-Referenz.
signal geschlossen
const PAD := 8.0
var titel := ""
var zaehler := ""
var inhalt: Control
var _titel_l: Label
var _zaehler_l: Label

static func leder_material(sz: Vector2, kreis := false) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = load("res://hud/leder.gdshader")
	m.set_shader_parameter("leder", load("res://hud/bilder/leder.png"))
	m.set_shader_parameter("groesse", sz)
	m.set_shader_parameter("kreis", kreis)
	return m

func _init(t := "", sz := Vector2(340, 680)) -> void:
	titel = t
	size = sz

func _ready() -> void:
	var grund := ColorRect.new()
	grund.size = size
	grund.material = leder_material(size)
	grund.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(grund)
	_titel_l = SStil.text(self, titel, Vector2(PAD + 16, PAD + 14), SStil.titel(), 18, Color("f6e2b0"))
	_titel_l.add_theme_color_override("font_shadow_color", Color("1c120a"))
	_titel_l.add_theme_constant_override("shadow_offset_y", 2)
	_zaehler_l = SStil.text(self, zaehler, Vector2(size.x - PAD - 110, PAD + 14), SStil.schrift(), 15, Color("e8d4a8"), 70, HORIZONTAL_ALIGNMENT_RIGHT)
	_zaehler_l.position.x -= 28
	# Schließknopf (rot, rund)
	var x := Button.new()
	x.position = Vector2(size.x - PAD - 44, PAD + 8)
	x.size = Vector2(32, 32)
	x.focus_mode = Control.FOCUS_NONE
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color("8a2f22")
	sb.border_color = Color("1c120a")
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(16)
	sb.shadow_color = Color(0, 0, 0, 0.5)
	sb.shadow_size = 2
	for k in ["normal", "hover", "pressed", "focus"]:
		x.add_theme_stylebox_override(k, sb)
	x.text = "✕"
	x.add_theme_font_size_override("font_size", 16)
	x.add_theme_color_override("font_color", Color("ffe9e0"))
	x.pressed.connect(func(): geschlossen.emit())
	add_child(x)
	# Zierlinie
	var y := PAD + 56.0
	var zl := Control.new()
	zl.position = Vector2(PAD + 16, y)
	zl.size = Vector2(size.x - 2 * PAD - 32, 4)
	zl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	zl.draw.connect(func():
		var w := zl.size.x
		var x0 := 0.0
		while x0 < w:
			zl.draw_circle(Vector2(x0 + 1, 2), 1.0, Color(0.925, 0.816, 0.557, 0.5))
			x0 += 5.0
		zl.draw_colored_polygon(PackedVector2Array([Vector2(w * 0.5, -3), Vector2(w * 0.5 + 4, 2), Vector2(w * 0.5, 7), Vector2(w * 0.5 - 4, 2)]), Color("1c120a")))
	add_child(zl)
	# Goldzier oben/unten (Stern)
	for yy in [PAD - 3.0, size.y - PAD - 5.0]:
		var st := Control.new()
		st.position = Vector2(size.x * 0.5 - 12, yy)
		st.size = Vector2(24, 12)
		st.mouse_filter = Control.MOUSE_FILTER_IGNORE
		st.draw.connect(func():
			var c := Vector2(12, 6)
			var gold := Color("c9a24a")
			st.draw_colored_polygon(PackedVector2Array([c + Vector2(0, -6), c + Vector2(2, -2), c + Vector2(12, 0), c + Vector2(2, 2), c + Vector2(0, 6), c + Vector2(-2, 2), c + Vector2(-12, 0), c + Vector2(-2, -2)]), gold))
		add_child(st)
	inhalt = Control.new()
	inhalt.position = Vector2(PAD + 14, PAD + 70)
	inhalt.size = Vector2(size.x - 2 * PAD - 28, size.y - 2 * PAD - 84)
	add_child(inhalt)

func zaehler_setzen(t: String) -> void:
	zaehler = t
	if _zaehler_l:
		_zaehler_l.text = t

## dunkles Feld (.ifeld): Inhalt „Rucksackplatz“
static func feld_box(voll := false) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = Color(0.11, 0.055, 0.024, 0.8)
	s.border_color = Color("c9a24a") if voll else Color("2f1c0e")
	s.set_border_width_all(2)
	s.set_corner_radius_all(8)
	s.shadow_color = Color(1, 0.86, 0.63, 0.15)
	s.shadow_size = 1
	return s
