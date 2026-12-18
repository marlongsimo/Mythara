class_name GhHilfe
## Gemeinsame Bausteine der Fenster quests, karte, teleport, spieler (Rolle Godot-HUD): Schrift mit Buchstabenabstand, Achteck-Felder
## (clip-path-Ecken der Live-Oberfläche), Fensterkopf wie im Live-Spiel (Titel, Zähler, Zierlinie, eckiger Schließknopf), Abdunklung.
## Alle Maße in Entwurfseinheiten (2000×923), Fensterkoordinaten = Live-Bild minus Fensterecke.
static var _fv := {}
static var _fein := false

## Browser-getreue Schriftdarstellung: Buchstabenabstände ohne Ganzzahl-Rundung (Hinting aus, Unterpixel-Positionierung an).
## Verändert die geladenen Schriftdateien (gemeinsam genutzt) nur in Darstellungseinstellungen.
static func schriften_fein() -> void:
	if _fein:
		return
	_fein = true
	for f in [SStil.titel(), SStil.schrift(), SStil.schrift_fett(), SStil.klein(), Stil.schrift_text(), Stil.schrift_fett()]:
		if f is FontFile:
			f.hinting = TextServer.HINTING_NONE
			f.subpixel_positioning = TextServer.SUBPIXEL_POSITIONING_ONE_HALF

## Schrift mit Buchstabenabstand (CSS letter-spacing in em → Pixel)
static func fv(basis: Font, groesse: float, em := 0.0) -> Font:
	if em == 0.0:
		return basis
	var k := "%s_%s_%s" % [basis.resource_path, groesse, em]
	if _fv.has(k):
		return _fv[k]
	var v := FontVariation.new()
	v.base_font = basis
	v.spacing_glyph = em * groesse
	_fv[k] = v
	return v

## Text mit Bruchteil-Größe (CSS 13,75 px): ganzzahlige Schriftgröße plus Skalierung des Labels. pos = linke obere Ecke des Textfelds (wie im DOM-Kasten)
static func label(parent: Node, s: String, pos: Vector2, font: Font, groesse: float, farbe: Color, ausr := HORIZONTAL_ALIGNMENT_LEFT, breite := -1.0) -> Label:
	schriften_fein()
	var l := Label.new()
	var gi := roundi(groesse)
	var k := groesse / float(gi)
	l.text = s
	l.position = pos
	l.add_theme_font_override("font", font)
	l.add_theme_font_size_override("font_size", gi)
	l.add_theme_color_override("font_color", farbe)
	l.add_theme_constant_override("line_spacing", 0)
	l.horizontal_alignment = ausr
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	if absf(k - 1.0) > 0.004 and s.length() > 1:
		# Bruchteil-Größe: ganzzahlige Schrift, Breite über den Buchstabenabstand angleichen (Skalieren des Labels verzerrt die Darstellung)
		var w0 := font.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, gi).x
		var v := FontVariation.new()
		v.base_font = font
		v.spacing_glyph = w0 * (k - 1.0) / float(s.length() - 1)
		l.add_theme_font_override("font", v)
	if breite > 0.0:
		l.custom_minimum_size.x = breite
		l.size.x = breite
	parent.add_child(l)
	return l

static func breite_text(font: Font, s: String, groesse: float) -> float:
	return font.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, roundi(groesse)).x

## Breite eines Texts in Entwurfseinheiten (Schrift mit Buchstabenabstand em)
static func breite(font: Font, s: String, groesse: float, em := 0.0) -> float:
	var gi := roundi(groesse)
	var f := fv(font, gi, em)
	return f.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, gi).x * groesse / float(gi)

## Rand/Füllung als Achteck (CSS clip-path mit Ecke f), Füllung optional mit waagerechtem Verlauf
class Okt extends Control:
	var rand := Color("6d5632")
	var fuell := Color("17120c")
	var fuell2 := Color(0, 0, 0, 0)   ## alpha > 0 → Verlauf von links (fuell) nach rechts (fuell2)
	var ecke := 6.0
	var rand_breite := 1.5
	func _init() -> void:
		mouse_filter = Control.MOUSE_FILTER_IGNORE
	static func achteck(r: Rect2, f: float) -> PackedVector2Array:
		var x0 := r.position.x
		var y0 := r.position.y
		var x1 := r.end.x
		var y1 := r.end.y
		return PackedVector2Array([Vector2(x0 + f, y0), Vector2(x1 - f, y0), Vector2(x1, y0 + f), Vector2(x1, y1 - f), Vector2(x1 - f, y1), Vector2(x0 + f, y1), Vector2(x0, y1 - f), Vector2(x0, y0 + f)])
	func _draw() -> void:
		draw_colored_polygon(achteck(Rect2(Vector2.ZERO, size), ecke), rand)
		var inn := Rect2(Vector2.ONE * rand_breite, size - Vector2.ONE * rand_breite * 2.0)
		var p := achteck(inn, ecke)
		if fuell2.a > 0.0:
			var cs := PackedColorArray()
			for v in p:
				cs.append(fuell.lerp(fuell2, clampf((v.x - inn.position.x) / maxf(inn.size.x, 1.0), 0.0, 1.0)))
			draw_polygon(p, cs)
		else:
			draw_colored_polygon(p, fuell)

## Raute (rotiertes Quadrat) mit Rand
class Raute extends Control:
	var rand := Color("6d5632")
	var fuell := Color("4a3c26")
	var seite := 8.0       ## Kantenlänge innen+Rand (CSS width), Rand 1 px
	var glanz := Color(0, 0, 0, 0)
	func _init() -> void:
		mouse_filter = Control.MOUSE_FILTER_IGNORE
	func _draw() -> void:
		var c := size * 0.5
		var h := seite * 0.7071068
		if glanz.a > 0.0:
			draw_colored_polygon(PackedVector2Array([c + Vector2(0, -h - 3), c + Vector2(h + 3, 0), c + Vector2(0, h + 3), c + Vector2(-h - 3, 0)]), glanz)
		draw_colored_polygon(PackedVector2Array([c + Vector2(0, -h), c + Vector2(h, 0), c + Vector2(0, h), c + Vector2(-h, 0)]), rand)
		var hi := h - 1.4142
		draw_colored_polygon(PackedVector2Array([c + Vector2(0, -hi), c + Vector2(hi, 0), c + Vector2(0, hi), c + Vector2(-hi, 0)]), fuell)

## Kopf der Tab-Fenster (.kopf mit Linie und Raute) – wie das Live-Spiel; blendet den Kopf von LederFenster aus.
## Rückgabe: {titel: Label, zaehler: Label}; `schliessen` wird beim Klick auf den roten Knopf aufgerufen.
static func kopf(wurzel: Control, lf: Control, titel: String, zaehler: String, schliessen: Callable) -> Dictionary:
	if lf != null:
		for c in lf.get_children():
			if c is Label or c is Button:
				c.visible = false
			elif c is Control and c != wurzel.get_parent() and c.size.y == 4.0:
				c.visible = false
		var g = lf.get_child(0)
		if g is ColorRect and g.material is ShaderMaterial:
			(g.material as ShaderMaterial).set_shader_parameter("naht_abstand", 8.0)
	var d := {}
	var t := label(wurzel, titel, Vector2(26.6, 23.3), fv(SStil.titel(), 17.6, 0.06), 17.6, Color("f6e2b0"))
	t.add_theme_color_override("font_shadow_color", Color("1c120a"))
	t.add_theme_constant_override("shadow_offset_y", 2)
	d["titel"] = t
	d["zaehler"] = label(wurzel, zaehler, Vector2(277.8 - 160.0, 27.3), SStil.titel(), 13.2, Color("e9cf8e"), HORIZONTAL_ALIGNMENT_RIGHT, 160)
	d["linie"] = zierlinie(wurzel, Vector2(26.6, 55.0), 290.8)
	d["x"] = schliess_knopf(wurzel, Vector2(293.7, 18.2), schliessen)
	return d

## roter eckiger Schließknopf (32 × 32, goldener Ring, weißes ✕)
static func schliess_knopf(parent: Control, pos: Vector2, bei: Callable) -> Control:
	var b := Control.new()
	b.position = pos
	b.size = Vector2(33, 33)
	b.mouse_filter = Control.MOUSE_FILTER_STOP
	b.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	b.draw.connect(func():
		var s := b.size
		var rand := StyleBoxFlat.new()
		rand.bg_color = Color("f0c860")
		rand.set_corner_radius_all(9)
		rand.shadow_color = Color(0, 0, 0, 0.55)
		rand.shadow_size = 3
		rand.shadow_offset = Vector2(0, 2)
		b.draw_style_box(rand, Rect2(Vector2.ZERO, s))
		var inn := StyleBoxFlat.new()
		inn.bg_color = Color("a8281c")
		inn.set_corner_radius_all(7)
		b.draw_style_box(inn, Rect2(Vector2(2, 2), s - Vector2(4, 4)))
		var ob := StyleBoxFlat.new()
		ob.bg_color = Color("d84a38")
		ob.set_corner_radius_all(7)
		ob.corner_radius_bottom_left = 2
		ob.corner_radius_bottom_right = 2
		b.draw_style_box(ob, Rect2(Vector2(2, 2), Vector2(s.x - 4, (s.y - 4) * 0.5)))
		var c := s * 0.5
		var w := Color("fff3e8")
		b.draw_line(c + Vector2(-6, -6), c + Vector2(6, 6), Color(0, 0, 0, 0.35), 3.4, true)
		b.draw_line(c + Vector2(6, -6), c + Vector2(-6, 6), Color(0, 0, 0, 0.35), 3.4, true)
		b.draw_line(c + Vector2(-6, -6.5), c + Vector2(6, 5.5), w, 3.0, true)
		b.draw_line(c + Vector2(6, -6.5), c + Vector2(-6, 5.5), w, 3.0, true))
	b.gui_input.connect(func(e: InputEvent):
		if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			FZier.verbraucht()
			bei.call())
	parent.add_child(b)
	return b

## Ahnen: das HUD (Skala) oberhalb von n
static func hud_von(n: Node) -> Control:
	var p := n
	while p != null:
		if p is Skala:
			return p
		p = p.get_parent()
	return null

## goldene Linie mit Raute in der Mitte (kopf::after/::before), Breite w, Höhe 1
static func zierlinie(parent: Control, pos: Vector2, w: float) -> Control:
	var linie := Control.new()
	linie.position = pos
	linie.size = Vector2(w, 1)
	linie.mouse_filter = Control.MOUSE_FILTER_IGNORE
	linie.draw.connect(func():
		var n := 48
		for i in n:
			var x0 := w * i / n
			var x1 := w * (i + 1) / n
			var m := (x0 + x1) * 0.5 / w
			var a := clampf(minf(m / 0.15, (1.0 - m) / 0.15), 0.0, 1.0)
			linie.draw_rect(Rect2(x0, 0, x1 - x0 + 0.5, 1), Color(0.788, 0.604, 0.235, a))
		var c := Vector2(w * 0.5, 0.5)
		var h := 5.6
		linie.draw_colored_polygon(PackedVector2Array([c + Vector2(0, -h), c + Vector2(h, 0), c + Vector2(0, h), c + Vector2(-h, 0)]), Color("e0b860"))
		linie.draw_colored_polygon(PackedVector2Array([c + Vector2(0, -h + 1.4), c + Vector2(h - 1.4, 0), c + Vector2(0, h - 1.4), c + Vector2(-h + 1.4, 0)]), Color("1c150d")))
	parent.add_child(linie)
	return linie

## abgerundetes Rechteck als Polygon mit senkrechtem Farbverlauf (CSS linear-gradient(oben, unten) mit border-radius)
static func runde(c: CanvasItem, r: Rect2, rad: float, oben: Color, unten := Color(0, 0, 0, 0)) -> void:
	if unten.a == 0.0:
		unten = oben
	var pts := PackedVector2Array()
	var rad2 := minf(rad, minf(r.size.x, r.size.y) * 0.5)
	var ecken := [[r.position + Vector2(rad2, rad2), PI], [r.position + Vector2(r.size.x - rad2, rad2), PI * 1.5], [r.position + Vector2(r.size.x - rad2, r.size.y - rad2), 0.0], [r.position + Vector2(rad2, r.size.y - rad2), PI * 0.5]]
	for e in ecken:
		for i in 7:
			var a: float = e[1] + (PI * 0.5) * i / 6.0
			pts.append(e[0] + Vector2(cos(a), sin(a)) * rad2)
	var cs := PackedColorArray()
	for v in pts:
		cs.append(oben.lerp(unten, clampf((v.y - r.position.y) / maxf(r.size.y, 1.0), 0.0, 1.0)))
	c.draw_polygon(pts, cs)

static var _emoji := {}
static func emoji(name: String, px: int) -> Texture2D:
	if not _emoji.has(name):
		_emoji[name] = load("res://hud/bilder/gh_emoji_%s.png" % name)
	return _emoji[name]

## Aktionsmenü (aktionsmenue.ts, .ez-aktionen): Pergament mit Kopf und dunklen Einträgen. eintraege: [[Text, emoji_name, Callable], …]
static func aktionsmenue(kopf_text: String, farbe: Color, eintraege: Array, zu: Callable) -> Control:
	var m := Control.new()
	var breite := 176.0
	var kb := 2.0 + 5.0 + 6.0 + 9.0 + 6.0 + breite_text(SStil.titel(), kopf_text, 13.0) + 6.0 + 5.0 + 2.0
	breite = maxf(breite, kb)
	for e0 in eintraege:
		breite = maxf(breite, 14.0 + 2.0 + 7.0 + 18.0 + 8.0 + breite_text(SStil.titel(), String(e0[0]), 13.0) + 7.0 + 2.0)
	breite = minf(breite, 280.0)
	var nz := eintraege.size()
	var hoehe := 4.0 + 10.0 + 28.0 + nz * 33.0 + 3.0 - 2.0
	m.size = Vector2(breite, hoehe)
	m.z_index = 20
	m.mouse_filter = Control.MOUSE_FILTER_STOP
	m.draw.connect(func():
		runde(m, Rect2(Vector2.ZERO, m.size).grow(1.0), 10.0, Color("3a2a14"))
		runde(m, Rect2(Vector2.ZERO, m.size), 9.0, Color("c99a3c"))
		runde(m, Rect2(Vector2(2, 2), m.size - Vector2(4, 4)), 7.0, Color("d8c39a"), Color("b89a6a")))
	# Kopf: Punkt + Titel
	var punkt := Control.new()
	punkt.position = Vector2(2 + 5 + 6, 2 + 5 + 3 + 6)
	punkt.size = Vector2(9, 9)
	punkt.mouse_filter = Control.MOUSE_FILTER_IGNORE
	punkt.draw.connect(func():
		punkt.draw_circle(Vector2(4.5, 4.5), 5.0, Color(0, 0, 0, 0.4))
		punkt.draw_circle(Vector2(4.5, 4.5), 4.5, farbe))
	m.add_child(punkt)
	label(m, kopf_text, Vector2(2 + 5 + 6 + 9 + 6, 2 + 5 + 3), SStil.titel(), 13, Color("3a2410"))
	var tl := ColorRect.new()
	tl.color = Color(90.0 / 255.0, 60.0 / 255.0, 20.0 / 255.0, 0.4)
	tl.position = Vector2(2 + 5, 2 + 5 + 3 + 19 + 5)
	tl.size = Vector2(breite - 14, 1)
	tl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	m.add_child(tl)
	for i in nz:
		var e: Array = eintraege[i]
		var b := Control.new()
		b.position = Vector2(2 + 5, 2 + 5 + 28 + 3 + i * 33)
		b.size = Vector2(breite - 14, 30)
		b.mouse_filter = Control.MOUSE_FILTER_STOP
		b.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
		var hover := [false]
		b.mouse_entered.connect(func(): hover[0] = true; b.queue_redraw())
		b.mouse_exited.connect(func(): hover[0] = false; b.queue_redraw())
		b.draw.connect(func():
			runde(b, Rect2(Vector2.ZERO, b.size), 6.0, Color("f0d48a") if hover[0] else Color("4a3820"))
			runde(b, Rect2(Vector2.ONE, b.size - Vector2(2, 2)), 5.0, Color("3a3022"), Color("241c12")))
		b.gui_input.connect(func(ev: InputEvent):
			if ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
				FZier.verbraucht()
				zu.call()
				(e[2] as Callable).call())
		m.add_child(b)
		var tr := TextureRect.new()
		tr.texture = emoji(String(e[1]), 16)
		tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		tr.size = Vector2(16, 16)
		tr.position = Vector2(8, 7)
		tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
		b.add_child(tr)
		label(b, String(e[0]), Vector2(34, 4.5), SStil.titel(), 13, Color("f3e3b5"))
	return m

## Wert aus dem Spielzustand lesen: Eigenschaft des Autoloads, sonst Meta-Eintrag (Testdaten), sonst null – tolerant gegen fehlende Felder
static func zustand(name: String):
	var sz = Engine.get_main_loop().root.get_node_or_null("/root/Spielzustand")
	if sz == null:
		return null
	var v = sz.get(name)
	if v == null and sz.has_meta(name):
		return sz.get_meta(name)
	return v
