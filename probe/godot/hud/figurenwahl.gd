extends Control
## Figurenwahl und -erstellung. Liest Spielzustand.get("helden") (Array von {id, name, klasse, level}; Feld legt der Lead an),
## ruft Netz.held_waehlen / held_erstellen / beitreten / abmelden. Besitzer: HUD.

const KLASSEN := [
	["schildwaechter", "Schildwächter", "Krieger: hält die Front."],
	["elementarist", "Elementarist", "Magier: Eis, Blitz und Feuer."],
	["lichtbringer", "Lichtbringer", "Heiler: stärkt die Gruppe."],
	["assassine", "Assassine", "Schleicher: Gift und Schatten."],
	["kopfgeldjaeger", "Kopfgeldjäger", "Fernkämpfer: Armbrust und Netz."],
]

var _erstellen := false
var _klasse := "schildwaechter"
var _name: LineEdit
var _fehler: Label
var _geplant := false
var _letzte := Vector2.ZERO

func _ready() -> void:
	theme = Stil.theme()
	set_anchors_preset(Control.PRESET_FULL_RECT)
	if Spielzustand.has_signal("helden_geaendert"):
		Spielzustand.connect("helden_geaendert", _neu)
	Spielzustand.meldung_neu.connect(func(m): if _fehler and m.get("art", "") == "fehler": _fehler.text = Tx.t(String(m.get("text", ""))))
	resized.connect(func(): if size != _letzte: _neu())
	_neu()

func _helden() -> Array:
	var h = Spielzustand.get("helden")
	return h if h is Array else []

func _neu() -> void:
	if _geplant or size.x < 50:
		return
	_geplant = true
	_bauen.call_deferred()

func _bauen() -> void:
	_geplant = false
	_letzte = size
	for k in get_children():
		remove_child(k)
		k.queue_free()
	var hg := ColorRect.new()
	hg.color = Color("0f0a06")
	hg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(hg)
	var rand := Stil.sicherer_rand(get_viewport())
	var m := MarginContainer.new()
	m.set_anchors_preset(Control.PRESET_FULL_RECT)
	m.add_theme_constant_override("margin_left", rand.position.x + 16)
	m.add_theme_constant_override("margin_top", rand.position.y + 12)
	m.add_theme_constant_override("margin_right", rand.size.x + 16)
	m.add_theme_constant_override("margin_bottom", rand.size.y + 12)
	add_child(m)
	var s := VBoxContainer.new()
	s.add_theme_constant_override("separation", 10)
	m.add_child(s)
	if _helden().is_empty():
		_erstellen = true
	s.add_child(Stil.titel(Tx.t("Neue Figur") if _erstellen else Tx.t("Figur wählen"), 32))
	if _erstellen:
		_bau_erstellen(s)
	else:
		_bau_liste(s)

func _bau_liste(s: VBoxContainer) -> void:
	var liste := VBoxContainer.new()
	liste.add_theme_constant_override("separation", 8)
	liste.size_flags_vertical = Control.SIZE_EXPAND_FILL
	s.add_child(liste)
	for h in _helden():
		var b := Stil.knopf("%s  ·  %s %d" % [h.get("name", "?"), Tx.t("Stufe"), int(h.get("level", 1))], 72)
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		var kl := String(h.get("klasse", ""))
		if FileAccess.file_exists("res://hud/bilder/%s.jpg" % kl):
			b.icon = load("res://hud/bilder/%s.jpg" % kl)
			b.expand_icon = true
		b.pressed.connect(func():
			Netz.held_waehlen(h.get("id"))
			Netz.beitreten())
		liste.add_child(b)
	var neu := Stil.knopf(Tx.t("Neue Figur"), 56)
	neu.pressed.connect(func(): _erstellen = true; _neu())
	s.add_child(neu)
	var ab := Stil.knopf(Tx.t("Abmelden"), 48)
	ab.flat = true
	ab.pressed.connect(func(): Konto.abmelden())
	s.add_child(ab)

func _bau_erstellen(s: VBoxContainer) -> void:
	var raster := GridContainer.new()
	raster.columns = 5 if size.x > 700 else 3
	raster.add_theme_constant_override("h_separation", 8)
	raster.add_theme_constant_override("v_separation", 8)
	raster.size_flags_vertical = Control.SIZE_EXPAND_FILL
	raster.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	s.add_child(raster)
	var hinweis := Label.new()
	hinweis.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	hinweis.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hinweis.custom_minimum_size.y = 28
	for k in KLASSEN:
		var b := Button.new()
		b.toggle_mode = true
		b.focus_mode = Control.FOCUS_NONE
		b.button_pressed = (_klasse == k[0])
		b.icon = load("res://hud/bilder/%s.jpg" % k[0])
		b.expand_icon = true
		b.icon_alignment = HORIZONTAL_ALIGNMENT_CENTER
		b.vertical_icon_alignment = VERTICAL_ALIGNMENT_TOP
		b.text = Tx.t(k[1])
		b.add_theme_font_size_override("font_size", 12)
		b.custom_minimum_size = Vector2(0, 118)
		b.clip_text = true
		b.add_theme_constant_override("icon_max_width", 72)
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var st := Stil.box(Stil.GRUND_HELL, Stil.GOLD if _klasse == k[0] else Stil.RAHMEN)
		b.add_theme_stylebox_override("normal", st)
		b.add_theme_stylebox_override("pressed", Stil.box(Stil.GRUND_HELL, Stil.GOLD, 6, 3))
		b.pressed.connect(func(): _klasse = k[0]; _neu())
		raster.add_child(b)
		if _klasse == k[0]:
			hinweis.text = Tx.t(k[2])
	s.add_child(hinweis)
	_name = LineEdit.new()
	_name.placeholder_text = Tx.t("Name der Figur")
	_name.max_length = 16
	_name.custom_minimum_size.y = Stil.MINDEST
	s.add_child(_name)
	_fehler = Label.new()
	_fehler.add_theme_color_override("font_color", Stil.FEHLER)
	_fehler.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	s.add_child(_fehler)
	var ok := Stil.knopf(Tx.t("Figur erstellen"), 64)
	ok.pressed.connect(func():
		var n := _name.text.strip_edges()
		if n.length() < 3:
			_fehler.text = Tx.t("Der Name braucht mindestens 3 Zeichen.")
			return
		Netz.held_erstellen({"name": n, "klasse": _klasse}))
	s.add_child(ok)
	if not _helden().is_empty():
		var zu := Stil.knopf(Tx.t("Zurück"), 48)
		zu.flat = true
		zu.pressed.connect(func(): _erstellen = false; _neu())
		s.add_child(zu)
