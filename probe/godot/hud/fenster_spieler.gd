extends Control
## Freunde-Fenster des Live-Spiels (freunde.ts freundeTafel, #ez-konto .tafel.freunde): dunkle Goldtafel in der Bildschirmmitte über abgedunkeltem Spiel.
## Liste (Punkt, Name, Stand, Flüstern, Teleport), offene Anfragen, „Noch keine Freunde.“, Eingabe „Name des Spielers“ + Hinzufügen.
## Daten tolerant aus Spielzustand: freunde = [{n, online, ort, kampf, zuletzt}], freunde_anfragen = [name], freunde_gesendet = [name], freunde_geladen (bool).
## Aktionen nur über Netz.freund_anfrage(name), Netz.freund_antwort(name, ja), Netz.fluestern(name), Netz.zu_freund(name), falls vorhanden.
## Der Lederrahmen von LederFenster entfällt (im Live-Spiel ist dieses Fenster kein Leder-Fenster): er wird ausgeblendet, die Tafel hängt am HUD.
signal zaehler(text: String)
signal schliessen
static func titel() -> String: return "Freunde"
static func groesse() -> Vector2: return Vector2(4, 4)
static func position(_hud: Vector2) -> Vector2: return Vector2(-50, -50)

var _modal: Control
var _eingabe: LineEdit
var _hinweis := ""

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	var lf := get_parent().get_parent() as Control
	for c in lf.get_children():
		if c != get_parent():
			c.visible = false
	var hud := GhHilfe.hud_von(self)
	if hud == null:
		return
	_modal = Control.new()
	_modal.mouse_filter = Control.MOUSE_FILTER_STOP
	hud.add_child(_modal)
	_modal.size = hud.size
	_modal.gui_input.connect(func(e: InputEvent):
		if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			schliessen.emit())
	_bauen()

func _exit_tree() -> void:
	if _modal != null and is_instance_valid(_modal):
		_modal.queue_free()

func _freunde() -> Array:
	var f = GhHilfe.zustand("freunde")
	return f if f is Array else []

func _liste(name: String) -> Array:
	var f = GhHilfe.zustand(name)
	return f if f is Array else []

func _geladen() -> bool:
	var g = GhHilfe.zustand("freunde_geladen")
	return g == true or (g == null and false)

static func _zuletzt(z) -> String:
	if z == null or String(z) == "":
		return Tx.t("Noch nie in der Welt")
	var t := Time.get_unix_time_from_datetime_string(String(z))
	var s := maxf(0.0, Time.get_unix_time_from_system() - float(t))
	if s < 120.0:
		return Tx.t("Gerade eben online")
	if s < 3600.0:
		return Tx.t("Zuletzt online vor {1} Min.", [roundi(s / 60.0)])
	if s < 86400.0:
		return Tx.t("Zuletzt online vor {1} Std.", [roundi(s / 3600.0)])
	var d := roundi(s / 86400.0)
	return Tx.t("Zuletzt online vor {1} Tag", [d]) if d == 1 else Tx.t("Zuletzt online vor {1} Tagen", [d])

func _bauen() -> void:
	for k in _modal.get_children():
		k.queue_free()
	var dunkel := ColorRect.new()
	dunkel.color = Color(5.0 / 255.0, 4.0 / 255.0, 9.0 / 255.0, 0.75)
	dunkel.size = _modal.size
	dunkel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_modal.add_child(dunkel)
	var tafel := Control.new()
	tafel.size = Vector2(528, 100)
	tafel.mouse_filter = Control.MOUSE_FILTER_STOP
	_modal.add_child(tafel)
	var zeilen := _freunde()
	var an := _liste("freunde_anfragen")
	var von := _liste("freunde_gesendet")
	var on := 0
	for f in zeilen:
		if f.get("online", false):
			on += 1
	var x0 := 16.4
	var br := 495.2
	var y := 12.4
	# Kopf
	var t := GhHilfe.label(tafel, Tx.t("Freunde"), Vector2(x0, y), GhHilfe.fv(SStil.titel(), 19.8, 0.05), 19.8, Color("f6e2b0"))
	t.add_theme_color_override("font_shadow_color", Color("1c120a"))
	t.add_theme_constant_override("shadow_offset_y", 2)
	var z := Tx.t("{1} von {2} online", [on, zeilen.size()]) if _geladen() or not zeilen.is_empty() else Tx.t("wird geladen …")
	GhHilfe.label(tafel, z, Vector2(x0 + br - 160.0 - 44.0, y + 6.0), SStil.titel(), 13.2, Color("e9cf8e"), HORIZONTAL_ALIGNMENT_RIGHT, 160)
	var ln := GhHilfe.zierlinie(tafel, Vector2(x0, y + 33.8), br + 14.0)
	ln.size.x = br + 14.0
	# runder Schließknopf
	var x := Control.new()
	x.position = Vector2(1216.8 - 736.0, 14.0)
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
			schliessen.emit())
	tafel.add_child(x)
	y += 34.8 + 8.8
	# Anfragen
	if not an.is_empty():
		for p in an:
			y += _anfrage(tafel, String(p), x0, y, br) + 6.6
		y += 2.2
	# Liste oder leer
	if zeilen.is_empty():
		GhHilfe.label(tafel, Tx.t("Noch keine Freunde."), Vector2(x0, y + 7.2), GhHilfe.fv(SStil.titel(), 15.4, 0.0), 15.4, Color("ffe7b0"), HORIZONTAL_ALIGNMENT_CENTER, br)
		GhHilfe.label(tafel, Tx.t("Tippe im Spiel oder im Chat auf einen Spieler und wähle „Freund hinzufügen“."), Vector2(x0, y + 32.4), Stil.schrift_text(), 13.2, Color("a8946a"), HORIZONTAL_ALIGNMENT_CENTER, br)
		y += 62.1 + 8.8
	else:
		var sortiert := zeilen.duplicate()
		sortiert.sort_custom(func(a, b): return (bool(a.get("online", false)) and not bool(b.get("online", false))) or (bool(a.get("online", false)) == bool(b.get("online", false)) and String(a.get("n", "")) < String(b.get("n", ""))))
		var h := 8.8 * 2.0 + sortiert.size() * 44.0 + (sortiert.size() - 1) * 6.6
		_fliste(tafel, sortiert, x0, y, br, h)
		y += h + 8.8
	if not von.is_empty():
		var s := Tx.t("Gesendet an: {1}", [", ".join(von)])
		GhHilfe.label(tafel, s, Vector2(x0, y), Stil.schrift_text(), 13.75, Color("cdb98a"))
		y += 22.0
	# Eingabe
	_eingabe = LineEdit.new()
	_eingabe.position = Vector2(x0, y + 3.3)
	var ob := GhHilfe.breite(SStil.titel(), Tx.t("Hinzufügen"), 13.75)
	var bw := ob + 23.6
	_eingabe.size = Vector2(br - 6.6 - bw, 35.2)
	_eingabe.max_length = 24
	_eingabe.placeholder_text = Tx.t("Name des Spielers")
	_eingabe.add_theme_font_override("font", Stil.schrift_text())
	_eingabe.add_theme_font_size_override("font_size", 15)
	_eingabe.add_theme_color_override("font_color", Color("f3e3b5"))
	_eingabe.add_theme_color_override("font_placeholder_color", Color(0.62, 0.6, 0.57))
	_eingabe.add_theme_color_override("caret_color", Color("f3e3b5"))
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color("120d08")
	sb.border_color = Color("8a6a3a")
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(2)
	sb.content_margin_left = 10.0
	sb.content_margin_right = 10.0
	for n in ["normal", "focus", "read_only"]:
		_eingabe.add_theme_stylebox_override(n, sb)
	_eingabe.text_submitted.connect(func(_t): _senden())
	tafel.add_child(_eingabe)
	var ok := GhHilfe.Okt.new()
	ok.position = Vector2(x0 + br - bw, y)
	ok.size = Vector2(bw, 35.2)
	ok.rand = Color("c99a3c")
	ok.fuell = Color("4a3820")
	ok.fuell2 = Color("2a1f12")
	ok.rand_breite = 2.0
	ok.ecke = 7.0
	ok.mouse_filter = Control.MOUSE_FILTER_STOP
	ok.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	ok.gui_input.connect(func(e: InputEvent):
		if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			_senden())
	tafel.add_child(ok)
	GhHilfe.label(ok, Tx.t("Hinzufügen"), Vector2((bw - ob) * 0.5, 5.5), SStil.titel(), 13.75, Color("ffe7b0"))
	y += 35.2
	if _hinweis != "":
		y += 8.8
		GhHilfe.label(tafel, _hinweis, Vector2(x0, y), Stil.schrift_text(), 13.75, Color("ffd86a"))
		y += 22.0
	var h_ges := y + 14.5
	tafel.size.y = h_ges
	tafel.position = Vector2((_modal.size.x - 528.0) * 0.5, (_modal.size.y - h_ges) * 0.5)
	tafel.draw.connect(func():
		GhHilfe.runde(tafel, Rect2(Vector2.ZERO, tafel.size), 13.0, Color("a07e36"))
		GhHilfe.runde(tafel, Rect2(Vector2(1.7, 1.7), tafel.size - Vector2(3.4, 3.4)), 11.5, Color("241c13"), Color("120e0a"))
		var r := Rect2(Vector2(8.5, 8.5), tafel.size - Vector2(17, 17))
		GhHilfe.runde(tafel, r, 8.0, Color("4a3813"))
		GhHilfe.runde(tafel, r.grow(-1.0), 7.0, Color("221a12"), Color("130f0b")))
	tafel.queue_redraw()
	# Kinder über den Hintergrund legen
	for k in tafel.get_children():
		pass

func _anfrage(tafel: Control, name: String, x0: float, y: float, br: float) -> float:
	var r := Control.new()
	r.position = Vector2(x0, y)
	r.size = Vector2(br, 46.0)
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	r.draw.connect(func():
		GhHilfe.runde(r, Rect2(Vector2.ZERO, r.size), 10.0, Color("f0c860"))
		GhHilfe.runde(r, Rect2(Vector2(1.6, 1.6), r.size - Vector2(3.2, 3.2)), 8.5, Color("5a4420"), Color("2e2010")))
	tafel.add_child(r)
	GhHilfe.label(r, name, Vector2(10, 4), SStil.titel(), 16.5, Color("ffe7b0"))
	GhHilfe.label(r, Tx.t("möchte dein Freund sein"), Vector2(10, 26), Stil.schrift_text(), 13.2, Color("e9d6a6"))
	var knoepfe := [[Tx.t("Annehmen"), true, Color("5fa045"), Color("2f6a22"), Color("9ed070")], [Tx.t("Ablehnen"), false, Color("2e2519"), Color("2e2519"), Color("8a6a3a")]]
	var xx := br - 8.0
	for i in [1, 0]:
		var kn: Array = knoepfe[i]
		var w := GhHilfe.breite(SStil.titel(), String(kn[0]), 13.2) + 22.0
		xx -= w
		var b := Control.new()
		b.position = Vector2(xx, 8)
		b.size = Vector2(w, 30)
		b.mouse_filter = Control.MOUSE_FILTER_STOP
		b.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
		b.draw.connect(func():
			GhHilfe.runde(b, Rect2(Vector2.ZERO, b.size), 8.0, kn[4])
			GhHilfe.runde(b, Rect2(Vector2(1.6, 1.6), b.size - Vector2(3.2, 3.2)), 6.5, kn[2], kn[3]))
		b.gui_input.connect(func(e: InputEvent):
			if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
				if Netz.has_method("freund_antwort"):
					Netz.call("freund_antwort", name, kn[1]))
		r.add_child(b)
		GhHilfe.label(b, String(kn[0]), Vector2(11, 5.5), SStil.titel(), 13.2, Color("ffffff") if kn[1] else Color("f3e3b5"))
		xx -= 6.6
	return 46.0

func _fliste(tafel: Control, zeilen: Array, x0: float, y: float, br: float, h: float) -> void:
	var c := Control.new()
	c.position = Vector2(x0, y)
	c.size = Vector2(br, h)
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.draw.connect(func():
		GhHilfe.runde(c, Rect2(Vector2.ZERO, c.size), 11.0, Color("a88a58"))
		GhHilfe.runde(c, Rect2(Vector2(1.65, 1.65), c.size - Vector2(3.3, 3.3)), 9.5, Color("d8c39a"), Color("b89a6a")))
	tafel.add_child(c)
	for i in zeilen.size():
		var f: Dictionary = zeilen[i]
		var on := bool(f.get("online", false))
		var kampf := bool(f.get("kampf", false))
		var r := Control.new()
		r.position = Vector2(8.8, 8.8 + i * (44.0 + 6.6))
		r.size = Vector2(br - 17.6, 44.0)
		r.mouse_filter = Control.MOUSE_FILTER_IGNORE
		r.draw.connect(func():
			GhHilfe.runde(r, Rect2(Vector2.ZERO, r.size), 10.0, Color("4a3820"))
			GhHilfe.runde(r, Rect2(Vector2(1.65, 1.65), r.size - Vector2(3.3, 3.3)), 8.5, Color("3a3022"), Color("241c12"))
			var p := Vector2(20.0, 22.0)
			if on and not kampf:
				r.draw_circle(p, 9.0, Color(0.47, 0.9, 0.35, 0.25))
				r.draw_circle(p, 6.0, Color("5fb83a"))
			elif on:
				r.draw_circle(p, 9.0, Color(1, 0.47, 0.31, 0.25))
				r.draw_circle(p, 6.0, Color("d4502f"))
			else:
				r.draw_circle(p, 6.0, Color("6a5a44")))
		c.add_child(r)
		var st := ""
		var ort := String(f.get("ort", ""))
		if on:
			st = Tx.t("Im Kampf · {1}", [ort]) if kampf else Tx.t("Online · {1}", [ort])
		else:
			st = _zuletzt(f.get("zuletzt"))
		GhHilfe.label(r, String(f.get("n", "")), Vector2(36, 2), GhHilfe.fv(SStil.titel(), 16.5, 0.0), 16.5, Color("f3e3b5") if on else Color("b8a57e"))
		GhHilfe.label(r, st, Vector2(36, 22.5), Stil.schrift_text(), 13.2, Color("cdb98a"))
		for j in 2:
			var b := Control.new()
			b.position = Vector2(r.size.x - 8.8 - 35.2 * (2 - j) - (2 - j - 1) * 8.8 - 0.0, 4.4)
			b.size = Vector2(35.2, 35.2)
			b.modulate.a = 1.0 if on else 0.35
			b.mouse_filter = Control.MOUSE_FILTER_STOP if on else Control.MOUSE_FILTER_IGNORE
			var art := j
			b.draw.connect(func():
				var s := StyleBoxFlat.new()
				s.bg_color = Color("2a2014")
				s.border_color = Color("c99a3c")
				s.set_border_width_all(2)
				s.set_corner_radius_all(18)
				b.draw_style_box(s, Rect2(Vector2.ZERO, b.size))
				var m := b.size * 0.5
				var g := Color("ffe7b0")
				if art == 0:
					b.draw_rect(Rect2(m + Vector2(-7, -5), Vector2(14, 10)), g, false, 1.6)
					b.draw_polyline(PackedVector2Array([m + Vector2(-7, -5), m + Vector2(0, 1), m + Vector2(7, -5)]), g, 1.6)
				else:
					b.draw_polyline(PackedVector2Array([m + Vector2(-8, 3), m + Vector2(-4, -3), m + Vector2(0, 3), m + Vector2(4, -3), m + Vector2(7, 0)]), g, 1.6)
					b.draw_polyline(PackedVector2Array([m + Vector2(3, -4), m + Vector2(8, 0), m + Vector2(3, 4)]), g, 1.6))
			var n := String(f.get("n", ""))
			b.gui_input.connect(func(e: InputEvent):
				if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
					if art == 0 and Netz.has_method("fluestern"):
						Netz.call("fluestern", n)
					elif art == 1 and Netz.has_method("zu_freund"):
						Netz.call("zu_freund", n))
			r.add_child(b)

func _senden() -> void:
	var n := _eingabe.text.strip_edges()
	if n == "":
		return
	if Netz.has_method("freund_anfrage"):
		Netz.call("freund_anfrage", n)
	_hinweis = Tx.t("Anfrage an {1} gesendet.", [n])
	_bauen.call_deferred()
