extends Skala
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
var _chat_kanal := "alle"
var _chat_kasten: Control
var _fenster_kasten: PanelContainer
var _fenster_inhalt: Control
var _fenster_titel: Label
var _meldung: Label
var _geplant := false
var _letzte := Vector2.ZERO
var _chat_offen := true
var _offen := ""
var _kampfart_anzeige: PanelContainer
var _kampfart_text: Label
var _kampfart_icon: TextureRect
var _kampfart_alt := ""
var _karte_ring := Color("b08a3c")

func _ready() -> void:
	entwurf_hoehe = 390.0
	super._ready()
	theme = Stil.theme()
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
	var r := Stil.sicherer_rand(get_viewport())
	var rl := r.position.x + 10
	var ro := r.position.y + 8
	var rr := r.size.x + 10
	var ru := r.size.y + 8

	# ── oben rechts: runde Minikarte mit goldenem Rahmen und Nordmarke, senkrechte Balken links davon (wie das Live-Spiel) ──
	var kd := 132.0
	_karte = Control.new()
	_karte.size = Vector2(kd, kd)
	_karte.position = Vector2(size.x - rr - kd, ro + 4)
	_karte.draw.connect(_karte_zeichnen)
	_karte.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_karte)
	for sig in [Spielzustand.held_geaendert, Spielzustand.gegner_geaendert, Spielzustand.npc_geaendert, Spielzustand.spieler_geaendert]:
		if not sig.is_connected(_karte_neu):
			sig.connect(_karte_neu)
	_lp_balken = _leiste(Stil.LEBEN)
	_lp_balken.position = Vector2(_karte.position.x - 44, _karte.position.y + kd * 0.06)
	_lp_balken.size = Vector2(22, kd * 0.88)
	add_child(_lp_balken)
	_ep_balken = _leiste(Stil.AUSDAUER)
	_ep_balken.position = Vector2(_karte.position.x - 19, _karte.position.y + kd * 0.06)
	_ep_balken.size = Vector2(12, kd * 0.88)
	add_child(_ep_balken)
	_name = Label.new()   # Name/Stufe stehen im Live-HUD nicht an der Karte; nur für _held()
	_lp_text = Label.new()
	_lp_text.add_theme_font_size_override("font_size", 13)
	_lp_text.add_theme_color_override("font_color", Color.WHITE)
	_lp_text.add_theme_color_override("font_outline_color", Color.BLACK)
	_lp_text.add_theme_constant_override("outline_size", 4)
	_lp_text.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_lp_text.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	_lp_text.offset_top = -20
	_lp_text.offset_bottom = -2
	_lp_text.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_lp_balken.add_child(_lp_text)

	# ── Menüleiste: SOLO-Knopf (Kampfstil) unter der Karte, darunter die Rundknöpfe in zwei Spalten (wie das Live-Spiel) ──
	var kn := 56.0
	var x2 := size.x - rr - kn
	var x1 := x2 - kn - 8.0
	var y0 := _karte.position.y + kd + 6.0
	_kampfart_anzeige = PanelContainer.new()
	_kampfart_anzeige.size = Vector2(2 * kn + 8.0, 34)
	_kampfart_anzeige.position = Vector2(x1, y0)
	_kampfart_anzeige.mouse_filter = Control.MOUSE_FILTER_STOP
	var kh := HBoxContainer.new()
	kh.alignment = BoxContainer.ALIGNMENT_CENTER
	kh.add_theme_constant_override("separation", 6)
	_kampfart_anzeige.add_child(kh)
	_kampfart_icon = TextureRect.new()
	_kampfart_icon.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_kampfart_icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	_kampfart_icon.custom_minimum_size = Vector2(18, 18)
	kh.add_child(_kampfart_icon)
	_kampfart_text = Label.new()
	_kampfart_text.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_kampfart_text.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_kampfart_text.add_theme_font_override("font", Stil.schrift_titel())
	_kampfart_text.add_theme_font_size_override("font_size", 15)
	kh.add_child(_kampfart_text)
	add_child(_kampfart_anzeige)
	_kampfart_alt = ""
	_kampfart_pruefen()

	var eintraege := [["Rucksack", "rucksack"], ["Einstellungen", "einstellungen"]]
	var n := 0
	for e in eintraege:
		var b := TextureButton.new()
		b.texture_normal = load("res://hud/bilder/leiste_%s.webp" % e[1])
		b.ignore_texture_size = true
		b.stretch_mode = TextureButton.STRETCH_SCALE
		b.size = Vector2(kn, kn)
		b.position = Vector2(x1 if n % 2 == 0 else x2, y0 + 42.0 + (n / 2) * (kn + 8.0))
		b.focus_mode = Control.FOCUS_NONE
		b.tooltip_text = Tx.t(e[0])
		b.pressed.connect(_menue.bind(e[1]))
		add_child(b)
		n += 1

	# ── Chat oben links, durchscheinend, Reiter ALLE / ÖFFENTLICH / GRUPPE / SYSTEM ──
	var cw := minf(size.x * 0.44, 460.0)
	_chat_kasten = PanelContainer.new()
	var cs := Stil.box(Color(0.08, 0.06, 0.04, 0.28), Color(0.78, 0.6, 0.32, 0.4), 8, 1)
	cs.content_margin_top = 4
	cs.content_margin_bottom = 4
	_chat_kasten.add_theme_stylebox_override("panel", cs)
	_chat_kasten.position = Vector2(rl, ro)
	_chat_kasten.size = Vector2(cw, 20)
	add_child(_chat_kasten)
	var cv := VBoxContainer.new()
	cv.add_theme_constant_override("separation", 3)
	_chat_kasten.add_child(cv)
	var reiter := HBoxContainer.new()
	reiter.add_theme_constant_override("separation", 3)
	cv.add_child(reiter)
	for k in [["alle", "Alle"], ["oeffentlich", "Öffentlich"], ["gruppe", "Gruppe"], ["system", "System"]]:
		var rb := Button.new()
		rb.text = Tx.t(k[1])
		rb.toggle_mode = true
		rb.focus_mode = Control.FOCUS_NONE
		rb.button_pressed = _chat_kanal == k[0]
		rb.custom_minimum_size = Vector2(0, 32)
		rb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		rb.add_theme_font_size_override("font_size", 13)
		rb.pressed.connect(func(): _chat_kanal = k[0]; _neu())
		reiter.add_child(rb)
	var klapp := Button.new()
	klapp.text = "▲" if _chat_offen else "▼"
	klapp.custom_minimum_size = Vector2(40, 32)
	klapp.focus_mode = Control.FOCUS_NONE
	klapp.pressed.connect(func(): _chat_offen = not _chat_offen; _neu())
	reiter.add_child(klapp)
	_chat_liste = null
	_chat_eingabe = null
	if _chat_offen:
		_chat_liste = RichTextLabel.new()
		_chat_liste.bbcode_enabled = true
		_chat_liste.scroll_following = true
		_chat_liste.custom_minimum_size.y = 84
		_chat_liste.add_theme_font_size_override("normal_font_size", 14)
		_chat_liste.add_theme_color_override("default_color", Color("fbf1d8"))
		cv.add_child(_chat_liste)
		_chat_eingabe = LineEdit.new()
		_chat_eingabe.placeholder_text = Tx.t("Nachricht …")
		_chat_eingabe.custom_minimum_size.y = 38
		_chat_eingabe.add_theme_font_size_override("font_size", 15)
		_chat_eingabe.text_submitted.connect(_chat_senden)
		cv.add_child(_chat_eingabe)
	_chat_kasten.reset_size()

	# ── Meldung oben Mitte ──
	_meldung = Label.new()
	_meldung.position = Vector2(size.x * 0.5 - 150, ro + 4)
	_meldung.custom_minimum_size.x = 300
	_meldung.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_meldung.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_meldung.add_theme_color_override("font_color", Stil.GOLD)
	_meldung.add_theme_color_override("font_outline_color", Color.BLACK)
	_meldung.add_theme_constant_override("outline_size", 5)
	_meldung.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_meldung)

	# ── Fensterplatz (ein Kasten für Rucksack/Einstellungen), Mitte ──
	_fenster_kasten = PanelContainer.new()
	var fw := minf(size.x - 2 * rl - 80, 640.0)
	var fh := size.y - ro - ru
	_fenster_kasten.size = Vector2(fw, fh)
	_fenster_kasten.position = Vector2((size.x - fw) * 0.5, ro)
	_fenster_kasten.visible = false
	add_child(_fenster_kasten)
	var fv := VBoxContainer.new()
	fv.add_theme_constant_override("separation", 4)
	_fenster_kasten.add_child(fv)
	var kopf := HBoxContainer.new()
	fv.add_child(kopf)
	_fenster_titel = Stil.titel("", 22)
	_fenster_titel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	kopf.add_child(_fenster_titel)
	var zu := Stil.knopf("✕", 44)
	zu.custom_minimum_size.x = 52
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

func _leiste(farbe: Color) -> ProgressBar:
	var b := ProgressBar.new()
	b.show_percentage = false
	b.fill_mode = ProgressBar.FILL_BOTTOM_TO_TOP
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
	_lp_text.text = str(int(h.get("lp", 0)))
	# Ausdauer: nur wenn Netz ausdauer/ausdauer_max liefert
	_ep_balken.visible = h.has("ausdauer_max")
	if h.has("ausdauer_max"):
		_ep_balken.max_value = maxf(1.0, float(h.get("ausdauer_max")))
		_ep_balken.value = float(h.get("ausdauer", 0))

func _karte_neu(_a = null) -> void:
	if _karte:
		_karte.queue_redraw()

func _karte_zeichnen() -> void:
	var s := _karte.size
	var m := s * 0.5
	var rad := s.x * 0.5 - 4.0
	_karte.draw_circle(m, rad, Color("120d08"))
	var mitte: Vector2 = Spielzustand.held.get("pos", Vector2.ZERO)
	var mass := s.x / 64.0   # 64 Felder Ausschnitt
	var punkte := [[Spielzustand.gegner, Stil.LEBEN], [Spielzustand.npcs, Stil.GRUEN], [Spielzustand.spieler, Stil.EP]]
	for gruppe in punkte:
		for e in gruppe[0].values():
			var q: Vector2 = m + (e.get("pos", Vector2.ZERO) - mitte) * mass
			if q.distance_to(m) < rad - 3.0:
				_karte.draw_circle(q, 3.0, gruppe[1])
	_karte.draw_circle(m, 4.5, Stil.GOLD)
	_karte.draw_arc(m, rad, 0, TAU, 64, Color.BLACK, 6.0, true)
	_karte.draw_arc(m, rad, 0, TAU, 64, _karte_ring, 4.0, true)
	# Nordmarke
	_karte.draw_string(Stil.schrift_titel(), Vector2(m.x - 6, 17), "N", HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Stil.GOLD)

func _chat_zeichnen() -> void:
	if _chat_liste == null:
		return
	_chat_liste.clear()
	for z in Spielzustand.chat:
		var kanal := String(z.get("kanal", "oeffentlich"))
		if kanal == "welt":
			kanal = "oeffentlich"
		if _chat_kanal != "alle" and kanal != _chat_kanal:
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

## Kampfzone des Ortes: Spielzustand.kampfart = "einzel" | "mehr" | "sicher" (wie KAMPFZEICHEN im Live-Spiel); fehlt es, gilt Solo.
func _kampfart_pruefen() -> void:
	if _kampfart_anzeige == null:
		return
	var art := String(Spielzustand.get("kampfart") if Spielzustand.get("kampfart") != null else "einzel")
	if art == _kampfart_alt:
		return
	_kampfart_alt = art
	var ring := Color("b08a3c")
	var text := Tx.t("Solo")
	var tipp := Tx.t("Einer gegen einen: Wer kämpft, kann von keinem Dritten angegriffen werden und greift keinen Dritten an")
	if art == "mehr":
		ring = Color("d0603a")
		text = Tx.t("Multi")
		tipp = Tx.t("Viele gegen viele: mehrere Gegner können einen Helden angreifen und mehrere Helden einen Gegner")
	elif art == "sicher":
		ring = Color("6f9a52")
		text = Tx.t("Sicher")
		tipp = Tx.t("Hier wird nicht gekämpft")
	_kampfart_text.text = text
	_kampfart_icon.texture = Svg.tex(art if art in ["mehr", "sicher"] else "einzel", 18, ring.lightened(0.35))
	_kampfart_text.add_theme_color_override("font_color", ring.lightened(0.35))
	_kampfart_anzeige.add_theme_stylebox_override("panel", Stil.box(Color(Stil.GRUND, 0.9), ring, 8, 2))
	_kampfart_anzeige.tooltip_text = tipp
	_karte_ring = ring
	_karte_neu()

func _process(dt: float) -> void:
	_kampfart_pruefen()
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
