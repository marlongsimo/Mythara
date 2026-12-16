extends Skala
## Anmelden / Konto erstellen – 1:1 nach realtime/client/anmelden.html + start.css im Theme-Look (Varianten „Lg…“, Teile aus dem Original gebacken).
## Maße in CSS-Punkten des Handys (852×393) bei Tafel-Zoom 0,59 (Original: start-passen.js zoomt die Tafel so, dass sie auf einen Bildschirm passt).
## Benutzername + Passwort (Konto.anmelden / Konto.registrieren). „Als Gast spielen“, „Passwort vergessen?“ und die Fußzeile gibt es in der App nicht
## (Datenschutz/Impressum stehen in den Einstellungen). Besitzer: HUD.
const P := 3.0
const ZB := 0.59                 ## Zoom, bei dem die Teile gebacken und gemessen sind
const TAFEL_B := 365.8           ## Tafelbreite bei ZB (620 CSS-px)
const PAD := 50.0                ## Rand des gebackenen Rahmens (Schatten, Emblem, Ranken)
const H_ANMELDEN := 271.0        ## Tafelhöhe bei ZB (ohne Gast-Knopf und „Passwort vergessen?“)
const H_REGISTRIEREN := 384.0      ## +26,5 für das Häkchen Nutzungsbedingungen/Datenschutz/Alter
const X0 := 31.2                 ## linker Innenrand
const BR := 303.5                ## Innenbreite
var _registrieren := false
var _name: LineEdit
var _pw: LineEdit
var _pw2: LineEdit
var _merken := true
var _zustimmung := false        ## Registrierung: Nutzungsbedingungen, Datenschutz, Alter (nicht vorausgewählt; ohne Häkchen ist „Konto erstellen“ gesperrt)
var _fehler: Label
var _senden: Button
var _name_info: Label
var _geplant := false

func _ready() -> void:
	entwurf_hoehe = 923.0
	super._ready()
	theme = Riftmere.theme()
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

func _txt(variante: String, text: String, r: Rect2, ausr := HORIZONTAL_ALIGNMENT_LEFT, umbruch := false) -> Label:
	var l := Label.new()
	l.theme_type_variation = variante
	if umbruch:
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART    # vor Text und Größe setzen, sonst klemmt die Mindestbreite
	l.text = text
	l.position = r.position * P
	l.size = r.size * P
	l.horizontal_alignment = ausr
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

func _feld(c: Control, y: float, icon: String, platz: String, geheim: bool) -> LineEdit:
	c.add_child(RTafel.panel("LgFeld", Rect2(X0, y, BR, 28.3), 6.0))
	SStil.icon(c, icon, Vector2(X0 + 9.4, y + 8.25) * P, 35)
	var l := LineEdit.new()
	l.theme_type_variation = "LgEingabe"
	l.position = Vector2(X0 + 29.3, y + 1.0) * P
	l.size = Vector2(237.8 if geheim else 263.7, 26.3) * P
	l.placeholder_text = platz
	l.secret = geheim
	l.max_length = 0
	c.add_child(l)
	if geheim:
		var auge := Button.new()
		auge.flat = true
		auge.position = Vector2(X0 + 275.3, y + 4.8) * P
		auge.size = Vector2(18.8, 18.8) * P
		auge.focus_mode = Control.FOCUS_NONE
		auge.pressed.connect(func(): l.secret = not l.secret)
		c.add_child(auge)
		SStil.icon(auge, "auge", Vector2(3.5, 3.5) * P, 35, Color("8e8270"))
	return l

func _knopf(c: Control, variante: String, r: Rect2, pad: float, text: String, tv: String) -> Button:
	var b := RTafel.knopf(variante, r, pad)
	b.add_child(_txt(tv, text, Rect2(Vector2(pad, pad), r.size), HORIZONTAL_ALIGNMENT_CENTER))
	c.add_child(b)
	return b

func _bauen() -> void:
	_geplant = false
	var alt_n := _name.text if _name and is_instance_valid(_name) else ""
	var alt_p := _pw.text if _pw and is_instance_valid(_pw) else ""
	for k in get_children():
		remove_child(k)
		k.queue_free()
	# Zoom wie start-passen.js: die Tafel füllt die freie Höhe (ohne Logo und Fußzeile), höchstens 96 % der Breite
	var k := entwurf_hoehe / 393.0                    # Entwurfseinheiten je Punkt
	var h_zb := H_REGISTRIEREN if _registrieren else H_ANMELDEN
	var wpt := size.x / k
	var o := sicher.position / k
	var u := sicher.size / k
	var frei := 393.0 - 32.0 - RTafel.LOGO_H - 46.0 - o.y - u.y
	var zv := minf(1.25, minf(frei / (h_zb / ZB), 0.96 * (wpt - o.x - u.x) / (TAFEL_B / ZB)))
	var zf := zv / ZB
	RTafel.start_grund(self, k, wpt, o)
	var c := Control.new()
	c.scale = Vector2(Riftmere.PX * zf, Riftmere.PX * zf)
	c.position = Vector2(o.x + (wpt - o.x - u.x - TAFEL_B * zf) * 0.5, o.y + 16.0 + RTafel.LOGO_H + 40.0 * zv) * k
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(c)
	var rahmen := Panel.new()
	rahmen.theme_type_variation = "LgRahmen"
	rahmen.position = Vector2(-PAD, -PAD) * P
	rahmen.size = Vector2(TAFEL_B + 2.0 * PAD, h_zb + 2.0 * PAD) * P
	rahmen.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.add_child(rahmen)
	c.add_child(_txt("LgH1", Tx.t("Konto erstellen") if _registrieren else Tx.t("Anmelden"), Rect2(X0, 30.5, BR, 14.2), HORIZONTAL_ALIGNMENT_CENTER))
	var y := 54.1
	_name = _feld(c, y, "person", Tx.t("Benutzername"), false)
	_name.max_length = 20
	_name_info = null
	if _registrieren:
		_name_info = _txt("LgNameInfo", Tx.t("3–20 Zeichen: Buchstaben, Ziffern oder _. Diesen Namen sehen deine Mitspieler."), Rect2(33.5, 87.1, 301.1, 11.5))
		_name_info.autowrap_mode = TextServer.AUTOWRAP_OFF
		_name_info.clip_text = true
		c.add_child(_name_info)
		_name.text_changed.connect(_name_geprueft)
		y = 108.0
	else:
		y = 91.8
	_pw = _feld(c, y, "schloss", Tx.t("Passwort (mind. 8 Zeichen)") if _registrieren else Tx.t("Passwort"), true)
	_pw2 = null
	if _registrieren:
		_pw2 = _feld(c, 145.8, "schloss", Tx.t("Passwort wiederholen"), true)
	_name.text = alt_n
	_pw.text = alt_p
	var hy := 183.5 if _registrieren else 174.4
	var ly := 237.2 if _registrieren else 133.1
	if not _registrieren:
		_senden = _knopf(c, "LgHaupt", Rect2(X0, ly, BR, 31.9), 16.0, Tx.t("Einloggen"), "LgHauptText")
	else:
		_senden = _knopf(c, "LgHaupt", Rect2(X0, ly, BR, 31.9), 16.0, Tx.t("Konto erstellen"), "LgHauptText")
	_senden.pressed.connect(_abschicken)
	# Angemeldet bleiben
	var hk := RTafel.knopf("LgHaken", Rect2(128.9, hy, 14.2, 14.2), 3.0)
	hk.toggle_mode = true
	hk.button_pressed = _merken
	hk.toggled.connect(func(an: bool): _merken = an)
	c.add_child(hk)
	c.add_child(_txt("LgHakenText", Tx.t("Angemeldet bleiben"), Rect2(149.0, hy - 0.5, 110.0, 14.2)))
	if _registrieren:
		var hin := _txt("LgHinweis", Tx.t("Merke dir dein Passwort gut: Ohne hinterlegte E-Mail kann es nicht zurückgesetzt werden. Das Konto gilt auch für das Würfelspiel."), Rect2(X0, 278.5, BR, 25.5), HORIZONTAL_ALIGNMENT_CENTER, true)
		c.add_child(hin)
		var w := _knopf(c, "LgDunkel", Rect2(105.9, 316.9, 153.9, 26.0), 8.0, Tx.t("Ich habe schon ein Konto"), "LgDunkelText")
		w.pressed.connect(func(): _registrieren = false; _neu())
		_fehler = _txt("LgMeldung", "", Rect2(X0, 349.9, BR, 13.0), HORIZONTAL_ALIGNMENT_CENTER)
		_zustimmung_bauen(c, 203.5)
	else:
		var w := _knopf(c, "LgDunkel", Rect2(139.0, 201.5, 87.8, 26.0), 8.0, Tx.t("Registrieren"), "LgDunkelText")
		w.pressed.connect(func(): _registrieren = true; _neu())
		_fehler = _txt("LgMeldung", "", Rect2(X0, 236.9, BR, 13.0), HORIZONTAL_ALIGNMENT_CENTER)
	c.add_child(_fehler)
	_sprachwahl(wpt, o, u)
	_zustand()

## Sprachwahl DE | EN oben rechts (seitensprache.ts: feste CSS-Punkte, nicht gezoomt)
func _sprachwahl(wpt: float, o: Vector2, u: Vector2) -> void:
	var k := entwurf_hoehe / 393.0
	var w := Control.new()
	w.scale = Vector2(Riftmere.PX, Riftmere.PX)
	w.position = Vector2(wpt - u.x - 12.0 - 84.4, o.y + 10.0) * k
	w.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(w)
	var r := Panel.new()
	r.theme_type_variation = "LgSpracheRahmen"
	r.size = Vector2(84.4, 36.0) * P
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	w.add_child(r)
	var trenn := ColorRect.new()
	trenn.color = Color("4d3f2c")
	trenn.position = Vector2(41.0, 1.0) * P
	trenn.size = Vector2(1.0, 34.0) * P
	trenn.mouse_filter = Control.MOUSE_FILTER_IGNORE
	w.add_child(trenn)
	for i in 2:
		var code: String = ["de", "en"][i]
		var an: bool = Einstellungen.sprache == code
		var b := Button.new()
		b.theme_type_variation = "LgSprache" + ("L" if i == 0 else "R") + ("An" if an else "")
		b.text = code.to_upper()
		b.focus_mode = Control.FOCUS_NONE
		b.position = Vector2(1.0 if i == 0 else 42.0, 1.0) * P
		b.size = Vector2(40.0 if i == 0 else 41.4, 34.0) * P
		b.pressed.connect(func(): Einstellungen.sprache = code)
		w.add_child(b)

func _name_geprueft(_t := "") -> void:
	if _name_info == null:
		return
	var v := _name.text.strip_edges()
	var re := RegEx.new()
	re.compile("^[A-Za-z0-9_ÄÖÜäöüß]{3,20}$")
	if v == "":
		_name_info.theme_type_variation = "LgNameInfo"
		_name_info.text = Tx.t("3–20 Zeichen: Buchstaben, Ziffern oder _. Diesen Namen sehen deine Mitspieler.")
	elif re.search(v) == null:
		_name_info.theme_type_variation = "LgNameInfoFehler"
		_name_info.text = Tx.t("Nur 3–20 Zeichen: Buchstaben, Ziffern oder _ (keine Leerzeichen).")
	else:
		_name_info.theme_type_variation = "LgNameInfo"
		_name_info.text = Tx.t("Wird geprüft …")
		_name_frei_pruefen(v)

## Name frei? (Konto.handle_frei → rpg_handle_frei), 0,35 s nach der letzten Eingabe wie im Original
func _name_frei_pruefen(v: String) -> void:
	if not Konto.has_method("handle_frei"):
		_name_info.text = ""
		return
	await get_tree().create_timer(0.35).timeout
	if _name == null or not is_instance_valid(_name) or _name.text.strip_edges() != v:
		return
	var r: String = await Konto.call("handle_frei", v)
	if _name == null or not is_instance_valid(_name) or _name.text.strip_edges() != v or _name_info == null:
		return
	var ok := r == "frei"
	_name_info.theme_type_variation = "LgNameInfoOk" if ok else "LgNameInfoFehler"
	match r:
		"frei": _name_info.text = Tx.t("✓ „{1}“ ist frei.", [v])
		"vergeben": _name_info.text = Tx.t("„{1}“ ist schon vergeben.", [v])
		"gesperrt": _name_info.text = Tx.t("Dieser Name ist nicht erlaubt.")
		"ungueltig": _name_info.text = Tx.t("Ungültiger Name.")
		_: _name_info.text = ""

func _abschicken() -> void:
	var n := _name.text.strip_edges()
	var pw := _pw.text
	if _registrieren:
		var re := RegEx.new()
		re.compile("^[A-Za-z0-9_ÄÖÜäöüß]{3,20}$")
		if re.search(n) == null:
			_hinweis(Tx.t("Der Benutzername braucht 3–20 Zeichen: Buchstaben, Ziffern oder _."), "fehler")
			return
		if pw.length() < 8:
			_hinweis(Tx.t("Das Passwort braucht mindestens 8 Zeichen."), "fehler")
			return
		if _pw2.text != pw:
			_hinweis(Tx.t("Die beiden Passwörter sind nicht gleich."), "fehler")
			return
		if not _zustimmung:
			_hinweis(Tx.t("Bitte bestätige die Nutzungsbedingungen, die Datenschutzerklärung und dein Alter."), "fehler")
			return
	elif n == "" or pw == "":
		_hinweis(Tx.t("Bitte Benutzername und Passwort eingeben."), "fehler")
		return
	_hinweis(Tx.t("Konto wird erstellt …") if _registrieren else Tx.t("Anmeldung …"), "")
	_senden.disabled = true
	if _registrieren:
		Konto.registrieren(n, pw, true)   # zugestimmt: Profil wird mit Fassung + Alter angelegt (rpg_set_profile, 4 Werte)
	else:
		Konto.anmelden(n, pw)

## Häkchen „Ich akzeptiere die Nutzungsbedingungen und habe die Datenschutzerklärung gelesen. Ich bin mindestens 16 Jahre alt.“ (Auftrag des Nutzers 16.12.;
## Alter vorläufig 16). Die beiden Begriffe sind Links. Ohne Häkchen ist „Konto erstellen“ gesperrt. Text auch für hud/zustimmung.gd (neue Fassung).
const URL_NUTZUNG := "https://riftmere.de/nutzungsbedingungen"
const URL_DATENSCHUTZ := "https://riftmere.de/datenschutz.html"
const ZUSTIMMUNG_TEXT := "Ich akzeptiere die [url=nutzung]Nutzungsbedingungen[/url] und habe die [url=datenschutz]Datenschutzerklärung[/url] gelesen. Ich bin mindestens 16 Jahre alt."
static func zustimmung_label(rich_variante: String, breite: float, hoehe: float) -> RichTextLabel:
	var rt := RichTextLabel.new()
	rt.bbcode_enabled = true
	rt.scroll_active = false
	rt.fit_content = true
	rt.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var th := Riftmere.theme()
	rt.add_theme_font_override("normal_font", th.get_font("font", rich_variante))
	rt.add_theme_font_size_override("normal_font_size", th.get_font_size("font_size", rich_variante))
	rt.add_theme_color_override("default_color", th.get_color("font_color", rich_variante))
	rt.size = Vector2(breite, hoehe)
	rt.text = Tx.t(ZUSTIMMUNG_TEXT).replace("[url=", "[color=#e0b860][u][url=").replace("[/url]", "[/url][/u][/color]")
	rt.meta_clicked.connect(func(m): OS.shell_open(URL_NUTZUNG if String(m) == "nutzung" else URL_DATENSCHUTZ))
	return rt

func _zustimmung_bauen(c: Control, y: float) -> void:
	var hk := RTafel.knopf("LgHaken", Rect2(X0 + 2.0, y + 2.0, 14.2, 14.2), 3.0)
	hk.toggle_mode = true
	hk.button_pressed = _zustimmung
	hk.toggled.connect(func(an: bool):
		_zustimmung = an
		_zustand())
	c.add_child(hk)
	var rt := zustimmung_label("LgNameInfo", (BR - 22.0) * P, 26.0 * P)
	rt.position = Vector2(X0 + 21.0, y) * P
	c.add_child(rt)

func _hinweis(text: String, art: String) -> void:
	if _fehler == null or not is_instance_valid(_fehler):
		return
	_fehler.text = text
	_fehler.theme_type_variation = "LgMeldungFehler" if art == "fehler" else ("LgMeldungOk" if art == "ok" else "LgMeldung")

func _meldung(m: Dictionary) -> void:
	if _fehler and m.get("art", "") == "fehler":
		_hinweis(Tx.t(String(m.get("text", ""))), "fehler")
		_zustand()

func _zustand() -> void:
	if _senden and is_instance_valid(_senden):
		_senden.disabled = Spielzustand.verbindung == "verbindet" or (_registrieren and not _zustimmung)
