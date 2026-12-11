extends Skala
## Anmelden / Konto erstellen – 1:1 nach realtime/client/anmelden.html + start.css (Entwurf 2000×923). Besitzer: HUD.
## Benutzername + Passwort (Konto.anmelden / Konto.registrieren). „Als Gast spielen“ und „Passwort vergessen?“ gibt es in der App nicht.

const URL_DATENSCHUTZ := "https://riftmere.de/datenschutz.html"
const URL_IMPRESSUM := "https://riftmere.de/impressum.html"
var _registrieren := false
var _name: LineEdit
var _pw: LineEdit
var _pw2: LineEdit
var _merken := true
var _fehler: Label
var _senden: Button
var _geplant := false

func _ready() -> void:
	entwurf_hoehe = 923.0
	super._ready()
	neu_angeordnet.connect(_neu)
	Spielzustand.meldung_neu.connect(_meldung)
	Spielzustand.verbindung_geaendert.connect(func(_v): _zustand())
	Einstellungen.geaendert.connect(func(n): if n == "sprache": _neu())
	_neu()

func _neu() -> void:
	if _geplant:
		return
	_geplant = true
	_bauen.call_deferred()

func _feld(c: Control, y: float, icon: String, platz: String, geheim: bool) -> LineEdit:
	SStil.panel(c, Rect2(736, y, 528, 58), SStil.feld_box())
	SStil.icon(c, icon, Vector2(756, y + 19), 20)
	var l := LineEdit.new()
	l.position = Vector2(790, y + 4)
	l.custom_minimum_size = Vector2(420.0 if geheim else 460.0, 50)
	l.placeholder_text = platz
	l.secret = geheim
	l.flat = true
	l.add_theme_font_override("font", SStil.schrift())
	l.add_theme_font_size_override("font_size", 21)
	l.add_theme_color_override("font_color", SStil.PERGAMENT)
	l.add_theme_color_override("font_placeholder_color", Color("8e8270"))
	l.add_theme_color_override("caret_color", SStil.GOLD)
	var leer := StyleBoxEmpty.new()
	for k in ["normal", "focus", "read_only"]:
		l.add_theme_stylebox_override(k, leer)
	c.add_child(l)
	if geheim:
		var auge := Button.new()
		auge.flat = true
		auge.position = Vector2(1210, y + 12)
		auge.size = Vector2(34, 34)
		auge.focus_mode = Control.FOCUS_NONE
		auge.pressed.connect(func(): l.secret = not l.secret)
		c.add_child(auge)
		SStil.icon(auge, "auge", Vector2(7, 7), 20, Color("8e8270"))
	return l

func _bauen() -> void:
	_geplant = false
	var alt_n := _name.text if _name and is_instance_valid(_name) else ""
	var alt_p := _pw.text if _pw and is_instance_valid(_pw) else ""
	for k in get_children():
		remove_child(k)
		k.queue_free()
	SStil.hintergrund(self, "res://hud/bilder/start_hintergrund.webp")
	var c := Control.new()
	c.position = Vector2(size.x * 0.5 - 1000.0, 0)
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(c)
	var hoehe := 650.0 if _registrieren else 520.0
	var oben := 282.0
	SStil.panel(c, Rect2(655, oben, 690, hoehe), SStil.tafel())
	for r in [[644, oben - 6, false, false], [1270, oben - 6, true, false], [644, oben + hoehe - 80, false, true], [1270, oben + hoehe - 80, true, true]]:
		var t := TextureRect.new()
		t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		t.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT
		t.texture = load("res://hud/bilder/start_ranken.webp")
		t.flip_h = r[2]
		t.flip_v = r[3]
		t.mouse_filter = Control.MOUSE_FILTER_IGNORE
		c.add_child(t)
		t.size = Vector2(86, 78)
		t.position = Vector2(r[0], r[1])
	SStil.text(c, Tx.t("Konto erstellen") if _registrieren else Tx.t("Anmelden"), Vector2(736, oben + 74), SStil.titel(), 20, SStil.GOLD, 528, HORIZONTAL_ALIGNMENT_CENTER)
	var y := oben + 124.0
	_name = _feld(c, y, "person", Tx.t("Benutzername"), false)
	_name.max_length = 20
	y += 76.0
	if _registrieren:
		y -= 10.0
		SStil.text(c, Tx.t("3–20 Zeichen: Buchstaben, Ziffern oder _. Diesen Namen sehen deine Mitspieler."), Vector2(736, y), SStil.schrift(), 15, SStil.LEISE, 528)
		y += 26.0
	_pw = _feld(c, y, "schloss", Tx.t("Passwort (mind. 8 Zeichen)") if _registrieren else Tx.t("Passwort"), true)
	y += 76.0
	if _registrieren:
		_pw2 = _feld(c, y, "schloss", Tx.t("Passwort wiederholen"), true)
		y += 76.0
	else:
		_pw2 = null
	_name.text = alt_n
	_pw.text = alt_p
	_senden = SStil.knopf(c, Rect2(737, y - 2, 526, 66), Tx.t("Konto erstellen") if _registrieren else Tx.t("Einloggen"), 24)
	_senden.pressed.connect(_abschicken)
	y += 82.0
	# Angemeldet bleiben
	var hk := Button.new()
	hk.position = Vector2(895, y)
	hk.size = Vector2(26, 26)
	hk.focus_mode = Control.FOCUS_NONE
	var sb := SStil.box([{"inset": 0, "radius": 5, "fill": SStil.GOLD_DUNKEL}, {"inset": 1, "radius": 4, "fill": Color("0f0d0c")}], 24, 6, "haken")
	for k in ["normal", "hover", "pressed", "focus"]:
		hk.add_theme_stylebox_override(k, sb)
	c.add_child(hk)
	var hic := SStil.icon(hk, "haken", Vector2(3, 3), 20, Color.WHITE)
	hic.visible = _merken
	hk.pressed.connect(func(): _merken = not _merken; hic.visible = _merken)
	SStil.text(c, Tx.t("Angemeldet bleiben"), Vector2(929, y - 1), SStil.schrift(), 19, SStil.TEXT)
	y += 40.0
	if _registrieren:
		SStil.text(c, Tx.t("Merke dir dein Passwort gut: Ohne hinterlegte E-Mail kann es nicht zurückgesetzt werden."), Vector2(736, y), SStil.schrift(), 14, SStil.LEISE, 528, HORIZONTAL_ALIGNMENT_CENTER)
		y += 42.0
	var w := SStil.knopf(c, Rect2(1000 - 100, y, 200, 46), Tx.t("Ich habe schon ein Konto") if _registrieren else Tx.t("Registrieren"), 15, false)
	if _registrieren:
		w.size.x = 290
		w.position.x = 1000 - 145
	w.pressed.connect(func(): _registrieren = not _registrieren; _neu())
	y += 62.0
	_fehler = SStil.text(c, "", Vector2(736, y), SStil.schrift(), 17, Color("ff9a8a"), 528, HORIZONTAL_ALIGNMENT_CENTER)
	# Fußzeile + Sprache
	var fz := HBoxContainer.new()
	fz.add_theme_constant_override("separation", 6)
	for l in [[Tx.t("Impressum"), URL_IMPRESSUM], [Tx.t("Datenschutz"), URL_DATENSCHUTZ]]:
		var lb := LinkButton.new()
		lb.text = l[0]
		lb.add_theme_font_override("font", SStil.schrift())
		lb.add_theme_font_size_override("font_size", 16)
		lb.add_theme_color_override("font_color", Color(0.72, 0.67, 0.56))
		lb.pressed.connect(func(): OS.shell_open(l[1]))
		fz.add_child(lb)
	fz.position = Vector2(920, 884)
	c.add_child(fz)
	var sp := HBoxContainer.new()
	sp.position = Vector2(size.x - 190, 20)
	sp.add_theme_constant_override("separation", 8)
	for s in [["de", "DE"], ["en", "EN"]]:
		var b := Button.new()
		b.text = s[1]
		b.custom_minimum_size = Vector2(80, 50)
		b.focus_mode = Control.FOCUS_NONE
		b.toggle_mode = true
		b.button_pressed = Einstellungen.sprache == s[0]
		b.add_theme_font_override("font", SStil.titel())
		b.add_theme_font_size_override("font_size", 20)
		for k in ["normal", "hover", "pressed", "focus"]:
			b.add_theme_stylebox_override(k, SStil.knopf_dunkel())
		b.add_theme_color_override("font_color", SStil.PERGAMENT)
		b.add_theme_color_override("font_pressed_color", SStil.GOLD_HELL)
		b.pressed.connect(func(): Einstellungen.sprache = s[0])
		sp.add_child(b)
	add_child(sp)
	var em := TextureRect.new()
	em.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	em.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT
	em.texture = load("res://hud/bilder/start_emblem.webp")
	em.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.add_child(em)
	em.size = Vector2(92, 96)
	em.position = Vector2(954, oben - 38)
	_zustand()

func _abschicken() -> void:
	var n := _name.text.strip_edges()
	var pw := _pw.text
	if _registrieren:
		var re := RegEx.new()
		re.compile("^[A-Za-z0-9_]{3,20}$")
		if re.search(n) == null:
			_fehler.text = Tx.t("Der Benutzername braucht 3–20 Zeichen: Buchstaben, Ziffern oder _.")
			return
		if pw.length() < 8:
			_fehler.text = Tx.t("Das Passwort braucht mindestens 8 Zeichen.")
			return
		if _pw2.text != pw:
			_fehler.text = Tx.t("Die beiden Passwörter sind nicht gleich.")
			return
	elif n == "" or pw == "":
		_fehler.text = Tx.t("Bitte Benutzername und Passwort eingeben.")
		return
	_fehler.text = ""
	_senden.disabled = true
	if _registrieren:
		Konto.registrieren(n, pw)
	else:
		Konto.anmelden(n, pw)

func _meldung(m: Dictionary) -> void:
	if _fehler and m.get("art", "") == "fehler":
		_fehler.text = Tx.t(String(m.get("text", "")))
		_zustand()

func _zustand() -> void:
	if _senden and is_instance_valid(_senden):
		_senden.disabled = Spielzustand.verbindung == "verbindet"
