class_name Stil
## Gemeinsamer Look der Oberfläche (Gold auf Dunkel, wie das Browser-Spiel). Besitzer: HUD.
## Theme wird im Code gebaut, damit es ohne Editor wartbar bleibt.

const GOLD := Color("f0d48a")
const GOLD_DUNKEL := Color("b08a3c")
const RAHMEN := Color("5d4517")
const TEXT := Color("f3e3b5")
const TEXT_GEDAEMPFT := Color("b9a57c")
const GRUND := Color("1a140d")
const GRUND_HELL := Color("2a2016")
const LEBEN := Color("e8473f")
const AUSDAUER := Color("e8c24a")
const EP := Color("5f95e8")
const GRUEN := Color("7fe08a")
const FEHLER := Color("ff8f7a")
const MINDEST := 56   ## Mindestgröße Schaltfläche (Touch)

static var _theme: Theme
static var _schrift_titel: Font
static var _schrift_text: Font
static var _schrift_fett: Font

static func schrift_titel() -> Font:
	if _schrift_titel == null:
		_schrift_titel = load("res://hud/schrift/cinzel-latin-600-normal.woff2")
	return _schrift_titel

static func schrift_text() -> Font:
	if _schrift_text == null:
		_schrift_text = load("res://hud/schrift/inter-latin-400-normal.woff2")
	return _schrift_text

static func schrift_fett() -> Font:
	if _schrift_fett == null:
		_schrift_fett = load("res://hud/schrift/inter-latin-600-normal.woff2")
	return _schrift_fett

static func box(grund: Color, rand: Color = RAHMEN, radius := 6, rand_breite := 2) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = grund
	s.border_color = rand
	s.set_border_width_all(rand_breite)
	s.set_corner_radius_all(radius)
	s.content_margin_left = 14
	s.content_margin_right = 14
	s.content_margin_top = 8
	s.content_margin_bottom = 8
	return s

static func theme() -> Theme:
	if _theme != null:
		return _theme
	var t := Theme.new()
	t.default_font = schrift_text()
	t.default_font_size = 20
	# Schaltflächen
	t.set_stylebox("normal", "Button", box(GRUND_HELL, GOLD_DUNKEL))
	t.set_stylebox("hover", "Button", box(Color("3a2c1b"), GOLD))
	t.set_stylebox("pressed", "Button", box(Color("4a381f"), GOLD))
	t.set_stylebox("disabled", "Button", box(Color("201810"), RAHMEN))
	t.set_stylebox("focus", "Button", box(Color(0, 0, 0, 0), GOLD, 6, 2))
	t.set_font("font", "Button", schrift_fett())
	t.set_font_size("font_size", "Button", 22)
	for n in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		t.set_color(n, "Button", TEXT if n != "font_hover_color" else Color("ffe7b0"))
	t.set_color("font_disabled_color", "Button", Color("7a6a4c"))
	# Eingabefelder
	var le := box(Color("120c08"), RAHMEN)
	t.set_stylebox("normal", "LineEdit", le)
	t.set_stylebox("focus", "LineEdit", box(Color("120c08"), GOLD))
	t.set_stylebox("read_only", "LineEdit", le)
	t.set_color("font_color", "LineEdit", TEXT)
	t.set_color("font_placeholder_color", "LineEdit", Color("7a6a4c"))
	t.set_color("caret_color", "LineEdit", GOLD)
	t.set_font_size("font_size", "LineEdit", 22)
	# Beschriftung, Panel
	t.set_color("font_color", "Label", TEXT)
	t.set_stylebox("panel", "PanelContainer", box(Color(GRUND, 0.94), GOLD_DUNKEL, 8, 2))
	t.set_stylebox("panel", "Panel", box(Color(GRUND, 0.94), GOLD_DUNKEL, 8, 2))
	# Häkchen / Schalter
	t.set_color("font_color", "CheckBox", TEXT)
	t.set_font_size("font_size", "CheckBox", 21)
	# Reiter
	t.set_stylebox("tab_selected", "TabContainer", box(GRUND_HELL, GOLD))
	t.set_stylebox("tab_unselected", "TabContainer", box(GRUND, RAHMEN))
	t.set_stylebox("panel", "TabContainer", box(Color(GRUND, 0.0), RAHMEN, 6, 0))
	t.set_color("font_selected_color", "TabContainer", GOLD)
	t.set_color("font_unselected_color", "TabContainer", TEXT_GEDAEMPFT)
	_theme = t
	return t

## Titelbeschriftung (Cinzel, Gold)
static func titel(text: String, groesse := 30) -> Label:
	var l := Label.new()
	l.text = text
	l.add_theme_font_override("font", schrift_titel())
	l.add_theme_font_size_override("font_size", groesse)
	l.add_theme_color_override("font_color", GOLD)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	return l

static func knopf(text: String, min_hoehe := MINDEST) -> Button:
	var b := Button.new()
	b.text = text
	b.custom_minimum_size = Vector2(0, min_hoehe)
	b.focus_mode = Control.FOCUS_NONE
	return b

## Sicherer Rand (Notch, Home-Balken) als Abstände links, oben, rechts, unten in Viewport-Einheiten (0 … 80).
static func sicherer_rand(ansicht: Viewport) -> Rect2:
	var s := DisplayServer.get_display_safe_area()
	var f := DisplayServer.window_get_size()
	if s.size.x <= 0 or f.x <= 0:
		return Rect2()
	var faktor := ansicht.get_visible_rect().size.x / float(f.x)
	var l := clampf(s.position.x * faktor, 0, 80)
	var o := clampf(s.position.y * faktor, 0, 80)
	var r := clampf((f.x - s.end.x) * faktor, 0, 80)
	var u := clampf((f.y - s.end.y) * faktor, 0, 80)
	return Rect2(l, o, r, u)   # position = links/oben, size = rechts/unten
