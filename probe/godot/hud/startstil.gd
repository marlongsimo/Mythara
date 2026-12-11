class_name SStil
## Look der Start-Bildschirme nach realtime/client/start.css: Steintafel, violette Hauptknöpfe, Eingabefelder. Besitzer: HUD.
## Rahmen werden als 9-Slice-Bild berechnet (Rundungen, Ringe, Verläufe), Farben wie die CSS-Variablen.
const GOLD := Color("d9b25f")
const GOLD_HELL := Color("f3d895")
const GOLD_DUNKEL := Color("8a6a2a")
const STEIN := Color("1c1916")
const PERGAMENT := Color("efe5cf")
const TEXT := Color("e6dcc6")
const LEISE := Color("b7aa8e")
const VIOLETT := Color("4b2a78")
const VIOLETT_HELL := Color("6c40a8")
const VIOLETT_DUNKEL := Color("2c1748")
static var _cache := {}

static func titel() -> Font: return load("res://hud/schrift/cinzel-latin-600-normal.woff2")
static func schrift() -> Font: return load("res://hud/schrift/cormorant-garamond-latin-400-normal.woff2")
static func schrift_fett() -> Font: return load("res://hud/schrift/cormorant-garamond-latin-600-normal.woff2")
static func klein() -> Font: return load("res://hud/schrift/inter-latin-600-normal.woff2")

static func _abstand(p: Vector2, groesse: Vector2, r: float) -> float:
	# vorzeichenbehafteter Abstand zu einem abgerundeten Rechteck (negativ = innen)
	var q := (p - groesse * 0.5).abs() - (groesse * 0.5 - Vector2(r, r))
	return Vector2(maxf(q.x, 0.0), maxf(q.y, 0.0)).length() + minf(maxf(q.x, q.y), 0.0) - r

static func _mischen(unten: Color, oben: Color) -> Color:
	var a := oben.a + unten.a * (1.0 - oben.a)
	if a <= 0.0:
		return Color(0, 0, 0, 0)
	var f := func(u: float, o: float) -> float: return (o * oben.a + u * unten.a * (1.0 - oben.a)) / a
	return Color(f.call(unten.r, oben.r), f.call(unten.g, oben.g), f.call(unten.b, oben.b), a)

## Schichten: [{inset, radius, fill: Color | Array[Color] (senkrechter Verlauf), ring: Breite (0 = gefüllt), ring_farbe}], Größe n×n, Rand m
static func box(schichten: Array, n: int, m: int, schluessel: String) -> StyleBoxTexture:
	if _cache.has(schluessel):
		return _cache[schluessel]
	var img := Image.create(n, n, false, Image.FORMAT_RGBA8)
	for y in n:
		for x in n:
			var c := Color(0, 0, 0, 0)
			for s in schichten:
				var ins: float = s.get("inset", 0.0)
				var d := _abstand(Vector2(x + 0.5, y + 0.5) - Vector2(ins, ins), Vector2(n - 2 * ins, n - 2 * ins), s.get("radius", 8.0))
				var ring: float = s.get("ring", 0.0)
				var abdeckung := 0.0
				if ring > 0.0:
					abdeckung = clampf(0.5 - d, 0.0, 1.0) * clampf(d + ring + 0.5, 0.0, 1.0)
				else:
					abdeckung = clampf(0.5 - d, 0.0, 1.0)
				if abdeckung <= 0.0:
					continue
				var f = s.get("fill")
				var farbe: Color
				if f is Array:
					var t: float = clampf(float(y) / float(n - 1), 0.0, 1.0) * (f.size() - 1)
					var i: int = mini(int(t), f.size() - 2)
					farbe = (f[i] as Color).lerp(f[i + 1], t - i)
				else:
					farbe = f
				farbe.a *= abdeckung
				c = _mischen(c, farbe)
			img.set_pixel(x, y, c)
	var st := StyleBoxTexture.new()
	st.texture = ImageTexture.create_from_image(img)
	st.texture_margin_left = m
	st.texture_margin_right = m
	st.texture_margin_top = m
	st.texture_margin_bottom = m
	_cache[schluessel] = st
	return st

## Steintafel (.tafel): Außenringe, Kante, innerer Goldstrich
static func tafel() -> StyleBoxTexture:
	return box([
		{"inset": 0, "radius": 28, "fill": Color(0.85, 0.7, 0.37, 0.35)},
		{"inset": 2, "radius": 26, "fill": Color("2b241d")},
		{"inset": 6, "radius": 22, "fill": Color("4a3f33")},
		{"inset": 8, "radius": 20, "fill": [Color(0.09, 0.075, 0.065), Color(0.07, 0.06, 0.055)]},
		{"inset": 15, "radius": 13, "ring": 1.0, "fill": Color(0.85, 0.7, 0.37, 0.55)},
	], 96, 34, "tafel")

## violetter Hauptknopf (.knopf)
static func knopf_box(gedrueckt := false) -> StyleBoxTexture:
	var d := 0.78 if gedrueckt else 1.0
	return box([
		{"inset": 0, "radius": 13, "fill": Color(0.85, 0.7, 0.37, 0.6)},
		{"inset": 1, "radius": 12, "fill": Color("2a1f12")},
		{"inset": 3, "radius": 10, "fill": GOLD},
		{"inset": 5, "radius": 8, "fill": [VIOLETT_HELL * d, VIOLETT * d, VIOLETT_DUNKEL * d]},
	], 48, 14, "knopf%s" % gedrueckt)

## dunkler Zweitknopf (.knopf.dunkel)
static func knopf_dunkel() -> StyleBoxTexture:
	return box([
		{"inset": 0, "radius": 12, "fill": Color("201a14")},
		{"inset": 2, "radius": 10, "fill": GOLD_DUNKEL},
		{"inset": 3, "radius": 9, "fill": [Color("2a2420"), Color("171412")]},
	], 40, 12, "dunkel")

## Eingabefeld (.feld)
static func feld_box(fokus := false) -> StyleBoxTexture:
	return box([
		{"inset": 0, "radius": 9, "fill": GOLD if fokus else Color("5d4c35")},
		{"inset": 1, "radius": 8, "fill": [Color("0f0d0c"), Color("171412")]},
	], 40, 12, "feld%s" % fokus)

## Kasten (.kasten): dünner Goldrand, dunkler Grund
static func kasten() -> StyleBoxTexture:
	return box([
		{"inset": 0, "radius": 11, "fill": GOLD_DUNKEL},
		{"inset": 1, "radius": 10, "fill": Color(0.04, 0.035, 0.03, 0.88)},
		{"inset": 4, "radius": 7, "ring": 3.0, "fill": Color(0, 0, 0, 0.3)},
	], 40, 14, "kasten")

## Leiste (.kopf): Rand #4d3f2c
static func kopfleiste() -> StyleBoxTexture:
	return box([
		{"inset": 0, "radius": 11, "fill": Color("4d3f2c")},
		{"inset": 1, "radius": 10, "fill": Color(0.04, 0.035, 0.03, 0.78)},
	], 40, 14, "kopf")

## Rundknopf (.rund) 46 px mit Goldrand
static func rund_box() -> StyleBoxTexture:
	return box([
		{"inset": 0, "radius": 10, "fill": GOLD_DUNKEL},
		{"inset": 1, "radius": 9, "fill": [Color("2a2420"), Color("141110")]},
	], 40, 12, "rund")

static func hintergrund(parent: Control, bild: String) -> TextureRect:
	# wie CSS „center top / cover“: Bild deckt die Fläche, oben bündig, waagerecht mittig
	var t := TextureRect.new()
	t.texture = load(bild)
	t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	t.stretch_mode = TextureRect.STRETCH_SCALE
	t.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var ts := t.texture.get_size()
	var k := maxf(parent.size.x / ts.x, parent.size.y / ts.y)
	t.size = ts * k
	t.position = Vector2((parent.size.x - ts.x * k) * 0.5, 0)
	parent.add_child(t)
	return t

static func text(parent: Node, s: String, pos: Vector2, schrift: Font, groesse: int, farbe: Color, breite := -1.0, ausr := HORIZONTAL_ALIGNMENT_LEFT) -> Label:
	var l := Label.new()
	if breite > 0:
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		l.custom_minimum_size.x = breite
	l.text = s
	l.position = pos
	l.add_theme_font_override("font", schrift)
	l.add_theme_font_size_override("font_size", groesse)
	l.add_theme_color_override("font_color", farbe)
	l.horizontal_alignment = ausr
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(l)
	if breite > 0:
		l.size.x = breite
	return l

static func panel(parent: Node, rect: Rect2, st: StyleBox) -> Panel:
	var p := Panel.new()
	p.position = rect.position
	p.size = rect.size
	p.add_theme_stylebox_override("panel", st)
	p.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(p)
	return p

static func icon(parent: Node, name: String, pos: Vector2, px: int, farbe: Color = GOLD) -> TextureRect:
	var t := TextureRect.new()
	t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	t.stretch_mode = TextureRect.STRETCH_SCALE
	t.texture = Svg.tex(name, px, farbe)
	t.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(t)
	t.size = Vector2(px, px)
	t.position = pos
	return t

static func knopf(parent: Node, rect: Rect2, s: String, schrift_gr: int, violett := true) -> Button:
	var b := Button.new()
	b.position = rect.position
	b.size = rect.size
	b.text = s
	b.focus_mode = Control.FOCUS_NONE
	var n := knopf_box() if violett else knopf_dunkel()
	for k in ["normal", "hover", "focus", "disabled"]:
		b.add_theme_stylebox_override(k, n)
	b.add_theme_stylebox_override("pressed", knopf_box(true) if violett else knopf_dunkel())
	b.add_theme_font_override("font", titel())
	b.add_theme_font_size_override("font_size", schrift_gr)
	for k in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		b.add_theme_color_override(k, PERGAMENT)
	parent.add_child(b)
	return b

## Sprachwahl DE | EN als kleine Pille oben rechts (wie seitensprache.ts auf den Web-Seiten)
static func sprachwahl(parent: Node, pos: Vector2) -> void:
	var gold := Einstellungen.sprache
	for i in 2:
		var code: String = ["de", "en"][i]
		var an: bool = (Einstellungen.sprache == code)
		var b := Button.new()
		b.text = code.to_upper()
		b.position = pos + Vector2(i * 42.0, 0)
		b.size = Vector2(42, 32)
		b.focus_mode = Control.FOCUS_NONE
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color("a07a2a") if an else Color(0.05, 0.045, 0.04, 0.85)
		sb.border_color = Color(0.85, 0.7, 0.37, 0.7)
		sb.set_border_width_all(1)
		sb.corner_radius_top_left = 8 if i == 0 else 0
		sb.corner_radius_bottom_left = 8 if i == 0 else 0
		sb.corner_radius_top_right = 8 if i == 1 else 0
		sb.corner_radius_bottom_right = 8 if i == 1 else 0
		for k in ["normal", "hover", "pressed", "focus"]:
			b.add_theme_stylebox_override(k, sb)
		b.add_theme_font_override("font", titel())
		b.add_theme_font_size_override("font_size", 14)
		b.add_theme_color_override("font_color", PERGAMENT)
		b.pressed.connect(func(): Einstellungen.sprache = code)
		parent.add_child(b)
