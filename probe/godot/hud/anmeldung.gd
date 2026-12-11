extends Control
## Anmelden / Registrieren (E-Mail + Passwort), Sprachwahl DE/EN, Links zu Datenschutz und Impressum.
## Liest Spielzustand (verbindung, meldung), ruft nur Konto.* auf. Besitzer: HUD.

const URL_DATENSCHUTZ := "https://riftmere.de/datenschutz.html"
const URL_IMPRESSUM := "https://riftmere.de/impressum.html"

var _registrieren := false
var _name: LineEdit
var _passwort: LineEdit
var _passwort2: LineEdit
var _zustimmung: CheckBox
var _fehler: Label
var _senden: Button

func _ready() -> void:
	theme = Stil.theme()
	set_anchors_preset(Control.PRESET_FULL_RECT)
	Spielzustand.meldung_neu.connect(_meldung)
	Spielzustand.verbindung_geaendert.connect(func(_v): _zustand_aktualisieren())
	resized.connect(_neu_bauen)
	_neu_bauen()

var _vorhanden := false
var _geplant := false
var _letzte_groesse := Vector2.ZERO

func _neu_bauen() -> void:
	if _geplant or size.x < 50 or size == _letzte_groesse:
		return
	_geplant = true
	_bauen.call_deferred()

func _bauen() -> void:
	_geplant = false
	_letzte_groesse = size
	var alt_name := _name.text if _name and is_instance_valid(_name) else ""
	var alt_pw := _passwort.text if _passwort and is_instance_valid(_passwort) else ""
	for k in get_children():
		k.queue_free()
		remove_child(k)
	var hg := ColorRect.new()
	hg.color = Color("0f0a06")
	hg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(hg)
	var rand := Stil.sicherer_rand(get_viewport())
	var mitte := MarginContainer.new()
	mitte.set_anchors_preset(Control.PRESET_FULL_RECT)
	mitte.add_theme_constant_override("margin_left", rand.position.x + 16)
	mitte.add_theme_constant_override("margin_top", rand.position.y + 12)
	mitte.add_theme_constant_override("margin_right", rand.size.x + 16)
	mitte.add_theme_constant_override("margin_bottom", rand.size.y + 12)
	add_child(mitte)
	var breit := true   # nur Querformat: Logo links, Formular rechts
	var wurzel: BoxContainer = HBoxContainer.new() if breit else VBoxContainer.new()
	wurzel.add_theme_constant_override("separation", 18)
	wurzel.alignment = BoxContainer.ALIGNMENT_CENTER
	mitte.add_child(wurzel)

	var logo := TextureRect.new()
	logo.texture = load("res://hud/bilder/logo.webp")
	logo.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	logo.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	logo.custom_minimum_size = Vector2(size.x * 0.38, 0)
	logo.size_flags_horizontal = Control.SIZE_EXPAND_FILL if breit else Control.SIZE_FILL
	wurzel.add_child(logo)

	var spalte := VBoxContainer.new()
	spalte.add_theme_constant_override("separation", 6)
	spalte.custom_minimum_size = Vector2(minf(460.0, size.x * 0.5), 0)
	spalte.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	spalte.size_flags_vertical = Control.SIZE_EXPAND_FILL if not breit else Control.SIZE_SHRINK_CENTER
	wurzel.add_child(spalte)

	# Sprache
	var sp := HBoxContainer.new()
	sp.add_theme_constant_override("separation", 8)
	for l in [[Tx.t("Datenschutz"), URL_DATENSCHUTZ], [Tx.t("Impressum"), URL_IMPRESSUM]]:
		var lb := Stil.knopf(l[0], 40)
		lb.flat = true
		lb.add_theme_font_size_override("font_size", 15)
		lb.pressed.connect(func(): OS.shell_open(l[1]))
		sp.add_child(lb)
	var abstand := Control.new()
	abstand.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sp.add_child(abstand)
	for s in [["de", "DE"], ["en", "EN"]]:
		var b := Stil.knopf(s[1], 40)
		b.custom_minimum_size.x = 56
		b.toggle_mode = true
		b.button_pressed = Einstellungen.sprache == s[0]
		b.pressed.connect(func(): Einstellungen.sprache = s[0]; _bauen.call_deferred())
		sp.add_child(b)
	spalte.add_child(sp)

	spalte.add_child(Stil.titel(Tx.t("Registrieren") if _registrieren else Tx.t("Anmelden"), 28))

	_name = LineEdit.new()
	_name.placeholder_text = Tx.t("Benutzername")
	_name.max_length = 20
	_name.custom_minimum_size.y = 44
	_name.caret_blink = true
	spalte.add_child(_name)
	_passwort = _passwortfeld(Tx.t("Passwort"))
	spalte.add_child(_passwort)
	if _registrieren:
		_passwort2 = _passwortfeld(Tx.t("Passwort wiederholen"))
		spalte.add_child(_passwort2)
		_zustimmung = CheckBox.new()
		_zustimmung.text = Tx.t("Ich habe die Datenschutzerklärung gelesen.")
		_zustimmung.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		_zustimmung.custom_minimum_size.y = 36
		_zustimmung.add_theme_font_size_override("font_size", 15)
		spalte.add_child(_zustimmung)
	else:
		_passwort2 = null
		_zustimmung = null

	_fehler = Label.new()
	_fehler.add_theme_color_override("font_color", Stil.FEHLER)
	_fehler.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_fehler.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_fehler.custom_minimum_size.y = 22
	spalte.add_child(_fehler)

	_senden = Stil.knopf(Tx.t("Konto erstellen") if _registrieren else Tx.t("Anmelden"), 52)
	_senden.pressed.connect(_abschicken)
	spalte.add_child(_senden)

	var wechsel := Stil.knopf(Tx.t("Ich habe schon ein Konto") if _registrieren else Tx.t("Neues Konto anlegen"), 40)
	wechsel.flat = true
	wechsel.pressed.connect(func(): _registrieren = not _registrieren; _bauen.call_deferred())
	spalte.add_child(wechsel)

	_name.text = alt_name
	_passwort.text = alt_pw
	_zustand_aktualisieren()

func _passwortfeld(platz: String) -> LineEdit:
	var l := LineEdit.new()
	l.placeholder_text = platz
	l.secret = true
	l.custom_minimum_size.y = 44
	return l

func _abschicken() -> void:
	var mail := _name.text.strip_edges()
	var pw := _passwort.text
	if _registrieren:
		var re := RegEx.new()
		re.compile("^[A-Za-z0-9_]{3,20}$")
		if re.search(mail) == null:
			_fehler.text = Tx.t("Der Benutzername braucht 3–20 Zeichen: Buchstaben, Ziffern oder _.")
			return
		if pw.length() < 8:
			_fehler.text = Tx.t("Das Passwort braucht mindestens 8 Zeichen.")
			return
	elif mail == "" or pw == "":
		_fehler.text = Tx.t("Bitte Benutzername und Passwort eingeben.")
		return
	if _registrieren:
		if _passwort2.text != pw:
			_fehler.text = Tx.t("Die Passwörter sind nicht gleich.")
			return
		if not _zustimmung.button_pressed:
			_fehler.text = Tx.t("Bitte die Datenschutzerklärung bestätigen.")
			return
	_fehler.text = ""
	_senden.disabled = true
	if _registrieren:
		Konto.registrieren(mail, pw)
	else:
		Konto.anmelden(mail, pw)

func _meldung(m: Dictionary) -> void:
	if _fehler and m.get("art", "") == "fehler":
		_fehler.text = Tx.t(String(m.get("text", "")))
		_zustand_aktualisieren()

func _zustand_aktualisieren() -> void:
	if _senden:
		_senden.disabled = Spielzustand.verbindung == "verbindet"
