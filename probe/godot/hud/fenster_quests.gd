extends Control
## Questbuch im Leder-Look des Live-Spiels (.tab-quests in index.html, rahmen.ts „quests“): Kopf mit Questpunkten, Filter Alle/Offen/Laufend/Erledigt,
## Sortierung, scrollende Liste schmaler Achteck-Zeilen; Antippen öffnet das Detailblatt (Pergament in der Bildschirmmitte), langes Drücken/Rechtsklick das Aktionsmenü.
## Daten: hud/daten/quests.json (aus shared/quests.ts erzeugt), Stand aus Spielzustand.quests (Dictionary id → "neu"|"aktiv"|"verfolgt"|"fertig", tolerant), Questpunkte aus Spielzustand.questpunkte.
## Aktionen nur über Netz.quest_verfolgen(id, an), falls vorhanden. Besitzer: Godot-HUD, Rolle Quests-Fenster.
signal zaehler(text: String)
signal schliessen
static func titel() -> String: return "Quests"
static func groesse() -> Vector2: return Vector2(344, 685)
static func position(hud: Vector2) -> Vector2: return Vector2(hud.x - 481.2, 233.8)

const OX := 1518.8   ## Fensterecke im Live-Bild (2000×923) – alle Maße unten sind Live-Bildkoordinaten
const OY := 233.8
const FILTER := [["alle", "Alle"], ["offen", "Offen"], ["laufend", "Laufend"], ["erledigt", "Erledigt"]]
const SORT := [["empfohlen", "Empfohlen"], ["az", "A–Z"], ["punkte", "Questpunkte"]]
const ART_TEXT := {"neu": "nicht gestartet", "aktiv": "gestartet", "verfolgt": "wird verfolgt", "fertig": "abgeschlossen"}
const QUEST_SVG := '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="%c" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10.5a2 2 0 0 1 0 4H17v10.5a2 2 0 0 1-2 2H6.5a2 2 0 0 1 0-4H7z"/><path d="M7 16.5V4M15.5 4a2 2 0 0 0-2 2"/><path d="M12 9v4.2"/><circle cx="12" cy="15.6" r=".6" fill="%c"/></svg>'

static var _daten: Array = []
var _lf: Control
var _alle: Array = []
var _filter := "alle"
var _sort := "empfohlen"
var _kopf := {}
var _filter_knoepfe := {}
var _sort_text: Label
var _sort_liste: Control
var _klipp: Control
var _liste: Control
var _scroll := 0.0
var _leer: Control
var _detail: Control
var _menue: Control
var _hud: Control

func _p(x: float, y: float) -> Vector2:
	return Vector2(x - OX, y - OY)

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	_lf = get_parent().get_parent() as Control
	set_position(-get_parent().position)
	size = _lf.size
	_hud = GhHilfe.hud_von(self)
	_laden()
	_kopf = GhHilfe.kopf(self, _lf, Tx.t("Quests"), "", func(): schliessen.emit())
	_filter_bauen()
	_sort_bauen()
	_klipp = Control.new()
	_klipp.position = _p(1545.4, 406.4)
	_klipp.size = Vector2(290.8, 486.0)
	_klipp.clip_contents = true
	_klipp.mouse_filter = Control.MOUSE_FILTER_PASS
	_klipp.gui_input.connect(_klipp_eingabe)
	add_child(_klipp)
	_neu()

func _laden() -> void:
	if _daten.is_empty():
		var f := FileAccess.open("res://hud/daten/quests.json", FileAccess.READ)
		if f:
			var d = JSON.parse_string(f.get_as_text())
			if d is Array:
				_daten = d
	_alle = _daten

func _stand(id: String) -> String:
	var q = Spielzustand.get("quests")
	if q is Dictionary:
		return String(q.get(id, "neu"))
	return "neu"

func _punkte() -> int:
	var p = Spielzustand.get("questpunkte")
	return int(p) if p != null else 0

func _zeilen() -> Array:
	var l: Array = []
	for q in _alle:
		var art := _stand(String(q.id))
		var ok := true
		match _filter:
			"offen": ok = art == "neu"
			"laufend": ok = art == "aktiv" or art == "verfolgt"
			"erledigt": ok = art == "fertig"
		if ok:
			l.append(q)
	match _sort:
		"az": l.sort_custom(func(a, b): return Tx.t(a.titel).naturalnocasecmp_to(Tx.t(b.titel)) < 0)
		"punkte": l.sort_custom(func(a, b): return int(a.punkte) > int(b.punkte) or (int(a.punkte) == int(b.punkte) and Tx.t(a.titel).naturalnocasecmp_to(Tx.t(b.titel)) < 0))
		_: l.sort_custom(func(a, b): return int(a.empf) < int(b.empf))
	return l

func _anzahl(f: String) -> int:
	var n := 0
	for q in _alle:
		var art := _stand(String(q.id))
		if f == "alle" or (f == "offen" and art == "neu") or (f == "laufend" and (art == "aktiv" or art == "verfolgt")) or (f == "erledigt" and art == "fertig"):
			n += 1
	return n

# ── Kopf, Filter, Sortierung ────────────────────────────────────────────────
func _filter_bauen() -> void:
	for i in 4:
		var key: String = FILTER[i][0]
		var pos := _p(1545.4 + (i % 2) * 148.7, 297.5 + (i / 2) * 32.4)
		var b := GhHilfe.Okt.new()
		b.position = pos
		b.size = Vector2(142.1, 25.8)
		b.mouse_filter = Control.MOUSE_FILTER_STOP
		b.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
		b.gui_input.connect(func(e: InputEvent):
			if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
				_filter = key
				_scroll = 0.0
				_neu())
		add_child(b)
		var t := GhHilfe.label(b, "", Vector2.ZERO, SStil.titel(), 12.1, Color("b9a57c"))
		var e := GhHilfe.label(b, "", Vector2.ZERO, SStil.klein(), 12.1, Color("cdb98a"))
		_filter_knoepfe[key] = [b, t, e]

func _filter_zeigen() -> void:
	for i in 4:
		var key: String = FILTER[i][0]
		var d: Array = _filter_knoepfe[key]
		var an: bool = key == _filter
		var b: GhHilfe.Okt = d[0]
		b.rand = Color("ffd36a") if an else Color("6d5632")
		b.fuell = Color("2e2314") if an else Color("17120c")
		b.queue_redraw()
		d[1].text = Tx.t(FILTER[i][1])
		d[1].add_theme_color_override("font_color", Color("ffe7b0") if an else Color("b9a57c"))
		d[2].text = str(_anzahl(key))
		var wt := GhHilfe.breite(SStil.titel(), d[1].text, 12.1)
		var we := GhHilfe.breite(SStil.klein(), d[2].text, 12.1)
		var x0 := (b.size.x - (wt + 3.3 + we)) * 0.5
		d[1].position = Vector2(x0, 4.4 + 1.0)
		d[2].position = Vector2(x0 + wt + 3.3, 4.4)

func _sort_bauen() -> void:
	GhHilfe.label(self, Tx.t("Sortieren"), _p(1545.4, 369.3), SStil.titel(), 12.65, Color("a8946a"))
	var sel := Control.new()
	sel.position = _p(1583.9, 363.4)
	sel.size = Vector2(252.3, 28.8)
	sel.mouse_filter = Control.MOUSE_FILTER_STOP
	sel.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	sel.draw.connect(func():
		var s := StyleBoxFlat.new()
		s.bg_color = Color("1a140d")
		s.border_color = Color("6d5632")
		s.set_border_width_all(2)
		s.set_corner_radius_all(6)
		sel.draw_style_box(s, Rect2(Vector2.ZERO, sel.size))
		var c := Vector2(sel.size.x - 12.0, sel.size.y * 0.5)
		sel.draw_polyline(PackedVector2Array([c + Vector2(-3.5, -1.8), c + Vector2(0, 1.8), c + Vector2(3.5, -1.8)]), Color("ffe7b0"), 1.7, true))
	sel.gui_input.connect(func(e: InputEvent):
		if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			_sort_liste.visible = not _sort_liste.visible)
	add_child(sel)
	_sort_text = GhHilfe.label(sel, "", Vector2(11, 6), SStil.klein(), 13.2, Color("ffe7b0"))
	# Aufklapp-Liste
	_sort_liste = Control.new()
	_sort_liste.position = sel.position + Vector2(0, 30)
	_sort_liste.size = Vector2(252.3, 3 * 26 + 8)
	_sort_liste.visible = false
	_sort_liste.z_index = 5
	_sort_liste.draw.connect(func():
		var s := StyleBoxFlat.new()
		s.bg_color = Color("1a140d")
		s.border_color = Color("6d5632")
		s.set_border_width_all(2)
		s.set_corner_radius_all(6)
		_sort_liste.draw_style_box(s, Rect2(Vector2.ZERO, _sort_liste.size)))
	add_child(_sort_liste)
	for i in 3:
		var k: String = SORT[i][0]
		var z := Control.new()
		z.position = Vector2(4, 4 + i * 26)
		z.size = Vector2(244.3, 26)
		z.mouse_filter = Control.MOUSE_FILTER_STOP
		z.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
		z.draw.connect(func():
			if _sort == k:
				z.draw_rect(Rect2(Vector2.ZERO, z.size), Color("3a2c16")))
		z.gui_input.connect(func(e: InputEvent):
			if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
				_sort = k
				_scroll = 0.0
				_sort_liste.visible = false
				_neu())
		_sort_liste.add_child(z)
		GhHilfe.label(z, Tx.t(SORT[i][1]), Vector2(8, 4), SStil.klein(), 13.2, Color("ffe7b0"))

# ── Liste ───────────────────────────────────────────────────────────────────
func _neu() -> void:
	_kopf["zaehler"].text = Tx.t("{1} Questpunkte", [_punkte()]) if _punkte() != 1 else Tx.t("{1} Questpunkt", [_punkte()])
	_filter_zeigen()
	for s in SORT:
		if s[0] == _sort:
			_sort_text.text = Tx.t(s[1])
	for k in _klipp.get_children():
		k.queue_free()
	_leer = null
	var l := _zeilen()
	if l.is_empty():
		_leer_bauen()
		return
	_liste = Control.new()
	_liste.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_klipp.add_child(_liste)
	var y := 0.0
	for q in l:
		_zeile(q, y)
		y += 35.6
	_liste.size = Vector2(286.4, y)
	_scroll_setzen(_scroll)

func _zeile(q: Dictionary, y: float) -> void:
	var art := _stand(String(q.id))
	var z := GhHilfe.Okt.new()
	z.position = Vector2(0, y)
	z.size = Vector2(286.4, 31.2)
	z.rand = Color("4a3a24")
	z.fuell = Color("1f1810")
	z.fuell2 = Color("120d08")
	var text := Color("b9a57c")
	match art:
		"aktiv":
			z.rand = Color("8a6a3a")
			text = Color("ffe7b0")
		"verfolgt":
			z.rand = Color("ffd36a")
			z.fuell = Color("3a2c16")
			z.fuell2 = Color("1c140a")
			text = Color("ffe9a8")
		"fertig":
			text = Color("a8b890")
	z.mouse_filter = Control.MOUSE_FILTER_STOP
	z.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	var rand0 := z.rand
	z.mouse_entered.connect(func(): z.rand = Color("c99a3c"); z.queue_redraw())
	z.mouse_exited.connect(func(): z.rand = rand0; z.queue_redraw())
	var id := String(q.id)
	var press := [0.0, false]
	z.gui_input.connect(func(e: InputEvent):
		if e is InputEventMouseButton:
			if e.button_index == MOUSE_BUTTON_LEFT and e.pressed:
				press[0] = Time.get_ticks_msec()
				press[1] = true
			elif e.button_index == MOUSE_BUTTON_LEFT and not e.pressed and press[1]:
				press[1] = false
				if Time.get_ticks_msec() - press[0] > 500:
					_menue_zeigen(id, z.get_global_mouse_position())
				else:
					_detail_zeigen(id)
			elif e.button_index == MOUSE_BUTTON_RIGHT and e.pressed:
				_menue_zeigen(id, z.get_global_mouse_position()))
	_liste.add_child(z)
	var r := GhHilfe.Raute.new()
	r.position = Vector2(15.4 - 8, 15.6 - 8)
	r.size = Vector2(16, 16)
	r.seite = 8.77
	match art:
		"aktiv":
			r.fuell = Color("c99a3c")
			r.rand = Color("ffd36a")
		"verfolgt":
			r.fuell = Color("ffe08a")
			r.rand = Color("fff3cf")
			r.glanz = Color(1, 0.88, 0.54, 0.35)
		"fertig":
			r.fuell = Color("6f8a4a")
			r.rand = Color("a8d070")
	z.add_child(r)
	var t := GhHilfe.label(z, Tx.t(String(q.titel)), Vector2(28.6, 5.6), SStil.titel(), 13.75, text)
	t.clip_text = true
	t.custom_minimum_size.x = 246.8
	t.size.x = 246.8
	if _sort == "punkte" and int(q.punkte) > 0:
		var qp := GhHilfe.label(z, "%d QP" % int(q.punkte), Vector2(230, 8), SStil.klein(), 12.1, text, HORIZONTAL_ALIGNMENT_RIGHT, 48)
		qp.modulate.a = 0.8

func _leer_bauen() -> void:
	_leer = Control.new()
	_leer.size = _klipp.size
	_leer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_klipp.add_child(_leer)
	var img := Image.new()
	img.load_svg_from_string(QUEST_SVG.replace("%c", "#cdb98a"), 38.0 * 2.0 / 24.0)
	var tr := TextureRect.new()
	tr.texture = ImageTexture.create_from_image(img)
	tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	tr.size = Vector2(38, 38)
	tr.position = Vector2((_klipp.size.x - 38) * 0.5, 202)
	tr.modulate.a = 0.5
	tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_leer.add_child(tr)
	var s := "Keine Quests hier."
	if _filter == "erledigt":
		s = "Noch keine Quest abgeschlossen."
	elif _filter == "laufend":
		s = "Gerade läuft keine Quest."
	GhHilfe.label(_leer, Tx.t(s), Vector2(0, 246), SStil.titel(), 15.4, Color("ffe7b0"), HORIZONTAL_ALIGNMENT_CENTER, _klipp.size.x)

func _klipp_eingabe(e: InputEvent) -> void:
	if e is InputEventMouseButton and e.pressed:
		if e.button_index == MOUSE_BUTTON_WHEEL_UP:
			_scroll_setzen(_scroll - 53.0)
		elif e.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			_scroll_setzen(_scroll + 53.0)
	elif e is InputEventMouseMotion and (e.button_mask & MOUSE_BUTTON_MASK_LEFT) != 0 and _liste != null and absf(e.relative.y) > 0.0:
		pass

func _scroll_setzen(v: float) -> void:
	if _liste == null:
		return
	_scroll = clampf(v, 0.0, maxf(0.0, _liste.size.y - _klipp.size.y))
	_liste.position.y = -_scroll

# ── Aktionsmenü (Rechtsklick / langes Drücken) ──────────────────────────────
func _menue_zeigen(id: String, global_pos: Vector2) -> void:
	_menue_zu()
	var q := _quest(id)
	if q.is_empty() or _hud == null:
		return
	var art := _stand(id)
	var eintraege := [[Tx.t("Details öffnen"), "schriftrolle", func(): _detail_zeigen(id)]]
	if art != "fertig":
		eintraege.append([Tx.t("Nicht mehr verfolgen") if art == "verfolgt" else Tx.t("Verfolgen"), "kompass", func(): _verfolgen(id, art != "verfolgt")])
	var m := GhHilfe.aktionsmenue(Tx.t(String(q.titel)), Color("ffd86a"), eintraege, func(): _menue_zu())
	_hud.add_child(m)
	var lokal := (global_pos - _hud.global_position) / _hud.scale
	m.position = Vector2(clampf(lokal.x - 4, 6, _hud.size.x - m.size.x - 6), clampf(lokal.y - 4, 6, _hud.size.y - m.size.y - 6))
	_menue = m

func _menue_zu() -> void:
	if _menue != null and is_instance_valid(_menue):
		_menue.queue_free()
	_menue = null

func _verfolgen(id: String, an: bool) -> void:
	_menue_zu()
	if Netz.has_method("quest_verfolgen"):
		Netz.call("quest_verfolgen", id, an)
	var q = Spielzustand.get("quests")
	if q is Dictionary:
		q[id] = "verfolgt" if an else "aktiv"
	_neu()
	if _detail != null and is_instance_valid(_detail):
		_detail_zeigen(id)

func _quest(id: String) -> Dictionary:
	for q in _alle:
		if String(q.id) == id:
			return q
	return {}

func _exit_tree() -> void:
	_menue_zu()
	if _detail != null and is_instance_valid(_detail):
		_detail.queue_free()

# ── Detailblatt ─────────────────────────────────────────────────────────────
func _detail_zeigen(id: String) -> void:
	_menue_zu()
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
