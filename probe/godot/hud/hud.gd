extends Control
## Spiel-HUD: Leisten (Leben, Ausdauer/EP), Minikarte, Menüleiste, Chat mit Reitern, ein Fensterplatz für Rucksack/Einstellungen.
## Liest nur Spielzustand-Signale; Aktionen nur über Netz.* und Einstellungen.*. Besitzer: HUD.

const FensterRucksack := preload("res://hud/fenster_inventar.gd")
const FensterEinstellungen := preload("res://hud/fenster_einstellungen.gd")

var _lp_balken: ProgressBar
var _lp_text: Label
var _ep_balken: ProgressBar
var _name: Label
var _karte: Control
var _chat_liste: RichTextLabel
var _chat_eingabe: LineEdit
var _chat_kanal := "welt"
var _chat_kasten: Control
var _fenster_kasten: PanelContainer
var _fenster_inhalt: Control
var _fenster_titel: Label
var _meldung: Label
var _geplant := false
var _letzte := Vector2.ZERO
var _chat_offen := true
var _offen := ""

func _ready() -> void:
	theme = Stil.theme()
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	var ueber := Control.new()
	ueber.set_script(load("res://hud/ueberkopf.gd"))
	add_child(ueber)
	move_child(ueber, 0)
	Spielzustand.held_geaendert.connect(_held)
	Spielzustand.chat_neu.connect(func(_z): _chat_zeichnen())
	Spielzustand.meldung_neu.connect(_meldung_zeigen)
	resized.connect(func(): if size != _letzte: _neu())
	_neu()

func _neu() -> void:
	if _geplant or size.x < 50:
		return
	_geplant = true
	_bauen.call_deferred()

func _bauen() -> void:
	_geplant = false
	_letzte = size
	for k in get_children():
		if k.is_in_group("dauer"):
			continue
		remove_child(k)
		k.queue_free()
	var breit := size.x > size.y
	var r := Stil.sicherer_rand(get_viewport())
	var rl := r.position.x + 10
	var ro := r.position.y + 8
	var rr := r.size.x + 10
	var ru := r.size.y + 8

	# ── oben links: Leisten ──
	var leisten := VBoxContainer.new()
	leisten.position = Vector2(rl, ro)
	leisten.custom_minimum_size.x = minf(220, size.x * 0.5)
	leisten.add_theme_constant_override("separation", 4)
	leisten.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(leisten)
	_name = Label.new()
	_name.add_theme_font_override("font", Stil.schrift_titel())
	_name.add_theme_font_size_override("font_size", 18)
	_name.add_theme_color_override("font_color", Stil.GOLD)
	leisten.add_child(_name)
	_lp_balken = _leiste(Stil.LEBEN, 22)
	leisten.add_child(_lp_balken)
	_lp_text = Label.new()
	_lp_text.set_anchors_preset(Control.PRESET_FULL_RECT)
	_lp_text.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_lp_text.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_lp_text.add_theme_font_size_override("font_size", 14)
	_lp_text.add_theme_color_override("font_color", Color.WHITE)
	_lp_text.add_theme_color_override("font_outline_color", Color.BLACK)
	_lp_text.add_theme_constant_override("outline_size", 4)
	_lp_balken.add_child(_lp_text)
	_ep_balken = _leiste(Stil.EP, 10)
	leisten.add_child(_ep_balken)

	# ── oben rechts: Minikarte ──
	var kd := 104.0 if not breit else 124.0
	_karte = Control.new()
	_karte.custom_minimum_size = Vector2(kd, kd)
	_karte.size = Vector2(kd, kd)
	_karte.position = Vector2(size.x - rr - kd, ro)
	_karte.draw.connect(_karte_zeichnen)
	_karte.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_karte)
	for sig in [Spielzustand.held_geaendert, Spielzustand.gegner_geaendert, Spielzustand.npc_geaendert, Spielzustand.spieler_geaendert]:
		if not sig.is_connected(_karte_neu):
			sig.connect(_karte_neu)

	# ── Menüleiste (rechts, Daumen-Reichweite) ──
	var menue: BoxContainer = VBoxContainer.new() if breit else HBoxContainer.new()
	menue.add_theme_constant_override("separation", 8)
	add_child(menue)
	var eintraege := [["Rucksack", "rucksack"], ["Chat", "chat"], ["Menü", "einstellungen"]]
	for e in eintraege:
		var b := Stil.knopf(Tx.t(e[0]), 56)
		b.custom_minimum_size.x = 96
		b.add_theme_font_size_override("font_size", 18)
		b.pressed.connect(_menue.bind(e[1]))
		menue.add_child(b)
	menue.reset_size()
	var ms := menue.get_combined_minimum_size()
	if breit:
		menue.position = Vector2(size.x - rr - ms.x, size.y - ru - ms.y)
	else:
		menue.position = Vector2(size.x - rr - ms.x, size.y - ru - ms.y)

	# ── Chat unten links ──
	var cw := minf(size.x - rl - rr - (ms.x if not breit else ms.x + 8) - 8, 420.0)
	if not breit:
		cw = size.x - rl - rr
	var ch := 150.0 if breit else 190.0
	_chat_kasten = PanelContainer.new()
	_chat_kasten.custom_minimum_size = Vector2(cw, ch)
	var y_unten := size.y - ru - (0.0 if breit else ms.y + 8)
	_chat_kasten.position = Vector2(rl, y_unten - ch)
	_chat_kasten.size = Vector2(cw, ch)
	_chat_kasten.visible = _chat_offen
	add_child(_chat_kasten)
	var cv := VBoxContainer.new()
	cv.add_theme_constant_override("separation", 4)
	_chat_kasten.add_child(cv)
	var reiter := HBoxContainer.new()
	reiter.add_theme_constant_override("separation", 4)
	cv.add_child(reiter)
	for k in [["welt", "Welt"], ["gruppe", "Gruppe"], ["system", "System"]]:
		var rb := Button.new()
		rb.text = Tx.t(k[1])
		rb.toggle_mode = true
		rb.focus_mode = Control.FOCUS_NONE
		rb.button_pressed = _chat_kanal == k[0]
		rb.custom_minimum_size = Vector2(0, 34)
		rb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		rb.add_theme_font_size_override("font_size", 15)
		rb.pressed.connect(func(): _chat_kanal = k[0]; _neu())
		reiter.add_child(rb)
	_chat_liste = RichTextLabel.new()
	_chat_liste.bbcode_enabled = true
	_chat_liste.scroll_following = true
	_chat_liste.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_chat_liste.add_theme_font_size_override("normal_font_size", 15)
	cv.add_child(_chat_liste)
	if _chat_kanal != "system":
		_chat_eingabe = LineEdit.new()
		_chat_eingabe.placeholder_text = Tx.t("Nachricht …")
		_chat_eingabe.custom_minimum_size.y = 40
		_chat_eingabe.add_theme_font_size_override("font_size", 16)
		_chat_eingabe.text_submitted.connect(_chat_senden)
		cv.add_child(_chat_eingabe)
	else:
		_chat_eingabe = null

	# ── Meldung oben Mitte ──
	_meldung = Label.new()
	_meldung.set_anchors_preset(Control.PRESET_CENTER_TOP)
	_meldung.position = Vector2(size.x * 0.5 - 150, ro + 50 if not breit else ro + 4)
	_meldung.custom_minimum_size.x = 300
	_meldung.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_meldung.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_meldung.add_theme_color_override("font_color", Stil.GOLD)
	_meldung.add_theme_color_override("font_outline_color", Color.BLACK)
	_meldung.add_theme_constant_override("outline_size", 5)
	_meldung.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_meldung)

	# ── Fensterplatz (gleicher Kasten für Rucksack/Einstellungen), Mitte ──
	_fenster_kasten = PanelContainer.new()
	var fw := minf(size.x - 20, 560.0)
	var fh := minf(size.y - ro - ru - 20, 620.0)
	_fenster_kasten.custom_minimum_size = Vector2(fw, fh)
	_fenster_kasten.size = Vector2(fw, fh)
	_fenster_kasten.position = Vector2((size.x - fw) * 0.5, (size.y - fh) * 0.5)
	_fenster_kasten.visible = false
	add_child(_fenster_kasten)
	var fv := VBoxContainer.new()
	fv.add_theme_constant_override("separation", 8)
	_fenster_kasten.add_child(fv)
	var kopf := HBoxContainer.new()
	fv.add_child(kopf)
	_fenster_titel = Stil.titel("", 24)
	_fenster_titel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	kopf.add_child(_fenster_titel)
	var zu := Stil.knopf("✕", 48)
	zu.custom_minimum_size.x = 56
	zu.pressed.connect(fenster_schliessen)
	kopf.add_child(zu)
	_fenster_inhalt = Control.new()
	_fenster_inhalt.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_fenster_inhalt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	fv.add_child(_fenster_inhalt)

	_held()
	_chat_zeichnen()
	if _offen != "":
		var w := _offen
		_offen = ""
		_menue(w)

func _leiste(farbe: Color, hoehe: int) -> ProgressBar:
	var b := ProgressBar.new()
	b.show_percentage = false
	b.custom_minimum_size = Vector2(0, hoehe)
	b.add_theme_stylebox_override("background", Stil.box(Color("120c08"), Stil.RAHMEN, 3, 1))
	var f := Stil.box(farbe, farbe.darkened(0.3), 2, 0)
	f.content_margin_top = 0
	f.content_margin_bottom = 0
	b.add_theme_stylebox_override("fill", f)
	b.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return b

func _held() -> void:
	var h := Spielzustand.held
	if _lp_balken == null or h.is_empty():
		return
	_name.text = "%s · %s %d" % [h.get("name", ""), Tx.t("Stufe"), int(h.get("level", 1))]
	_lp_balken.max_value = maxf(1.0, float(h.get("lp_max", 1)))
	_lp_balken.value = float(h.get("lp", 0))
	_lp_text.text = "%d / %d" % [int(h.get("lp", 0)), int(h.get("lp_max", 0))]
	# Erfahrung: nur anzeigen, wenn Netz ep_von/ep_bis liefert (Stufenkurve kennt das HUD nicht)
	_ep_balken.visible = h.has("ep_bis")
	if h.has("ep_bis"):
		var von := float(h.get("ep_von", 0))
		_ep_balken.max_value = maxf(1.0, float(h.get("ep_bis")) - von)
		_ep_balken.value = clampf(float(h.get("ep", 0)) - von, 0.0, _ep_balken.max_value)

func _karte_neu(_a = null) -> void:
	if _karte:
		_karte.queue_redraw()

func _karte_zeichnen() -> void:
	var s := _karte.size
	_karte.draw_rect(Rect2(Vector2.ZERO, s), Color(Stil.GRUND, 0.85))
	_karte.draw_rect(Rect2(Vector2.ZERO, s), Stil.GOLD_DUNKEL, false, 2.0)
	var mitte: Vector2 = Spielzustand.held.get("pos", Vector2.ZERO)
	var mass := s.x / 64.0   # 64 Felder Ausschnitt
	var p := func(pos: Vector2) -> Vector2: return s * 0.5 + (pos - mitte) * mass
	for g in Spielzustand.gegner.values():
		var q: Vector2 = p.call(g.get("pos", Vector2.ZERO))
		if Rect2(Vector2.ZERO, s).has_point(q):
			_karte.draw_circle(q, 3.0, Stil.LEBEN)
	for n in Spielzustand.npcs.values():
		var q: Vector2 = p.call(n.get("pos", Vector2.ZERO))
		if Rect2(Vector2.ZERO, s).has_point(q):
			_karte.draw_circle(q, 3.0, Stil.GRUEN)
	for sp in Spielzustand.spieler.values():
		var q: Vector2 = p.call(sp.get("pos", Vector2.ZERO))
		if Rect2(Vector2.ZERO, s).has_point(q):
			_karte.draw_circle(q, 3.0, Stil.EP)
	_karte.draw_circle(s * 0.5, 4.5, Stil.GOLD)

func _chat_zeichnen() -> void:
	if _chat_liste == null:
		return
	_chat_liste.clear()
	for z in Spielzustand.chat:
		var kanal := String(z.get("kanal", "welt"))
		if kanal != _chat_kanal:
			continue
		var von := String(z.get("von", ""))
		_chat_liste.append_text("[color=#f0d48a]%s[/color] %s\n" % [von, _esc(String(z.get("text", "")))] if kanal != "system" else "%s\n" % _esc(String(z.get("text", ""))))

func _esc(t: String) -> String:
	return t.replace("[", "[lb]")

func _chat_senden(t: String) -> void:
	t = t.strip_edges()
	if t != "":
		Netz.chat_senden(t)
	_chat_eingabe.text = ""
	_chat_eingabe.release_focus()

var _meldung_zeit := 0.0
func _meldung_zeigen(m: Dictionary) -> void:
	if _meldung == null or m.get("art", "") == "fehler" and Spielzustand.verbindung != "im_spiel":
		return
	_meldung.text = Tx.t(String(m.get("text", "")))
	_meldung.modulate.a = 1.0
	_meldung_zeit = 3.5

func _process(dt: float) -> void:
	if _meldung and _meldung_zeit > 0.0:
		_meldung_zeit -= dt
		_meldung.modulate.a = clampf(_meldung_zeit, 0.0, 1.0)

func _menue(was: String) -> void:
	if was == "chat":
		_chat_offen = not _chat_offen
		if _chat_kasten:
			_chat_kasten.visible = _chat_offen
		return
	if _offen == was:
		fenster_schliessen()
		return
	_offen = was
	for k in _fenster_inhalt.get_children():
		k.queue_free()
	var inhalt: Control
	if was == "rucksack":
		_fenster_titel.text = Tx.t("Rucksack")
		inhalt = FensterRucksack.new()
	else:
		_fenster_titel.text = Tx.t("Einstellungen")
		inhalt = FensterEinstellungen.new()
	inhalt.set_anchors_preset(Control.PRESET_FULL_RECT)
	_fenster_inhalt.add_child(inhalt)
	_fenster_kasten.visible = true

func fenster_schliessen() -> void:
	_offen = ""
	if _fenster_kasten:
		_fenster_kasten.visible = false
	for k in _fenster_inhalt.get_children():
		k.queue_free()
