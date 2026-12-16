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
	elem = Vector2(Werte.zahl("fenster.quests.elem_b", 177.0), Werte.zahl("fenster.quests.elem_h", 232.5))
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
		var x := Werte.zahl("fenster.quests.filter_x", 12.4) + (i % 2) * Werte.zahl("fenster.quests.filter_schritt_x", 78.5)
		var y := Werte.zahl("fenster.quests.filter_y", 35.9) + (i / 2) * Werte.zahl("fenster.quests.filter_schritt_y", 20.9)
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
	RTafel.ohne_faenger(fl)
	RTafel.tippen(fl, func(pos: Vector2):          # Tippen = Details, Halten/Rechtsklick = Menü; Wischen scrollt
		var i := int(floor(pos.y / (23.3 * C)))
		if i < 0 or i >= zeilen.size() or pos.y > (i * 23.3 + 26.5) * C:
			return null
		return String(zeilen[i].id),
		func(id): _detail_zeigen(id),
		func(id): _menue_zeigen(id))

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
	# Schritttexte und „Was jetzt?“ aus dem echten Stand (quest_text.gd), sonst bleibt der statische Text aus quests.json
	var roh = GhHilfe.zustand("quests_roh")
	if roh is Dictionary and roh.has(id):
		var qq := q.duplicate()
		var jt := QuestText.jetzt(id, String(roh[id]))
		if jt != "":
			qq["jetzt"] = jt
		qq["erledigt"] = QuestText.erledigt(id, String(roh[id]))
		q = qq
	_detail = QuestDetail.new(q, _stand(id), func(): _detail.queue_free(); _detail = null, func(an): _verfolgen(id, an))
	_hud.add_child(_detail)

## Detailblatt (Original: rahmen.ts questDetails, CSS „#ez-konto .tafel.questinfo“): Abdunklung über das ganze HUD, Tafel in der Mitte im Theme-Look.
## Kopf (Punkt, Titel, Ort · Stand, Verfolgen, Schließen), links Aufgabe + Erledigt, rechts Start, Voraussetzungen, Belohnung. Maße in Bildpunkten (3 × CSS-Punkt).
class QuestDetail extends Control:
	const P := 3.0
	const RAND := 14.0
	static var BREITE := Werte.zahl("fenster.quests.detail_breite", 539.6)
	static var MAXH := Werte.zahl("fenster.quests.detail_hoehe_max", 380.0)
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
		theme = Riftmere.theme()
		var hud := GhHilfe.hud_von(self)
		position = Vector2.ZERO
		size = hud.size
		mouse_filter = Control.MOUSE_FILTER_STOP
		gui_input.connect(func(e: InputEvent):
			if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
				FZier.verbraucht()
				_zu.call())
		var dunkel := ColorRect.new()
		dunkel.color = Color(5.0 / 255.0, 4.0 / 255.0, 9.0 / 255.0, 0.75)
		dunkel.size = size
		dunkel.mouse_filter = Control.MOUSE_FILTER_IGNORE
		add_child(dunkel)
		_tafel()

	## Zeilen eines Textes bei Breite w (Bildpunkte): ein Probe-Label mit denselben Einstellungen zählt sie
	func _zeilen(text: String, variante: String, w: float) -> int:
		var l := Label.new()
		l.theme_type_variation = variante
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		l.text = text
		l.size = Vector2(w, 10.0)
		l.visible = false
		add_child(l)
		var n := l.get_line_count()
		remove_child(l)
		l.free()
		return maxi(1, n)

	func _text(parent: Control, variante: String, text: String, pos: Vector2, w: float) -> float:
		var l := Label.new()
		l.theme_type_variation = variante
		l.text = text
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		l.position = pos
		l.size = Vector2(w, 10.0)
		l.mouse_filter = Control.MOUSE_FILTER_IGNORE
		parent.add_child(l)
		var n := _zeilen(text, variante, w)
		l.size.y = n * 36.4
		return n * 36.4

	func _h3(parent: Control, text: String, pos: Vector2, klein := "") -> void:
		var l := Label.new()
		l.theme_type_variation = "QiH3"
		l.text = text.to_upper()
		l.position = pos
		l.mouse_filter = Control.MOUSE_FILTER_IGNORE
		parent.add_child(l)
		if klein != "":
			var w := l.get_theme_font("font").get_string_size(l.text, HORIZONTAL_ALIGNMENT_LEFT, -1, 25).x
			var k := Label.new()
			k.theme_type_variation = "QiKlein"
			k.text = klein
			k.position = pos + Vector2(w + 7.0 * P, 1.0)
			k.mouse_filter = Control.MOUSE_FILTER_IGNORE
			parent.add_child(k)

	func _tafel() -> void:
		var art := _art
		var inh := Control.new()           # Spalteninhalt (scrollt, falls zu hoch)
		inh.mouse_filter = Control.MOUSE_FILTER_PASS
		var lx := 0.0                       # linke Spalte
		var lw := 271.4 * P
		var rx := 285.1 * P                 # rechte Spalte: Rand 1 px + 14 px Abstand
		var rw := 205.6 * P
		# links
		var y := 1.4 * P
		_h3(inh, Tx.t("Abschluss") if art == "fertig" else Tx.t("Aufgabe"), Vector2(lx, y))
		y += 13.8 * P
		var jt_n := _zeilen(Tx.t(String(_q.jetzt)), "QiJetzt", lw - 25.3 * P)
		var jh := jt_n * 36.4 + 11.2 * P
		var jb := Panel.new()
		jb.theme_type_variation = "QiJetzt"
		jb.position = Vector2(lx, y) - Vector2(9, 9)
		jb.size = Vector2(lw, jh) + Vector2(18, 18)
		jb.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inh.add_child(jb)
		var pf := Label.new()
		pf.theme_type_variation = "QiJetzt"
		pf.text = "★" if art == "fertig" else "➤"
		pf.add_theme_color_override("font_color", Color("ffd36a"))
		pf.position = Vector2(lx + 6.3 * P, y + 5.6 * P - 2.0)
		pf.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inh.add_child(pf)
		_text(inh, "QiJetzt", Tx.t(String(_q.jetzt)), Vector2(lx + 18.3 * P, y + 5.6 * P), lw - 25.3 * P)
		var ly := y + jh + 7.0 * P
		var erl: Array = _q.get("erledigt", [])
		if not erl.is_empty():
			_h3(inh, Tx.t("Erledigt"), Vector2(lx, ly), str(erl.size()))
			ly += 13.8 * P
			for s in erl:
				var tl := RichTextLabel.new()
				tl.theme_type_variation = "QiSchritt"
				tl.bbcode_enabled = true
				tl.scroll_active = false
				tl.fit_content = false
				tl.text = "[s]%s[/s]" % Tx.t(String(s))
				var n := _zeilen(Tx.t(String(s)), "QiText", lw - 14.0 * P)
				tl.position = Vector2(lx + 14.0 * P, ly)
				tl.size = Vector2(lw - 14.0 * P, n * 36.4)
				tl.mouse_filter = Control.MOUSE_FILTER_IGNORE
				inh.add_child(tl)
				var ck := Label.new()
				ck.theme_type_variation = "QiJetzt"
				ck.text = "✓"
				ck.add_theme_color_override("font_color", Color("8fbf5a"))
				ck.position = Vector2(lx + 3.0 * P, ly)
				ck.mouse_filter = Control.MOUSE_FILTER_IGNORE
				inh.add_child(ck)
				ly += n * 36.4 + 2.1 * P
		# rechts
		var ry := 1.4 * P
		if String(_q.start) != "":
			_h3(inh, Tx.t("So startest du"), Vector2(rx, ry))
			ry += 13.8 * P
			ry += _text(inh, "QiText", Tx.t(String(_q.start)), Vector2(rx, ry), rw) + 7.0 * P
		_h3(inh, Tx.t("Voraussetzungen"), Vector2(rx, ry))
		ry += 13.8 * P
		if (_q.vor as Array).is_empty():
			ry += _text(inh, "QiKeine", Tx.t("Keine"), Vector2(rx, ry), rw) + 7.0 * P
		else:
			for v in _q.vor:
				var pk := Label.new()
				pk.theme_type_variation = "QiText"
				pk.text = "•"
				pk.position = Vector2(rx + 4.0 * P, ry)
				pk.mouse_filter = Control.MOUSE_FILTER_IGNORE
				inh.add_child(pk)
				ry += _text(inh, "QiText", Tx.t(String(v)), Vector2(rx + 12.7 * P, ry), rw - 12.7 * P)
			ry += 7.0 * P
		if String(_q.belohnung) != "":
			_h3(inh, Tx.t("Belohnung"), Vector2(rx, ry), Tx.t("erhalten") if art == "fertig" else "")
			ry += 13.8 * P
			var s := String(_q.belohnung)
			if s.begins_with("Belohnung: "):
				s = s.substr(11)
			if int(_q.punkte) > 0:
				s += " · " + (Tx.t("{1} Questpunkte", [int(_q.punkte)]) if int(_q.punkte) > 1 else Tx.t("{1} Questpunkt", [int(_q.punkte)]))
			ry += _text(inh, "QiBelohnung", Tx.t(s) if Tx.t(s) != s else s, Vector2(rx, ry), rw) + 7.0 * P
		var inhalt_h := maxf(ly - 7.0 * P, ry - 7.0 * P)
		# Maße der Tafel
		var kopf_h := 43.7 * P
		var hoehe := minf(kopf_h + inhalt_h + 6.6 * P, MAXH * P)
		var tafel := Vector2(BREITE * P, hoehe)
		var wurzel := Control.new()
		wurzel.scale = Vector2(Riftmere.PX, Riftmere.PX)
		wurzel.mouse_filter = Control.MOUSE_FILTER_IGNORE
		add_child(wurzel)
		var o := Vector2(RAND, RAND) * P
		var rahmen := Panel.new()
		rahmen.theme_type_variation = "QiRahmen"
		rahmen.size = tafel + o * 2.0
		rahmen.mouse_filter = Control.MOUSE_FILTER_STOP
		wurzel.add_child(rahmen)
		wurzel.position = Vector2((size.x - (tafel.x + o.x * 2.0) * Riftmere.PX) * 0.5, (size.y - (tafel.y + o.y * 2.0) * Riftmere.PX) * 0.5)
		# Kopf: Punkt, Titel, Ort · Stand, Verfolgen, Schließen
		var pk := TextureRect.new()
		pk.texture = load("res://hud/theme/qi_punkt_%s.png" % art)
		pk.position = o + Vector2(18.0 - 3.0, 6.7 + 7.8 - 3.0) * P
		pk.mouse_filter = Control.MOUSE_FILTER_IGNORE
		wurzel.add_child(pk)
		var tl := Label.new()
		tl.theme_type_variation = "QiTitel"
		tl.text = Tx.t(String(_q.titel)).to_upper()
		tl.position = o + Vector2(33.6, 6.7) * P
		tl.size = Vector2(357.9, 13.1) * P
		tl.clip_text = true
		tl.mouse_filter = Control.MOUSE_FILTER_IGNORE
		wurzel.add_child(tl)
		var ol := Label.new()
		ol.theme_type_variation = "QiOrt"
		ol.text = "%s · %s" % [Tx.t(String(_q.ort)), Tx.t(String(ART_TEXT[art]))]
		ol.position = o + Vector2(33.6, 6.7 + 13.7) * P
		ol.mouse_filter = Control.MOUSE_FILTER_IGNORE
		wurzel.add_child(ol)
		if art != "fertig":
			var vb := Button.new()
			var an := art == "verfolgt"
			vb.theme_type_variation = "QiVerfolgenAn" if an else "QiVerfolgen"
			vb.text = "🧭 " + (Tx.t("Wird verfolgt") if an else Tx.t("Verfolgen")).to_upper()
			vb.focus_mode = Control.FOCUS_NONE
			vb.position = o + Vector2(398.6 - 3.0, 9.8 - 3.0) * P
			vb.size = Vector2(100.6, 25.5) * P
			vb.pressed.connect(func(): _verf.call(not an))
			wurzel.add_child(vb)
		var x := Button.new()
		x.theme_type_variation = "QiZu"
		x.text = "✕"
		x.focus_mode = Control.FOCUS_NONE
		x.position = o + Vector2(508.8 - 3.0, 9.5 - 3.0) * P
		x.size = Vector2(27.3, 27.3) * P
		x.pressed.connect(func(): _zu.call())
		wurzel.add_child(x)
		# Linie unter dem Kopf mit Raute
		var zl := Panel.new()
		zl.theme_type_variation = "Zierlinie"
		zl.position = o + Vector2(18.0, 38.1) * P - Vector2(0, 2.0)
		zl.size = Vector2(503.5 * P, 4.0)
		zl.mouse_filter = Control.MOUSE_FILTER_IGNORE
		wurzel.add_child(zl)
		var ra := Control.new()
		ra.position = o + Vector2(18.0 + 503.5 * 0.5, 38.1 + 0.5) * P - Vector2(9, 9)
		ra.size = Vector2(18, 18)
		ra.mouse_filter = Control.MOUSE_FILTER_IGNORE
		ra.draw.connect(func():
			ra.draw_colored_polygon(PackedVector2Array([Vector2(9, 0), Vector2(18, 9), Vector2(9, 18), Vector2(0, 9)]), Color("e0b860"))
			ra.draw_colored_polygon(PackedVector2Array([Vector2(9, 3), Vector2(15, 9), Vector2(9, 15), Vector2(3, 9)]), Color("1c150d")))
		wurzel.add_child(ra)
		# Spalten (scrollt, falls zu hoch); Trennlinie zwischen den Spalten
		var sc := ScrollContainer.new()
		sc.position = o + Vector2(18.0, 43.7) * P
		sc.size = Vector2(503.5 * P, hoehe - kopf_h - 6.6 * P)
		sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
		sc.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
		wurzel.add_child(sc)
		inh.custom_minimum_size = Vector2(503.5 * P, inhalt_h)
		sc.add_child(inh)
		var tr := ColorRect.new()
		tr.color = Color("5a4528")
		tr.position = o + Vector2(18.0 + 284.2, 43.7) * P
		tr.size = Vector2(1.0, minf(inhalt_h, hoehe - kopf_h - 6.6 * P))
		tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
		wurzel.add_child(tr)
