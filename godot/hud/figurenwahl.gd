extends Skala
## Heldenerstellung – 1:1 nach realtime/client/held.html + src/heldeneditor.ts (Entwurf 2000×923). Besitzer: HUD.
## Geschlecht, Frisur, Bart (nur Männer), Haarfarbe, Hautfarbe, Vorschau (Nahansicht Gesicht + ganze Figur, Drehen), dann Startwaffe.
## Wie im Live-Spiel (shared/ankerholm.ts: an = true) gibt es nur EINEN Schritt („Abenteuer beginnen“; Waffe findet man unterwegs, Standard Schwert).
## OHNE_WAFFENWAHL = false schaltet den zweiten Schritt „2 · Startwaffe“ zu.
## Vorschau: die 2D-Ebenen der Figurenfabrik (img/figuren-fabrik/held.<g>/portraet|editor, nach hud/bilder/held/ kopiert) mit derselben
## Farbmatrix wie im Spiel gefärbt (Shader). Das Live-Spiel zeigt dort das 3D-Standbild.
## Hat das Konto schon einen Helden (Spielzustand.helden nicht leer), gibt es nur „Spielen“.
## Ruft Netz.held_erstellen({aussehen:{g,frisur,bart,haar,haut}, waffe}) bzw. held_waehlen + beitreten. Werte wie realtime/shared/aussehen.ts.

const OHNE_WAFFENWAHL := true
const FRISUREN := {
	"mann": [["glatze", "Glatze"], ["undercut", "Undercut"], ["knoten", "Haarknoten"], ["stachel", "Stachelig"], ["langzopf", "Langer Zopf"], ["offen", "Schulterlang"], ["halbglatze", "Halbglatze"], ["kurzhaar", "Kurz geschoren"]],
	"frau": [["glatze", "Glatze"], ["dutt", "Dutt"], ["wellen", "Gewellt"], ["bob", "Bob"], ["seitenzopf", "Seitenzopf"], ["pferdeschwanz", "Pferdeschwanz"], ["kurzhaar", "Kurz geschoren"], ["dreads", "Lange Dreads"]],
}
const FRISUR_BILD := {
	"mann": {"undercut": "militaer", "knoten": "undercut_bun", "stachel": "zerzaust", "langzopf": "zopf_eng", "offen": "scheitel"},
	"frau": {"dutt": "dutt_hoch", "wellen": "wuschel_hoch", "bob": "seitenbob", "seitenzopf": "zopf_wild", "pferdeschwanz": "zopf_wild"},
}
const BART_BILD := {"kurz": "stoppeln", "spitzbart": "hufeisen", "lang": "wikinger", "zoepfe": "wikinger"}
const BAERTE := [["ohne", "Ohne Bart"], ["kurz", "Kurzer Bart"], ["vollbart", "Vollbart"], ["spitzbart", "Spitzbart"], ["lang", "Langer Bart"], ["zoepfe", "Bartzöpfe"]]
const HAAR := [["schwarz", "Schwarz", Color8(34, 30, 28)], ["dunkelbraun", "Dunkelbraun", Color8(72, 46, 28)], ["hellbraun", "Hellbraun", Color8(156, 108, 64)], ["grau", "Grau", Color8(158, 156, 152)], ["orange", "Rotorange", Color8(200, 100, 44)]]
const HAUT := [["hell", "Hell", Color8(232, 190, 160)], ["mittel", "Mittel", Color8(212, 160, 122)], ["oliv", "Oliv", Color8(190, 140, 98)], ["braun", "Braun", Color8(146, 98, 66)], ["dunkel", "Dunkel", Color8(100, 66, 46)]]
## Oberteilfarben (Held v5, PR #462: held5<g>.json → oberteil.farben, mittlere Farbe der Tauschtextur, hier etwas aufgehellt)
const OBERTEIL := [["leinen", "Leinen", Color8(165, 149, 124)], ["himmelblau", "Himmelblau", Color8(88, 121, 164)], ["marine", "Marine", Color8(54, 60, 90)], ["schwarz", "Schwarz", Color8(56, 56, 55)], ["senf", "Senf", Color8(149, 114, 36)], ["steingrau", "Steingrau", Color8(120, 95, 94)], ["terrakotta", "Terrakotta", Color8(132, 72, 45)], ["violett", "Violett", Color8(102, 64, 99)], ["waldgruen", "Waldgrün", Color8(76, 98, 62)], ["weinrot", "Weinrot", Color8(126, 56, 54)]]
const WAFFEN := [
	["schwert", "Schwert und Schild", "Nahkampf", "Druck auf kurze Distanz: binden, unterbrechen, Treffer mit dem Schild abwehren.", ["waffe.schwert.ritter", "schild.rund"]],
	["bogen", "Bogen", "Fernkampf", "Reichweite und Präzision: früher Schaden aus sicherer Entfernung.", ["waffe.bogen.jagd"]],
	["stab", "Stab", "Magie", "Kontrolle und Fläche: verlangsamen, zurückstoßen, mehrere Gegner treffen.", ["waffe.stab.hirte"]],
]
const RICHTUNGEN := ["Rechts", "Vorn rechts", "Vorn", "Vorn links", "Links", "Hinten links", "Hinten", "Hinten rechts"]
const M1 := Color("f8e3a2")
const M2 := Color("d6ac52")
const M3 := Color("8a6224")
const TEXT_HELL := Color("fff1cc")
const MATT := Color("b9a57c")
const SHADER := "shader_type canvas_item;\nuniform vec3 z = vec3(1.0);\nvoid fragment() { vec4 c = texture(TEXTURE, UV); float l = dot(c.rgb, vec3(0.299, 0.587, 0.114)); COLOR = vec4(min(vec3(1.0), l * z), c.a); }\n"

static var _json_cache := {}
static var _shader: Shader
static var _fonts := {}
var _a := {"g": "mann", "frisur": "undercut", "bart": "ohne", "haar": "dunkelbraun", "haut": "mittel", "oberteil": "leinen"}
var _waffe := "schwert"
## Nias Salon (fenster_salon.gd): gesetzt = dieselbe Auswahl für einen vorhandenen Helden – andere Überschrift, Preis, „Wie vorher“, „Für ◈ n ändern“ statt „Abenteuer beginnen“
var salon: Dictionary = {}
var _salon_meldung: Label
var _schritt := 1
var _richtung := 2
var _fehler: Label
var _knopf: Button
var _geplant := false
var _drag_x := -1.0

func _ready() -> void:
	entwurf_hoehe = 923.0
	super._ready()
	neu_angeordnet.connect(_neu)
	Spielzustand.connect("helden_geaendert", _neu)
	Spielzustand.meldung_neu.connect(func(m): if _fehler and is_instance_valid(_fehler) and m.get("art", "") == "fehler": _fehler.text = Tx.t(String(m.get("text", ""))); _entsperren())
	Einstellungen.geaendert.connect(func(n): if n == "sprache": _neu())
	_neu()

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and _schritt == 1 and _helden().is_empty():
		if e.keycode == KEY_LEFT:
			_drehen(-1)
		elif e.keycode == KEY_RIGHT:
			_drehen(1)

func _helden() -> Array:
	var h = Spielzustand.get("helden")
	return h if h is Array else []

func _neu() -> void:
	if _geplant:
		return
	_geplant = true
	_bauen.call_deferred()

func _entsperren() -> void:
	if _knopf and is_instance_valid(_knopf):
		_knopf.disabled = false

# ---------- Bausteine ----------

static func _font(abstand := 0.0) -> Font:
	var k := "f%.2f" % abstand
	if not _fonts.has(k):
		var f := FontVariation.new()
		f.base_font = SStil.titel()
		f.spacing_glyph = int(round(abstand))
		_fonts[k] = f
	return _fonts[k]

func _text(c: Control, s: String, r: Rect2, gr: int, farbe: Color, ausr := HORIZONTAL_ALIGNMENT_CENTER, abstand := 0.0, schrift: Font = null) -> Label:
	var l := Label.new()
	l.text = s
	l.position = r.position
	l.size = r.size
	l.horizontal_alignment = ausr
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	l.add_theme_font_override("font", schrift if schrift else _font(abstand))
	l.add_theme_font_size_override("font_size", gr)
	l.add_theme_color_override("font_color", farbe)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.add_child(l)
	return l

func _tafel_box() -> StyleBoxTexture:
	return SStil.box([
		{"inset": 0, "radius": 8, "fill": Color.BLACK},
		{"inset": 1, "radius": 7, "fill": M3},
		{"inset": 3, "radius": 6, "fill": Color.BLACK},
		{"inset": 4, "radius": 5, "fill": [Color("40321f"), Color("2a2015"), Color("1b150d")]},
		{"inset": 4, "radius": 5, "ring": 12.0, "fill": Color(0, 0, 0, 0.3)},
	], 48, 16, "held_tafel")

func _tafel(c: Control, r: Rect2, ecken: bool) -> void:
	SStil.panel(c, r, _tafel_box())
	if not ecken:
		return
	for i in 4:
		var o := Node2D.new()
		o.position = r.position + Vector2(-8.4 if i % 2 == 0 else r.size.x + 8.4, -8.4 if i < 2 else r.size.y + 8.4)
		o.scale = Vector2(1 if i % 2 == 0 else -1, 1 if i < 2 else -1)
		c.add_child(o)
		var l := Line2D.new()
		l.points = PackedVector2Array([Vector2(3, 29), Vector2(3, 9.5), Vector2(4.5, 5), Vector2(9.5, 3), Vector2(29, 3)])
		l.width = 3.2
		l.default_color = M2
		l.joint_mode = Line2D.LINE_JOINT_ROUND
		o.add_child(l)
		for p in [Vector2(14.4, 4.6), Vector2(4.6, 14.4)]:
			var d := Polygon2D.new()
			d.polygon = PackedVector2Array([p + Vector2(0, -2.4), p + Vector2(2.4, 0), p + Vector2(0, 2.4), p + Vector2(-2.4, 0)])
			d.color = M2
			o.add_child(d)

func _kreis_box(d: int, aktiv := false) -> StyleBoxTexture:
	var ring: Array = [Color("fff1bf"), Color("ffb43a"), Color("c8701a"), Color("7a3c08")] if aktiv else [M1, M2, M3, Color("4a3210")]
	var rb := maxf(3.0, d * 0.1)
	return SStil.box([
		{"inset": 0, "radius": d * 0.5, "fill": Color.BLACK},
		{"inset": 1, "radius": d * 0.5 - 1, "fill": ring},
		{"inset": rb, "radius": d * 0.5 - rb, "fill": Color.BLACK},
		{"inset": rb + 1, "radius": d * 0.5 - rb - 1, "fill": [Color("2a1f12"), Color("0b0805")]},
	], d, d / 2, "held_kreis%d_%s" % [d, aktiv])

func _kreis(c: Control, mitte: Vector2, d: int, aktiv: bool, f: Callable) -> Button:
	var b := Button.new()
	b.position = mitte - Vector2(d, d) * 0.5
	b.size = Vector2(d, d)
	b.focus_mode = Control.FOCUS_NONE
	var st := _kreis_box(d, aktiv)
	for k in ["normal", "pressed", "focus", "disabled"]:
		b.add_theme_stylebox_override(k, st)
	b.add_theme_stylebox_override("hover", st)
	b.pressed.connect(f)
	c.add_child(b)
	if aktiv:
		var gl := SStil.panel(c, Rect2(b.position - Vector2(5, 5), Vector2(d + 10, d + 10)), SStil.box([{"inset": 0, "radius": (d + 10) * 0.5, "ring": 5.0, "fill": Color(1, 0.7, 0.24, 0.28)}], d + 10, (d + 10) / 2, "held_glanz%d" % d))
		c.move_child(gl, b.get_index())
	return b

func _pfeil(c: Control, mitte: Vector2, links: bool, f: Callable) -> void:
	_kreis(c, mitte, 40, false, f)
	var p := Polygon2D.new()
	var s := -1.0 if links else 1.0
	p.polygon = PackedVector2Array([mitte + Vector2(s * 8, 0), mitte + Vector2(-s * 6, -9), mitte + Vector2(-s * 6, 9)])
	p.color = TEXT_HELL
	c.add_child(p)

func _drehpfeil(c: Control, mitte: Vector2, links: bool) -> void:
	_kreis(c, mitte, 44, false, func(): _drehen(-1 if links else 1))
	var s := -1.0 if links else 1.0
	var bogen := PackedVector2Array()
	for i in 17:
		var w := deg_to_rad(-60.0 + i * (270.0 / 16.0))
		bogen.append(mitte + Vector2(s * cos(w), sin(w)) * 8.5)
	var l := Line2D.new()
	l.points = bogen
	l.width = 2.6
	l.default_color = M1
	c.add_child(l)
	var e: Vector2 = bogen[0]
	var tri := Polygon2D.new()
	tri.polygon = PackedVector2Array([e + Vector2(s * 5.5, -3), e + Vector2(-s * 4.5, -4.5), e + Vector2(s * 1.5, 6)])
	tri.color = M1
	c.add_child(tri)

func _eintrag(c: Control, r: Rect2, s: String, gewaehlt: bool, f: Callable) -> void:
	var st: StyleBoxTexture
	if gewaehlt:
		st = SStil.box([
			{"inset": 0, "radius": 19, "fill": Color(1, 0.7, 0.24, 0.3)},
			{"inset": 1, "radius": 18, "fill": Color.BLACK},
			{"inset": 2, "radius": 17, "fill": Color("ffc04a")},
			{"inset": 3, "radius": 16, "fill": Color.BLACK},
			{"inset": 4, "radius": 15, "fill": [Color("5c4018"), Color("3a2812"), Color("2c1e0c")]},
		], 40, 19, "held_eintrag_an")
	else:
		st = SStil.box([
			{"inset": 0, "radius": 19, "fill": Color.BLACK},
			{"inset": 1, "radius": 18, "fill": M3},
			{"inset": 3, "radius": 16, "fill": Color.BLACK},
			{"inset": 4, "radius": 15, "fill": [Color("2c2012"), Color("120d07"), Color("090705")]},
		], 40, 19, "held_eintrag")
	var b := Button.new()
	b.position = r.position
	b.size = r.size
	b.focus_mode = Control.FOCUS_NONE
	for k in ["normal", "hover", "pressed", "focus"]:
		b.add_theme_stylebox_override(k, st)
	b.pressed.connect(f)
	c.add_child(b)
	_text(c, s, Rect2(r.position + Vector2(20, 0), r.size - Vector2(20, 0)), 15, TEXT_HELL if gewaehlt else Color("f3e3b4"), HORIZONTAL_ALIGNMENT_CENTER)
	# Raute links (Stein blau, wenn gewählt)
	var m := r.position + Vector2(24, r.size.y * 0.5)
	var raute := Polygon2D.new()
	raute.polygon = PackedVector2Array([m + Vector2(0, -7), m + Vector2(7, 0), m + Vector2(0, 7), m + Vector2(-7, 0)])
	raute.color = Color.BLACK
	c.add_child(raute)
	var ri := Polygon2D.new()
	ri.polygon = PackedVector2Array([m + Vector2(0, -5.6), m + Vector2(5.6, 0), m + Vector2(0, 5.6), m + Vector2(-5.6, 0)])
	ri.color = Color("3c8fe6") if gewaehlt else M2
	c.add_child(ri)

func _knopf_gold(c: Control, r: Rect2, s: String, f: Callable) -> Button:
	var st := SStil.box([
		{"inset": 0, "radius": 30, "fill": Color.BLACK},
		{"inset": 1, "radius": 29, "fill": Color("6e4c1a")},
		{"inset": 3, "radius": 27, "fill": Color.BLACK},
		{"inset": 4, "radius": 26, "fill": [Color("fff0b8"), Color("e2b04a"), Color("a8741e")]},
	], 60, 26, "held_gold")
	var b := Button.new()
	b.position = r.position - Vector2(4, 4)
	b.size = r.size + Vector2(8, 8)
	b.focus_mode = Control.FOCUS_NONE
	for k in ["normal", "hover", "pressed", "focus", "disabled"]:
		b.add_theme_stylebox_override(k, st)
	b.text = s
	b.add_theme_font_override("font", _font(1.5))
	b.add_theme_font_size_override("font_size", 15)
	for k in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color", "font_disabled_color"]:
		b.add_theme_color_override(k, Color("2a1804"))
	b.pressed.connect(f)
	c.add_child(b)
	return b

func _feldname(c: Control, x: float, y: float, s: String) -> void:
	_text(c, s.to_upper(), Rect2(x, y, 300, 16), 12, M1, HORIZONTAL_ALIGNMENT_LEFT, 0.84)

# ---------- Figurenbilder ----------

static func _json(pfad: String) -> Dictionary:
	if not _json_cache.has(pfad):
		var d = JSON.parse_string(FileAccess.get_file_as_string(pfad)) if FileAccess.file_exists(pfad) else {}
		_json_cache[pfad] = d if d is Dictionary else {}
	return _json_cache[pfad]

func _tint(rgb: Color, bezug: float) -> ShaderMaterial:
	if _shader == null:
		_shader = Shader.new()
		_shader.code = SHADER
	var m := ShaderMaterial.new()
	m.shader = _shader
	var b := maxf(1.0, bezug)
	m.set_shader_parameter("z", Vector3(rgb.r * 255.0 / b, rgb.g * 255.0 / b, rgb.b * 255.0 / b))
	return m

func _farbe(liste: Array, id: String) -> Color:
	for f in liste:
		if f[0] == id:
			return f[2]
	return Color.WHITE

## Ebenen der Figur (ohne Waffen) in Zeichenreihenfolge: [[Name, Färbung (Color oder null), Bezugshelligkeit]]
func _ebenen(a: Dictionary, bezug: Dictionary) -> Array:
	var g := String(a["g"])
	var e: Array = [["koerper", null, 0.0], ["haut", _farbe(HAUT, a["haut"]), float(bezug.get("haut", 100.0))]]
	if g == "mann" and a["bart"] != "ohne":
		e.append(["kopf.bart." + String(BART_BILD.get(a["bart"], a["bart"])), _farbe(HAAR, a["haar"]), float(bezug.get("bart", 100.0))])
	if a["frisur"] != "glatze":
		e.append(["kopf.haar." + String(FRISUR_BILD[g].get(a["frisur"], a["frisur"])), _farbe(HAAR, a["haar"]), float(bezug.get("haar", 100.0))])
	return e

func _lage(c: Control, tex: Texture2D, rect: Rect2, bereich: Rect2, tint: ShaderMaterial) -> void:
	var at := AtlasTexture.new()
	at.atlas = tex
	at.region = bereich
	at.filter_clip = true
	var t := TextureRect.new()
	t.texture = at
	t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	t.stretch_mode = TextureRect.STRETCH_SCALE
	t.mouse_filter = Control.MOUSE_FILTER_IGNORE
	t.position = rect.position
	t.size = rect.size
	if tint:
		t.material = tint
	c.add_child(t)

## modus „kopf“: Porträt (384²-Streifen) füllt rect; „ganz“: Editor-Streifen, unten bündig, mittig; waffe: Waffenebenen mitzeichnen
func _figur(c: Control, rect: Rect2, modus: String, r: int, a: Dictionary, _waffe_ := "") -> void:
	# Held v5 in 3D (hud/held_vorschau.gd): Körper, Frisur, Bart, Haar-/Hautfarbe; drehbar über r (0–7, 2 = vorn)
	HeldVorschau.neu(c, rect, modus, r, a)

# ---------- Aufbau ----------

func _bauen() -> void:
	_geplant = false
	for k in get_children():
		remove_child(k)
		k.queue_free()
	_fehler = null
	_knopf = null
	_hintergrund()
	var c := Control.new()
	c.position = Vector2(size.x * 0.5 - 1000.0, 0)
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(c)
	SStil.sprachwahl(self, Vector2(size.x - 100, 11))
	if not salon.is_empty():
		_bau_aussehen(c)
	elif not _helden().is_empty():
		_bau_spielen(c)
	elif _schritt == 1 or OHNE_WAFFENWAHL:
		_bau_aussehen(c)
	else:
		_bau_waffe(c)

func _hintergrund() -> void:
	# Das gemalte 2D-Bild (alte Stadtkarte) nur als Rückfall: läuft der 3D-Vorspann dahinter (Engine-Meta „vorspann_hinten“, start.gd) oder steht der Salon in der Spielwelt, bleibt dort die 3D-Welt sichtbar
	if not Engine.has_meta("vorspann_hinten") and salon.is_empty():
		var t := TextureRect.new()
		t.texture = load("res://hud/bilder/held_hintergrund.webp")
		t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		t.stretch_mode = TextureRect.STRETCH_SCALE
		t.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var ts := t.texture.get_size()
		var k := maxf(size.x / ts.x, size.y / ts.y)
		t.size = ts * k
		t.position = (size - ts * k) * 0.5
		add_child(t)
	# Überzug: radial, ellipse at 50% 30%, rgba(40,30,18,.55) → rgba(8,6,4,.92) bei 75 %
	var img := Image.create(96, 48, false, Image.FORMAT_RGBA8)
	for y in 48:
		for x in 96:
			var dx := ((x + 0.5) / 96.0 - 0.5) / 0.53
			var dy := ((y + 0.5) / 48.0 - 0.3) / 0.74
			var f := clampf(sqrt(dx * dx + dy * dy), 0.0, 1.0)
			img.set_pixel(x, y, Color(40 / 255.0, 30 / 255.0, 18 / 255.0, 0.55).lerp(Color(8 / 255.0, 6 / 255.0, 4 / 255.0, 0.92), f))
	var o := TextureRect.new()
	o.texture = ImageTexture.create_from_image(img)
	o.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	o.stretch_mode = TextureRect.STRETCH_SCALE
	o.mouse_filter = Control.MOUSE_FILTER_IGNORE
	o.size = size
	add_child(o)

func _kopf(c: Control, unter: String) -> void:
	if not salon.is_empty():
		_text(c, Tx.t(String(salon.get("name", "Nias Salon"))).to_upper(), Rect2(500, 20, 1000, 44), 34, Color("e4bd5e"), HORIZONTAL_ALIGNMENT_CENTER, 2.7)
		_text(c, Tx.t("Wähle ein neues Aussehen – bezahlt wird erst beim Bestätigen."), Rect2(500, 64, 1000, 22), 18, MATT, HORIZONTAL_ALIGNMENT_CENTER, 0.0, SStil.schrift_fett())
		return
	_text(c, Tx.t("Erschaffe deinen Helden").to_upper(), Rect2(500, 20, 1000, 44), 34, Color("e4bd5e"), HORIZONTAL_ALIGNMENT_CENTER, 2.7)
	_text(c, Tx.t(unter), Rect2(500, 64, 1000, 22), 18, MATT, HORIZONTAL_ALIGNMENT_CENTER, 0.0, SStil.schrift_fett())

func _bau_aussehen(c: Control) -> void:
	var g := String(_a["g"])
	var mann := g == "mann"
	_kopf(c, "Wähle, wie du aussiehst. Deine Waffe findest du unterwegs." if OHNE_WAFFENWAHL else "Ein Held für die ganze Reise durch die Splitterlande.")
	if not OHNE_WAFFENWAHL:
		_schritte(c, 1)
	var dy := 0.0 if OHNE_WAFFENWAHL else 40.0
	# links: Vorschau
	_tafel(c, Rect2(408, 99 + dy, 608, 505), false)
	var nah := Rect2(428, 121 + dy, 404, 404)
	var gt := GradientTexture2D.new()
	gt.fill = GradientTexture2D.FILL_RADIAL
	gt.fill_from = Vector2(0.5, 0.42)
	gt.fill_to = Vector2(1.05, 0.42)
	var gr := Gradient.new()
	gr.colors = PackedColorArray([Color("4a3c2c"), Color("18120c"), Color("18120c")])
	gr.offsets = PackedFloat32Array([0.0, 0.72, 1.0])
	gt.gradient = gr
	gt.width = 128
	gt.height = 128
	var bg := TextureRect.new()
	bg.texture = gt
	bg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	bg.stretch_mode = TextureRect.STRETCH_SCALE
	bg.position = nah.position
	bg.size = nah.size
	bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.add_child(bg)
	_figur(c, nah, "kopf", _richtung, _a)
	SStil.panel(c, Rect2(nah.position - Vector2(3, 3), nah.size + Vector2(6, 6)), SStil.box([
		{"inset": 0, "radius": 16, "ring": 1.0, "fill": Color.BLACK},
		{"inset": 1, "radius": 15, "ring": 3.0, "fill": M3},
		{"inset": 4, "radius": 12, "ring": 1.0, "fill": Color.BLACK},
	], 48, 17, "held_nahrahmen"))
	_text(c, Tx.t("Ziehen zum Drehen").to_upper(), Rect2(nah.position.x, nah.end.y - 26, nah.size.x, 18), 12, Color("d8c89a"), HORIZONTAL_ALIGNMENT_CENTER, 0.0)
	_figur(c, Rect2(843, 335 + dy, 150, 190), "ganz", _richtung, _a)
	# Ziehen in der Nahansicht dreht den Kopf
	var griff := Control.new()
	griff.position = nah.position
	griff.size = nah.size
	griff.gui_input.connect(func(e: InputEvent):
		if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT:
			_drag_x = e.position.x if e.pressed else -1.0
		elif (e is InputEventMouseMotion) and _drag_x >= 0.0 and absf(e.position.x - _drag_x) >= 36.0:
			_drehen(-1 if e.position.x > _drag_x else 1)
			_drag_x = e.position.x)
	griff.mouse_default_cursor_shape = Control.CURSOR_DRAG
	c.add_child(griff)
	_drehpfeil(c, Vector2(617, 557 + dy), true)
	_drehpfeil(c, Vector2(806, 557 + dy), false)
	SStil.panel(c, Rect2(650, 541 + dy, 124, 32), SStil.box([
		{"inset": 0, "radius": 8, "fill": Color.BLACK},
		{"inset": 1, "radius": 7, "fill": M2},
		{"inset": 3, "radius": 6, "fill": Color.BLACK},
		{"inset": 4, "radius": 5, "fill": [Color("24272b"), Color("0d0e10")]},
	], 40, 14, "held_plakette"))
	_text(c, Tx.t(RICHTUNGEN[_richtung]), Rect2(650, 541 + dy, 124, 32), 12, Color("f3e3b4"))
	# rechts: Auswahl
	var hoch := (550.0 if mann else 470.0) + 103.0 + (60.0 if not salon.is_empty() else 0.0)
	_tafel(c, Rect2(1037, 97 + dy, 556, hoch), true)
	var f := 122.0 + dy
	_feldname(c, 1060, f, Tx.t("Geschlecht"))
	for i in 2:
		var o: Array = [["mann", "Männlich"], ["frau", "Weiblich"]][i]
		_eintrag(c, Rect2(1059 + i * 260, f + 23, 252, 38), Tx.t(o[1]), g == o[0], func():
			_a["g"] = o[0]
			_a["frisur"] = FRISUREN[o[0]][1][0]
			if o[0] == "frau":
				_a["bart"] = "ohne"
			_neu())
	f += 74.0
	_feldname(c, 1060, f, Tx.t("Frisur"))
	_pfeilzeile(c, f + 44, "frisur", FRISUREN[g])
	f += 80.0
	if mann:
		_feldname(c, 1060, f, Tx.t("Bart"))
		_pfeilzeile(c, f + 44, "bart", BAERTE)
		f += 80.0
	_feldname(c, 1060, f, Tx.t("Haarfarbe (Haar, Bart, Brauen)"))
	_farben(c, f + 44, "haar", HAAR)
	f += 103.0
	_feldname(c, 1060, f, Tx.t("Hautfarbe"))
	_farben(c, f + 44, "haut", HAUT)
	f += 103.0
	_feldname(c, 1060, f, Tx.t("Oberteil"))
	_farben(c, f + 44, "oberteil", OBERTEIL)
	f += 113.0
	if not salon.is_empty():
		_bau_salon_unten(c, f)
		return
	_knopf = _knopf_gold(c, Rect2(1059, f, 512, 52), Tx.t("Abenteuer beginnen").to_upper() if OHNE_WAFFENWAHL else Tx.t("Weiter zur Startwaffe").to_upper(), func():
		if OHNE_WAFFENWAHL:
			_erstellen()
		else:
			_schritt = 2
			_neu())
	_fehler = _text(c, "", Rect2(1059, f + 56, 512, 22), 15, Color("ffb08a"), HORIZONTAL_ALIGNMENT_CENTER, 0.0, SStil.schrift())
	var ab := LinkButton.new()
	ab.text = Tx.t("Abmelden")
	ab.add_theme_font_override("font", SStil.schrift())
	ab.add_theme_font_size_override("font_size", 16)
	ab.add_theme_color_override("font_color", Color(0.72, 0.67, 0.56))
	ab.pressed.connect(func(): Konto.abmelden())
	ab.position = Vector2(1315 - 30, f + 84)
	c.add_child(ab)

## Salon: Preis und Splitter, „Wie vorher“, „Für ◈ n ändern“, Meldung, Zurück
func _bau_salon_unten(c: Control, f: float) -> void:
	var preis := int(salon.get("preis", 0))
	var hat := int(Netz.anzahl_im_rucksack("splitter"))
	var alt: Dictionary = salon.get("alt", {})
	var anders := false
	for k in ["g", "frisur", "bart", "haar", "haut", "oberteil"]:
		if String(_a.get(k, "leinen" if k == "oberteil" else "")) != String(alt.get(k, "leinen" if k == "oberteil" else "")):
			anders = true
	var genug := hat >= preis
	_text(c, "%s: ◈ %d · %s: ◈ %d" % [Tx.t("Preis"), preis, Tx.t("Deine Splitter"), hat], Rect2(1059, f - 8.0, 512, 26), 17, Color("d9c9a2") if genug else Color("ee8888"), HORIZONTAL_ALIGNMENT_CENTER, 0.0, SStil.schrift_fett())
	var vorher := _knopf_gold(c, Rect2(1059, f + 24.0, 246, 46), Tx.t("Wie vorher").to_upper(), func():
		_a = alt.duplicate()
		_neu())
	vorher.disabled = not anders
	_knopf = _knopf_gold(c, Rect2(1325, f + 24.0, 246, 46), Tx.t("Für ◈ %d ändern") % preis, func():
		if _knopf:
			_knopf.disabled = true
		Netz.salon_bitten(_senden()))
	_knopf.disabled = not (anders and genug)
	var m := Tx.t("Wähle ein neues Aussehen – bezahlt wird erst beim Bestätigen.")
	if anders and not genug:
		m = Tx.t("Dir fehlen %d Splitter.") % (preis - hat)
	elif anders:
		m = Tx.t("Werte, Klasse, Fortschritt und Startwaffe bleiben, wie sie sind.")
	_salon_meldung = _text(c, m, Rect2(1059, f + 92.0, 512, 24), 15, Color("d9c9a2"), HORIZONTAL_ALIGNMENT_CENTER, 0.0, SStil.schrift())
	_text(c, Tx.t("Die angelegte Rüstung passt sich an."), Rect2(1059, f + 112.0, 512, 22), 13, MATT, HORIZONTAL_ALIGNMENT_CENTER, 0.0, SStil.schrift())
	var zu := LinkButton.new()
	zu.text = Tx.t("Zurück")
	zu.add_theme_font_override("font", SStil.schrift())
	zu.add_theme_font_size_override("font_size", 16)
	zu.add_theme_color_override("font_color", Color(0.72, 0.67, 0.56))
	zu.pressed.connect(func(): _salon_zu())
	zu.position = Vector2(1062, f + 114.0)
	c.add_child(zu)

## Wird vom Salon-Fenster überschrieben (schließt das Fenster)
func _salon_zu() -> void:
	pass

func _pfeilzeile(c: Control, y: float, feld: String, liste: Array) -> void:
	var idx := 0
	for i in liste.size():
		if liste[i][0] == _a[feld]:
			idx = i
	_pfeil(c, Vector2(1080, y), true, func(): _a[feld] = liste[(idx + liste.size() - 1) % liste.size()][0]; _neu())
	_pfeil(c, Vector2(1550, y), false, func(): _a[feld] = liste[(idx + 1) % liste.size()][0]; _neu())
	_text(c, Tx.t(liste[idx][1]), Rect2(1110, y - 16, 410, 32), 15, TEXT_HELL)

func _farben(c: Control, y: float, feld: String, liste: Array) -> void:
	var name := ""
	for i in liste.size():
		var fz: Array = liste[i]
		var an: bool = (_a.get(feld, "leinen" if feld == "oberteil" else "") == fz[0])
		var m := Vector2(1079 + i * 48, y)
		_kreis(c, m, 38, an, func(): _a[feld] = fz[0]; _neu())
		var d := 23
		SStil.panel(c, Rect2(m - Vector2(d, d) * 0.5, Vector2(d, d)), SStil.box([
			{"inset": 0, "radius": d * 0.5, "fill": Color.BLACK},
			{"inset": 1, "radius": d * 0.5 - 1, "fill": fz[2]},
		], d, d / 2, "held_farbe_%s" % fz[2].to_html()))
		if an:
			name = Tx.t(fz[1])
	_text(c, name, Rect2(1060, y + 22, 300, 22), 13, MATT, HORIZONTAL_ALIGNMENT_LEFT, 0.0)

func _drehen(d: int) -> void:
	_richtung = (_richtung + d + 8) % 8
	_neu()

## Aussehen fürs Netz: „oberteil“ nur, wenn nicht der Standard (leinen) – bis der Server das Feld kennt (Migration 064)
func _senden() -> Dictionary:
	var a := _a.duplicate()
	if String(a.get("oberteil", "leinen")) == "leinen":
		a.erase("oberteil")
	return a

func _erstellen() -> void:
	if _knopf:
		_knopf.disabled = true
	if _fehler:
		_fehler.text = ""
	Netz.held_erstellen({"aussehen": _senden(), "waffe": _waffe})

func _schritte(c: Control, n: int) -> void:
	var xs := [[780, "1 · Aussehen"], [930 + 20, "2 · Startwaffe"]]
	for i in 2:
		var an := (n == i + 1)
		var s: String = Tx.t(xs[i][1]).to_upper()
		var w := 20.0 + _font(0.8).get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, 13).x
		var x := (1000.0 - w - 5.0) if i == 0 else 1005.0
		SStil.panel(c, Rect2(x, 96, w, 28), SStil.box([
			{"inset": 0, "radius": 14, "fill": M2 if an else Color("5a4528")},
			{"inset": 1, "radius": 13, "fill": Color(0.04, 0.03, 0.02, 0.85)},
		], 32, 15, "held_schritt%s" % an))
		_text(c, s, Rect2(x, 96, w, 28), 13, TEXT_HELL if an else MATT, HORIZONTAL_ALIGNMENT_CENTER, 0.8)

func _bau_waffe(c: Control) -> void:
	_kopf(c, "Ein Held für die ganze Reise durch die Splitterlande.")
	_schritte(c, 2)
	for i in WAFFEN.size():
		var w: Array = WAFFEN[i]
		var an: bool = (_waffe == w[0])
		var x := 428.0 + i * 387.0
		var r := Rect2(x, 150, 369, 376)
		_tafel(c, r, false)
		if an:
			SStil.panel(c, Rect2(r.position - Vector2(5, 5), r.size + Vector2(10, 10)), SStil.box([
				{"inset": 0, "radius": 12, "ring": 3.0, "fill": Color("ffc04a")},
				{"inset": 3, "radius": 9, "ring": 6.0, "fill": Color(1, 0.7, 0.24, 0.2)},
			], 48, 17, "held_waffe_an"))
		_figur(c, Rect2(x + 99.5, 175, 170, 210), "ganz", 1, _a, w[0])
		_text(c, Tx.t(w[2]).to_upper(), Rect2(x, 392, 369, 18), 12, MATT, HORIZONTAL_ALIGNMENT_CENTER, 1.0)
		_text(c, Tx.t(w[1]), Rect2(x, 412, 369, 26), 17, M1)
		var p := _text(c, Tx.t(w[3]), Rect2(x + 25, 442, 319, 70), 14, MATT, HORIZONTAL_ALIGNMENT_CENTER, 0.0, SStil.schrift())
		p.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		p.custom_minimum_size.x = 319
		p.size = Vector2(319, 70)
		p.vertical_alignment = VERTICAL_ALIGNMENT_TOP
		var b := Button.new()
		b.flat = true
		b.position = r.position
		b.size = r.size
		b.focus_mode = Control.FOCUS_NONE
		b.pressed.connect(func(): _waffe = w[0]; _neu())
		c.add_child(b)
	_knopf = _knopf_gold(c, Rect2(790, 560, 420, 52), Tx.t("Abenteuer beginnen").to_upper(), _erstellen)
	_fehler = _text(c, "", Rect2(700, 620, 600, 24), 15, Color("ffb08a"), HORIZONTAL_ALIGNMENT_CENTER, 0.0, SStil.schrift())
	var zu := LinkButton.new()
	zu.text = Tx.t("Zurück zum Aussehen")
	zu.add_theme_font_override("font", SStil.schrift())
	zu.add_theme_font_size_override("font_size", 16)
	zu.add_theme_color_override("font_color", MATT)
	zu.pressed.connect(func(): _schritt = 1; _neu())
	zu.position = Vector2(1000 - 70, 656)
	c.add_child(zu)

func _bau_spielen(c: Control) -> void:
	SStil.panel(c, Rect2(655, 340, 690, 330), SStil.tafel())
	var h: Dictionary = _helden()[0]
	SStil.text(c, Tx.t("Willkommen zurück"), Vector2(736, 395), SStil.titel(), 26, SStil.GOLD, 528, HORIZONTAL_ALIGNMENT_CENTER)
	SStil.text(c, "%s · %s %d" % [h.get("name", ""), Tx.t("Stufe"), int(h.get("level", 1))], Vector2(736, 450), SStil.titel(), 20, SStil.PERGAMENT, 528, HORIZONTAL_ALIGNMENT_CENTER)
	var b := SStil.knopf(c, Rect2(808, 520, 384, 66), Tx.t("Spielen"), 26)
	b.pressed.connect(func():
		Netz.held_waehlen(h.get("id"))
		Netz.beitreten())
	var ab := SStil.knopf(c, Rect2(900, 604, 200, 44), Tx.t("Abmelden"), 15, false)
	ab.pressed.connect(func(): Konto.abmelden())
	var em := TextureRect.new()
	em.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	em.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT
	em.texture = load("res://hud/bilder/start_emblem.webp")
	em.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.add_child(em)
	em.size = Vector2(92, 96)
	em.position = Vector2(954, 302)
