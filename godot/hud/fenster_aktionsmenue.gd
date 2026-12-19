extends Control
## Aktionsmenü (lange drücken / Rechtsklick auf Gegner, NPC, Gegenstand, Boden) im Theme-Look: nachgebaut nach .ez-aktionen (index.html) und
## aktionsmenue.ts – Pergamentkasten (aus dem Original gebacken, Theme „MenueRahmen“), je Ziel eine Kopfzeile (Farbpunkt, Name, Level), die Aktionen
## als dunkle Zeilen („MenueKnopf“) mit Symbol; Boden-Gegenstände als Liste (aufheben + Lupe) mit goldener Zeile „Alles aufheben“ („MenueHaupt“).
## Klick auf eine Aktion führt sie aus und schließt; Klick daneben oder Esc schließt. Nur Theme, keine Einzel-Stile.
## Öffnen: hud.fenster_oeffnen("aktionsmenue", "aktionsmenue", daten). `daten`:
##   x, y: Bildschirmpunkt des Ziels in HUD-Einheiten; hud_size: Größe der HUD-Fläche; gruppen: Array je Ziel
##   {kopf, farbe: Color|String (Punkt), lv: {text, farbe}, liste: bool, aktionen: [{text, sym, tat: Callable, farbe, anzahl, lupe: Callable, haupt}]}
## sym = Emoji wie im Live-Spiel (Bilder hud/bilder/am_sym_<Codepunkte>.png). Farben je Art: figur #ffd86a, spieler #fff, objekt #7fd4ff, gegner #ff8a6a, ding #ff9a2e.
## Besitzer: HUD.
signal schliessen
static func titel() -> String: return "Aktionsmenü"
static func groesse() -> Vector2: return Vector2(300, 300)
const FARBE := {"figur": Color("ffd86a"), "spieler": Color("ffffff"), "objekt": Color("7fd4ff"), "gegner": Color("ff8a6a"), "ding": Color("ff9a2e")}
const CSS := 3.0                 ## Bildpunkte je CSS-Punkt
const PAD := 42.0                ## 14 CSS-Punkte Schatten rund um den Kasten (im Rahmenbild)
const RAND := 12.0               ## 4 CSS-Punkte Rand im Knopfbild
static var _merk: Dictionary = {}
var daten: Dictionary = {}
var _zu := false
var _kasten: Control
var _rect_hud := Rect2()

func _ready() -> void:
	theme = Riftmere.theme()
	if daten.is_empty():
		daten = _merk
	if daten.is_empty():
		var d = Spielzustand.get("aktionsmenue")
		daten = d if d is Dictionary else {}
	_merk = daten
	var hud: Vector2 = daten.get("hud_size", Vector2(2000, 923))
	size = hud
	mouse_filter = Control.MOUSE_FILTER_STOP     # Klick daneben schließt (und geht nicht an die Welt durch)
	var gruppen: Array = []
	for g in daten.get("gruppen", []):
		if (g.get("aktionen", []) as Array).size() > 0:
			gruppen.append(g)
	var cinzel: Font = load("res://hud/schrift/cinzel-latin-600-normal.woff2")
	# ── Maße in CSS-Punkten (.ez-aktionen: Rand 2 + Innenabstand 5, Zeile 30 hoch, Abstand 3, Kopf 26, folgender Kopf +6) ──
	var inn := Werte.zahl("fenster.aktionsmenue.breite_min", 176.0) - 14.0
	for g in gruppen:
		for a in g.get("aktionen", []):
			var w := 7.0 + 18.0 + 8.0 + cinzel.get_string_size(Tx.t(String(a.get("text", ""))), HORIZONTAL_ALIGNMENT_LEFT, -1, 39).x / CSS + 7.0
			inn = maxf(inn, w)
	var breite := minf(inn, Werte.zahl("fenster.aktionsmenue.breite_max", 266.0)) + 14.0
	var zeilenhoehe := clampf(Werte.zahl("fenster.aktionsmenue.zeilenhoehe", 30.0), 30.0, 40.0)
	var abstand := clampf(Werte.zahl("fenster.aktionsmenue.abstand", 3.0), 2.0, 8.0)
	var y := 7.0
	var zeilen: Array = []
	var erster := true
	for g in gruppen:
		if String(g.get("kopf", "")) != "":
			if not erster:
				y += clampf(Werte.zahl("fenster.aktionsmenue.gruppenabstand", 6.0), 2.0, 12.0)
			zeilen.append(["kopf", g, y])
			y += Werte.zahl("fenster.aktionsmenue.kopf_hoehe", 27.3)
			erster = false
		elif not erster:
			zeilen.append(["trenn", g, y + 6.0])
			y += 9.0
		var akt: Array = g.get("aktionen", [])
		if g.get("liste", false):
			for a in akt:
				if not a.get("haupt", false):
					y += abstand
					zeilen.append(["ding", a, y])
					y += zeilenhoehe
			for a in akt:
				if a.get("haupt", false):
					y += abstand
					zeilen.append(["haupt", a, y])
					y += zeilenhoehe
		else:
			for a in akt:
				y += abstand
				zeilen.append(["knopf", a, y])
				y += zeilenhoehe
	var hoehe := y + 7.0
	# ── Platz: am Punkt, leicht darunter (oder darüber), im Bild halten (aktionsmenue.ts) ──
	var css_hud := 923.0 / 393.0                                  # HUD-Einheiten je CSS-Punkt
	var W := hud.x / css_hud
	var H := hud.y / css_hud
	var px := float(daten.get("x", hud.x * 0.5)) / css_hud
	var py := float(daten.get("y", hud.y * 0.5)) / css_hud
	var rand := clampf(Werte.zahl("fenster.aktionsmenue.rand", 6.0), 2.0, 16.0)
	var versatz := clampf(Werte.zahl("fenster.aktionsmenue.versatz", 10.0), 0.0, 30.0)
	var mx := clampf(px - breite * 0.5, rand, maxf(rand, W - breite - rand))
	var my := maxf(rand, py - hoehe - versatz) if py + versatz + hoehe > H - rand else py + versatz
	_rect_hud = Rect2(Vector2(mx, my) * css_hud, Vector2(breite, hoehe) * css_hud)
	# Kasten: Container in Bildpunkten, Ursprung = linke obere Ecke des Kastens (Schatten ragt PAD heraus)
	_kasten = Control.new()
	_kasten.position = Vector2(mx, my) * css_hud
	_kasten.scale = Vector2(Riftmere.PX, Riftmere.PX)
	_kasten.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_kasten)
	var rahmen := Panel.new()
	rahmen.theme_type_variation = "MenueRahmen"
	rahmen.position = Vector2(-PAD, -PAD)
	rahmen.size = Vector2(breite * CSS + 2.0 * PAD, hoehe * CSS + 2.0 * PAD)
	rahmen.mouse_filter = Control.MOUSE_FILTER_STOP
	_kasten.add_child(rahmen)
	for z in zeilen:
		match String(z[0]):
			"kopf": _kopf(z[1], z[2], breite)
			"trenn": _trenn(z[2], breite)
			"knopf": _knopf(z[1], Rect2(7.0, z[2], breite - 14.0, zeilenhoehe), false)
			"haupt": _knopf(z[1], Rect2(7.0, z[2], breite - 14.0, zeilenhoehe), true)
			"ding":
				var a: Dictionary = z[1]
				if a.has("lupe") and a["lupe"] != null:
					_knopf(a, Rect2(7.0, z[2], breite - 14.0 - 33.0, zeilenhoehe), false)
					_knopf({"text": "", "sym": "🔍", "tat": a["lupe"]}, Rect2(breite - 7.0 - 30.0, z[2], 30.0, zeilenhoehe), false)
				else:
					_knopf(a, Rect2(7.0, z[2], breite - 14.0, zeilenhoehe), false)

func _farbe(v, vorgabe: Color) -> Color:
	if v is Color:
		return v
	if v is String and String(v) != "":
		return Color(String(v))
	return vorgabe

func _kopf(g: Dictionary, y: float, breite: float) -> void:
	var f := _farbe(g.get("farbe"), FARBE["objekt"])
	var punkt := Control.new()
	punkt.position = Vector2(17.7, y + 19.0 - 6.7) * CSS - Vector2(13.5, 13.5)
	punkt.size = Vector2(27, 27)
	punkt.mouse_filter = Control.MOUSE_FILTER_IGNORE
	punkt.draw.connect(func():
		punkt.draw_circle(Vector2(13.5, 13.5), 15.0, Color(0, 0, 0, 0.4))
		punkt.draw_circle(Vector2(13.5, 13.5), 13.5, f))
	_kasten.add_child(punkt)
	var l := Label.new()
	l.theme_type_variation = "MenueKopf"
	l.text = Tx.t(String(g.get("kopf", "")))
	l.position = Vector2(28.7 * CSS, (y + 3.0) * CSS)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_kasten.add_child(l)
	if g.has("lv"):
		var lx := l.position.x + l.get_theme_font("font").get_string_size(l.text, HORIZONTAL_ALIGNMENT_LEFT, -1, 39).x + 24.0
		var grund := Panel.new()
		grund.theme_type_variation = "MenueLvGrund"
		var lt := Label.new()
		lt.theme_type_variation = "MenueLv"
		lt.text = Tx.t(String(g["lv"].get("text", "")))
		lt.add_theme_color_override("font_color", _farbe(g["lv"].get("farbe"), Color.WHITE))
		lt.position = Vector2(18, 3)
		lt.mouse_filter = Control.MOUSE_FILTER_IGNORE
		grund.add_child(lt)
		grund.position = Vector2(lx, (y + 3.0) * CSS)
		grund.size = Vector2(lt.get_theme_font("font").get_string_size(lt.text, HORIZONTAL_ALIGNMENT_LEFT, -1, 34).x + 36.0, 54)
		grund.mouse_filter = Control.MOUSE_FILTER_IGNORE
		_kasten.add_child(grund)
	_trenn(y + 26.3, breite, true)

func _trenn(y: float, breite: float, unter_kopf := false) -> void:
	var t := Panel.new()
	t.theme_type_variation = "MenueTrenn"
	t.position = Vector2(4.0 if not unter_kopf else 6.0, y) * CSS
	t.size = Vector2(breite - (8.0 if not unter_kopf else 12.0), 1.0) * CSS
	t.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_kasten.add_child(t)

static func symbol_bild(sym: String) -> Texture2D:
	var teile: Array = []
	for c in sym:
		var cp := c.unicode_at(0)
		if cp != 0xFE0F:
			teile.append("%x" % cp)
	var pfad := "res://hud/bilder/am_sym_%s.png" % "-".join(teile)
	return load(pfad) if ResourceLoader.exists(pfad) else null

func _knopf(a: Dictionary, r: Rect2, haupt: bool) -> void:
	var b := Button.new()
	b.theme_type_variation = "MenueHaupt" if haupt else "MenueKnopf"
	b.focus_mode = Control.FOCUS_NONE
	b.alignment = HORIZONTAL_ALIGNMENT_CENTER if haupt else HORIZONTAL_ALIGNMENT_LEFT
	var rr := r
	rr.position *= CSS
	rr.size *= CSS
	if not haupt:
		rr = rr.grow(RAND)      # gebackenes Knopfbild mit 4 CSS-Punkten Rand
	b.position = rr.position
	b.size = rr.size
	var text := Tx.t(String(a.get("text", "")))
	b.text = text
	if a.get("farbe") != null:
		b.add_theme_color_override("font_color", _farbe(a["farbe"], Color("f3e3b5")))
	var tat: Callable = a.get("tat", Callable())
	b.pressed.connect(func():
		_schliessen()
		if tat.is_valid():
			tat.call())
	_kasten.add_child(b)
	var sym := String(a.get("sym", ""))
	if sym != "" and not haupt:
		var tex := symbol_bild(sym)
		if tex != null:
			var im := TextureRect.new()
			im.texture = tex
			im.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			im.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			im.size = Vector2(18, 18) * CSS
			im.position = Vector2(r.position.x + 8.0, r.position.y + (r.size.y - 18.0) * 0.5) * CSS
			im.mouse_filter = Control.MOUSE_FILTER_IGNORE
			im.material = FZier.entsaettigt_material()
			_kasten.add_child(im)
	if int(a.get("anzahl", 0)) > 1:
		var m := Label.new()
		m.theme_type_variation = "MenueMenge"
		m.text = "×%d" % int(a["anzahl"])
		m.position = Vector2(r.end.x - 30.0, r.position.y + (r.size.y - 18.0) * 0.5) * CSS
		m.mouse_filter = Control.MOUSE_FILTER_IGNORE
		_kasten.add_child(m)

func _schliessen() -> void:
	if _zu:
		return
	_zu = true
	_merk = {}
	schliessen.emit()

func _gui_input(e: InputEvent) -> void:
	if e is InputEventMouseButton and e.pressed:
		_schliessen()
		accept_event()

func _input(e: InputEvent) -> void:
	if _zu:
		return
	if e is InputEventKey and e.pressed and (e as InputEventKey).keycode == KEY_ESCAPE:
		get_viewport().set_input_as_handled()
		_schliessen()

static func testdaten(art: String) -> Dictionary:
	var leer := Callable()
	return {"x": 1027.0, "y": 290.0, "gruppen": [
		{"kopf": "Gerold", "farbe": FARBE["figur"], "aktionen": [{"text": "Sprechen", "sym": "💬", "tat": leer}, {"text": "Laden ansehen", "sym": "🛒", "tat": leer}]},
		{"kopf": "", "aktionen": [{"text": "Hierhin gehen", "sym": "👣", "tat": leer}]}]}
