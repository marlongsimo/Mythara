class_name LederFenster
extends Control
## Fenster im Leder-Look des Live-Spiels (.seitentab bei body.leder): Leder, Randringe, gestrichelte Naht, Goldzier oben/unten,
## Titel (Cinzel), Zähler rechts, punktierte Zierlinie, roter Schließknopf. Inhalt kommt in `inhalt` (Control, Entwurfseinheiten).
## Besitzer: HUD. Entwurf 2000×923 wie die Web-Referenz.
signal geschlossen
const PAD := 8.0
const STANDARD := Vector2(344, 686)   ## Live-Fenster samt Außenringen (Leder 330×671 + 7 px Ringe)
const STANDARD_POS := Vector2(1518.3, 233.0)   ## links oben bei 2000×923 (rechte Kante 1862 = HUD-Rand − 138)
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

func _init(t := "", sz := STANDARD) -> void:
	titel = t
	size = sz

const SCHATTEN_SHADER := "shader_type canvas_item;\nuniform vec2 groesse;\nuniform float rand = 7.0;\nuniform float radius = 14.0;\nvoid fragment() {\n\tvec2 p = UV * groesse - groesse * 0.5 - vec2(0.0, 8.0);\n\tvec2 q = abs(p) - (groesse * 0.5 - vec2(rand)) + vec2(radius);\n\tfloat d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius - 4.0;\n\tCOLOR = vec4(0.0, 0.0, 0.0, 0.55 * (1.0 - smoothstep(-7.0, 7.0, d)));\n}\n"

func _ready() -> void:
	var grund := ColorRect.new()
	grund.size = size
	grund.material = leder_material(size)
	grund.material.set_shader_parameter("kante", 2.7)
	grund.material.set_shader_parameter("naht_abstand", 8.0)
	grund.material.set_shader_parameter("naht_periode", 10.0)
	grund.material.set_shader_parameter("naht_phase", 4.0)
	grund.material.set_shader_parameter("naht_dauer", 0.5)
	grund.material.set_shader_parameter("schatten", 0.0)
	grund.material.set_shader_parameter("naht_staerke", 1.0)
	grund.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(grund)
	# weicher Schlagschatten (CSS: 0 8px 14px 4px rgba(0,0,0,.55)) hinter dem Fenster; später eingehängt, damit Kind 0 der Grund bleibt
	var sch := ColorRect.new()
	sch.position = Vector2(-30, -30)
	sch.size = size + Vector2(60, 60)
	sch.mouse_filter = Control.MOUSE_FILTER_IGNORE
	sch.show_behind_parent = true
	var sm := ShaderMaterial.new()
	sm.shader = Shader.new()
	sm.shader.code = SCHATTEN_SHADER
	sm.set_shader_parameter("groesse", sch.size)
	sm.set_shader_parameter("rand", 7.0 + 30.0)
	sch.material = sm
	_titel_l = SStil.text(self, titel, Vector2(26, 24), SStil.titel(), 18, Color("f6e2b0"))
	_titel_l.add_theme_color_override("font_shadow_color", Color("1c120a"))
	_titel_l.add_theme_constant_override("shadow_offset_y", 2)
	_zaehler_l = SStil.text(self, zaehler, Vector2(size.x - 134, 25), SStil.titel(), 13.4, Color(0.88, 0.80, 0.62, 0.62), 70, HORIZONTAL_ALIGNMENT_RIGHT)
	# Schließknopf: abgerundetes rotes Quadrat, Goldrand, weißes X (Live: 34×34)
	var x := Button.new()
	x.position = Vector2(size.x - 51, 18.2)
	x.size = Vector2(34, 34)
	x.focus_mode = Control.FOCUS_NONE
	for k in ["normal", "hover", "pressed", "focus"]:
		x.add_theme_stylebox_override(k, StyleBoxEmpty.new())
	x.pressed.connect(func(): geschlossen.emit())
	x.draw.connect(func(): _knopf_zeichnen(x))
	add_child(x)
	# Zierlinie (Live: 1 px Gold #c99a3c mit auslaufenden Enden, Raute in der Mitte)
	var zl := Control.new()
	zl.position = Vector2(PAD + 16, 54)
	zl.size = Vector2(size.x - 2 * PAD - 32, 4)
	zl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	zl.draw.connect(func():
		var w := zl.size.x
		var l0 := 28.0 - zl.position.x          # Linie beginnt bei 28 (Fenster), voll ab 72, läuft bei w-… aus
		var l1 := 72.0 - zl.position.x
		var r1 := size.x - 54.0 - zl.position.x
		var r0 := size.x - 22.0 - zl.position.x
		var gold := Color("c99a3c")
		var xx := l0
		while xx < r0:
			var a := 1.0
			if xx < l1:
				a = (xx - l0) / (l1 - l0)
			elif xx > r1:
				a = (r0 - xx) / (r0 - r1)
			zl.draw_rect(Rect2(xx, 2, 1, 1), Color(gold.r, gold.g, gold.b, a))
			xx += 1.0
		var c := Vector2(size.x * 0.5 - zl.position.x, 2.5)
		zl.draw_colored_polygon(PackedVector2Array([c + Vector2(0, -6.5), c + Vector2(6.5, 0), c + Vector2(0, 6.5), c + Vector2(-6.5, 0)]), Color(gold.r, gold.g, gold.b, 0.9))
		zl.draw_colored_polygon(PackedVector2Array([c + Vector2(0, -5), c + Vector2(5, 0), c + Vector2(0, 5), c + Vector2(-5, 0)]), Color("1c120a")))
	add_child(zl)
	# Goldzier oben/unten (vierzackiger Stern)
	for yy in [1.0, size.y - 15.0]:
		var lokal := 7.4 if yy < 10.0 else 6.6
		var st := Control.new()
		st.position = Vector2(size.x * 0.5 - 12, yy)
		st.size = Vector2(24, 12)
		st.mouse_filter = Control.MOUSE_FILTER_IGNORE
		st.draw.connect(func(): _stern_zeichnen(st, Vector2(12, lokal)))
		add_child(st)
	inhalt = Control.new()
	inhalt.position = Vector2(19.7, 75.0)
	inhalt.size = Vector2(size.x - 48, size.y - 106)
	add_child(inhalt)
	add_child(sch)

static func _stern_zeichnen(c: CanvasItem, m: Vector2) -> void:
	var pts := PackedVector2Array()
	var cols := PackedColorArray()
	var a := 16.5
	var b := 13.0
	var n := 40
	for i in n:
		var t := TAU * i / n
		var cx := cos(t)
		var sy := sin(t)
		var px := signf(cx) * pow(absf(cx), 3.0) * a
		var py := signf(sy) * pow(absf(sy), 3.0) * b
		pts.append(m + Vector2(px, py))
		cols.append(Color("e3ba56").lerp(Color("b2802a"), (py + b) / (2.0 * b)))
	c.draw_polygon(pts, cols)

func _knopf_zeichnen(x: Control) -> void:
	var w := x.size.x
	var h := x.size.y
	# Schatten + dunkle Außenkante, Goldrand 2 px, Verlauf Rot, X mit Schlagschatten
	_rund(x, Rect2(0.5, 2.0, w - 1, h - 1), 9.0, Color(0, 0, 0, 0.45), Color(0, 0, 0, 0.45))
	_rund(x, Rect2(-1, -1, w + 2, h + 2), 10.0, Color(0.11, 0.07, 0.04, 0.9), Color(0.11, 0.07, 0.04, 0.9))
	_rund(x, Rect2(0, 0, w, h), 9.0, Color("e0b252"), Color("e0b252"))
	_rund(x, Rect2(2, 2, w - 4, h - 4), 7.0, Color("d4422f"), Color("8d1c12"))
	var m := Vector2(w * 0.5, h * 0.5 + 0.3)
	var d := 4.8
	for pass_i in 2:
		var o := Vector2(0.8, 1.2) if pass_i == 0 else Vector2.ZERO
		var f := Color(0.28, 0.07, 0.05, 0.9) if pass_i == 0 else Color("fff3d0")
		x.draw_line(m + o + Vector2(-d, -d), m + o + Vector2(d, d), f, 2.7, true)
		x.draw_line(m + o + Vector2(-d, d), m + o + Vector2(d, -d), f, 2.7, true)

static func _rund(c: CanvasItem, r: Rect2, rad: float, oben: Color, unten: Color) -> void:
	var pts := PackedVector2Array()
	var cols := PackedColorArray()
	var ecken := [Vector2(r.end.x - rad, r.position.y + rad), Vector2(r.end.x - rad, r.end.y - rad), Vector2(r.position.x + rad, r.end.y - rad), Vector2(r.position.x + rad, r.position.y + rad)]
	for k in 4:
		for i in 7:
			var a := (k - 1) * PI * 0.5 + PI * 0.5 * i / 6.0
			var p: Vector2 = ecken[k] + Vector2(cos(a), sin(a)) * rad
			pts.append(p)
			cols.append(oben.lerp(unten, clampf((p.y - r.position.y) / r.size.y, 0.0, 1.0)))
	c.draw_polygon(pts, cols)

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
