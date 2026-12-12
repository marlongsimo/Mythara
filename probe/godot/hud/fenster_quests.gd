extends RFenster
## Questbuch im Theme-Look (Original: rahmen.ts / index.html .tab-quests): Titel + Questpunkte, vier Filter-Reiter (Alle, Offen, Laufend, Erledigt) mit Anzahl,
## Sortierung (Empfohlen, A–Z, Questpunkte) und die Liste der Quests mit Punkt je Stand (neu, aktiv, verfolgt, fertig). Nur Theme (hud/riftmere.tres); Maße aus dem Original gemessen.
## Tippen auf eine Quest = Details, langes Drücken/Rechtsklick = Menü (Details öffnen, Verfolgen). Daten: hud/daten/quests.json + GhHilfe.zustand("quests"/"questpunkte"). Besitzer: HUD.
static func themed() -> bool: return true
static func titel() -> String: return "Quests"

const C := 3.0                                   ## Bildpunkte je CSS-Punkt
const FILTER := [["alle", "Alle"], ["offen", "Offen"], ["laufend", "Laufend"], ["erledigt", "Erledigt"]]
const SORT := [["empfohlen", "Empfohlen"], ["az", "A–Z"], ["punkte", "Questpunkte"]]
const ART_TEXT := {"neu": "nicht gestartet", "aktiv": "gestartet", "verfolgt": "wird verfolgt", "fertig": "abgeschlossen"}
const ZEILE_TYP := {"neu": "QZeile", "aktiv": "QZeileAktiv", "verfolgt": "QZeileVerfolgt", "fertig": "QZeileFertig"}
const ZEILE_FARBE := {"neu": "b9a58a", "aktiv": "ffe7b0", "verfolgt": "ffe9a8", "fertig": "a8b890"}
static var _daten: Array = []
static var _filter_merk := "alle"
static var _sort_merk := "empfohlen"
var _alle: Array = []
var _filter := "alle"
var _sort := "empfohlen"
var _wurzel: Control
var _detail: Control
var _menue: Control
var _hud: Control
var _lang_t := 0.0

func _init() -> void:
	elem = Vector2(177.0, 232.5)
	_filter = _filter_merk
	_sort = _sort_merk

func _inhalt_bauen() -> void:
	_hud = GhHilfe.hud_von(self)
	_laden()
	_zeichnen()
	Spielzustand.inventar_geaendert.connect(_zeichnen)

func _laden() -> void:
	if _daten.is_empty():
		var f := FileAccess.open("res://hud/daten/quests.json", FileAccess.READ)
		if f:
			var d = JSON.parse_string(f.get_as_text())
			if d is Array:
				_daten = d
	_alle = _daten

func _stand(id: String) -> String:
	var q = GhHilfe.zustand("quests")
	if q is Dictionary:
		return String(q.get(id, "neu"))
	return "neu"

func _punkte() -> int:
	var p = GhHilfe.zustand("questpunkte")
	return int(p) if p != null else 0

func _passt(art: String, f: String) -> bool:
	match f:
		"offen": return art == "neu"
		"laufend": return art == "aktiv" or art == "verfolgt"
		"erledigt": return art == "fertig"
	return true

func _zeilen() -> Array:
	var l: Array = []
	for q in _alle:
		if _passt(_stand(String(q.id)), _filter):
			l.append(q)
	match _sort:
		"az": l.sort_custom(func(a, b): return Tx.t(a.titel).naturalnocasecmp_to(Tx.t(b.titel)) < 0)
		"punkte": l.sort_custom(func(a, b): return int(a.punkte) > int(b.punkte) or (int(a.punkte) == int(b.punkte) and Tx.t(a.titel).naturalnocasecmp_to(Tx.t(b.titel)) < 0))
		_: l.sort_custom(func(a, b): return int(a.empf) < int(b.empf))
	return l

func _anzahl(f: String) -> int:
	var n := 0
	for q in _alle:
		if _passt(_stand(String(q.id)), f):
			n += 1
	return n

# ── Aufbau ──
func _label(variante: String, text: String, pos: Vector2, breite := 0.0) -> Label:
	var l := Label.new()
	l.theme_type_variation = variante
	l.text = text
	l.position = pos * C
	if breite > 0.0:
		l.size.x = breite * C
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

func _zeichnen() -> void:
	if _wurzel and is_instance_valid(_wurzel):
		_wurzel.queue_free()
	_wurzel = Control.new()
	_wurzel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inhalt.add_child(_wurzel)
	# Kopf: Titel, Questpunkte rechts, Zierlinie mit Raute
	_wurzel.add_child(_label("FensterTitel", Tx.t("Quests"), Vector2(12.4, 10.9)))
	var qp := _label("QPunkte", "%d %s" % [_punkte(), Tx.t("Quest Points") if Einstellungen.sprache == "en" else Tx.t("Questpunkte")], Vector2(139.8 - 80.0, 12.9), 80.0)
	qp.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	_wurzel.add_child(qp)
	var zl := Panel.new()
	zl.theme_type_variation = "Zierlinie"
	zl.position = Vector2(12.4 * C, 28.9 * C)
	zl.size = Vector2(152.8 * C, 4.0)
	zl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_wurzel.add_child(zl)
	var ra := Control.new()
	ra.position = Vector2(88.8 * C - 12.0, 28.9 * C - 10.0)
	ra.size = Vector2(24, 24)
	ra.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ra.draw.connect(func():
		ra.draw_colored_polygon(PackedVector2Array([Vector2(12, 0), Vector2(24, 12), Vector2(12, 24), Vector2(0, 12)]), Color("1c120a"))
		ra.draw_colored_polygon(PackedVector2Array([Vector2(12, 4), Vector2(20, 12), Vector2(12, 20), Vector2(4, 12)]), Riftmere.farbe("messing")))
	_wurzel.add_child(ra)
	# Filter-Reiter 2 × 2
	for i in FILTER.size():
		var f: String = FILTER[i][0]
		var x := 12.4 + (i % 2) * 78.5
		var y := 35.9 + (i / 2) * 20.9
		var an := f == _filter
		var b := Button.new()
		b.theme_type_variation = "QReiterAn" if an else "QReiter"
		b.focus_mode = Control.FOCUS_NONE
		b.position = Vector2(x - 3.0, y - 3.0) * C
		b.size = Vector2(80.3, 22.7) * C
		b.pressed.connect(func():
			_filter = f
			_filter_merk = f
			_zeichnen())
		_wurzel.add_child(b)
		var t1 := Label.new()
		t1.theme_type_variation = "QReiterText"
		t1.text = Tx.t(String(FILTER[i][1])).to_upper()
		t1.add_theme_color_override("font_color", Color("ffe7b0") if an else Color("b9a58a"))
		var t2 := Label.new()
		t2.theme_type_variation = "QReiterZahl"
		t2.text = str(_anzahl(f))
		var w1 := t1.get_theme_font("font").get_string_size(t1.text, HORIZONTAL_ALIGNMENT_LEFT, -1, 23).x
		var w2 := t2.get_theme_font("font").get_string_size(t2.text, HORIZONTAL_ALIGNMENT_LEFT, -1, 23).x
		var gesamt := w1 + 5.0 * C + w2
		var x0 := (b.size.x - gesamt) * 0.5
		t1.position = Vector2(x0, (b.size.y - 30.0) * 0.5 - 1.0)
		t2.position = Vector2(x0 + w1 + 5.0 * C, (b.size.y - 30.0) * 0.5 - 1.0)
		t1.mouse_filter = Control.MOUSE_FILTER_IGNORE
		t2.mouse_filter = Control.MOUSE_FILTER_IGNORE
		b.add_child(t1)
		b.add_child(t2)
	# Sortierung
	var sl := _label("QSortText", Tx.t("Sortieren"), Vector2(12.4, 81.7))
	_wurzel.add_child(sl)
	var slw := sl.get_theme_font("font").get_string_size(sl.text, HORIZONTAL_ALIGNMENT_LEFT, -1, 24).x / C
	var ob := OptionButton.new()
	ob.theme_type_variation = "QSort"
	ob.focus_mode = Control.FOCUS_NONE
	var sx := 12.4 + slw + 4.2
	ob.position = Vector2(sx - 3.0, 78.4 - 3.0) * C
	ob.size = Vector2(165.2 - sx + 3.0, 23.7) * C
	ob.flat = false
	var sel := 0
	for i in SORT.size():
		ob.add_item(Tx.t(String(SORT[i][1])), i)
		if SORT[i][0] == _sort:
			sel = i
	ob.selected = sel
	ob.item_selected.connect(func(i):
		_sort = String(SORT[i][0])
		_sort_merk = _sort
		_zeichnen())
	_wurzel.add_child(ob)
	var chev := Control.new()
	chev.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	chev.mouse_filter = Control.MOUSE_FILTER_IGNORE
	chev.draw.connect(func():
		var m := Vector2(ob.size.x - 11.0 * C, ob.size.y * 0.5)
		chev.draw_polyline(PackedVector2Array([m + Vector2(-5.5, -3), m + Vector2(0, 2.5), m + Vector2(5.5, -3)]), Color("ffe7b0"), 3.0, true))
	ob.add_child(chev)
	# Liste (scrollt, Original: .qliste 152,8 × 124 CSS-Punkte)
	var sc := ScrollContainer.new()
	sc.position = Vector2(12.4 - 3.0, 105.3 - 3.0) * C
	sc.size = Vector2(152.8 + 6.0, 124.0 + 6.0) * C
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	sc.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	_wurzel.add_child(sc)
	var zeilen := _zeilen()
	var fl := Control.new()
	fl.custom_minimum_size = Vector2(sc.size.x, maxf(zeilen.size() * 23.3 * C + 6.0 * C, 10.0))
	fl.mouse_filter = Control.MOUSE_FILTER_PASS
	sc.add_child(fl)
	if zeilen.is_empty():
		var s := "Keine Quests hier."
		if _filter == "erledigt":
			s = "Noch keine Quest abgeschlossen."
		elif _filter == "laufend":
			s = "Gerade läuft keine Quest."
		var le := _label("QLeer", Tx.t(s), Vector2(0, 40), 152.8)
		le.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		le.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		fl.add_child(le)
	for i in zeilen.size():
		_zeile(fl, zeilen[i], i)

func _zeile(fl: Control, q: Dictionary, i: int) -> void:
	var id := String(q.id)
	var art := _stand(id)
	var b := Button.new()
	b.theme_type_variation = String(ZEILE_TYP.get(art, "QZeile"))
	b.focus_mode = Control.FOCUS_NONE
	b.position = Vector2(0.0, i * 23.3 * C)
	b.size = Vector2(155.95, 26.5) * C
	b.clip_contents = true
	fl.add_child(b)
	var pk := TextureRect.new()
	pk.texture = load("res://hud/theme/q_punkt%s.png" % ("" if art == "neu" else "_" + art))
	pk.position = Vector2(5.9 - 2.0 + 3.0, 6.2 - 2.0 + 3.0) * C if art != "verfolgt" else Vector2(5.9 - 3.0 + 3.0, 6.2 - 3.0 + 3.0) * C
	pk.mouse_filter = Control.MOUSE_FILTER_IGNORE
	b.add_child(pk)
	var t := Label.new()
	t.theme_type_variation = "QZeileText"
	t.text = Tx.t(String(q.titel))
	t.add_theme_color_override("font_color", Color(String(ZEILE_FARBE.get(art, "b9a58a"))))
	t.position = Vector2(18.4 + 3.0, 3.0 + 3.6) * C
	t.size = Vector2(124.4 - 2.0, 14.0) * C
	t.clip_text = true
	t.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	t.mouse_filter = Control.MOUSE_FILTER_IGNORE
	b.add_child(t)
	var press := [false, 0.0, Vector2.ZERO]
	b.button_down.connect(func():
		press[0] = true
		press[1] = Time.get_ticks_msec()
		press[2] = get_global_mouse_position())
	b.gui_input.connect(func(e: InputEvent):
		if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_RIGHT and e.pressed:
			_menue_zeigen(id)
			b.accept_event())
	b.button_up.connect(func():
		if not press[0]:
			return
		press[0] = false
		if (get_global_mouse_position() - (press[2] as Vector2)).length() > 12.0:
			return   # gewischt = scrollen
		if Time.get_ticks_msec() - int(press[1]) >= 500:
			_menue_zeigen(id)
		else:
			_detail_zeigen(id))

# ── Menü, Verfolgen, Details ──
func _menue_zeigen(id: String) -> void:
	var q := _quest(id)
	if q.is_empty() or _hud == null:
		return
	var art := _stand(id)
	var akt: Array = [{"text": Tx.t("Details öffnen"), "sym": "📜", "tat": func(): _detail_zeigen(id), "haupt": true}]
	if art != "fertig":
		akt.append({"text": Tx.t("Nicht mehr verfolgen") if art == "verfolgt" else Tx.t("Verfolgen"), "sym": "🧭", "tat": func(): _verfolgen(id, art != "verfolgt")})
	var p: Vector2 = _hud.get_local_mouse_position()
	_hud.fenster_oeffnen("aktionsmenue", "aktionsmenue", {"x": p.x, "y": p.y, "gruppen": [{"kopf": Tx.t(String(q.titel)), "farbe": Color("ffd86a"), "aktionen": akt}]})

func _verfolgen(id: String, an: bool) -> void:
	if Netz.has_method("quest_verfolgen"):
		Netz.call("quest_verfolgen", id, an)
	var q = GhHilfe.zustand("quests")
	if q is Dictionary:
		q[id] = "verfolgt" if an else "aktiv"
	_zeichnen()
	if _detail != null and is_instance_valid(_detail):
		_detail_zeigen(id)

func _quest(id: String) -> Dictionary:
	for q in _alle:
		if String(q.id) == id:
			return q
	return {}

func _exit_tree() -> void:
	if _detail != null and is_instance_valid(_detail):
		_detail.queue_free()

func _detail_zeigen(id: String) -> void:
	if _detail != null and is_instance_valid(_detail):
		_detail.queue_free()
	_detail = null
	var q := _quest(id)
	if q.is_empty() or _hud == null:
		return
	_detail = QuestDetail.new(q, _stand(id), func(): _detail.queue_free(); _detail = null, func(an): _verfolgen(id, an))
	_hud.add_child(_detail)

## Detailblatt: Abdunklung über das ganze HUD, Leder-Tafel in der Mitte (tafel.questinfo)
class QuestDetail extends Control:
	var _q: Dictionary
	var _art: String
	var _zu: Callable
	var _verf: Callable
	func _init(q: Dictionary, art: String, zu: Callable, verf: Callable) -> void:
		_q = q
		_art = art
		_zu = zu
		_verf = verf
	func _ready() -> void:
		var hud := GhHilfe.hud_von(self)
		position = Vector2.ZERO
		size = hud.size
		mouse_filter = Control.MOUSE_FILTER_STOP
		gui_input.connect(func(e: InputEvent):
			if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
				_zu.call())
		var dunkel := ColorRect.new()
		dunkel.color = Color(5.0 / 255.0, 4.0 / 255.0, 9.0 / 255.0, 0.75)
		dunkel.size = size
		dunkel.mouse_filter = Control.MOUSE_FILTER_IGNORE
		add_child(dunkel)
		# Tafel 836 × 327,1 in der Mitte; Leder samt Ringen (7 px) = Fenster 850 × 341,1
		var tw := 836.0
		var th := 327.1
		var f := LederFenster.new("", Vector2(tw + 14.0, th + 14.0))
		f.position = Vector2((size.x - tw) * 0.5 - 7.0, size.y * 0.5 - th * 0.5 - 7.0)
		add_child(f)
		f.geschlossen.connect(func(): _zu.call())
		var inh := Control.new()
		inh.position = Vector2(7, 7)
		inh.size = Vector2(tw, th)
		inh.mouse_filter = Control.MOUSE_FILTER_IGNORE
		f.add_child(inh)
		await get_tree().process_frame
		for c in f.get_children():
			if c is Label or c is Button:
				c.visible = false
			elif c is Control and c != inh and c != f.inhalt and c.size.y == 4.0:
				c.visible = false
			elif c is Control and c != inh and c.size == Vector2(24, 12):
				c.visible = false
		var mat = f.get_child(0).material
		if mat is ShaderMaterial:
			mat.set_shader_parameter("naht_abstand", 100000.0)
		_inhalt(inh, tw, th)
	func _inhalt(w: Control, tw: float, th: float) -> void:
		var art := _art
		# Kopf: Raute, Titel, Ort · Stand, Verfolgen, Schließen
		var r := GhHilfe.Raute.new()
		r.position = Vector2(616.0 - 582.0 - 6, 333.0 - 297.9 - 6)
		r.size = Vector2(12, 12)
		r.seite = 8.0
		match art:
			"aktiv":
				r.fuell = Color("c99a3c")
				r.rand = Color("ffd36a")
			"verfolgt":
				r.fuell = Color("ffe08a")
				r.rand = Color("fff3cf")
			"fertig":
				r.fuell = Color("6f8a4a")
				r.rand = Color("a8d070")
		w.add_child(r)
		var t := GhHilfe.label(w, Tx.t(String(_q.titel)), Vector2(634.6 - 582.0, 313.1 - 297.9), GhHilfe.fv(SStil.titel(), 19.8, 0.08), 19.8, Color("f6e2b0"))
		t.add_theme_color_override("font_shadow_color", Color("1c120a"))
		t.add_theme_constant_override("shadow_offset_y", 2)
		GhHilfe.label(w, "%s · %s" % [Tx.t(String(_q.ort)), Tx.t(String(ART_TEXT[art]))], Vector2(634.6 - 582.0, 337.0 - 297.9), Stil.schrift_text(), 13.2, Color("cdb98a"))
		if art != "fertig":
			var vk := GhHilfe.Okt.new()
			vk.position = Vector2(1227.3 - 582.0, 318.7 - 297.9)
			vk.size = Vector2(118.3, 31.2)
			vk.mouse_filter = Control.MOUSE_FILTER_STOP
			vk.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
			if art == "verfolgt":
				vk.rand = Color("ffd36a")
				vk.fuell = Color("3a2c16")
			w.add_child(vk)
			var kompass := GhHilfe.emoji("kompass", 14)
			var tr := TextureRect.new()
			tr.texture = kompass
			tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			tr.size = Vector2(14, 14)
			tr.position = Vector2(10, 8.6)
			tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
			vk.add_child(tr)
			GhHilfe.label(vk, Tx.t("Wird verfolgt") if art == "verfolgt" else Tx.t("Verfolgen"), Vector2(30, 6.6), SStil.titel(), 13.2, Color("ffe9a8") if art == "verfolgt" else Color("e9cf8e"))
			vk.gui_input.connect(func(e: InputEvent):
				if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
					_verf.call(art != "verfolgt"))
		# runder Schließknopf (.schliessen der Tafel)
		var x := Control.new()
		x.position = Vector2(1369.8 - 582.0, 313.1 - 297.9)
		x.size = Vector2(33, 33)
		x.mouse_filter = Control.MOUSE_FILTER_STOP
		x.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
		x.draw.connect(func():
			var s := StyleBoxFlat.new()
			s.bg_color = Color("1a140d")
			s.border_color = Color("b08a3c")
			s.set_border_width_all(2)
			s.set_corner_radius_all(17)
			x.draw_style_box(s, Rect2(Vector2.ZERO, x.size))
			var c := x.size * 0.5
			x.draw_line(c + Vector2(-4, -4), c + Vector2(4, 4), Color("f0d48a"), 1.8, true)
			x.draw_line(c + Vector2(4, -4), c + Vector2(-4, 4), Color("f0d48a"), 1.8, true))
		x.gui_input.connect(func(e: InputEvent):
			if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
				_zu.call())
		w.add_child(x)
		GhHilfe.zierlinie(w, Vector2(610.4 - 582.0, 364.1 - 297.9), 779.2)
		# linke Spalte
		var ex := 610.4 - 582.0
		var ey := 375.2 - 297.9
		GhHilfe.label(w, Tx.t("Abschluss") if art == "fertig" else Tx.t("Aufgabe"), Vector2(ex, ey), GhHilfe.fv(SStil.titel(), 13.2, 0.05), 13.2, Color("e9cf8e"))
		var box := GhHilfe.Okt.new()
		box.position = Vector2(ex, 397.6 - 297.9)
		box.size = Vector2(420, 38.4)
		box.rand = Color("c99a3c")
		box.fuell = Color("3a2c16")
		box.fuell2 = Color("1c140a")
		w.add_child(box)
		var pf := Label.new()
		pf.text = "★" if art == "fertig" else "➤"
		pf.position = Vector2(9, 9)
		pf.add_theme_font_size_override("font_size", 14)
		pf.add_theme_color_override("font_color", Color("ffd36a"))
		box.add_child(pf)
		var jt := GhHilfe.label(box, Tx.t(String(_q.jetzt)), Vector2(26, 9), Stil.schrift_fett(), 14.85, Color("ffe7b0"))
		jt.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		jt.custom_minimum_size.x = 384
		jt.size.x = 384
		# rechte Spalte
		var rx := 1066.5 - 582.0
		var trenn := ColorRect.new()
		trenn.color = Color("5a4528")
		trenn.position = Vector2(1050.1 - 582.0, 373.0 - 297.9)
		trenn.size = Vector2(1, 236.8)
		trenn.mouse_filter = Control.MOUSE_FILTER_IGNORE
		w.add_child(trenn)
		var y := 375.2 - 297.9
		if String(_q.start) != "":
			GhHilfe.label(w, Tx.t("So startest du"), Vector2(rx, y), GhHilfe.fv(SStil.titel(), 13.2, 0.05), 13.2, Color("e9cf8e"))
			y += 22.4
			y += _absatz(w, Tx.t(String(_q.start)), Vector2(rx, y), Color("e9dcb8"), false) + 10.0
		GhHilfe.label(w, Tx.t("Voraussetzungen"), Vector2(rx, y), GhHilfe.fv(SStil.titel(), 13.2, 0.05), 13.2, Color("e9cf8e"))
		y += 22.4
		if (_q.vor as Array).is_empty():
			y += _absatz(w, Tx.t("Keine"), Vector2(rx, y), Color("a8946a"), true) + 10.0
		else:
			for v in _q.vor:
				y += _absatz(w, "•  " + Tx.t(String(v)), Vector2(rx, y), Color("e9dcb8"), false)
			y += 10.0
		if String(_q.belohnung) != "":
			var h := Tx.t("Belohnung")
			if art == "fertig":
				h += " " + Tx.t("erhalten")
			GhHilfe.label(w, h, Vector2(rx, y), GhHilfe.fv(SStil.titel(), 13.2, 0.05), 13.2, Color("e9cf8e"))
			y += 22.4
			var s := String(_q.belohnung)
			if s.begins_with("Belohnung:"):
				s = s.substr(10).strip_edges()
			if int(_q.punkte) > 0:
				s += " · " + (Tx.t("{1} Questpunkte", [int(_q.punkte)]) if int(_q.punkte) > 1 else Tx.t("{1} Questpunkt", [int(_q.punkte)]))
			_absatz(w, s, Vector2(rx, y), Color("ffe7b0"), false)
	func _absatz(w: Control, s: String, pos: Vector2, farbe: Color, kursiv: bool) -> float:
		var l := GhHilfe.label(w, s, pos, Stil.schrift_text(), 14.85, farbe)
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		l.custom_minimum_size.x = 318.7
		l.size.x = 318.7
		l.add_theme_constant_override("line_spacing", 2)
		return l.get_combined_minimum_size().y
