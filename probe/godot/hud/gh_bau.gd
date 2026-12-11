class_name GhBau
extends RefCounted
## Gemeinsame Bausteine der Fenster Skills, Ausrüstung, Kampfstil, Einstellungen (Rolle Godot-HUD).
## Maße in Entwurfseinheiten (2000×923 wie die Web-Referenz). Quellen: index.html (.skachel, .ifeld, .stil, .kipp …), skills.ts, kampfwerte.ts.

const GOLD := Color("c9a24a")
const TEXT := Color("f3e3b5")
const TEXT_HELL := Color("ffe7b0")
const TEXT_LEISE := Color("cdb98a")
const TEXT_GEDAEMPFT := Color("b9a57c")
const KOHLE := Color("120d08")
static var _schriften := {}

# ── Schriften: „Georgia“ im Live-Spiel = Systemschrift mit Serifen, Inter und Cinzel aus hud/schrift ──
static func serif() -> Font:
	if not _schriften.has("serif"):
		var s := SystemFont.new()
		s.font_names = PackedStringArray(["Georgia", "Liberation Serif", "Times New Roman", "serif"])
		s.antialiasing = TextServer.FONT_ANTIALIASING_LCD if false else TextServer.FONT_ANTIALIASING_GRAY
		_schriften["serif"] = s
	return _schriften["serif"]

static func serif_fett() -> Font:
	if not _schriften.has("serif_fett"):
		var v := FontVariation.new()
		v.base_font = serif()
		v.variation_embolden = 0.6
		_schriften["serif_fett"] = v
	return _schriften["serif_fett"]

static func serif_kursiv() -> Font:
	if not _schriften.has("serif_kursiv"):
		var sf := SystemFont.new()
		sf.font_names = PackedStringArray(["Georgia", "Liberation Serif", "Times New Roman", "serif"])
		sf.font_italic = true
		sf.font_weight = 700
		_schriften["serif_kursiv"] = sf
	return _schriften["serif_kursiv"]

static func cinzel() -> Font:
	return load("res://hud/schrift/cinzel-latin-600-normal.woff2")

## Cinzel 700/800 (Heldenlevel groß): die 600er etwas fetter
static func cinzel_fett(staerke := 0.5) -> Font:
	var k := "cf%s" % staerke
	if not _schriften.has(k):
		var v := FontVariation.new()
		v.base_font = cinzel()
		v.variation_embolden = staerke
		_schriften[k] = v
	return _schriften[k]

## Cinzel mit Buchstabenabstand (letter-spacing) in Bildpunkten, optional fetter (embolden)
static func cinzel_abstand(px: int, fett := 0.0) -> Font:
	var k := "ca%d_%s" % [px, fett]
	if not _schriften.has(k):
		var v := FontVariation.new()
		v.base_font = cinzel()
		v.spacing_glyph = px
		v.variation_embolden = fett
		_schriften[k] = v
	return _schriften[k]

static func inter() -> Font:
	return load("res://hud/schrift/inter-latin-400-normal.woff2")

static func inter600() -> Font:
	return load("res://hud/schrift/inter-latin-600-normal.woff2")

## Inter 700
static func inter_fett() -> Font:
	if not _schriften.has("inter_fett"):
		var v := FontVariation.new()
		v.base_font = inter600()
		v.variation_embolden = 0.25
		_schriften["inter_fett"] = v
	return _schriften["inter_fett"]

## Textzeile (ohne Umbruch). pos = obere linke Ecke des Textfeldes, breite/hoehe optional (für Ausrichtung).
static func lbl(parent: Node, s: String, pos: Vector2, font: Font, gr: int, farbe: Color, breite := -1.0, ausr := HORIZONTAL_ALIGNMENT_LEFT, schatten := false) -> Label:
	var l := Label.new()
	l.text = s
	l.position = pos
	l.add_theme_font_override("font", font)
	l.add_theme_font_size_override("font_size", gr)
	l.add_theme_color_override("font_color", farbe)
	l.horizontal_alignment = ausr
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	if schatten:
		l.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.9))
		l.add_theme_constant_override("shadow_offset_x", 0)
		l.add_theme_constant_override("shadow_offset_y", 1)
	if breite > 0.0:
		l.size.x = breite
	parent.add_child(l)
	return l

## wie lbl, aber um die Mittellinie cy senkrecht zentriert
static func lbl_m(parent: Node, s: String, x: float, cy: float, font: Font, gr: int, farbe: Color, breite := -1.0, ausr := HORIZONTAL_ALIGNMENT_LEFT, schatten := false) -> Label:
	var l := lbl(parent, s, Vector2(x, 0), font, gr, farbe, breite, ausr, schatten)
	l.position.y = cy - l.get_minimum_size().y * 0.5
	return l

# ── Level-Rechnung wie shared/kampfwerte.ts (Riftmere-Kurve) ──
const XP_KURVE := [0, 0, 71, 148, 235, 330, 435, 553, 681, 824,
	981, 1154, 1346, 1558, 1791, 2049, 2334, 2648, 2995, 3377,
	3800, 4265, 4780, 5347, 5974, 6666, 7429, 8271, 9200, 10226,
	11359, 12608, 13988, 15510, 17190, 19045, 21093, 23352, 25847, 28601,
	31640, 34995, 38700, 42788, 47302, 52285, 57786, 63858, 70562, 77963,
	86133, 95153, 105111, 116105, 128241, 141641, 156434, 172766, 190796, 210703,
	232681, 256945, 283733, 313309, 345963, 382014, 421816, 465760, 514277, 567843,
	626983, 692278, 764368, 843961, 931836, 1028858, 1135977, 1254244, 1384820, 1528987,
	1688158, 1863895, 2057924, 2272147, 2508667, 2769805, 3058123, 3376450, 3727910, 4115951,
	4544382, 5017406, 5539665, 6116285, 6752922, 7455824, 8231890, 9088735, 10034765, 11079266,
	12232486]
const SKILL_MAX := 100

static func xp_fuer(l: int) -> int:
	return 0 if l <= 1 else XP_KURVE[mini(SKILL_MAX, l)]

static func xp_effektiv(xp: float, skill := "") -> float:
	return xp + (xp_fuer(10) if skill == "lp" else 0.0)

static func level_aus(xp: float, skill := "") -> int:
	var x := xp_effektiv(xp, skill)
	var l := 1
	while l < SKILL_MAX and x >= xp_fuer(l + 1):
		l += 1
	return l

## { L, im, bis, anteil } wie skillStand() in skills.ts
static func skill_stand(xp: float, skill := "") -> Dictionary:
	var l := level_aus(xp, skill)
	var x := xp_effektiv(xp, skill)
	var von := xp_fuer(l)
	var nach := xp_fuer(l + 1) if l < SKILL_MAX else von
	return {"L": l, "im": int(x - von), "bis": int(nach - von), "anteil": 100 if l >= SKILL_MAX else mini(100, roundi(100.0 * (x - von) / maxf(1.0, nach - von)))}

static func heldenlevel(x: Dictionary) -> int:
	var f := level_aus(float(x.get("fernkampf", 0)), "fernkampf")
	var m := level_aus(float(x.get("magie", 0)), "magie")
	var g := level_aus(float(x.get("geschick", 0)), "geschick")
	var s := level_aus(float(x.get("staerke", 0)), "staerke")
	var d := level_aus(float(x.get("defense", 0)), "defense")
	var lp := level_aus(float(x.get("lp", 0)), "lp")
	return int(floor(0.25 * (d + lp) + maxf(0.325 * (g + s), maxf(0.325 * (f + floor(f / 2.0)), 0.325 * (m + floor(m / 2.0))))))

## Skill-XP des eigenen Helden aus dem Spielzustand (fehlt etwas, zählt es als 0 XP = Level 1)
static func skill_xp() -> Dictionary:
	var h = Spielzustand.get("held")
	var d: Dictionary = {}
	if h is Dictionary and h.get("skills") is Dictionary:
		d = h["skills"]
	return d

static func berufe_xp() -> Dictionary:
	var h = Spielzustand.get("held")
	if h is Dictionary and h.get("berufe") is Dictionary:
		return h["berufe"]
	var inv = Spielzustand.get("inventar")
	if inv is Dictionary:
		var roh = inv.get("roh")
		if roh is Dictionary and roh.get("berufe") is Dictionary:
			return roh["berufe"]
	return {}

# ── Skills und Berufe (SKILLS in kampfwerte.ts, BERUFE in berufe.ts) ──
const SKILLS := ["geschick", "staerke", "fernkampf", "magie", "lp", "defense"]
const SKILL_NAME := {"geschick": "Geschick", "staerke": "Stärke", "fernkampf": "Fernkampf", "magie": "Magie", "lp": "Lebenspunkte", "defense": "Defense"}
const BERUFE := ["holzfaellerei", "bergbau", "schmieden", "holzkunst", "schneiderei", "splitterbinden", "fischen", "kochen", "kraeuterkunde"]
const BERUF_NAME := {"holzfaellerei": "Holzfällerei", "bergbau": "Bergbau", "schmieden": "Schmieden", "holzkunst": "Holzkunst", "schneiderei": "Schneiderei", "splitterbinden": "Splitterbinden", "fischen": "Fischen", "kochen": "Kochen", "kraeuterkunde": "Kräuterkunde"}

static func skill_bild(k: String) -> Texture2D:
	return load("res://hud/bilder/sk_%s.webp" % k)

static func beruf_bild(k: String) -> Texture2D:
	return load("res://hud/bilder/sk_b_%s.webp" % k)

## Zeichen des Skills (Kampf-Skill oder Beruf)
static func zeichen(k: String) -> Texture2D:
	return skill_bild(k) if SKILLS.has(k) else beruf_bild(k)

# ── Felder ──
## dunkles Leder-Feld (.ifeld / .skachel im Leder-Look): abgerundet, innen dunkel, unten eine helle Haarlinie
static func feld_box(r := 7.0) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = Color(0.075, 0.053, 0.032)
	s.border_color = Color(0.13, 0.082, 0.04)
	s.set_border_width_all(1)
	s.set_corner_radius_all(int(r))
	s.shadow_color = Color(1, 0.86, 0.63, 0.2)
	s.shadow_size = 1
	s.shadow_offset = Vector2(0, 1)
	return s

## Verlauf wie radial-gradient(#241b10, #120d08): von der Mitte zur fernsten Ecke
## radialer Verlauf von der Mitte (innen) zur fernsten Ecke (außen) – als fertiges Bild, damit er schon im ersten Zeichnen da ist
static func radial_tex(innen := Color("241b10"), aussen := Color("120d08"), stop := 1.0, n := 48) -> ImageTexture:
	var img := Image.create(n, n, false, Image.FORMAT_RGBA8)
	for y in n:
		for x in n:
			var d := Vector2((x + 0.5) / n - 0.5, (y + 0.5) / n - 0.5).length() / 0.70711
			img.set_pixel(x, y, innen.lerp(aussen, clampf(d / stop, 0.0, 1.0)))
	return ImageTexture.create_from_image(img)

## linearer Verlauf als Bild (senkrecht: oben → unten, sonst links → rechts)
static var _verlaeufe := {}
static func verlauf_tex(c0: Color, c1: Color, senkrecht := true, n := 64) -> ImageTexture:
	var key := "%s_%s_%s_%d" % [c0.to_html(), c1.to_html(), senkrecht, n]
	if _verlaeufe.has(key):
		return _verlaeufe[key]
	var img := Image.create(4 if senkrecht else n, n if senkrecht else 4, false, Image.FORMAT_RGBA8)
	for i in n:
		var c := c0.lerp(c1, (i + 0.5) / n)
		for j in 4:
			if senkrecht:
				img.set_pixel(j, i, c)
			else:
				img.set_pixel(i, j, c)
	var t := ImageTexture.create_from_image(img)
	_verlaeufe[key] = t   # festhalten: im Zeichnen angelegte Texturen würden sonst vor dem Rendern freigegeben (weiß)
	return t

## abgeschrägtes Feld (clip-path polygon mit --f): 1,5 px Rand, darin radialer Verlauf
class Schraeg extends Control:
	var f := 7.0
	var rand := Color("6d5632")
	var innen := Color("241b10")
	var aussen := Color("120d08")
	var _tex: Texture2D
	static func _poly(r: Rect2, c: float) -> PackedVector2Array:
		var p := r.position
		var s := r.size
		return PackedVector2Array([p + Vector2(c, 0), p + Vector2(s.x - c, 0), p + Vector2(s.x, c), p + Vector2(s.x, s.y - c),
			p + Vector2(s.x - c, s.y), p + Vector2(c, s.y), p + Vector2(0, s.y - c), p + Vector2(0, c)])
	func _draw() -> void:
		draw_colored_polygon(_poly(Rect2(Vector2.ZERO, size), f), rand)
		if _tex == null:
			_tex = GhBau.radial_tex(innen, aussen)
		var inn := Rect2(Vector2(1.5, 1.5), size - Vector2(3, 3))
		var pts := _poly(inn, maxf(f - 1.5, 1.0))
		var uv := PackedVector2Array()
		for v in pts:
			uv.append((v - inn.position) / inn.size)
		draw_colored_polygon(pts, Color.WHITE, uv, _tex)

## SVG-Text (viewBox 24) als Textur mit px Kantenlänge (2-fach überabgetastet), farbe ersetzt %c
static var _svg_cache := {}
static func svg_tex(schluessel: String, svg: String, px: int, farbe: Color) -> Texture2D:
	var key := "%s_%d_%s" % [schluessel, px, farbe.to_html()]
	if _svg_cache.has(key):
		return _svg_cache[key]
	var img := Image.new()
	img.load_svg_from_string(svg.replace("%c", "#" + farbe.to_html(false)), float(px) * 2.0 / 24.0)
	var t := ImageTexture.create_from_image(img)
	_svg_cache[key] = t
	return t

## Strichsymbol wie SVG() in rahmen.ts: Linienbreite 1,7, runde Enden
static func strich_svg(pfade: String, breite := 1.7) -> String:
	return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="%c" stroke-width="' + str(breite) + '" stroke-linecap="round" stroke-linejoin="round">' + pfade + '</svg>'

## Feld im Leder-Look mit Mittelaufhellung (Referenz: Mitte ≈ #231a0f, Rand ≈ #16100a)
class LederFeld extends Control:
	var _box := GhBau.feld_box(6.0)
	var _glanz: Texture2D
	var glanz := true
	func _draw() -> void:
		draw_style_box(_box, Rect2(Vector2.ZERO, size))
		if glanz:
			if _glanz == null:
				_glanz = GhBau.radial_tex(Color(0.14, 0.103, 0.06, 1.0), Color(0.075, 0.053, 0.032, 0.0), 0.95)
			draw_texture_rect(_glanz, Rect2(Vector2(2, 2), size - Vector2(4, 4)), false)


## Kopflinie der Fenster (.kopf::after/::before): 1 px, an den Enden ausblendend (transparent, #c99a3c 15 %–85 %, transparent) und eine Raute in der Mitte
static func kopflinie(parent: Node, y: float, x0 := 26.0, x1 := 316.0, raute_x := -1.0) -> Control:
	var c := Control.new()
	c.set_position(Vector2(x0, y - 5.0))
	c.size = Vector2(x1 - x0, 10)
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.draw.connect(func():
		var w := c.size.x
		var n := int(w)
		for i in n:
			var t := (i + 0.5) / w
			var a := 1.0
			if t < 0.15:
				a = t / 0.15
			elif t > 0.85:
				a = (1.0 - t) / 0.15
			c.draw_rect(Rect2(Vector2(i, 5.0), Vector2(1, 1)), Color(0.788, 0.604, 0.235, a))
		var m := Vector2(w * 0.5 if raute_x < 0.0 else raute_x - x0, 5.5)
		var r := 5.2
		var raute := PackedVector2Array([m + Vector2(0, -r), m + Vector2(r, 0), m + Vector2(0, r), m + Vector2(-r, 0)])
		c.draw_colored_polygon(raute, Color("e0b860"))
		var r2 := 3.9
		c.draw_colored_polygon(PackedVector2Array([m + Vector2(0, -r2), m + Vector2(r2, 0), m + Vector2(0, r2), m + Vector2(-r2, 0)]), Color("1c150d")))
	parent.add_child(c)
	return c

## Das Leder-Fenster (LederFenster) um den Inhalt: eigene Zierlinie (gepunktet, bei y = 64) und – wenn leer – Titel und Zähler ausblenden,
## weil die Fenster Skills/Ausrüstung/Kampfstil im Live-Spiel eine andere Kopfzeile haben.
static func lf_aufraeumen(inhalt_knoten: Node, titel_aus := false) -> void:
	var inh := inhalt_knoten.get_parent()
	var lf: Node = inh.get_parent() if inh else null
	if not (lf is LederFenster):
		return
	for k in lf.get_children():
		if k is Control and k != inh and absf((k as Control).size.y - 4.0) < 0.5 and absf((k as Control).position.y - 64.0) < 1.0:
			k.visible = false
	if titel_aus:
		if lf._titel_l:
			lf._titel_l.visible = false
		if lf._zaehler_l:
			lf._zaehler_l.visible = false


## Stadion (Schalterbahn): Füllung mit senkrechtem Verlauf (Eckfarben), Rand glatt als Linienzug
static func stadion(c: CanvasItem, r: Rect2, oben: Color, unten: Color, rand: Color, rand_breite := 1.5) -> void:
	var rad := r.size.y * 0.5
	var pts := PackedVector2Array()
	var n := 14
	for i in n + 1:   # rechte Kappe, von oben nach unten
		var a := -PI * 0.5 + PI * i / n
		pts.append(Vector2(r.end.x - rad, r.position.y + rad) + Vector2(cos(a), sin(a)) * rad)
	for i in n + 1:   # linke Kappe, von unten nach oben
		var a := PI * 0.5 + PI * i / n
		pts.append(Vector2(r.position.x + rad, r.position.y + rad) + Vector2(cos(a), sin(a)) * rad)
	var cs := PackedColorArray()
	for v in pts:
		cs.append(oben.lerp(unten, clampf((v.y - r.position.y) / r.size.y, 0.0, 1.0)))
	c.draw_polygon(pts, cs)
	var ring := pts.duplicate()
	ring.append(pts[0])
	c.draw_polyline(ring, rand, rand_breite, true)
