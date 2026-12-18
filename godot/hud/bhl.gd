class_name Bhl
extends RefCounted
## Gemeinsame Bausteine der vier Händler-Fenster (fenster_bank, fenster_laden, fenster_handel, fenster_herstellen) – Besitzer: HUD (Rolle Godot-HUD).
## Maße sind Bildschirmpunkte der Web-Referenz (2000×923): das Live-Spiel zeichnet seine Fenster mit 1,1-fachem Zoom (uz), darum K = 1,1 auf alle CSS-Werte.
## Enthält: Achteck-Felder (.bfach/.lware/.breit …), Gegenstandsbilder und -namen, Rucksack-Beigabe (rechts neben Bank/Laden/Handel), Rahmen-Anpassung des LederFensters.
const K := 1.1
const RAND := 7.0   ## Ringbreite des Leder-Shaders außerhalb des Fensterrechtecks (leder.gdshader rand_aussen)
const GOLD_RAND := Color("b08a3c")
static var _cache := {}
static var _daten := {}

# ── Schriften ──
static func fs(css: float) -> int:
	return int(round(css * K))

static func inter() -> Font:   ## Inter 400
	return load("res://hud/schrift/inter-latin-400-normal.woff2")

static func inter6() -> Font:  ## Inter 600 (Live-Spiel: auch für 700/800)
	return SStil.klein()

static func titel_f(abstand_em: float, gr: int) -> Font:   ## Cinzel mit Buchstabenabstand (letter-spacing)
	var key := "tf%s_%d" % [abstand_em, gr]
	if not _cache.has(key):
		var v := FontVariation.new()
		v.base_font = SStil.titel()
		v.spacing_glyph = int(round(abstand_em * gr))
		_cache[key] = v
	return _cache[key]

static func schraeg() -> Font:   ## schräggestelltes Inter 400 (der Browser kippt die Regular-Schrift künstlich)
	if not _cache.has("schraeg"):
		var v := FontVariation.new()
		v.base_font = inter()
		v.variation_transform = Transform2D(Vector2(1, 0), Vector2(-0.2, 1), Vector2.ZERO)
		_cache["schraeg"] = v
	return _cache["schraeg"]

static func text(parent: Node, s: String, pos: Vector2, font: Font, gr: int, farbe: Color, breite := -1.0, ausr := HORIZONTAL_ALIGNMENT_LEFT, zeile := 0) -> Label:
	var l := Label.new()
	l.text = s
	l.position = pos
	l.add_theme_font_override("font", font)
	l.add_theme_font_size_override("font_size", gr)
	l.add_theme_color_override("font_color", farbe)
	if zeile != 0:
		l.add_theme_constant_override("line_spacing", zeile)
	l.horizontal_alignment = ausr
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	if breite > 0.0:
		l.custom_minimum_size.x = breite
	parent.add_child(l)
	if breite > 0.0:
		l.size.x = breite
	return l

## Text mit Umbruch an Leerzeichen und nach Bindestrichen (wie der Browser) in `breite`; ein zu langes Einzelwort läuft über (rechts, linksbündig)
static func umbrechen(s: String, font: Font, gr: int, breite: float) -> PackedStringArray:
	var teile: Array = []   # [text, leerzeichen_davor]
	var akt := ""
	var leer := false
	for ch in s:
		if ch == " ":
			if akt != "":
				teile.append([akt, leer])
			akt = ""
			leer = true
		else:
			akt += ch
			if ch == "-":
				teile.append([akt, leer])
				akt = ""
				leer = false
	if akt != "":
		teile.append([akt, leer])
	var zeilen := PackedStringArray()
	var z := ""
	for t in teile:
		var probe: String = z + (" " if (t[1] and z != "") else "") + t[0]
		if z != "" and font.get_string_size(probe, HORIZONTAL_ALIGNMENT_LEFT, -1, gr).x > breite:
			zeilen.append(z)
			z = t[0]
		else:
			z = probe
	zeilen.append(z)
	return zeilen

static func breite_von(s: String, font: Font, gr: int) -> float:
	return font.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, gr).x

# ── Gegenstände ──
static func daten() -> Dictionary:
	if _daten.is_empty():
		var f := FileAccess.open("res://hud/daten/laeden.json", FileAccess.READ)
		if f:
			var d = JSON.parse_string(f.get_as_text())
			if d is Dictionary:
				_daten = d
	return _daten

static func info(id: String) -> Dictionary:
	return Netz.gegenstand(id)

static func name_von(id: String) -> String:
	var d := info(id)
	return Tx.t(String(d.get("name", id)))

static func seltenheit(id: String) -> String:
	return String(info(id).get("seltenheit", "gewoehnlich"))

static func name_farbe(selt: String) -> Color:
	var s: Dictionary = daten().get("selten", {})
	return Color(String(s.get(selt, {}).get("farbe", "#ffffff")))

## Rahmenfarbe der Felder (#ez-konto .tafel.bank .bfach.s-…)
static func feld_rand(selt: String) -> Color:
	match selt:
		"selten": return Color("4fae58")
		"episch": return Color("8a63d8")
		"legendaer": return Color("e0902e")
		"mythisch": return Color("e04fc8")
	return GOLD_RAND

static func ding_tex(id: String, grau := false) -> Texture2D:
	var key := "d_%s_%s" % [id, grau]
	if _cache.has(key):
		return _cache[key]
	var pfad := "res://hud/bilder/ding/ding_%s.webp" % id
	var t: Texture2D = null
	if ResourceLoader.exists(pfad):
		t = load(pfad)
		if grau and t:
			var img: Image = t.get_image()
			img.convert(Image.FORMAT_LA8)
			img.convert(Image.FORMAT_RGBA8)
			t = ImageTexture.create_from_image(img)
	else:
		t = _ersatz()
	_cache[key] = t
	return t

static func _ersatz() -> Texture2D:   ## wie ERSATZ in rahmen.ts: Kolben
	if not _cache.has("ersatz"):
		var svg := '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M24 14h16l-4 8c9 4 14 12 14 20 0 8-8 12-18 12s-18-4-18-12c0-8 5-16 14-20z" fill="#5a4426" stroke="#d8b46a" stroke-width="2.5" stroke-linejoin="round"/><path d="M26 22h12" stroke="#d8b46a" stroke-width="2.5" stroke-linecap="round"/></svg>'
		var img := Image.new()
		img.load_svg_from_string(svg, 4.0)
		_cache["ersatz"] = ImageTexture.create_from_image(img)
	return _cache["ersatz"]

## Mengen: bis 99.999 gelb, ab 100.000 weiß in K, ab 10 Mio. grün in M (bank.ts mengeText)
## Menge auf einem Fach (Rucksack und Bank, Auftrag des Nutzers 16.12.): bis 99.999 die volle Zahl; ab 100.000 in k ohne Komma („125k“);
## ab 10 Millionen in M, unter 100M mit einer Nachkommastelle („12,5M“, englisch „12.5M“). Die genaue Menge steht in Untersuchen/Menü.
## Rückgabe [Text, Farbe] (gelb / weiß ab k / grün ab M wie im Web).
static func menge_text(n: int) -> Array:
	if n >= 10_000_000:
		var t: String
		if n >= 100_000_000:
			t = str(n / 1_000_000)
		else:
			var zehntel: int = n / 100_000          # abgerundet, damit 12.999.999 nicht zu „13M“ wird
			t = "%d%s%d" % [zehntel / 10, ("." if Einstellungen.sprache == "en" else ","), zehntel % 10]
			if zehntel % 10 == 0:
				t = str(zehntel / 10)
		return [t + "M", Color("4be06a")]
	if n >= 100_000:
		return [str(n / 1000) + "k", Color("ffffff")]
	return [str(n), Color("ffe14d")]

static func zahl(n: int) -> String:   ## 12.480 / 12,480 je Sprache
	var s := str(absi(n))
	var out := ""
	var sep := "." if Einstellungen.sprache != "en" else ","
	for i in s.length():
		if i > 0 and (s.length() - i) % 3 == 0:
			out += sep
		out += s[i]
	return ("-" if n < 0 else "") + out

# ── Formen ──
static func achteck(r: Rect2, f: float) -> PackedVector2Array:
	var x0 := r.position.x
	var y0 := r.position.y
	var x1 := r.end.x
	var y1 := r.end.y
	return PackedVector2Array([Vector2(x0 + f, y0), Vector2(x1 - f, y0), Vector2(x1, y0 + f), Vector2(x1, y1 - f), Vector2(x1 - f, y1), Vector2(x0 + f, y1), Vector2(x0, y1 - f), Vector2(x0, y0 + f)])

static func rundrechteck(r: Rect2, rad: float, seg := 6) -> PackedVector2Array:
	var p := PackedVector2Array()
	var ecken := [[Vector2(r.end.x - rad, r.position.y + rad), -PI * 0.5], [Vector2(r.end.x - rad, r.end.y - rad), 0.0], [Vector2(r.position.x + rad, r.end.y - rad), PI * 0.5], [Vector2(r.position.x + rad, r.position.y + rad), PI]]
	for e in ecken:
		for i in seg + 1:
			var w: float = e[1] + (PI * 0.5) * float(i) / float(seg)
			p.append(e[0] + Vector2(cos(w), sin(w)) * rad)
	return p

## Fläche mit senkrechtem Verlauf (oben → unten) in beliebiger Form
static func verlauf_fuellen(c: CanvasItem, form: PackedVector2Array, oben: Color, unten: Color, y0: float, y1: float) -> void:
	var cols := PackedColorArray()
	for p in form:
		cols.append(oben.lerp(unten, clampf((p.y - y0) / maxf(y1 - y0, 1.0), 0.0, 1.0)))
	c.draw_polygon(form, cols)

## Radialverlauf (CSS radial-gradient(a, b), Ellipse bis zur fernsten Ecke) über einem Achteck als Dreiecksfächer
static func radial_achteck(c: CanvasItem, r: Rect2, f: float, a: Color, b: Color) -> void:
	var pts := achteck(r, f)
	var m := r.get_center()
	var rx := r.size.x * 0.5 * sqrt(2.0)
	var ry := r.size.y * 0.5 * sqrt(2.0)
	var cols: Array[Color] = []
	for p in pts:
		var t := clampf(sqrt(pow((p.x - m.x) / rx, 2.0) + pow((p.y - m.y) / ry, 2.0)), 0.0, 1.0)
		cols.append(a.lerp(b, t))
	for i in pts.size():
		var j := (i + 1) % pts.size()
		c.draw_polygon(PackedVector2Array([m, pts[i], pts[j]]), PackedColorArray([a, cols[i], cols[j]]))

## Raute ◆ (das Zeichen fehlt in der Schrift; der Browser nimmt eine Ersatzschrift)
static func raute(c: CanvasItem, mitte: Vector2, hoehe: float, farbe: Color) -> void:
	var h := hoehe * 0.5
	var b := hoehe * 0.5
	c.draw_colored_polygon(PackedVector2Array([mitte + Vector2(0, -h), mitte + Vector2(b, 0), mitte + Vector2(0, h), mitte + Vector2(-b, 0)]), farbe)

## Achteck-Feld mit Radialfüllung: .bfach / .lware / .breit / .bmenge / .balles / .bplatzh / .bsuchknopf
class Feld extends Control:
	signal gedrueckt
	signal lang
	var rand := Color("6d5632")
	var a := Color("241b10")
	var b := Color("120d08")
	var f := 7.7
	var d := 1.65
	var hover_rand := Color(0, 0, 0, 0)
	var zeichner := Callable()
	var _hover := false
	var _unten := false
	var _zeit := 0.0
	var lang_druck := true

	func _init() -> void:
		mouse_filter = Control.MOUSE_FILTER_STOP
		mouse_entered.connect(func(): _hover = true; queue_redraw())
		mouse_exited.connect(func(): _hover = false; _unten = false; queue_redraw())

	func _draw() -> void:
		var r := Rect2(Vector2.ZERO, size)
		var rc := hover_rand if (_hover and hover_rand.a > 0.0) else rand
		draw_colored_polygon(Bhl.achteck(r, f), rc)
		Bhl.radial_achteck(self, Rect2(d, d, size.x - 2.0 * d, size.y - 2.0 * d), f, a, b)
		if zeichner.is_valid():
			zeichner.call(self)

	func _gui_input(e: InputEvent) -> void:
		if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT:
			if e.pressed:
				_unten = true
				_zeit = 0.0
				set_process(lang_druck)
			elif _unten:
				_unten = false
				set_process(false)
				gedrueckt.emit()
		elif e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_RIGHT and e.pressed:
			lang.emit()

	func _process(dt: float) -> void:
		if _unten:
			_zeit += dt
			if _zeit >= 0.5:
				_unten = false
				set_process(false)
				lang.emit()

## Runder Schließknopf wie .schliessen der Tafeln / .hzu: dunkle Scheibe, dünner Goldring, ✕
class Rund extends Control:
	signal gedrueckt
	var rand := Color("b08a3c")
	var fuelle := Color("1a140d")
	var farbe := Color("f0d48a")
	var gr := 15
	var rand_b := 1.0
	var _hover := false

	func _init() -> void:
		mouse_filter = Control.MOUSE_FILTER_STOP
		mouse_entered.connect(func(): _hover = true; queue_redraw())
		mouse_exited.connect(func(): _hover = false; queue_redraw())

	func _draw() -> void:
		var m := size * 0.5
		var r := minf(size.x, size.y) * 0.5
		draw_circle(m, r, rand)
		draw_circle(m, r - rand_b, fuelle.lightened(0.12) if _hover else fuelle)
		var s := Bhl.inter6()
		var t := "✕"
		var w := s.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, gr).x
		draw_string(s, Vector2(m.x - w * 0.5, m.y + gr * 0.36), t, HORIZONTAL_ALIGNMENT_LEFT, -1, gr, farbe)

	func _gui_input(e: InputEvent) -> void:
		if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT and e.pressed:
			gedrueckt.emit()

# ── Rahmen: LederFenster auf das Rechteck der Web-Referenz einstellen ──
## Findet das LederFenster, in dem `c` als Inhalt hängt (hud.gd: fenster_oeffnen), setzt es auf `dom` (Rechteck des Browser-Fensters in HUD-Punkten),
## blendet dessen Titel/Zähler/Knopf/Zierlinie aus (nur wenn `chrom_aus`), und legt `c` so, dass (0,0) die Ecke des Browser-Fensters ist.
static func anpassen(c: Control, dom: Rect2, nur_zier_aus := false, alles_aus := false) -> LederFenster:
	var lf: LederFenster = null
	var p := c.get_parent()
	if p and p.get_parent() is LederFenster:
		lf = p.get_parent()
	if lf == null:
		return null
	var hh := hud_von(c)
	if hh and dom.position.x < 100.0:   # links angedocktes Fenster (Bank, Laden): in der Mitte des nutzbaren Bereichs
		var nb: Rect2 = hh.nutzbar()
		dom.position.x = nb.position.x + (nb.size.x - dom.size.x) * 0.5
	lf.position = dom.position - Vector2(RAND, RAND)
	lf.size = dom.size + Vector2(RAND, RAND) * 2.0
	var grund := lf.get_child(0)
	if grund is ColorRect:
		grund.size = lf.size
		var m = grund.material
		if m is ShaderMaterial:
			m.set_shader_parameter("groesse", lf.size)
			m.set_shader_parameter("naht_abstand", 1000.0)   # keine gestrichelte Naht: die Tafeln des Live-Spiels haben nur die dünne Innenlinie
			m.set_shader_parameter("kante", 1.5)
		if alles_aus:
			grund.visible = false
	for k in lf.get_children():
		if k == grund or k == lf.inhalt:
			continue
		if alles_aus or not nur_zier_aus:
			k.visible = false
		elif k is Control and k.size.y <= 5.0 and k.size.x > 100.0:
			k.visible = false   # Zierlinie des LederFensters (stehen bleibt: Titel, Zähler, Knopf, Sterne)
	c.position = Vector2(RAND, RAND) - lf.inhalt.position
	c.size = dom.size
	return lf

static func hud_von(c: Control) -> Control:
	var n: Node = c
	while n:
		if n is Skala:
			return n
		n = n.get_parent()
	return null

## HUD-Punkt der rechten Spalte: x liegt in Entwurfskoordinaten bei 2000 Breite und wandert mit der rechten Kante
const LEISTE := 1.0   # Leiste jetzt in CSS-Einheiten (hud.gd S_CSS), alter Faktor entfällt
static func rechts(c: Control, x: float) -> float:
	var h := hud_von(c)
	return (h.size.x - h.sicher.size.x - (2000.0 - x)) if h else x

# ── Rucksack rechts (die Bank, der Laden und der Handel „übernehmen“ den Rucksack: antippen = einzahlen/Preis/anbieten) ──
## Der Rucksack wie in der Web-Referenz (330×671 bei 1525,8/240,8): Titel, Zähler, 4×6 Felder mit Gegenstandsbild und Menge.
## plaetze: Array mit 24 Einträgen, je null oder [id, anzahl]. klick(platz: int) bei kurzem Antippen, lang(platz: int) bei langem Druck.
static func rucksack_andocken(c: Control, plaetze: Array, klick: Callable, lang := Callable(), markiert := {}) -> LederFenster:
	var h := hud_von(c)
	if h == null:
		return null
	var dom := Rect2(rechts(c, 1525.8) - 138.0 * (LEISTE - 1.0), 240.8, 330.0, 671.3)   # Rundknopf-Leiste ist LEISTE-mal so groß
	dom.position.y = minf(dom.position.y, h.nutzbar().end.y - dom.size.y - 12.0)
	var lf := LederFenster.new(Tx.t("Rucksack"), dom.size + Vector2(RAND, RAND) * 2.0)
	lf.position = dom.position - Vector2(RAND, RAND)
	lf.zaehler = "%d / 24" % plaetze.filter(func(x): return x != null).size()
	h.add_child(lf)
	lf.set_meta("rucksack_beigabe", true)
	var raster := Control.new()
	raster.position = Vector2(19.6 + RAND - 19.7, 56.7 + RAND - 75.0)
	lf.inhalt.add_child(raster)
	for i in 24:
		var fe := Control.new()
		fe.position = Vector2((i % 4) * 74.1, (i / 4) * 74.1)
		fe.size = Vector2(68.6, 68.6)
		fe.mouse_filter = Control.MOUSE_FILTER_STOP
		var voll: bool = i < plaetze.size() and plaetze[i] != null
		var rand_gold: bool = markiert.has(i)
		fe.draw.connect(func():
			var sb := LederFenster.feld_box(rand_gold)
			fe.draw_style_box(sb, Rect2(Vector2.ZERO, fe.size)))
		raster.add_child(fe)
		if voll:
			var id: String = String(plaetze[i][0])
			var n: int = int(plaetze[i][1])
			var im := TextureRect.new()
			im.texture = ding_tex(id)
			im.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			im.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			im.position = Vector2(4.8, 4.8)
			im.size = Vector2(59.0, 59.0)
			im.mouse_filter = Control.MOUSE_FILTER_IGNORE
			fe.add_child(im)
			if n > 1:
				text(fe, zahl(n), Vector2(5.5, 1.0), inter6(), fs(11.5), Color("fff3c8"))
			var down := [false, 0.0]
			fe.gui_input.connect(func(e):
				if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT:
					if e.pressed:
						down[0] = true
						down[1] = Time.get_ticks_msec()
					elif down[0]:
						down[0] = false
						if lang.is_valid() and Time.get_ticks_msec() - down[1] >= 500:
							lang.call(i)
						else:
							klick.call(i)
				elif e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_RIGHT and e.pressed and lang.is_valid():
					lang.call(i))
	c.tree_exiting.connect(func(): if is_instance_valid(lf): lf.queue_free())
	return lf

## Rucksack aus dem Spielzustand (Netz: inventar → plaetze) als 24-Felder-Array
static func rucksack_aus_zustand() -> Array:
	var a: Array = []
	a.resize(24)
	for p in Spielzustand.inventar.get("plaetze", []):
		var i := int(p.get("platz", 0))
		if i >= 0 and i < 24:
			a[i] = [String(p.get("id", "")), int(p.get("anzahl", 1))]
	return a

## Aktion ans Netz, falls vorhanden (sonst still – die gewünschten Namen stehen im Bericht)
static func netz(fn: String, args: Array = []) -> bool:
	if Netz.has_method(fn):
		Netz.callv(fn, args)
		return true
	return false

# ── Zeichenhilfen (Zeichen, die die Schrift nicht hat: ✕ ∞ ⬆ ◆ – der Browser nimmt Ersatzschriften) ──
## Text an der Oberkante `pos` zeichnen (wie CSS: Zeilenkasten oben, Grundlinie = Oberkante + Ascent); schatten: schwarzer Versatz 1,1
static func schreibe(c: CanvasItem, s: String, pos: Vector2, font: Font, gr: int, farbe: Color, schatten := false, breite := -1.0, ausr := HORIZONTAL_ALIGNMENT_LEFT) -> void:
	var p := pos + Vector2(0, font.get_ascent(gr))
	if schatten:
		c.draw_string(font, p + Vector2(1, 1), s, ausr, breite, gr, Color(0, 0, 0, 0.9))
	c.draw_string(font, p, s, ausr, breite, gr, farbe)

static func kreuz(c: CanvasItem, mitte: Vector2, halb: float, farbe: Color, breite := 1.8) -> void:
	c.draw_line(mitte + Vector2(-halb, -halb), mitte + Vector2(halb, halb), farbe, breite, true)
	c.draw_line(mitte + Vector2(-halb, halb), mitte + Vector2(halb, -halb), farbe, breite, true)

static func unendlich(c: CanvasItem, mitte: Vector2, halb_b: float, farbe: Color, breite := 2.4) -> void:
	var pts := PackedVector2Array()
	for i in 41:
		var t := TAU * float(i) / 40.0
		var s := sin(t)
		var den := 1.0 + s * s
		pts.append(mitte + Vector2(halb_b * cos(t) / den, halb_b * 1.15 * sin(t) * cos(t) / den))
	c.draw_polyline(pts, farbe, breite, true)

static func lupe(c: CanvasItem, ursprung: Vector2, px: float, farbe: Color) -> void:
	var k := px / 24.0
	c.draw_arc(ursprung + Vector2(10.5, 10.5) * k, 6.0 * k, 0.0, TAU, 28, farbe, 2.2 * k * 1.0, true)
	c.draw_line(ursprung + Vector2(15, 15) * k, ursprung + Vector2(20, 20) * k, farbe, 2.2 * k, true)

static func pfeil_hoch(c: CanvasItem, r: Rect2, farbe: Color) -> void:
	var m := r.get_center()
	var w := r.size.x
	var h := r.size.y
	var rand := Color(0, 0, 0, 0.8)
	var pts := PackedVector2Array([Vector2(m.x, r.position.y), Vector2(m.x + w * 0.5, r.position.y + h * 0.5), Vector2(m.x + w * 0.2, r.position.y + h * 0.5), Vector2(m.x + w * 0.2, r.end.y), Vector2(m.x - w * 0.2, r.end.y), Vector2(m.x - w * 0.2, r.position.y + h * 0.5), Vector2(m.x - w * 0.5, r.position.y + h * 0.5)])
	var sch := PackedVector2Array()
	for p in pts:
		sch.append(p + Vector2(0, 1))
	c.draw_colored_polygon(sch, rand)
	c.draw_colored_polygon(pts, farbe)

## Verlaufslinie links/rechts durchsichtig (.lkopf::after)
static func linie_verlauf(c: CanvasItem, von: float, bis: float, y: float, farbe: Color, h := 1.1) -> void:
	var n := 24
	var w := (bis - von) / n
	for i in n:
		var t := (float(i) + 0.5) / n
		var a := 1.0
		if t < 0.15:
			a = t / 0.15
		elif t > 0.85:
			a = (1.0 - t) / 0.15
		c.draw_rect(Rect2(von + i * w, y, w + 0.5, h), Color(farbe.r, farbe.g, farbe.b, farbe.a * a))

## Punktlinie + Raute unter dem Titel (.zier bei body.leder: 2 px dotted rgba(236,208,142,.5), Raute auf dunklem Grund)
static func zier(c: CanvasItem, von: float, bis: float, y: float) -> void:
	var x := von
	while x < bis:
		c.draw_circle(Vector2(x + 1.1, y + 1.1), 1.1, Color(0.925, 0.816, 0.557, 0.5))
		x += 4.4
	var m := (von + bis) * 0.5
	c.draw_rect(Rect2(m - 15.5, y - 5.5, 31, 17), Color("1a140d"))
	raute(c, Vector2(m, y + 3.0), 11.0, Color("f0d48a"))

## Dünne Innenlinie der Tafeln (1 px, olivgold, ~4 px vom Lederrand, Rundung 10) – der Shader zeichnet stattdessen die Naht des Rucksack-Tabs, die hier abgeschaltet wird
static func innenlinie(parent: Control, groesse: Vector2) -> void:
	var k := Control.new()
	k.mouse_filter = Control.MOUSE_FILTER_IGNORE
	k.size = groesse
	parent.add_child(k)
	parent.move_child(k, 0)
	k.draw.connect(func():
		var pts := rundrechteck(Rect2(Vector2(4.6, 4.6), groesse - Vector2(9.2, 9.2)), 10.0, 6)
		pts.append(pts[0])
		k.draw_polyline(pts, Color(0.47, 0.35, 0.13, 0.85), 1.2, true))

## ankaufPreis (shared/laeden.ts): was ein Händler je Stück zahlt; -1 = kauft er nicht
static func ankauf_preis(laden: Dictionary, g: String) -> int:
	var d := daten()
	if g == "splitter" or d.get("handelbar", {}).has(g):
		return -1
	if bool(laden.get("troedler", false)):
		if not d.get("grundwert", {}).has(g):
			return -1
		return maxi(1, int(floor(float(d.grundwert[g]) * float(d.anteil.troedler))))
	for w in laden.get("waren", []):
		if String(w[0]) == g:
			return maxi(1, int(floor(float(w[1]) * float(d.anteil.ankauf))))
	return -1

## Kleines Aktionsmenü (Kopf = Gegenstandsname in Seltenheitsfarbe, darunter die Aktionen) an Bildschirmstelle `pos` (HUD-Punkte)
static func menue(c: Control, pos: Vector2, kopf: String, kopf_farbe: Color, aktionen: Array) -> void:
	var h := hud_von(c)
	if h == null:
		return
	var alt := h.get_node_or_null("BhlMenue")
	if alt:
		alt.queue_free()
	var m := Control.new()
	m.name = "BhlMenue"
	m.set_anchors_preset(Control.PRESET_FULL_RECT)
	m.size = h.size
	m.mouse_filter = Control.MOUSE_FILTER_STOP
	h.add_child(m)
	m.gui_input.connect(func(e):
		if e is InputEventMouseButton and e.pressed:
			m.queue_free())
	var p := Control.new()
	var zeilen := aktionen.size()
	var br := 220.0
	for a in aktionen:
		br = maxf(br, breite_von(String(a[0]), inter6(), fs(13)) + 40.0)
	p.position = Vector2(minf(pos.x, h.size.x - br - 8.0), minf(pos.y, h.size.y - (zeilen * 36.0 + 44.0) - 8.0))
	p.size = Vector2(br, zeilen * 36.0 + 38.0)
	m.add_child(p)
	p.draw.connect(func():
		p.draw_colored_polygon(rundrechteck(Rect2(Vector2.ZERO, p.size), 9.0), Color("c99a3c"))
		verlauf_fuellen(p, rundrechteck(Rect2(1.5, 1.5, p.size.x - 3.0, p.size.y - 3.0), 8.0), Color("2a2014"), Color("15100a"), 0.0, p.size.y))
	text(p, kopf, Vector2(12, 8), titel_f(0.03, fs(12.5)), fs(12.5), kopf_farbe)
	for i in zeilen:
		var z := Control.new()
		z.position = Vector2(6, 34 + i * 36)
		z.size = Vector2(br - 12.0, 34)
		z.mouse_filter = Control.MOUSE_FILTER_STOP
		p.add_child(z)
		var hov := [false]
		z.draw.connect(func():
			if hov[0]:
				z.draw_rect(Rect2(Vector2.ZERO, z.size), Color(1, 0.83, 0.42, 0.18)))
		z.mouse_entered.connect(func(): hov[0] = true; z.queue_redraw())
		z.mouse_exited.connect(func(): hov[0] = false; z.queue_redraw())
		text(z, String(aktionen[i][0]), Vector2(8, 7), inter6(), fs(13), Color("f3e3b5"))
		var tat: Callable = aktionen[i][1]
		z.gui_input.connect(func(e):
			if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
				FZier.verbraucht()
				m.queue_free()
				tat.call())

## Radialverlauf über einem Rundrechteck (Fächer aus der Mitte)
static func radial_rund(c: CanvasItem, r: Rect2, rad: float, a: Color, b: Color) -> void:
	var pts := rundrechteck(r, rad, 4)
	var m := r.get_center()
	var rx := r.size.x * 0.5 * sqrt(2.0)
	var ry := r.size.y * 0.5 * sqrt(2.0)
	var cols: Array[Color] = []
	for p in pts:
		cols.append(a.lerp(b, clampf(sqrt(pow((p.x - m.x) / rx, 2.0) + pow((p.y - m.y) / ry, 2.0)), 0.0, 1.0)))
	for i in pts.size():
		var j := (i + 1) % pts.size()
		c.draw_polygon(PackedVector2Array([m, pts[i], pts[j]]), PackedColorArray([a, cols[i], cols[j]]))

## Rundrechteck mit Rand (außen Randfarbe, innen Füllung); füllung: Callable(c, rect, rad) oder null
static func rund_mit_rand(c: CanvasItem, r: Rect2, rad: float, rand: Color, rand_b: float, fuelle: Callable) -> void:
	c.draw_colored_polygon(rundrechteck(r, rad, 4), rand)
	var ri := Rect2(r.position + Vector2(rand_b, rand_b), r.size - Vector2(rand_b, rand_b) * 2.0)
	fuelle.call(c, ri, maxf(rad - rand_b, 1.0))

## Das Gegenstandsfach der Handelsfenster (.hfach): Rand #4a3a22, radialer Grund, Bild, Menge oben links
static func hfach(c: CanvasItem, pos: Vector2, seite: float, id: String, n: int, bild_px: float, menge_gr: int) -> void:
	var r := Rect2(pos, Vector2(seite, seite))
	rund_mit_rand(c, r, 4.4, Color("4a3a22"), 1.0, func(cc, ri, rad): radial_rund(cc, ri, rad, Color("2e2416"), Color("140e08")))
	var o := (seite - bild_px) * 0.5
	c.draw_texture_rect(ding_tex(id), Rect2(pos + Vector2(o, o), Vector2(bild_px, bild_px)), false)
	if n > 1:
		schreibe(c, zahl(n), pos + Vector2(3.2, 1.0), inter6(), menge_gr, Color("ffe066"), true)
