extends Control
## Sammelbuch (sammelbuch.ts, #ez-sammelbuch in index.html): großes Fenster in der Mitte auf abgedunkeltem Bildschirm; oben Gesamtfortschritt,
## Reiter Bosse · Gegner · Quests · Pets, links die Seiten mit „hat / von“, rechts die Plätze als Raster. Gesammeltes in Farbe, Fehlendes grau.
## Antippen eines Platzes zeigt unten Datum und Anzahl. Esc, ✕ oder Klick daneben schließt.
## Öffnen: hud.fenster_oeffnen("sammelbuch", "sammelbuch", daten). `daten` (Dictionary; sonst Spielzustand.sammelbuch im selben Format):
##   reiter: "bosse"|"gegner"|"quests"|"pets"      seite: id der gewählten Seite
##   gesamt: [hat, von]      zaehler: {bosse: [h, v], gegner: [h, v], quests: [h, v], pets: [h, v]}      hinweis: String
##   seiten: {bosse: [S…], gegner: [S…]}  mit S = {id, name, stufe, doppelt: bool (dann steht „St. n“ dabei), haben, von,
##                                               siege, bestzeit: "1:12", am: "9.12.2026" (nur Bosse),
##                                               plaetze: [{id, name, bild: Texture2D|Pfad, hat: bool, anzahl: int, am: String}]}
##   quests: [{titel, fertig: bool, am: String}]      pets: [{id, name, bild, hat: bool, am: String}]
## Namen/Texte kommen übersetzt von der Fassung des Aufrufers (Tx.t wird zusätzlich angewandt).
## Aktionen: Netz.sammelbuch_laden() beim Öffnen (wenn vorhanden; der Server liefert den frischen Stand in Spielzustand.sammelbuch).
## Besitzer: HUD (Fenster sammelbuch).
signal schliessen
static func titel() -> String: return "Sammelbuch"
static func groesse() -> Vector2: return Vector2(858, 616)

const GOLD := Color("c99a3c")
const C_TEXT := Color("f3e3b5")
const C_LEISE := Color("b9a57c")
const C_TEIL := Color("ffcf6a")
const C_VOLL := Color("8fe07a")
const C_ANTEIL := Color("cdb98a")
const C_H := Color("ffe7b0")
const Z := 1.1
static var _merk: Dictionary = {}
static var _stand_reiter := "bosse"
static var _stand_seite := {}
var daten: Dictionary = {}
var _reiter := "bosse"
var _seite := ""
var _wahl := ""
var _w: Control

func _ready() -> void:
	if daten.is_empty():
		daten = _merk
	if daten.is_empty():
		var d = Spielzustand.get("sammelbuch")
		daten = d if d is Dictionary else {}
	_merk = daten
	_reiter = String(daten.get("reiter", _stand_reiter))
	_seite = String(daten.get("seite", _stand_seite.get(_reiter, "")))
	_wahl = String(daten.get("wahl", ""))
	if Netz.has_method("sammelbuch_laden"):
		Netz.call("sammelbuch_laden")
	var pos := FZier.hud_mitte(self, groesse())
	FZier.lf_leeren(self, pos, groesse())
	FZier.abdunkeln(self, Color(8.0 / 255, 6.0 / 255, 4.0 / 255, 0.5), func(): _zu())
	mouse_filter = Control.MOUSE_FILTER_STOP
	_bauen()

func _zu() -> void:
	_stand_reiter = _reiter
	schliessen.emit()

func _input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and (e as InputEventKey).keycode == KEY_ESCAPE and is_visible_in_tree():
		get_viewport().set_input_as_handled()
		_zu()

func _anteil(a) -> Array:
	var h := int(a[0]) if a is Array and a.size() > 1 else 0
	var v := int(a[1]) if a is Array and a.size() > 1 else 0
	var f := C_VOLL if (v > 0 and h >= v) else (C_TEIL if h > 0 else C_ANTEIL)
	return ["%d / %d" % [h, v], f]

func _t(parent: Node, s: String, x: float, y: float, f: Font, px: float, farbe: Color, br := -1.0, ausr := HORIZONTAL_ALIGNMENT_LEFT) -> Label:
	return FZier.text_f(parent, s, Vector2(x, y), f, px, farbe, br, ausr)

func _bauen() -> void:
	if _w:
		remove_child(_w)
		_w.queue_free()
	_w = Control.new()
	_w.size = size
	_w.mouse_filter = Control.MOUSE_FILTER_PASS
	add_child(_w)
	var W := size.x
	var H := size.y
	var kasten := FZier.rund_tex(int(W), int(H), 11.0, GOLD, FZier.gradient([Color("2a2016"), Color("140e09")]), 1.5, "sb_kasten")
	FZier.bild(_w, kasten, Vector2.ZERO)
	var cin := FZier.mit_abstand(FZier.cinzel(), 20, 0.04)
	var inter := FZier.inter()
	var inter_f := FZier.inter_fett()
	# Kopf
	_t(_w, Tx.t("Sammelbuch"), 14, 14, cin, 19.8, C_H)
	var ges := _anteil(daten.get("gesamt", [0, 0]))
	var gl := Tx.t("Gesammelt")
	var gz := String(ges[0])
	var gzw := inter_f.get_string_size(gz, HORIZONTAL_ALIGNMENT_LEFT, -1, 14).x * 13.75 / 14.0
	_t(_w, gz, 799.0 - gzw, 19, inter_f, 13.75, ges[1])
	var glw := inter.get_string_size(gl + " ", HORIZONTAL_ALIGNMENT_LEFT, -1, 14).x * 13.75 / 14.0
	_t(_w, gl, 799.0 - gzw - glw, 19, inter, 13.75, C_LEISE)
	var zu := FZier.rund_zu(_w, Vector2(813, 12), 31.0, GOLD, Color("1a120a"), Color("f0d48a"))
	zu.pressed.connect(_zu)
	# Reiter
	var z: Dictionary = daten.get("zaehler", {})
	var namen := [["bosse", "Bosse"], ["gegner", "Gegner"], ["quests", "Quests"], ["pets", "Pets"]]
	for i in 4:
		var k: String = namen[i][0]
		var an := _reiter == k
		var host := Control.new()
		host.position = Vector2(14 + i * 209, 51)
		host.size = Vector2(203, 33)
		_w.add_child(host)
		var tex := FZier.rund_tex(203, 33, 7.7, GOLD if an else Color("6d5632"), FZier.gradient([Color("3a2e1c"), Color("2a2014")]) if an else (func(_u: float, _v: float) -> Color: return Color("1a140d")), 1.5 if an else 1.0, "sb_r_%s" % an)
		FZier.bild(host, tex, Vector2.ZERO)
		var f := FZier.cinzel()
		var lt := Tx.t(namen[i][1])
		var lw := f.get_string_size(lt, HORIZONTAL_ALIGNMENT_LEFT, -1, 14).x * 13.75 / 14.0
		var a := _anteil(z.get(k, [0, 0]))
		var aw := inter_f.get_string_size(String(a[0]), HORIZONTAL_ALIGNMENT_LEFT, -1, 12).x * 12.1 / 12.0
		var x0 := (203.0 - (lw + 3.3 + aw)) * 0.5
		_t(host, lt, x0, 7, f, 13.75, C_H if an else Color("a8946a"))
		_t(host, String(a[0]), x0 + lw + 3.3, 9, inter_f, 12.1, a[1])
		host.mouse_filter = Control.MOUSE_FILTER_STOP
		FZier.klickbar(host, func():
			_reiter = k
			_wahl = ""
			_seite = String(_stand_seite.get(k, ""))
			_bauen())
	var hin := String(daten.get("hinweis", ""))
	var top := 91.0
	if hin != "":
		var hb := FZier.rund_tex(830, 28, 6.6, Color(0, 0, 0, 0), func(_u: float, _v: float) -> Color: return Color(201.0 / 255, 154.0 / 255, 60.0 / 255, 0.12), 0.0, "sb_hinweis")
		FZier.bild(_w, hb, Vector2(14, 91))
		_t(_w, Tx.t(hin), 22, 96, inter, 13.2, Color("e8d6a8"))
		top += 35.0
	var hoehe := 484.0 - (top - 91.0)
	var seiten: Array = daten.get("seiten", {}).get(_reiter, [])
	var rechts_x := 14.0
	var rechts_br := 830.0
	var S: Dictionary = {}
	if _reiter == "bosse" or _reiter == "gegner":
		rechts_x = 234.0
		rechts_br = 610.0
		var ok := false
		for s in seiten:
			if String(s.get("id", "")) == _seite:
				ok = true
		if not ok and seiten.size() > 0:
			_seite = String(seiten[0].get("id", ""))
		_stand_seite[_reiter] = _seite
		_links(seiten, top, hoehe)
		for s in seiten:
			if String(s.get("id", "")) == _seite:
				S = s
	# Rechts
	var panel := FZier.rund_tex(int(rechts_br), int(hoehe), 8.8, Color("4a3c26"), func(_u: float, _v: float) -> Color: return Color(10.0 / 255, 8.0 / 255, 6.0 / 255, 0.45), 1.0, "sb_p_%d_%d" % [int(rechts_br), int(hoehe)])
	FZier.bild(_w, panel, Vector2(rechts_x, top))
	var sc := ScrollContainer.new()
	sc.position = Vector2(rechts_x + 1, top + 1)
	sc.size = Vector2(rechts_br - 2, hoehe - 2)
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_w.add_child(sc)
	FZier.scroll_stil(sc)
	var inh := Control.new()
	sc.add_child(inh)
	var ih := 0.0
	if _reiter == "quests":
		ih = _quests(inh, rechts_br - 2)
	elif _reiter == "pets":
		ih = _raster(inh, Tx.t("Pets"), daten.get("zaehler", {}).get("pets", [0, 0]), [], daten.get("pets", []), rechts_br - 2)
	else:
		var kopf: Array = []
		if _reiter == "bosse":
			kopf = [[Tx.t("Siege"), str(int(S.get("siege", 0)))], [Tx.t("Bestzeit"), String(S.get("bestzeit", "–"))], [Tx.t("Erster Sieg"), String(S.get("am", "–"))]]
		else:
			kopf = [[Tx.t("Stufe"), str(int(S.get("stufe", 0)))]]
		ih = _raster(inh, Tx.t(String(S.get("name", ""))), [int(S.get("haben", 0)), int(S.get("von", 0))], kopf, S.get("plaetze", []), rechts_br - 2)
	inh.custom_minimum_size = Vector2(rechts_br - 2, ih)
	# Fuß
	_fuss(S)

func _links(seiten: Array, top: float, hoehe: float) -> void:
	var panel := FZier.rund_tex(209, int(hoehe), 8.8, Color("4a3c26"), func(_u: float, _v: float) -> Color: return Color(10.0 / 255, 8.0 / 255, 6.0 / 255, 0.45), 1.0, "sb_p_209_%d" % int(hoehe))
	FZier.bild(_w, panel, Vector2(14, top))
	var sc := ScrollContainer.new()
	sc.position = Vector2(15, top + 1)
	sc.size = Vector2(207, hoehe - 2)
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_w.add_child(sc)
	FZier.scroll_stil(sc)
	var inh := Control.new()
	inh.custom_minimum_size = Vector2(207, 8.0 + seiten.size() * 29.0)
	sc.add_child(inh)
	var inter_f := FZier.inter_fett()
	for i in seiten.size():
		var s: Dictionary = seiten[i]
		var an := String(s.get("id", "")) == _seite
		var voll := int(s.get("von", 0)) > 0 and int(s.get("haben", 0)) >= int(s.get("von", 0))
		var host := Control.new()
		host.position = Vector2(5, 4 + i * 29)
		host.size = Vector2(198, 29)
		inh.add_child(host)
		if an:
			var grad := FZier.rund_tex(198, 29, 5.5, Color(0, 0, 0, 0), func(u: float, _v: float) -> Color: return Color(201.0 / 255, 154.0 / 255, 60.0 / 255, lerpf(0.3, 0.08, u)), 0.0, "sb_an")
			FZier.bild(host, grad, Vector2.ZERO)
		var farbe := Color("fff3cf") if an else Color("d8c69a")
		var nm := Tx.t(String(s.get("name", "")))
		var l := _t(host, nm, 7, 6, inter_f, 13.75, Color("a8e090") if (voll and not an) else farbe)
		var a := _anteil([s.get("haben", 0), s.get("von", 0)])
		var aw := inter_f.get_string_size(String(a[0]), HORIZONTAL_ALIGNMENT_LEFT, -1, 12).x * 12.1 / 12.0
		_t(host, String(a[0]), 198 - 7 - aw, 8, inter_f, 12.1, a[1])
		var maxw := 198.0 - 14.0 - aw - 6.6
		l.clip_text = true
		l.autowrap_mode = TextServer.AUTOWRAP_OFF
		l.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		l.custom_minimum_size.x = maxw
		l.size.x = maxw
		if s.get("doppelt", false):
			var nw := inter_f.get_string_size(nm, HORIZONTAL_ALIGNMENT_LEFT, -1, 14).x * 13.75 / 14.0
			if nw + 4.0 < maxw:
				_t(host, Tx.t("St. {1}", [int(s.get("stufe", 0))]), 7 + nw + 4.0, 8, FZier.inter(), 12.1, Color("8a7a5a"))
		host.mouse_filter = Control.MOUSE_FILTER_STOP
		var id := String(s.get("id", ""))
		FZier.klickbar(host, func():
			_seite = id
			_stand_seite[_reiter] = id
			_wahl = ""
			_bauen())

func _raster(inh: Control, titel_s: String, anteil, kopf: Array, plaetze: Array, br: float) -> float:
	var cin := FZier.mit_abstand(FZier.cinzel(), 17, 0.0)
	var inter := FZier.inter()
	var inter_f := FZier.inter_fett()
	var tl := _t(inh, titel_s, 11, 9, cin, 16.5, C_H)
	var tw := cin.get_string_size(titel_s, HORIZONTAL_ALIGNMENT_LEFT, -1, 17).x * 16.5 / 17.0
	var a := _anteil(anteil)
	_t(inh, String(a[0]), 11 + tw + 6.6, 13, inter_f, 13.2, a[1])
	var y := 35.0
	if kopf.size() > 0:
		var x := 11.0
		for k in kopf:
			var lw := inter.get_string_size(String(k[0]) + " ", HORIZONTAL_ALIGNMENT_LEFT, -1, 13).x * 13.2 / 13.0
			_t(inh, String(k[0]), x, y, inter, 13.2, C_LEISE)
			var vw := inter_f.get_string_size(String(k[1]), HORIZONTAL_ALIGNMENT_LEFT, -1, 13).x * 13.2 / 13.0
			_t(inh, String(k[1]), x + lw, y, inter_f, 13.2, Color("fff3cf"))
			x += lw + vw + 15.4
		y += 27.0
	else:
		y += 2.0
	var cols := int(floor((br - 22.0 + 6.6) / (81.4 + 6.6)))
	cols = maxi(1, cols)
	var cw := (br - 22.0 - (cols - 1) * 6.6) / cols
	for i in plaetze.size():
		var p: Dictionary = plaetze[i]
		var cx := 11.0 + (i % cols) * (cw + 6.6)
		var cy := y + (i / cols) * (89.0 + 6.6)
		_platz(inh, p, Rect2(cx, cy, cw, 89.0))
	var rows := int(ceil(float(plaetze.size()) / cols))
	return y + rows * (89.0 + 6.6) + 4.0

func _platz(inh: Control, p: Dictionary, r: Rect2) -> void:
	var hat: bool = p.get("hat", false)
	var id := String(p.get("id", ""))
	var an := _wahl == id
	var host := Control.new()
	host.position = r.position
	host.size = r.size
	inh.add_child(host)
	var rand := Color("ffd36a") if an else (Color("8a6a3a") if hat else Color("3e3220"))
	var fuell: Callable = (func(u: float, v: float) -> Color: return Color("2c2218").lerp(Color("120d08"), clampf(Vector2(u - 0.5, v - 0.5).length() / 0.7071, 0.0, 1.0))) if hat else (func(_u: float, _v: float) -> Color: return Color("17120c"))
	var tex := FZier.rund_tex(int(r.size.x), 89, 7.7, rand, fuell, 1.0, "sb_pl_%d_%s_%s" % [int(r.size.x), hat, an])
	FZier.bild(host, tex, Vector2.ZERO)
	if an:
		var gl := FZier.rund_tex(int(r.size.x) + 10, 99, 11.0, Color(1.0, 0.827, 0.416, 0.25), func(_u: float, _v: float) -> Color: return Color(0, 0, 0, 0), 4.0, "sb_glow_%d" % int(r.size.x))
		var g := FZier.bild(host, gl, Vector2(-5, -5))
		host.move_child(g, 0)
	var t := FZier.tex_aus(p.get("bild", null))
	if t:
		var im := TextureRect.new()
		im.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		im.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		im.texture = t
		im.position = Vector2((r.size.x - 48.0) * 0.5, 6)
		im.size = Vector2(48, 48)
		im.mouse_filter = Control.MOUSE_FILTER_IGNORE
		if not hat:
			im.material = FZier.grau_material()
		host.add_child(im)
	if hat and int(p.get("anzahl", 0)) > 1:
		var n := _t(host, "%d" % int(p["anzahl"]), 7, 4, FZier.inter_fett(), 12.1, Color("ffe26a"))
		n.add_theme_color_override("font_shadow_color", Color.BLACK)
		n.add_theme_constant_override("shadow_offset_y", 1)
	var f := FZier.inter()
	var nm := Tx.t(String(p.get("name", ""))).replace("-", "-\u200b")   # Umbruch auch nach Bindestrich (wie im Browser)
	var br := r.size.x - 8.0
	var lines := mini(2, FZier.zeilen_f(nm, f, 11.55, br))
	var lh := 11.55 * 1.15
	var ty := 57.0 + (26.0 - lines * lh) * 0.5 + (0.0 if lines > 1 else 0.0)
	var l := _t(host, nm, 4, ty, f, 11.55, C_TEXT if hat else Color("7d7462"), br, HORIZONTAL_ALIGNMENT_CENTER)
	l.add_theme_constant_override("line_spacing", int(round(lh - f.get_height(12))))
	l.max_lines_visible = 2
	host.mouse_filter = Control.MOUSE_FILTER_STOP
	FZier.klickbar(host, func():
		_wahl = "" if _wahl == id else id
		_bauen())

func _quests(inh: Control, br: float) -> float:
	var cin := FZier.mit_abstand(FZier.cinzel(), 17, 0.0)
	var a := _anteil(daten.get("zaehler", {}).get("quests", [0, 0]))
	var tt := Tx.t("Quests")
	_t(inh, tt, 11, 9, cin, 16.5, C_H)
	var tw := cin.get_string_size(tt, HORIZONTAL_ALIGNMENT_LEFT, -1, 17).x * 16.5 / 17.0
	_t(inh, String(a[0]), 11 + tw + 6.6, 13, FZier.inter_fett(), 13.2, a[1])
	var y := 38.0
	var inter := FZier.inter()
	for q in daten.get("quests", []):
		var fertig: bool = q.get("fertig", false)
		if fertig:
			var bg := FZier.rund_tex(int(br) - 22, 30, 5.5, Color(0, 0, 0, 0), func(_u: float, _v: float) -> Color: return Color(143.0 / 255, 224.0 / 255, 122.0 / 255, 0.06), 0.0, "sb_q_%d" % int(br))
			FZier.bild(inh, bg, Vector2(11, y))
			var ck := Control.new()
			ck.position = Vector2(17, y + 7)
			ck.size = Vector2(16, 16)
			ck.mouse_filter = Control.MOUSE_FILTER_IGNORE
			ck.draw.connect(func(): ck.draw_polyline(PackedVector2Array([Vector2(2, 8), Vector2(6, 12), Vector2(14, 3)]), C_VOLL, 1.8, true))
			inh.add_child(ck)
		_t(inh, Tx.t(String(q.get("titel", ""))), 44, y + 7, inter, 14.3, C_TEXT if fertig else Color("7d7462"))
		if String(q.get("am", "")) != "" or fertig:
			var ds := String(q.get("am", "")) if String(q.get("am", "")) != "" else Tx.t("erledigt")
			var dw := inter.get_string_size(ds, HORIZONTAL_ALIGNMENT_LEFT, -1, 12).x * 12.1 / 12.0
			_t(inh, ds, br - 17.0 - dw, y + 9, inter, 12.1, C_LEISE)
		y += 33.0
	return y + 8.0

func _fuss(S: Dictionary) -> void:
	var inter := FZier.inter()
	var inter_f := FZier.inter_fett()
	var x := 14.0
	var y := 582.0
	if _wahl == "":
		_t(_w, Tx.t("Platz antippen für Einzelheiten."), x, y + 3, inter, 13.75, Color("8a7a5a"))
		return
	var p: Dictionary = {}
	var liste: Array = []
	if _reiter == "pets":
		liste = daten.get("pets", [])
	else:
		liste = S.get("plaetze", [])
	for q in liste:
		if String(q.get("id", "")) == _wahl:
			p = q
	if p.is_empty():
		return
	var nm := Tx.t(String(p.get("name", "")))
	var nw := inter_f.get_string_size(nm, HORIZONTAL_ALIGNMENT_LEFT, -1, 14).x * 13.75 / 14.0
	_t(_w, nm, x, y + 3, inter_f, 13.75, Color("e8d6a8"))
	var rest := ""
	if not p.get("hat", false):
		rest = " · " + Tx.t("noch nicht gefunden")
	else:
		rest = " · " + (Tx.t("zuerst gefunden am {1}", [p.get("am", "")]) if String(p.get("am", "")) != "" else Tx.t("schon vorher besessen"))
		if int(p.get("anzahl", 0)) > 0:
			rest += " · " + Tx.t("{1}× gefallen", [int(p["anzahl"])])
	_t(_w, rest, x + nw, y + 3, inter, 13.75, Color("e8d6a8"))

static func testdaten(art: String) -> Dictionary:
	var plaetze := [
		{"id": "a", "name": "Moorleichen-Schwert", "bild": "sb_item_2.webp", "hat": true, "anzahl": 2, "am": "9.12.2026"},
		{"id": "b", "name": "Sumpfkrone", "bild": "sb_item_1.webp", "hat": false},
		{"id": "c", "name": "Moorlicht", "bild": "sb_item_4.webp", "hat": false},
		{"id": "d", "name": "Verrottete Rüstung", "bild": "sb_item_3.webp", "hat": true, "anzahl": 1, "am": "9.12.2026"}]
	var d := {"reiter": "bosse", "seite": "moorleiche", "gesamt": [3, 41],
		"zaehler": {"bosse": [1, 12], "gegner": [2, 20], "quests": [0, 18], "pets": [0, 4]},
		"seiten": {"bosse": [
			{"id": "moorleiche", "name": "Moorleiche", "stufe": 12, "haben": 1, "von": 3, "siege": 4, "bestzeit": "1:12", "am": "9.12.2026", "plaetze": plaetze},
			{"id": "wolfskoenig", "name": "Wolfskönig", "stufe": 8, "haben": 0, "von": 4, "plaetze": []},
			{"id": "irrlicht", "name": "Irrlicht", "stufe": 6, "haben": 2, "von": 2, "plaetze": []},
			{"id": "kroetenfuerst", "name": "Krötenfürst", "stufe": 5, "haben": 0, "von": 3, "plaetze": []}], "gegner": []},
		"quests": [{"titel": "Der Weg nach Weidenhain", "fertig": true, "am": "8.12.2026"}, {"titel": "Die stille Mühle", "fertig": false}],
		"pets": []}
	d["wahl"] = "a"
	if art == "quests":
		d["reiter"] = "quests"
	return d
