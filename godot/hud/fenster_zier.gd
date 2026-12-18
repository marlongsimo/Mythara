class_name FZier
extends RefCounted
## Gemeinsame Zeichenhilfen der Godot-Fenster dialog, gruppe, skillbuch, sammelbuch, aktionsmenue, tipp (Rolle Godot-HUD, Fenster).
## Nachbau der CSS-Formen des Live-Spiels: Achteck-Rahmen (clip-path mit --f), Verläufe, Rundknopf, Zeichen ohne Sonderschrift.
static var _cache := {}
const GOLD := Color("c99a3c")
const GOLD_HELL := Color("ffd36a")
const TEXT := Color("f3e3b5")

# ── Rechteck mit abgeschrägten Ecken (CSS: polygon(f 0, 100%-f 0, 100% f, …)) ──
static func _sd_fase(p: Vector2, w: float, h: float, f: float) -> float:
	var q := (p - Vector2(w, h) * 0.5).abs() - Vector2(w, h) * 0.5
	var d_rechteck := maxf(q.x, q.y) if (q.x <= 0.0 and q.y <= 0.0) else Vector2(maxf(q.x, 0.0), maxf(q.y, 0.0)).length()
	var ax := minf(p.x, w - p.x)
	var ay := minf(p.y, h - p.y)
	var d_ecke := (f - (ax + ay)) * 0.70710678
	return maxf(d_rechteck, d_ecke)

## Bild eines Rahmens mit Fase: außen `rand` (Dicke `dicke`), innen `fuell(u, v) -> Color` (u, v = 0..1 der Innenfläche). schluessel = Cache.
static func fase_tex(w: int, h: int, f: float, rand: Color, fuell: Callable, dicke := 1.5, schluessel := "") -> ImageTexture:
	if schluessel != "" and _cache.has(schluessel):
		return _cache[schluessel]
	var img := Image.create(w, h, false, Image.FORMAT_RGBA8)
	var iw := w - 2.0 * dicke
	var ih := h - 2.0 * dicke
	for y in h:
		for x in w:
			var p := Vector2(x + 0.5, y + 0.5)
			var ao := clampf(0.5 - _sd_fase(p, w, h, f), 0.0, 1.0)
			if ao <= 0.0:
				continue
			var pi := p - Vector2(dicke, dicke)
			var ai := clampf(0.5 - _sd_fase(pi, iw, ih, f), 0.0, 1.0)
			# Ring nur dort, wo außen ja und innen nein; die Füllung liegt darüber („over“)
			var c := Color(rand.r, rand.g, rand.b, rand.a * ao * (1.0 - ai))
			if ai > 0.0:
				var fc: Color = fuell.call(clampf(pi.x / iw, 0.0, 1.0), clampf(pi.y / ih, 0.0, 1.0))
				var af := fc.a * ai
				var ar := c.a * (1.0 - af)
				var at := af + ar
				if at > 0.0:
					c = Color((fc.r * af + c.r * ar) / at, (fc.g * af + c.g * ar) / at, (fc.b * af + c.b * ar) / at, at)
			img.set_pixel(x, y, c)
	var t := ImageTexture.create_from_image(img)
	if schluessel != "":
		_cache[schluessel] = t
	return t

## Abstand zu einem Rechteck mit Rundung r (negativ innen)
static func _sd_rund(p: Vector2, w: float, h: float, r: float) -> float:
	var q := (p - Vector2(w, h) * 0.5).abs() - (Vector2(w, h) * 0.5 - Vector2(r, r))
	return Vector2(maxf(q.x, 0.0), maxf(q.y, 0.0)).length() + minf(maxf(q.x, q.y), 0.0) - r

## Bild eines Rahmens mit Rundung r: außen `rand` (Dicke `dicke`), innen `fuell(u, v) -> Color`
static func rund_tex(w: int, h: int, r: float, rand: Color, fuell: Callable, dicke := 1.5, schluessel := "") -> ImageTexture:
	if schluessel != "" and _cache.has(schluessel):
		return _cache[schluessel]
	var img := Image.create(w, h, false, Image.FORMAT_RGBA8)
	var iw := w - 2.0 * dicke
	var ih := h - 2.0 * dicke
	for y in h:
		for x in w:
			var p := Vector2(x + 0.5, y + 0.5)
			var ao := clampf(0.5 - _sd_rund(p, w, h, r), 0.0, 1.0)
			if ao <= 0.0:
				continue
			var pi := p - Vector2(dicke, dicke)
			var ai := clampf(0.5 - _sd_rund(pi, iw, ih, maxf(r - dicke, 0.0)), 0.0, 1.0)
			# Ring nur dort, wo außen ja und innen nein; die Füllung liegt darüber („over“)
			var c := Color(rand.r, rand.g, rand.b, rand.a * ao * (1.0 - ai))
			if ai > 0.0:
				var fc: Color = fuell.call(clampf(pi.x / iw, 0.0, 1.0), clampf(pi.y / ih, 0.0, 1.0))
				var af := fc.a * ai
				var ar := c.a * (1.0 - af)
				var at := af + ar
				if at > 0.0:
					c = Color((fc.r * af + c.r * ar) / at, (fc.g * af + c.g * ar) / at, (fc.b * af + c.b * ar) / at, at)
			img.set_pixel(x, y, c)
	var t := ImageTexture.create_from_image(img)
	if schluessel != "":
		_cache[schluessel] = t
	return t

## Löst ein Fenster aus dem Leder-Rahmen des HUD (Titel, Schließknopf, Zierlinie, Sterne ausblenden; behalte_grund lässt das Leder stehen),
## setzt Platz und Größe des LederFensters und legt `w` deckungsgleich darüber. Gibt das LederFenster zurück (null ohne HUD).
static func lf_leeren(w: Control, pos: Vector2, groesse: Vector2, behalte_grund := false) -> Control:
	var inh := w.get_parent() as Control
	var lf := inh.get_parent() as Control if inh else null
	if lf == null:
		w.size = groesse
		return null
	for i in lf.get_child_count():
		var k := lf.get_child(i)
		if k != inh and k is CanvasItem and not (i == 0 and behalte_grund):
			(k as CanvasItem).visible = false
	lf.position = pos
	lf.size = groesse
	var grund := lf.get_child(0)
	if behalte_grund and grund is ColorRect:
		(grund as ColorRect).size = groesse
		var m := (grund as ColorRect).material as ShaderMaterial
		if m:
			m.set_shader_parameter("groesse", groesse)
	w.position = -inh.position
	w.size = groesse
	return lf

## Dunkelt den Bildschirm hinter dem Fenster ab (wie #ez-konto / #ez-sammelbuch); Klick darauf ruft bei_klick. Verschwindet mit dem Fenster.
static func abdunkeln(w: Control, farbe: Color, bei_klick: Callable) -> ColorRect:
	var inh := w.get_parent() as Control
	var lf := inh.get_parent() as Control if inh else null
	if lf == null or lf.get_parent() == null:
		return null
	var hud := lf.get_parent() as Control
	var r := ColorRect.new()
	r.color = farbe
	r.position = Vector2.ZERO
	r.size = hud.size
	r.mouse_filter = Control.MOUSE_FILTER_STOP
	hud.add_child(r)
	hud.move_child(r, lf.get_index())
	klickbar(r, bei_klick)
	w.tree_exited.connect(func(): if is_instance_valid(r): r.queue_free())
	return r

## Mitte des HUD-Bereichs für ein Fenster der Größe g
static func hud_mitte(w: Control, g: Vector2) -> Vector2:
	var inh := w.get_parent() as Control
	var lf := inh.get_parent() as Control if inh else null
	var hs := Vector2(2000, 923)
	if lf and lf.get_parent():
		hs = (lf.get_parent() as Control).size
	return ((hs - g) * 0.5).floor()

## Graustufen-Bild (nicht Gefundenes im Sammelbuch): grau, Helligkeit .55, Deckkraft .55
static func grau_material() -> ShaderMaterial:
	var k := "grau"
	if _cache.has(k):
		return _cache[k]
	var sh := Shader.new()
	sh.code = "shader_type canvas_item;\nvoid fragment() { vec4 c = texture(TEXTURE, UV); float g = dot(c.rgb, vec3(0.299, 0.587, 0.114)); COLOR = vec4(vec3(g * 0.55), c.a * 0.55); }"
	var m := ShaderMaterial.new()
	m.shader = sh
	_cache[k] = m
	return m

## Nur entsättigt (Symbole im Aktionsmenü: die Apple-Symbole des Originals erscheinen grau), Helligkeit und Deckkraft bleiben
static func entsaettigt_material() -> ShaderMaterial:
	var k := "entsaettigt"
	if _cache.has(k):
		return _cache[k]
	var sh := Shader.new()
	sh.code = "shader_type canvas_item;\nvoid fragment() { vec4 c = texture(TEXTURE, UV); float g = dot(c.rgb, vec3(0.299, 0.587, 0.114)); COLOR = vec4(vec3(g), c.a); }"
	var m := ShaderMaterial.new()
	m.shader = sh
	_cache[k] = m
	return m

## schmale Bildlaufleiste im Goldbraun des Spiels
static func scroll_stil(sc: ScrollContainer) -> void:
	var g := StyleBoxFlat.new()
	g.bg_color = Color("8a6a3a")
	g.set_corner_radius_all(3)
	var leer := StyleBoxEmpty.new()
	var vb := sc.get_v_scroll_bar()
	vb.custom_minimum_size.x = 6
	vb.add_theme_stylebox_override("grabber", g)
	vb.add_theme_stylebox_override("grabber_highlight", g)
	vb.add_theme_stylebox_override("grabber_pressed", g)
	vb.add_theme_stylebox_override("scroll", leer)
	vb.add_theme_stylebox_override("scroll_focus", leer)

static func bild(parent: Node, tex: Texture2D, pos: Vector2) -> TextureRect:
	var r := TextureRect.new()
	r.texture = tex
	r.position = pos
	r.size = tex.get_size()
	r.stretch_mode = TextureRect.STRETCH_SCALE
	r.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(r)
	return r

static func gradient(farben: Array) -> Callable:
	return func(_u: float, v: float) -> Color:
		var t := clampf(v, 0.0, 1.0) * (farben.size() - 1)
		var i := mini(int(t), farben.size() - 2)
		return (farben[i] as Color).lerp(farben[i + 1], t - i)

static func gradient_waagerecht(a: Color, b: Color) -> Callable:
	return func(u: float, _v: float) -> Color: return a.lerp(b, u)

# ── Schriften ──
## Kopie der Schrift mit Subpixel-Positionierung (wie der Browser): ohne sie rundet Godot jeden Zeichenabstand auf ganze Bildpunkte und bricht Zeilen früher um.
static func fein(pfad: String) -> Font:
	var k := "fein:" + pfad
	if _cache.has(k):
		return _cache[k]
	var ff := (load(pfad) as FontFile).duplicate() as FontFile
	ff.subpixel_positioning = TextServer.SUBPIXEL_POSITIONING_ONE_QUARTER
	_cache[k] = ff
	return ff

static func inter() -> Font: return fein("res://hud/schrift/inter-latin-400-normal.woff2")
static func inter_fett() -> Font: return fein("res://hud/schrift/inter-latin-600-normal.woff2")
static func cinzel() -> Font: return fein("res://hud/schrift/cinzel-latin-600-normal.woff2")
static func cormorant() -> Font: return fein("res://hud/schrift/cormorant-garamond-latin-400-normal.woff2")
static func cormorant_fett() -> Font: return fein("res://hud/schrift/cormorant-garamond-latin-600-normal.woff2")
static func cormorant_kursiv() -> Font: return fein("res://hud/schrift/cormorant-garamond-latin-400-italic.woff2")

## Buchstabenabstand in em (CSS letter-spacing)
static func mit_abstand(basis: Font, px: int, em: float) -> Font:
	var v := FontVariation.new()
	v.base_font = basis
	v.spacing_glyph = int(round(px * em))
	return v

static func zeilenhoehe(f: Font, px: int) -> float:
	return f.get_height(px)

## Beschriftung (einzeilig oder umbrechend)
static func text(parent: Node, s: String, pos: Vector2, f: Font, px: int, farbe: Color, breite := -1.0, ausr := HORIZONTAL_ALIGNMENT_LEFT, zeilen_h := 0.0) -> Label:
	var l := Label.new()
	l.text = s
	l.position = pos
	l.add_theme_font_override("font", f)
	l.add_theme_font_size_override("font_size", px)
	l.add_theme_color_override("font_color", farbe)
	l.horizontal_alignment = ausr
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	if zeilen_h > 0.0:
		l.add_theme_constant_override("line_spacing", int(round(zeilen_h - f.get_height(px))))
	if breite > 0.0:
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		l.custom_minimum_size.x = breite
		l.size.x = breite
	parent.add_child(l)
	if breite > 0.0:
		l.size.x = breite
	return l

## Wie text(), aber mit gebrochener Schriftgröße (Godot kennt nur ganze): ganze Größe plus Skalierung des Labels. zeilen_h = gewünschte Zeilenhöhe in Bildpunkten.
static func text_f(parent: Node, s: String, pos: Vector2, f: Font, px: float, farbe: Color, breite := -1.0, ausr := HORIZONTAL_ALIGNMENT_LEFT, zeilen_h := 0.0) -> Label:
	var basis := int(round(px))
	var k := px / float(basis)
	var l := text(parent, s, pos, f, basis, farbe, breite / k if breite > 0.0 else -1.0, ausr, zeilen_h / k if zeilen_h > 0.0 else 0.0)
	l.scale = Vector2(k, k)
	return l

## Zeilen eines Textes bei gegebener Breite, Größe px (auch gebrochen)
static func zeilen_f(s: String, f: Font, px: float, breite: float) -> int:
	var basis := int(round(px))
	return zeilen(s, f, basis, breite / (px / float(basis)))

## Zeilen eines Textes bei gegebener Breite (wie der Umbruch eines Labels mit AUTOWRAP_WORD_SMART)
static func zeilen(s: String, f: Font, px: int, breite: float) -> int:
	if s == "":
		return 0
	var flags := TextServer.BREAK_MANDATORY | TextServer.BREAK_WORD_BOUND | TextServer.BREAK_ADAPTIVE
	var sz := f.get_multiline_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, breite, px, -1, flags)
	return maxi(1, int(round(sz.y / f.get_height(px))))

# ── Zeichen ohne Schrift (Cinzel/Inter haben ✕ ▸ nicht) ──
static func kreuz(c: CanvasItem, mitte: Vector2, halb: float, farbe: Color, dicke := 1.6) -> void:
	c.draw_line(mitte + Vector2(-halb, -halb), mitte + Vector2(halb, halb), farbe, dicke, true)
	c.draw_line(mitte + Vector2(-halb, halb), mitte + Vector2(halb, -halb), farbe, dicke, true)

static func dreieck_rechts(c: CanvasItem, x: float, mitte_y: float, hoehe: float, farbe: Color) -> void:
	c.draw_colored_polygon(PackedVector2Array([Vector2(x, mitte_y - hoehe * 0.5), Vector2(x + hoehe * 0.8, mitte_y), Vector2(x, mitte_y + hoehe * 0.5)]), farbe)

## Runder Schließknopf (.zu): Goldring, dunkle Füllung, Kreuz. Gibt den Knopf zurück (Signal `pressed`).
static func rund_zu(parent: Node, pos: Vector2, d: float, ring: Color, grund: Color, kreuzfarbe: Color) -> Button:
	var b := Button.new()
	b.position = pos
	b.size = Vector2(d, d)
	b.focus_mode = Control.FOCUS_NONE
	b.flat = true
	var leer := StyleBoxEmpty.new()
	for k in ["normal", "hover", "pressed", "focus"]:
		b.add_theme_stylebox_override(k, leer)
	b.draw.connect(func():
		b.draw_circle(Vector2(d, d) * 0.5, d * 0.5 - 0.75, grund)
		b.draw_arc(Vector2(d, d) * 0.5, d * 0.5 - 0.75, 0.0, TAU, 56, ring, 1.5, true)
		kreuz(b, Vector2(d, d) * 0.5, 3.0, kreuzfarbe, 1.1))
	parent.add_child(b)
	return b

## Bild laden: Texture2D, res://-Pfad oder Name unter hud/bilder
static func tex_aus(v) -> Texture2D:
	if v is Texture2D:
		return v
	if v is String and v != "":
		var p: String = v if String(v).begins_with("res://") else "res://hud/bilder/" + String(v)
		if ResourceLoader.exists(p):
			return load(p)
	return null

## Tipp gilt als erledigt (kein Lauf-Tipp in die Welt). Muss VOR einer Tat stehen, die die getippte Fläche abbaut: Godot gibt ein Ereignis,
## dessen Control während gui_input verschwindet, sonst an _unhandled_input weiter (main.gd: Held lief zur Stelle hinter dem Fenster, Build 114).
static func verbraucht() -> void:
	var b := Engine.get_main_loop() as SceneTree
	if b != null and b.root != null:
		b.root.set_input_as_handled()

## Antippen/Klick einer Fläche (linke Maustaste, Loslassen)
static func klickbar(c: Control, tat: Callable) -> void:
	c.mouse_filter = Control.MOUSE_FILTER_STOP
	c.gui_input.connect(func(e: InputEvent):
		if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			verbraucht()   # VOR der Tat: baut die Tat die Fläche ab (Antworten neu, Fenster zu), gäbe Godot den Tipp sonst an die Welt weiter – der Held lief los (Build 114)
			tat.call())
