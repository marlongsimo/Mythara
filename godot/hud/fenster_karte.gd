extends Control
## Weltkarte des Live-Spiels (uebersicht.ts + kartenebene.ts, #ez-uebersicht): Vollbild-Karte mit Legende links, Namen und Symbolen nach Zoomstufe (Welt · Gegend · Nah),
## Titelpille „Karte · Waldmark“, Zoomknöpfen mit Stufenanzeige, „Du bist hier“. Ziehen verschiebt, Mausrad/+/− zoomt, ◎ springt zum eigenen Standort.
## Bilder: hud/bilder/karte_gegend.webp (aus den Regionsbildern karte2-<id>.webp der Welt-Pipeline zusammengesetzt, 1,2 px je Feld), karte_welt.webp (Stufe „Welt“),
## hud/bilder/karte/<symbol>.webp. Daten: hud/daten/karte.json (Ortsnamen aus welt/ortsnamen.json, Symbole aus welt.json, Läden/Banken aus shared/laeden.ts, bank.ts).
## Eigene Stelle: Spielzustand.held.pos (Felder), sonst Waldmark-Marktplatz. Besitzer: Godot-HUD, Rolle Karte.
signal zaehler(text: String)
signal schliessen
static func titel() -> String: return "Karte"
static func groesse() -> Vector2: return Vector2(4, 4)
static func position(_hud: Vector2) -> Vector2: return Vector2(-50, -50)

var STUFEN := [
	clampf(Werte.zahl("fenster.karte.zoom_welt", 0.4), 0.3, 0.7),
	clampf(Werte.zahl("fenster.karte.zoom_gegend", 1.2), 0.8, 2.0),
	clampf(Werte.zahl("fenster.karte.zoom_nah", 4.0), 2.5, 6.0)
]          ## Bildpunkte je Feld
var MASS := [
	clampf(Werte.zahl("fenster.karte.symbol_welt", 0.55), 0.4, 0.8),
	clampf(Werte.zahl("fenster.karte.symbol_gegend", 0.75), 0.5, 1.1),
	clampf(Werte.zahl("fenster.karte.symbol_nah", 1.0), 0.7, 1.4)
]          ## Symbol-/Namensmaß je Stufe (--wkm)
const STUFEN_NAME := ["Welt", "Gegend", "Nah"]
const ARTEN := [
	{"id": "orte", "text": "Orte", "ab": 0, "sym": []},
	{"id": "bank", "text": "Bank", "ab": 0, "sym": ["bank"]},
	{"id": "dungeon", "text": "Dungeon · Boss", "ab": 0, "sym": ["dungeon"]},
	{"id": "stein", "text": "Splittersteine", "ab": 0, "sym": ["splitterstein", "splitterstein_gebunden"]},
	{"id": "laden", "text": "Läden", "ab": 1, "sym": ["handwerkshaendler", "waffenhaendler", "ausruestungshaendler", "traenkehaendler", "essenhaendler", "troedler", "friseur", "taverne", "faehre"]},
	{"id": "handwerk", "text": "Handwerk", "ab": 1, "sym": ["amboss", "ofen", "werkbank", "bindestein"]},
	{"id": "kochen", "text": "Kochstellen", "ab": 1, "sym": ["kochstelle"]},
	{"id": "rohstoff", "text": "Holz · Erz · Fisch", "ab": 1, "sym": ["holzfaellerei", "mine", "fanggrund"]},
]
const GOLD := Color("d9ad55")
static var SCHRIFT_ICH := Werte.ganz("fenster.karte.schrift_ich", 11)       ## „Du bist hier“
static var SCHRIFT_SCHILD := Werte.ganz("fenster.karte.schrift_schild", 13)   ## Ortsschild
static var SCHRIFT_STUFE := Werte.ganz("fenster.karte.schrift_stufe", 10)     ## Zoomstufen
static var SCHRIFT_LISTE := Werte.ganz("fenster.karte.schrift_liste", 12)     ## Suche und Trefferliste
static var SCHRIFT_ZAHL := Werte.ganz("fenster.karte.schrift_zahl", 11)       ## Zahlen in der Trefferliste
const CS := 923.0 / 393.0                 ## HUD-Einheiten je CSS-Punkt (Handy quer)
const PT := 1.0 / 3.0                     ## Theme-Bilder: Bildpunkte → CSS-Punkte

static var _daten := {}
var _hud: Control
var _w := 2000.0
var _h := 923.0
var _stufe := 1
var _mitte := Vector2(6448, 6437.5)
var _ich := Vector2(6448, 6437.5)
var _aus := {}
var _flaeche: Control
var _tex_gegend: Texture2D
var _tex_welt: Texture2D
var _symtex := {}
var _namen: Array = []
var _drag := false
var _drag_start := Vector2.ZERO
var _drag_weg := 0.0
var _schild := ""
var _schild_pos := Vector2.ZERO
var _schild_zeit := 0.0
var _legende: Control
var _stufen_ctl: Control
var _kopf: Control
var _suche: LineEdit
var _treffer: Control

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	var lf := get_parent().get_parent() as Control
	for c in lf.get_children():
		if c != get_parent():
			c.visible = false
	_hud = GhHilfe.hud_von(self)
	if _hud == null:
		return
	GhHilfe.schriften_fein()
	_w = _hud.size.x / CS
	_h = _hud.size.y / CS   # Phone: Handy-Maße in CSS-Punkten (852 × 393), die Wurzel skaliert in die HUD-Einheiten
	if _daten.is_empty():
		var f := FileAccess.open("res://hud/daten/karte.json", FileAccess.READ)
		if f:
			_daten = JSON.parse_string(f.get_as_text())
	_tex_gegend = load("res://hud/bilder/karte_gegend.webp")
	_tex_welt = load("res://hud/bilder/karte_welt.webp")
	var hp = GhHilfe.zustand("held")
	_ich = Vector2(_daten.ich[0], _daten.ich[1])
	if hp is Dictionary and hp.get("pos") is Vector2:
		# Spielzustand rechnet in Godot-Feldern (Netz.URSPRUNG 6400/6400); nur übernehmen, wenn es auf der Weltkarte liegt
		var w: Vector2 = hp.get("pos") + Vector2(6400, 6400)
		if Rect2(5952, 4960, 2400, 3168).has_point(w):
			_ich = w
	_mitte = _ich
	_namen_vorbereiten()
	_wurzel_bauen()

func _exit_tree() -> void:
	if _flaeche != null and is_instance_valid(_flaeche):
		_flaeche.get_parent().queue_free()

func _symbol(s: String) -> Texture2D:
	if not _symtex.has(s):
		var p := "res://hud/bilder/karte/%s.webp" % s
		_symtex[s] = load(p) if ResourceLoader.exists(p) else null
	return _symtex[s]

static func _rang(art: String) -> String:
	if art.contains("Stadt"):
		return "stadt"
	if art.contains("Dorf") or art.contains("Gehöft") or art.contains("Ruineninsel"):
		return "dorf"
	if art.contains("Landschaft") or art.contains("Wald") or art.contains("Tal"):
		return "land"
	return "klein"

func _namen_vorbereiten() -> void:
	_namen = []
	for g in _daten.gebiete:
		_namen.append({"name": g.name, "art": g.art, "x": g.schrift[0], "y": g.schrift[1], "grenze": g.get("grenze", null)})
	for p in _daten.orte:
		_namen.append({"name": p.name, "art": p.art, "x": p.x, "y": p.y, "grenze": null})

static func _zeige_name(art: String, st: int) -> bool:
	var r := _rang(art)
	return r == "stadt" or (r == "land" and st <= 1) or (r == "dorf" and st >= 1) or st == 2

func _art_von(s: String) -> Dictionary:
	for a in ARTEN:
		if s in a.sym:
			return a
	return ARTEN[4]

func _zahl(id: String) -> int:
	if id == "orte":
		var n := 0
		for q in _namen:
			if _zeige_name(q.art, _stufe):
				n += 1
		return n
	var n := 0
	for s in alle_symbole(_daten):
		if _art_von(s.s).id == id:
			n += 1
	return n

# ── Aufbau ──────────────────────────────────────────────────────────────────
func _wurzel_bauen() -> void:
	var wurzel := Control.new()
	wurzel.size = Vector2(_w, _h)
	wurzel.scale = Vector2(CS, CS)
	wurzel.mouse_filter = Control.MOUSE_FILTER_STOP
	_hud.add_child(wurzel)
	var bg := ColorRect.new()
	bg.color = Color("0c0906")
	bg.size = wurzel.size
	bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	wurzel.add_child(bg)
	_flaeche = Control.new()
	_flaeche.size = wurzel.size
	_flaeche.clip_contents = true
	_flaeche.mouse_filter = Control.MOUSE_FILTER_STOP
	_flaeche.draw.connect(_zeichnen)
	_flaeche.gui_input.connect(_eingabe)
	wurzel.add_child(_flaeche)
	_legende_bauen(wurzel)
	_kopf = Control.new()
	_kopf.size = wurzel.size
	_kopf.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_kopf.draw.connect(_kopf_zeichnen)
	wurzel.add_child(_kopf)
	_knoepfe_bauen(wurzel)
	_flaeche.queue_redraw()
	_kopf.queue_redraw()

## aktueller Maßstab (Bildpunkte je Feld): beim Zwei-Finger-Zoomen fließend, sonst die Stufe
func _z() -> float:
	return _z_live if _z_live > 0.0 else float(STUFEN[_stufe])

func _px(f: Vector2) -> Vector2:
	var z: float = _z()
	return Vector2(_w * 0.5, _h * 0.5) + (f - _mitte) * z

func _zeichnen() -> void:
	var z: float = _z()
	var f := _flaeche
	# Karten-Bilder
	if _stufe == 0:
		var p := _px(Vector2(5952, 4960))
		f.draw_texture_rect(_tex_welt, Rect2(p, Vector2(2400, 3168) * z), false)
		# Regionen der Gegend-Karte liegen im Weltbild schon drin
	else:
		# Das Gegend-Bild deckt nur 1500 × 1000 Felder ab: darunter das Weltbild, sonst bleibt es nördlich und südlich schwarz
		var pw := _px(Vector2(5952, 4960))
		f.draw_texture_rect(_tex_welt, Rect2(pw, Vector2(2400, 3168) * z), false)
		var p2 := _px(Vector2(_daten.x0, _daten.y0))
		if _stufe == 1 or true:
			f.draw_texture_rect(_tex_gegend, Rect2(p2, Vector2(1500, 1000) * z), false)
	var m: float = MASS[_stufe]
	var sicht := Rect2(-_w * 0.6, -_h * 0.6, _w * 2.2, _h * 2.2)
	# Symbole
	var gruppen: Array = []
	var rohe: Array = []
	var R: float = (clampf(Werte.zahl("fenster.karte.gruppe_nah", 26.0), 16.0, 45.0) if _stufe == 2 else clampf(Werte.zahl("fenster.karte.gruppe_fern", 34.0), 20.0, 60.0)) * m
	for q in alle_symbole(_daten):
		var a := _art_von(q.s)
		if a.ab > _stufe or _aus.has(a.id):
			continue
		var p3 := _px(Vector2(q.x, q.y))
		if not sicht.has_point(p3):
			continue
		if _stufe == 1 and a.id == "rohstoff":
			var gefunden := false
			for g in rohe:
				if g.s[0] == q.s and g.p.distance_to(p3) < R * clampf(Werte.zahl("fenster.karte.rohstoff_faktor", 1.4), 1.0, 2.5):
					g.n += 1
					gefunden = true
					break
			if not gefunden:
				rohe.append({"p": p3, "s": [q.s], "n": 1})
			continue
		var gef := false
		for g in gruppen:
			if g.p.distance_to(p3) < R:
				g.n += 1
				if not (q.s in g.s):
					g.s.append(q.s)
				gef = true
				break
		if not gef:
			gruppen.append({"p": p3, "s": [q.s], "n": 1})
	for g in rohe:
		_sym_zeichnen(g.p, g.s[0], 18.0 * m, 13.0 * m, GOLD if false else Color("8fbf6a"), 1.2 * m, ("×%d" % g.n) if g.n > 1 else "", Color("bfe39a"), 8.5 * m, 0.92)
	for g in gruppen:
		var gross := _stufe == 0
		_sym_zeichnen(g.p, g.s[0], (30.0 if gross else 24.0) * m, (22.0 if gross else 18.0) * m, GOLD, 1.5 * m, ("+%d" % (g.s.size() - 1)) if g.s.size() > 1 else "", Color("ffd36a"), 9.5 * m, 1.0)
	# Namen
	if not _aus.has("orte"):
		var ord := {"stadt": 0, "land": 1 if _stufe == 0 else 2, "dorf": 3 if _stufe == 0 else 1, "klein": 4}
		var sortiert := _namen.duplicate()
		sortiert.sort_custom(func(a, b): return ord[_rang(a.art)] < ord[_rang(b.art)])
		var belegt: Array = []
		for n in sortiert:
			if not _zeige_name(n.art, _stufe):
				continue
			var r := _rang(n.art)
			var ueber: bool = _stufe >= 1 and n.grenze != null and (r == "stadt" or r == "dorf")
			var p4 := _px(Vector2(n.x, n.grenze[1] if ueber else n.y))
			if ueber:
				p4.y -= 14.0
			elif _stufe == 0 and r == "stadt":
				p4.y -= 18.0
			if not sicht.has_point(p4):
				continue
			var rect := _name_zeichnen(f, Tx.t(String(n.name)), r, p4, m, belegt)
			if rect.size != Vector2.ZERO:
				belegt.append(rect)
			if _stufe == 0 and r == "stadt" and rect.size != Vector2.ZERO:
				var d := p4 + Vector2(0, 18)
				f.draw_circle(d, 3.5 * 2.0 * m, Color("ffd36a"))
				f.draw_arc(d, 7.0 * m, 0, TAU, 20, Color("3a2a12"), 1.5)
	# eigener Standort
	var ip := _px(_ich)
	if Rect2(0, 0, _w, _h).has_point(ip):
		f.draw_circle(ip, 12.0, Color(1.0, 0.83, 0.3, 0.22))
		f.draw_circle(ip, 9.0, Color.WHITE)
		f.draw_circle(ip, 7.0, Color("ffd34d"))
		var t := Tx.t("Du bist hier")
		var fo := SStil.klein()
		var tw := fo.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, SCHRIFT_ICH).x
		var bw := tw + 12.0
		var br := Rect2(ip + Vector2(-bw * 0.5, 14), Vector2(bw, 18))
		f.draw_rect(br, Color(15.0 / 255.0, 30.0 / 255.0, 55.0 / 255.0, 0.85))
		f.draw_rect(br, Color("4fa3ff"), false, 1.0)
		f.draw_string(fo, br.position + Vector2(6, 13), t, HORIZONTAL_ALIGNMENT_LEFT, -1, SCHRIFT_ICH, Color.WHITE)
	if _schild != "":
		var fo2 := SStil.klein()
		var tw2 := fo2.get_string_size(_schild, HORIZONTAL_ALIGNMENT_LEFT, -1, SCHRIFT_SCHILD).x
		var r2 := Rect2(_schild_pos + Vector2(-tw2 * 0.5 - 10, -34), Vector2(tw2 + 20, 26))
		GhHilfe.runde(f, r2.grow(1.0), 9.0, GOLD)
		GhHilfe.runde(f, r2, 8.0, Color(20.0 / 255.0, 14.0 / 255.0, 8.0 / 255.0, 0.95))
		f.draw_string(fo2, r2.position + Vector2(10, 18), _schild, HORIZONTAL_ALIGNMENT_LEFT, -1, SCHRIFT_SCHILD, Color("fff3d2"))

func _sym_zeichnen(p: Vector2, s: String, d: float, bild: float, ring: Color, ringb: float, badge: String, badge_f: Color, badge_g: float, alpha: float) -> void:
	var f := _flaeche
	var r := d * 0.5
	f.draw_circle(p, r + ringb * 2.0, Color(0, 0, 0, 0.45 * alpha))
	f.draw_circle(p, r + ringb, Color(ring.r, ring.g, ring.b, alpha))
	f.draw_circle(p, r, Color("3a2a14"))
	f.draw_circle(p, r * 0.55, Color("1c140a"))
	var t := _symbol(s)
	if t != null:
		f.draw_texture_rect(t, Rect2(p - Vector2(bild, bild) * 0.5, Vector2(bild, bild)), false, Color(1, 1, 1, alpha))
	if badge != "":
		var fo := SStil.klein()
		var gi := maxi(7, roundi(badge_g))
		var tw := fo.get_string_size(badge, HORIZONTAL_ALIGNMENT_LEFT, -1, gi).x
		var br := Rect2(p + Vector2(r - 1.0 + 7.0 * 0 - tw * 0.5 + 3.0, -r - 6.0 * 0.0 - 2.0), Vector2(tw + 6.0, badge_g + 2.0))
		GhHilfe.runde(f, br, 6.0, badge_f)
		f.draw_string(fo, br.position + Vector2(3, badge_g), badge, HORIZONTAL_ALIGNMENT_LEFT, -1, gi, Color("1a1208"))

func _name_zeichnen(f: Control, text: String, rang: String, p: Vector2, m: float, belegt: Array) -> Rect2:
	var fo: Font
	var gr: float
	var farbe: Color
	var em := 0.0
	match rang:
		"stadt":
			fo = SStil.titel()
			gr = 15.0 * m
			farbe = Color("ffe7a8")
			em = 0.05
		"dorf":
			fo = SStil.titel()
			gr = 12.0 * m
			farbe = Color("fff3d2")
		"land":
			fo = load("res://hud/schrift/cormorant-garamond-latin-400-italic.woff2")
			gr = 14.0 * m
			farbe = Color(0.953, 0.902, 0.769, 0.88)
			em = 0.12
		_:
			fo = Stil.schrift_text()
			gr = 11.0 * m
			farbe = Color("f0e4c8")
	var gi := maxi(6, roundi(gr))
	var font := GhHilfe.fv(fo, gi, em)
	var tw := font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, gi).x
	var th := font.get_height(gi)
	var rect := Rect2(p - Vector2(tw * 0.5, th * 0.5), Vector2(tw, th))
	for b in belegt:
		if rect.position.x < b.end.x + 6.0 and rect.end.x > b.position.x - 6.0 and rect.position.y < b.end.y + 2.0 and rect.end.y > b.position.y - 2.0:
			return Rect2()
	var base := rect.position + Vector2(0, font.get_ascent(gi))
	f.draw_string_outline(font, base + Vector2(0, 1), text, HORIZONTAL_ALIGNMENT_LEFT, -1, gi, 3, Color(0, 0, 0, 0.75))
	f.draw_string(font, base, text, HORIZONTAL_ALIGNMENT_LEFT, -1, gi, farbe)
	return rect

# ── Eingabe ─────────────────────────────────────────────────────────────────
## Zwei Finger (Nutzer 16.12.): auseinander/zusammen zoomt fließend, beim Loslassen rastet die Karte auf die nächste der drei Stufen ein
var _finger := {}            # Index -> Lage
var _z_live := 0.0           # fließender Maßstab während des Zwei-Finger-Zooms (0 = keiner)
var _pinch_ab := 0.0         # Abstand der Finger beim Beginn
var _pinch_z := 0.0          # Maßstab beim Beginn
func _finger_ereignis(e: InputEvent) -> bool:
	if e is InputEventScreenTouch:
		if e.pressed:
			_finger[e.index] = e.position
		else:
			_finger.erase(e.index)
		if _finger.size() == 2:
			var p: Array = _finger.values()
			_pinch_ab = maxf(1.0, ((p[0] as Vector2) - (p[1] as Vector2)).length())
			_pinch_z = _z()
			_drag = false
			_drag_weg = 99.0   # kein Tipp beim Loslassen
		elif _finger.size() < 2 and _z_live > 0.0:
			_einrasten()
		return true
	if e is InputEventScreenDrag:
		_finger[e.index] = e.position
		if _finger.size() >= 2 and _pinch_ab > 0.0:
			var p: Array = _finger.values()
			var a: float = (p[0] - p[1]).length()
			_z_live = clampf(_pinch_z * a / _pinch_ab, float(STUFEN[0]) * 0.7, float(STUFEN[STUFEN.size() - 1]) * 1.4)
			_flaeche.queue_redraw()
			return true
	return false

## auf die nächste Stufe (im logarithmischen Maß) einrasten
func _einrasten() -> void:
	var best := _stufe
	var bd := INF
	for i in STUFEN.size():
		var d := absf(log(_z_live) - log(float(STUFEN[i])))
		if d < bd:
			bd = d
			best = i
	_z_live = 0.0
	_pinch_ab = 0.0
	if best != _stufe:
		_stufe = best
		_neu_bauen()
	else:
		_flaeche.queue_redraw()

func _eingabe(e: InputEvent) -> void:
	if _finger_ereignis(e):
		return
	if _finger.size() >= 2:
		return   # zweiter Finger: die nachgebildete Maus nicht als Ziehen/Tipp werten
	if e is InputEventMouseButton:
		if e.button_index == MOUSE_BUTTON_LEFT:
			if e.pressed:
				_drag = true
				_drag_start = e.position
				_drag_weg = 0.0
				_druck_ab = Time.get_ticks_msec()
			else:
				_drag = false
				if _drag_weg < clampf(Werte.zahl("fenster.karte.ziehweg", 6.0), 2.0, 20.0):
					if Time.get_ticks_msec() - _druck_ab >= int(Werte.zahl("fenster.karte.halten_s", 0.45) * 1000.0):
						_lang(e.position)
					else:
						_tippen(e.position)
		elif e.pressed and e.button_index == MOUSE_BUTTON_WHEEL_UP:
			_zoom(1)
		elif e.pressed and e.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			_zoom(-1)
	elif e is InputEventMouseMotion and _drag:
		_drag_weg += e.relative.length()
		_mitte -= e.relative / _z()
		_flaeche.queue_redraw()

var _druck_ab := 0
## Langdruck auf die Karte (Grundsatz 18.12.): Menü vom Server für die Stelle bzw. den nächsten Kartenpunkt
## {art:"karte", id:"x,y", x, y, punkt?} (Welt-Felder; punkt = Symbol-Art und Name). Ohne Merkmal aktionen_alle oder ohne Einträge: kein Menü.
func _lang(pos: Vector2) -> void:
	var feld: Vector2 = _mitte + (pos - Vector2(_w * 0.5, _h * 0.5)) / _z()
	var ziel := karte_ziel(feld, _punkt_bei(pos))
	var h := GhHilfe.hud_von(self)
	if h == null or not h.has_method("fenster_oeffnen"):
		return
	var p: Vector2 = h.get_local_mouse_position()
	var kopf := String(ziel.get("name", "")) if ziel.has("name") else Tx.t("Karte")
	FigurenMenue.ziel_anhaengen(ziel, [], func(a: Array):
		if not a.is_empty():
			h.fenster_oeffnen("aktionsmenue", "aktionsmenue", {"x": p.x, "y": p.y, "gruppen": [{"kopf": kopf, "farbe": Color("c9a45a"), "aktionen": a}]}))

static func karte_ziel(feld: Vector2, punkt: Dictionary) -> Dictionary:
	var z := {"art": "karte", "id": "%.0f,%.0f" % [feld.x, feld.y], "x": snappedf(feld.x, 0.1), "y": snappedf(feld.y, 0.1)}
	if not punkt.is_empty():
		z["punkt"] = String(punkt.get("s", ""))
		z["name"] = String(punkt.get("n", ""))
	return z

## nächster sichtbarer Kartenpunkt unter dem Finger ({s, n, x, y}) oder {}
func _punkt_bei(pos: Vector2) -> Dictionary:
	var best := clampf(Werte.zahl("fenster.karte.tipp_radius", 14.0), 6.0, 36.0)
	var aus := {}
	for q in alle_symbole(_daten):
		var a := _art_von(q.s)
		if a.ab > _stufe or _aus.has(a.id):
			continue
		var d := _px(Vector2(q.x, q.y)).distance_to(pos)
		if d < best:
			best = d
			aus = {"s": String(q.s), "n": Tx.t(String(q.get("n", _daten.symbolNamen.get(q.s, q.s)))), "x": q.x, "y": q.y}
	return aus

func _tippen(pos: Vector2) -> void:
	_schild = ""
	var best := clampf(Werte.zahl("fenster.karte.tipp_radius", 14.0), 6.0, 36.0)
	for q in alle_symbole(_daten):
		var a := _art_von(q.s)
		if a.ab > _stufe or _aus.has(a.id):
			continue
		var p := _px(Vector2(q.x, q.y))
		var d := p.distance_to(pos)
		if d < best:
			best = d
			_schild = Tx.t(String(q.get("n", _daten.symbolNamen.get(q.s, q.s))))
			_schild_pos = p
	_flaeche.queue_redraw()

func _zoom(r: int) -> void:
	_z_live = 0.0
	var n := clampi(_stufe + r, 0, 2)
	if n != _stufe:
		_stufe = n
		_neu_bauen()

func _neu_bauen() -> void:
	_flaeche.queue_redraw()
	_kopf.queue_redraw()
	_stufen_ctl.queue_redraw()
	_legende_zeilen()

func _hin(f: Vector2) -> void:
	_mitte = f
	_flaeche.queue_redraw()

# ── Chrome (Theme-Look: hud/riftmere.tres, Varianten „Wk…“; gebacken aus dem Original; Maße in CSS-Punkten, Handy quer) ──
## Zeichnet eine Theme-Fläche (Panel-Variante) auf Control c: r = Element in CSS-Punkten, pad = Rand des gebackenen Bildes (CSS-Punkte)
func _stil(c: Control, variante: String, r: Rect2, pad: float) -> void:
	var sb: StyleBox = Riftmere.theme().get_stylebox("panel", variante)
	var pg := r.grow(pad)
	c.draw_set_transform(pg.position, 0.0, Vector2(PT, PT))
	c.draw_style_box(sb, Rect2(Vector2.ZERO, pg.size / PT))
	c.draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)

func _kopf_zeichnen() -> void:
	var k := _kopf
	var t1 := Tx.t("Karte").to_upper()
	var t2 := Tx.t("Waldmark").to_upper()
	var s1 := 16.0
	var s2 := 13.0
	var w1 := SStil.titel().get_string_size(t1, HORIZONTAL_ALIGNMENT_LEFT, -1, int(s1)).x
	var w2 := SStil.titel().get_string_size(t2, HORIZONTAL_ALIGNMENT_LEFT, -1, int(s2)).x
	var bw := 22.0 + w1 + 9.0 + w2 + 22.0
	var r := Rect2((_w - bw) * 0.5, 12, bw, 38)
	_stil(k, "WkKopf", r, 6.0)
	k.draw_string(SStil.titel(), Vector2(r.position.x + 22.0, 37.0), t1, HORIZONTAL_ALIGNMENT_LEFT, -1, int(s1), Color("f3e6c4"))
	k.draw_string(SStil.titel(), Vector2(r.position.x + 22.0 + w1 + 9.0, 36.5), t2, HORIZONTAL_ALIGNMENT_LEFT, -1, int(s2), Color("d8c28e"))

func _rund(wurzel: Control, pos: Vector2, zeichen: String, bei: Callable) -> void:
	var b := Control.new()
	b.position = pos
	b.size = Vector2(44, 44)
	b.mouse_filter = Control.MOUSE_FILTER_STOP
	b.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	b.draw.connect(func():
		_stil(b, "WkRund", Rect2(Vector2.ZERO, b.size), 6.0)
		var c := b.size * 0.5
		var g := Color("ffe08a")
		if zeichen == "+":
			b.draw_line(c + Vector2(-6.5, 0), c + Vector2(6.5, 0), g, 2.2, true)
			b.draw_line(c + Vector2(0, -6.5), c + Vector2(0, 6.5), g, 2.2, true)
		elif zeichen == "-":
			b.draw_line(c + Vector2(-6.5, 0), c + Vector2(6.5, 0), g, 2.2, true)
		elif zeichen == "x":
			b.draw_line(c + Vector2(-6.0, -6.0), c + Vector2(6.0, 6.0), g, 2.6, true)
			b.draw_line(c + Vector2(6.0, -6.0), c + Vector2(-6.0, 6.0), g, 2.6, true)
		else:
			b.draw_arc(c, 10.0, 0, TAU, 28, g, 2.2, true)
			b.draw_arc(c, 5.0, 0, TAU, 20, g, 2.2, true)
			b.draw_circle(c, 1.6, g))
	b.gui_input.connect(func(e: InputEvent):
		if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			FZier.verbraucht()
			bei.call())
	wurzel.add_child(b)

func _knoepfe_bauen(wurzel: Control) -> void:
	var x := _w - 58.0
	_rund(wurzel, Vector2(x, 12), "x", func(): schliessen.emit())
	_rund(wurzel, Vector2(x, 167), "+", func(): _zoom(1))
	_rund(wurzel, Vector2(x, 279), "-", func(): _zoom(-1))
	_rund(wurzel, Vector2(x, 331), "o", func(): _hin(_ich))
	_stufen_ctl = Control.new()
	_stufen_ctl.position = Vector2(x, 219)
	_stufen_ctl.size = Vector2(44, 52)
	_stufen_ctl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_stufen_ctl.draw.connect(func():
		for i in 3:
			_stufen_ctl.draw_circle(Vector2(22, 6 + i * 12), 4.0, Color("ffd36a") if i == _stufe else Color("4a3a22"))
		var t := Tx.t(STUFEN_NAME[_stufe])
		var fo := SStil.klein()
		var tw := fo.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, SCHRIFT_STUFE).x
		_stufen_ctl.draw_string(fo, Vector2((44 - tw) * 0.5, 48), t, HORIZONTAL_ALIGNMENT_LEFT, -1, SCHRIFT_STUFE, Color("c9a24f")))
	wurzel.add_child(_stufen_ctl)
	var hilfe := GhHilfe.label(wurzel, Tx.t("Ziehen zum Verschieben · + / − zoomen · M oder Esc schließt"), Vector2(0, 363.4), Stil.schrift_text(), 12.0, Color(0.8, 0.72, 0.54, 0.8), HORIZONTAL_ALIGNMENT_CENTER, _w)
	hilfe.mouse_filter = Control.MOUSE_FILTER_IGNORE

# ── Legende ───────────────────────────────────────────────────────────
func _legende_bauen(wurzel: Control) -> void:
	_legende = Control.new()
	_legende.position = Vector2(10, 8)
	_legende.size = Vector2(160, _h - 18.0)
	_legende.mouse_filter = Control.MOUSE_FILTER_STOP
	_legende.draw.connect(func(): _stil(_legende, "WkLegende", Rect2(Vector2.ZERO, _legende.size), 6.0))
	wurzel.add_child(_legende)
	var lt := GhHilfe.label(_legende, Tx.t("Legende").to_upper(), Vector2(9, 8), GhHilfe.fv(SStil.titel(), 12.5, 0.06), 12.5, Color("ffe7b0"))
	lt.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var trenn := ColorRect.new()
	trenn.color = Color("5a4528")
	trenn.position = Vector2(9, 33)
	trenn.size = Vector2(142, 1)
	trenn.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_legende.add_child(trenn)
	var such := Control.new()
	such.position = Vector2(9, 38)
	such.size = Vector2(142, 27)
	such.mouse_filter = Control.MOUSE_FILTER_IGNORE
	such.draw.connect(func(): _stil(such, "WkSuche", Rect2(Vector2.ZERO, such.size), 3.0))
	_legende.add_child(such)
	_suche = LineEdit.new()
	_suche.position = Vector2(9, 38)
	_suche.size = Vector2(142, 27)
	_suche.flat = true
	_suche.placeholder_text = Tx.t("Ort suchen …")
	_suche.add_theme_font_override("font", Stil.schrift_text())
	_suche.add_theme_font_size_override("font_size", SCHRIFT_LISTE)
	_suche.add_theme_color_override("font_color", Color("f3e6c4"))
	_suche.add_theme_color_override("font_placeholder_color", Color(0.45, 0.42, 0.38))
	var leer := StyleBoxEmpty.new()
	leer.content_margin_left = 8.0
	_suche.add_theme_stylebox_override("normal", leer)
	_suche.add_theme_stylebox_override("focus", leer)
	_suche.text_changed.connect(_suchen)
	_legende.add_child(_suche)
	_treffer = Control.new()
	_treffer.position = Vector2(9, 66)
	_treffer.visible = false
	_treffer.z_index = 4
	_legende.add_child(_treffer)
	_legende_zeilen()
	# „Du bist hier“
	var hk := Control.new()
	hk.position = Vector2(9, _h - 18.0 - 39.5)
	hk.size = Vector2(142, 31.5)
	hk.mouse_filter = Control.MOUSE_FILTER_STOP
	hk.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	hk.draw.connect(func():
		_stil(hk, "WkHier", Rect2(Vector2.ZERO, hk.size), 3.0)
		var t := Tx.t("Du bist hier")
		var fo := SStil.klein()
		var tw := fo.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, SCHRIFT_LISTE).x + 14.0
		var x0 := (hk.size.x - tw) * 0.5
		var c := Vector2(x0 + 5.0, hk.size.y * 0.5)
		hk.draw_arc(c, 4.8, 0, TAU, 20, Color.WHITE, 1.2, true)
		hk.draw_arc(c, 2.4, 0, TAU, 16, Color.WHITE, 1.2, true)
		hk.draw_string(fo, Vector2(x0 + 14.0, hk.size.y * 0.5 + 4.3), t, HORIZONTAL_ALIGNMENT_LEFT, -1, SCHRIFT_LISTE, Color.WHITE))
	hk.gui_input.connect(func(e: InputEvent):
		if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			FZier.verbraucht()
			_hin(_ich))
	_legende.add_child(hk)

## Text auf Breite w (CSS-Punkte) mit „…“ kürzen (wie text-overflow: ellipsis)
func _kuerzen(t: String, w: float) -> String:
	var fo := Stil.schrift_text()
	if fo.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, SCHRIFT_LISTE).x <= w:
		return t
	while t.length() > 1 and fo.get_string_size(t + "…", HORIZONTAL_ALIGNMENT_LEFT, -1, SCHRIFT_LISTE).x > w:
		t = t.substr(0, t.length() - 1)
	return t + "…"

var _zeilen_ctl: Array = []
func _legende_zeilen() -> void:
	for z in _zeilen_ctl:
		z.queue_free()
	_zeilen_ctl = []
	for i in ARTEN.size():
		var a: Dictionary = ARTEN[i]
		var z := Control.new()
		z.position = Vector2(9, 70 + i * 33.3)
		z.size = Vector2(142, 28.3)
		z.mouse_filter = Control.MOUSE_FILTER_STOP
		z.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
		var aus: bool = _aus.has(a.id) or a.ab > _stufe
		z.modulate.a = 0.38 if aus else 1.0
		var zahl := Tx.t("näher") if a.ab > _stufe else str(_zahl(a.id))
		z.draw.connect(func():
			var c := Vector2(13, 14.2)
			if a.sym.is_empty():
				z.draw_circle(c, 5.6, Color("3a2a12"))
				z.draw_circle(c, 5.0, Color("ffd36a"))
			else:
				z.draw_circle(c, 10.0, Color("d9ad55"))
				z.draw_circle(c, 9.0, Color("3a2a14"))
				z.draw_circle(c, 5.4, Color("1c140a"))
				var t := _symbol(String(a.sym[0]))
				if t != null:
					z.draw_texture_rect(t, Rect2(c - Vector2(6.75, 6.75), Vector2(13.5, 13.5)), false)
			var tw := Stil.schrift_text().get_string_size(zahl, HORIZONTAL_ALIGNMENT_LEFT, -1, SCHRIFT_ZAHL).x
			z.draw_string(Stil.schrift_text(), Vector2(30, 18.6), _kuerzen(Tx.t(String(a.text)), z.size.x - 30.0 - tw - 8.0), HORIZONTAL_ALIGNMENT_LEFT, -1, SCHRIFT_LISTE, Color("eadcb6"))
			z.draw_string(Stil.schrift_text(), Vector2(z.size.x - 3 - tw, 18.2), zahl, HORIZONTAL_ALIGNMENT_LEFT, -1, SCHRIFT_ZAHL, Color("9c8a66")))
		var id: String = a.id
		z.gui_input.connect(func(e: InputEvent):
			if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
				FZier.verbraucht()
				if _aus.has(id):
					_aus.erase(id)
				else:
					_aus[id] = true
				_neu_bauen())
		_legende.add_child(z)
		_zeilen_ctl.append(z)

func _suchen(q: String) -> void:
	for k in _treffer.get_children():
		k.queue_free()
	q = q.strip_edges().to_lower()
	if q == "":
		_treffer.visible = false
		return
	var t: Array = []
	for n in _namen:
		if Tx.t(String(n.name)).to_lower().contains(q) or String(n.name).to_lower().contains(q):
			t.append(n)
			if t.size() >= 6:
				break
	_treffer.visible = not t.is_empty()
	var h := 6.0 + t.size() * 24.0
	_treffer.size = Vector2(142, h)
	_treffer.draw.connect(func():
		GhHilfe.runde(_treffer, Rect2(Vector2.ZERO, _treffer.size), 3.0, Color("8a6a3a"))
		GhHilfe.runde(_treffer, Rect2(Vector2.ONE, _treffer.size - Vector2(2, 2)), 2.0, Color("16100a")), CONNECT_ONE_SHOT)
	_treffer.queue_redraw()
	for i in t.size():
		var n: Dictionary = t[i]
		var b := Control.new()
		b.position = Vector2(3, 3 + i * 24)
		b.size = Vector2(136, 24)
		b.mouse_filter = Control.MOUSE_FILTER_STOP
		b.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
		_treffer.add_child(b)
		GhHilfe.label(b, Tx.t(String(n.name)), Vector2(6, 3), Stil.schrift_text(), 12, Color("f3e6c4"))
		b.gui_input.connect(func(e: InputEvent):
			if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
				FZier.verbraucht()
				_hin(Vector2(n.x, n.y))
				_suche.text = ""
				_treffer.visible = false)

## Zoomstufe setzen (0 Welt, 1 Gegend, 2 Nah) – auch für Bildschirmfotos
func stufe_setzen(s: String) -> void:
	_stufe = clampi(int(s), 0, 2)
	_neu_bauen()

## Kartensymbole aus karte.json; mit Etappe 1 zeigen freie/gebundene Splittersteine ihr eigenes Symbol
static var _sym_merk: Array = []
static var _sym_zeit := -100000
static func alle_symbole(daten: Dictionary) -> Array:
	if Time.get_ticks_msec() - _sym_zeit < 2000 and not _sym_merk.is_empty():
		return _sym_merk   # höchstens alle 2 s neu (die Minikarte zeichnet jedes Bild)
	_sym_zeit = Time.get_ticks_msec()
	var aus: Array = (daten.get("symbole", []) as Array).duplicate()
	if Netz.has_method("splitternetz_an") and Netz.splitternetz_an():
		for i in aus.size():   # die Steine stehen schon in karte.json (s „splitterstein“, id): freie/gebundene mit eigenem Symbol
			var q: Dictionary = aus[i]
			if String(q.get("s", "")) == "splitterstein" and Netz.stein_frei(Netz.splitterstein(String(q.get("id", "")))):
				var g := q.duplicate()
				g["s"] = "splitterstein_gebunden"
				aus[i] = g
	_sym_merk = aus
	return aus
