extends VBoxContainer
## Einstellungen: Sprache, Dächer, Lautstärke, Datenschutz/Impressum, Abmelden, Konto löschen (mit Bestätigung).
## Schreibt nur in Einstellungen.*, ruft Konto.*. Besitzer: HUD.

static func titel() -> String: return "Einstellungen"
static func groesse() -> Vector2: return Vector2(660, 400)
const URL_DATENSCHUTZ := "https://riftmere.de/datenschutz.html"
const URL_IMPRESSUM := "https://riftmere.de/impressum.html"
var _loeschen_schritt := false

func _ready() -> void:
	add_theme_constant_override("separation", 10)
	_bauen()

func _bauen() -> void:
	for k in get_children():
		remove_child(k)
		k.queue_free()
	if _loeschen_schritt:
		_bau_loeschen()
		return
	var zw := HBoxContainer.new()
	zw.add_theme_constant_override("separation", 16)
	zw.size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_child(zw)
	var l := VBoxContainer.new()
	l.add_theme_constant_override("separation", 6)
	l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	zw.add_child(l)
	var r := VBoxContainer.new()
	r.add_theme_constant_override("separation", 6)
	r.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	zw.add_child(r)
	l.add_child(_zeile(Tx.t("Sprache"), _knopfreihe([["de", "Deutsch"], ["en", "English"]], Einstellungen.sprache,
		func(w): Einstellungen.sprache = w; get_tree().call_group("hud_neu", "_neu"); _bauen.call_deferred())))
	l.add_child(_zeile(Tx.t("Dächer"), _knopfreihe([["auto", Tx.t("Automatisch")], ["aus", Tx.t("Immer aus")]],
		"aus" if Einstellungen.daecher_aus else "auto",
		func(w): Einstellungen.daecher_aus = (w == "aus"); _bauen.call_deferred())))
	var sl := HSlider.new()
	sl.min_value = 0.0
	sl.max_value = 1.0
	sl.step = 0.05
	sl.value = Einstellungen.lautstaerke
	sl.custom_minimum_size.y = 36
	sl.value_changed.connect(func(v): Einstellungen.lautstaerke = v)
	l.add_child(_zeile(Tx.t("Lautstärke"), sl))
	var links := HBoxContainer.new()
	links.add_theme_constant_override("separation", 8)
	for lk in [[Tx.t("Datenschutz"), URL_DATENSCHUTZ], [Tx.t("Impressum"), URL_IMPRESSUM]]:
		var b := Stil.knopf(lk[0], 48)
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.pressed.connect(func(): OS.shell_open(lk[1]))
		links.add_child(b)
	r.add_child(links)
	var ab := Stil.knopf(Tx.t("Abmelden"), 52)
	ab.pressed.connect(func(): Konto.abmelden())
	r.add_child(ab)
	var platz := Control.new()
	platz.size_flags_vertical = Control.SIZE_EXPAND_FILL
	r.add_child(platz)
	var del := Stil.knopf(Tx.t("Konto löschen"), 48)
	del.add_theme_color_override("font_color", Stil.FEHLER)
	del.pressed.connect(func(): _loeschen_schritt = true; _bauen.call_deferred())
	r.add_child(del)

func _bau_loeschen() -> void:
	var t := Label.new()
	t.text = Tx.t("Konto wirklich löschen? Dein Konto und alle deine Figuren werden endgültig gelöscht. Das kann nicht rückgängig gemacht werden.")
	t.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	t.size_flags_vertical = Control.SIZE_EXPAND_FILL
	t.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	t.add_theme_font_size_override("font_size", 17)
	add_child(t)
	var pw := LineEdit.new()
	pw.secret = true
	pw.placeholder_text = Tx.t("Passwort zur Bestätigung")
	pw.custom_minimum_size.y = 44
	add_child(pw)
	var ja := Stil.knopf(Tx.t("Endgültig löschen"), 48)
	ja.add_theme_color_override("font_color", Stil.FEHLER)
	ja.pressed.connect(func(): Netz.konto_loeschen(pw.text))
	add_child(ja)
	var nein := Stil.knopf(Tx.t("Abbrechen"), 48)
	nein.pressed.connect(func(): _loeschen_schritt = false; _bauen.call_deferred())
	add_child(nein)

func _zeile(titel: String, inhalt: Control) -> Control:
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 4)
	var l := Label.new()
	l.text = titel
	l.add_theme_color_override("font_color", Stil.TEXT_GEDAEMPFT)
	v.add_child(l)
	v.add_child(inhalt)
	return v

func _knopfreihe(opt: Array, aktiv: String, bei: Callable) -> Control:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 8)
	for o in opt:
		var b := Stil.knopf(o[1], 44)
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.toggle_mode = true
		b.button_pressed = (o[0] == aktiv)
		b.pressed.connect(bei.bind(o[0]))
		h.add_child(b)
	return h
