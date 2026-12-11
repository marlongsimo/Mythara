extends Control
## Herstell-Auswahl „Was willst du herstellen?“ im Stil des Live-Spiels (realtime/client/src/mengenfenster.ts, #ez-herstellen): dunkler Kasten mit Goldrand über dem Chat,
## oben die Ergebnisse (Bild, Name in Cinzel, Zeile „Beruf Stufe“), darunter Menge 1 · 5 · 10 · X · Alle; erst Menge wählen, dann das Ergebnis antippen.
## Öffnen (Werkstatt angetippt): hud.fenster_oeffnen("herstellen", "herstellen", daten).
##
## `daten` (Dictionary):
##   station: String, name: String, stand: Vector2     wie Spielzustand.werkstatt_gewaehlt(station, name, stand)
##   titel: String                                      (optional) Überschrift, sonst „Was willst du herstellen?“
##   ergebnisse: Array                                  (optional, für Tests) [{id, name, zeile, hoechstens, zu}] – sonst Netz.rezepte_fuer(station)
##   menge: String                                      (optional) „1“ „5“ „10“ „x“ „alle“
## Rezept aus Netz.rezepte_fuer: {id, name, zutaten[{g,n,name}], level, xp, ticks, beruf, hat}; hat = so viele Stück reichen die Zutaten (0 = gesperrt, „Zutaten fehlen“).
## Aktion: Netz.herstellen(rezept_id: String, menge: int, stand: Vector2); wenn es fehlt, wird nur gedruckt. Besitzer: HUD.
signal schliessen
var daten = null
static var _menge := "1"
var _x_wert := 10
var _feld: LineEdit
const GOLD := Color("c99a3c")
const MENGEN := ["1", "5", "10", "x", "alle"]

static func titel() -> String:
	return "Herstellen"

static func groesse() -> Vector2:
	return Vector2(586.0, 250.7)

static func position(_hud: Vector2) -> Vector2:
	return Vector2(4.0, 4.0)

func _ready() -> void:
	if daten is Dictionary and daten.has("menge"):
		_menge = String(daten["menge"])
	_bauen.call_deferred()

func _ergebnisse() -> Array:
	if daten is Dictionary and daten.has("ergebnisse"):
		return daten["ergebnisse"]
	var out: Array = []
	if daten is Dictionary and Netz.has_method("rezepte_fuer"):
		for r in Netz.rezepte_fuer(String(daten.get("station", ""))):
			var hat := int(r.get("hat", 0))
			var zeile := ("%s %s" % [Tx.t(String(r.get("beruf", ""))), str(r.get("level", ""))]).strip_edges()
			out.append({"id": String(r.get("id", "")), "name": String(r.get("name", "")), "zeile": zeile, "hoechstens": hat, "zu": "" if hat > 0 else Tx.t("Zutaten fehlen")})
	return out

func _bauen() -> void:
	for k in get_children():
		remove_child(k)
		k.queue_free()
	var erg := _ergebnisse()
	var dom := Rect2(11.0, 11.0, 572.0, 236.7)
	Bhl.anpassen(self, dom, false, true)
	var kasten := Control.new()
	kasten.size = dom.size
	kasten.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(kasten)
	kasten.draw.connect(func():
		for i in 5:
			kasten.draw_colored_polygon(Bhl.rundrechteck(Rect2(Vector2(0, 6.0), dom.size).grow(float(i) * 2.2), 8.8 + i * 2.0, 5), Color(0, 0, 0, 0.09))
		kasten.draw_colored_polygon(Bhl.rundrechteck(Rect2(Vector2.ZERO, dom.size), 8.8, 5), GOLD)
		Bhl.verlauf_fuellen(kasten, Bhl.rundrechteck(Rect2(1.65, 1.65, dom.size.x - 3.3, dom.size.y - 3.3), 7.2, 5), Color(0.165, 0.125, 0.07, 0.97), Color(0.078, 0.055, 0.035, 0.97), 0.0, dom.size.y))
	var t := String(daten.get("titel", "Was willst du herstellen?")) if daten is Dictionary else "Was willst du herstellen?"
	Bhl.text(self, Tx.t(t), Vector2(12.0, 13.6), Bhl.titel_f(0.03, Bhl.fs(14)), Bhl.fs(14), Color("ffe7b0"))
	var x := Bhl.Rund.new()
	x.position = Vector2(531.4, 9.8)
	x.size = Vector2(28.6, 28.6)
	x.rand = GOLD
	x.fuelle = Color("1a120a")
	x.gr = 14
	x.gedrueckt.connect(func(): schliessen.emit())
	add_child(x)
	# Ergebnisse (waagerecht, scrollt bei mehr als vier)
	var sc := ScrollContainer.new()
	sc.position = Vector2(12.0, 45.0)
	sc.size = Vector2(548.0, 117.3)
	sc.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	add_child(sc)
	var fl := Control.new()
	fl.custom_minimum_size = Vector2(maxf(548.0, erg.size() * 138.6 - 6.6), 115.1)
	sc.add_child(fl)
	var allein: Variant = null
	var offen := erg.filter(func(e): return String(e.get("zu", "")) == "")
	if offen.size() == 1:
		allein = offen[0]
	for i in erg.size():
		var e: Dictionary = erg[i]
		var d := _ding(e, allein)
		d.position = Vector2(i * 138.6, 0)
		fl.add_child(d)
	# Mengen
	for i in 5:
		var m: String = MENGEN[i]
		var an := (m == _menge)
		var b := Control.new()
		b.position = Vector2(12.0 + i * 110.7, 170.0)
		b.size = Vector2(105.2, 33.2)
		add_child(b)
		var s: String = "X" if m == "x" else (Tx.t("Alle") if m == "alle" else m)
		if m == "x" and _menge == "x":
			s = "X (%d)" % _x_wert
		b.draw.connect(func():
			if an:
				b.draw_colored_polygon(Bhl.rundrechteck(Rect2(Vector2.ZERO, b.size).grow(3.0), 10.0, 5), Color(1, 0.83, 0.42, 0.12))
			Bhl.rund_mit_rand(b, Rect2(Vector2.ZERO, b.size), 7.7, Color("ffd36a") if an else Color("8a6a3a"), 1.65, func(c, r, rad): Bhl.verlauf_fuellen(c, Bhl.rundrechteck(r, rad, 5), Color("2a2016"), Color("16100a"), r.position.y, r.end.y))
			var w := Bhl.breite_von(s, Bhl.inter6(), Bhl.fs(13.5))
			Bhl.schreibe(b, s, Vector2((b.size.x - w) * 0.5, 7.0), Bhl.inter6(), Bhl.fs(13.5), Color("ffe7a8") if an else Color("f3e3b5")))
		b.gui_input.connect(func(ev):
			if ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
				_menge = m
				_bauen()
				if m != "x" and allein != null:
					_starten(allein))
	if _menge == "x":
		_feld = LineEdit.new()
		_feld.position = Vector2(12.0, 206.0)
		_feld.size = Vector2(120.0, 28.0)
		_feld.text = str(_x_wert)
		_feld.text_submitted.connect(func(s):
			_x_wert = maxi(1, int(s))
			_bauen()
			if allein != null:
				_starten(allein))
		add_child(_feld)
	else:
		var h := Tx.t("Menge antippen – oder das Bild.") if allein != null else Tx.t("Menge wählen, dann antippen, was du herstellen willst.")
		Bhl.text(self, h, Vector2(12.0, 209.8), Bhl.inter(), Bhl.fs(11.5), Color("a8966a"), 548.0, HORIZONTAL_ALIGNMENT_CENTER)

func _ding(e: Dictionary, allein: Variant) -> Control:
	var zu := String(e.get("zu", "")) != ""
	var d := Control.new()
	d.size = Vector2(132.0, 115.1)
	if zu:
		d.modulate = Color(0.55, 0.55, 0.55)
	var nm := Tx.t(String(e.get("name", "")))
	var zl := Tx.t("braucht {1}", [e.get("zu")]) if zu else String(e.get("zeile", ""))
	var nl := Bhl.umbrechen(nm.to_upper() if false else nm, Bhl.titel_f(0.0, 13), 13, 121.3)
	var sl := Bhl.umbrechen(zl, Bhl.inter(), 11, 121.3) if zl != "" else PackedStringArray()
	var nh := nl.size() * 18.0
	var sh := sl.size() * 15.6
	var extra := maxf(0.0, 100.0 - (44.0 + nh + sh + 4.4)) / 3.0
	var ny := 7.6 + 44.0 + extra + 2.2
	var sy := ny + nh + extra + 2.2
	var tex: Texture2D = Bhl.ding_tex(String(e.get("id", "")), zu) if ResourceLoader.exists("res://hud/bilder/ding/ding_%s.webp" % String(e.get("id", ""))) else null
	d.draw.connect(func():
		Bhl.rund_mit_rand(d, Rect2(Vector2.ZERO, d.size), 7.7, Color("8a6a3a"), 1.65, func(c, r, rad): Bhl.radial_rund(c, r, rad, Color("2a2117"), Color("15100b")))
		if tex:
			d.draw_texture_rect(tex, Rect2(44.0, 7.6, 44.0, 44.0), false)
		for k in nl.size():
			var w := Bhl.breite_von(nl[k], Bhl.titel_f(0.0, 13), 13)
			Bhl.schreibe(d, nl[k], Vector2((132.0 - w) * 0.5, ny + k * 18.0), Bhl.titel_f(0.0, 13), 13, Color("ffe7b0"))
		for k in sl.size():
			var w := Bhl.breite_von(sl[k], Bhl.inter(), 11)
			Bhl.schreibe(d, sl[k], Vector2((132.0 - w) * 0.5, sy + k * 15.6), Bhl.inter(), 11, Color("b9a57c")))
	d.mouse_filter = Control.MOUSE_FILTER_STOP
	d.tooltip_text = nm
	d.gui_input.connect(func(ev):
		if not zu and ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
			_starten(e))
	return d

func _starten(e: Dictionary) -> void:
	var hoechst := int(e.get("hoechstens", 1))
	var n := 1
	match _menge:
		"alle": n = hoechst
		"x": n = _x_wert
		_: n = int(_menge)
	n = maxi(1, mini(hoechst, n))
	var stand: Vector2 = daten.get("stand", Vector2.ZERO) if daten is Dictionary else Vector2.ZERO
	if not Bhl.netz("herstellen", [String(e.get("id", "")), n, stand]):
		print("herstellen ", e.get("id", ""), " ", n, " ", stand)
	schliessen.emit()
