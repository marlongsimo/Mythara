extends Control
## Figurenerstellung wie im heutigen Spiel (held.html): Geschlecht, Frisur, Bart, Haarfarbe, Hautfarbe, dann Startwaffe.
## Hat das Konto schon einen Helden (Spielzustand.helden nicht leer), gibt es nur „Spielen“.
## Ruft Netz.held_erstellen({aussehen:{g,frisur,bart,haar,haut}, waffe}) bzw. held_waehlen + beitreten. Nur Querformat. Besitzer: HUD.
## Werte wie realtime/shared/aussehen.ts (Server prüft dieselben).

const FRISUREN := {
	"mann": [["glatze", "Glatze"], ["undercut", "Undercut"], ["knoten", "Haarknoten"], ["stachel", "Stachelig"], ["langzopf", "Langer Zopf"], ["offen", "Schulterlang"]],
	"frau": [["glatze", "Glatze"], ["dutt", "Dutt"], ["wellen", "Gewellt"], ["bob", "Bob"], ["seitenzopf", "Seitenzopf"], ["pferdeschwanz", "Pferdeschwanz"]],
}
const BAERTE := [["ohne", "Ohne Bart"], ["kurz", "Kurzer Bart"], ["vollbart", "Vollbart"], ["spitzbart", "Spitzbart"], ["lang", "Langer Bart"], ["zoepfe", "Bartzöpfe"]]
const HAAR := [["schwarz", "Schwarz", Color8(34, 30, 28)], ["dunkelbraun", "Dunkelbraun", Color8(72, 46, 28)], ["hellbraun", "Hellbraun", Color8(156, 108, 64)], ["grau", "Grau", Color8(158, 156, 152)], ["orange", "Rotorange", Color8(200, 100, 44)]]
const HAUT := [["hell", "Hell", Color8(232, 190, 160)], ["mittel", "Mittel", Color8(212, 160, 122)], ["oliv", "Oliv", Color8(190, 140, 98)], ["braun", "Braun", Color8(146, 98, 66)], ["dunkel", "Dunkel", Color8(100, 66, 46)]]
const WAFFEN := [
	["schwert", "Schwert und Schild", "Nahkampf", "Druck auf kurze Distanz: binden, unterbrechen, Treffer mit dem Schild abwehren."],
	["bogen", "Bogen", "Fernkampf", "Reichweite und Präzision: früher Schaden aus sicherer Entfernung."],
	["stab", "Stab", "Magie", "Kontrolle und Fläche: verlangsamen, zurückstoßen, mehrere Gegner treffen."],
]

var _a := {"g": "mann", "frisur": "undercut", "bart": "ohne", "haar": "dunkelbraun", "haut": "mittel"}
var _waffe := "schwert"
var _schritt := 1
var _fehler: Label
var _geplant := false
var _letzte := Vector2.ZERO

func _ready() -> void:
	theme = Stil.theme()
	set_anchors_preset(Control.PRESET_FULL_RECT)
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
	m.add_theme_constant_override("margin_top", rand.position.y + 8)
	m.add_theme_constant_override("margin_right", rand.size.x + 16)
	m.add_theme_constant_override("margin_bottom", rand.size.y + 8)
	add_child(m)
	var s := VBoxContainer.new()
	s.add_theme_constant_override("separation", 6)
	m.add_child(s)
	if not _helden().is_empty():
		_bau_spielen(s)
	elif _schritt == 1:
		_bau_aussehen(s)
	else:
		_bau_waffe(s)

func _bau_spielen(s: VBoxContainer) -> void:
	s.alignment = BoxContainer.ALIGNMENT_CENTER
	s.add_child(Stil.titel(Tx.t("Willkommen zurück"), 30))
	var h: Dictionary = _helden()[0]
	var l := Stil.titel("%s · %s %d" % [h.get("name", ""), Tx.t("Stufe"), int(h.get("level", 1))], 22)
	s.add_child(l)
	var b := Stil.knopf(Tx.t("Spielen"), 64)
	b.custom_minimum_size.x = 320
	b.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	b.pressed.connect(func():
		Netz.held_waehlen(h.get("id"))
		Netz.beitreten())
	s.add_child(b)
	var ab := Stil.knopf(Tx.t("Abmelden"), 44)
	ab.flat = true
	ab.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	ab.pressed.connect(func(): Konto.abmelden())
	s.add_child(ab)

func _wahl(titel: String, inhalt: Control) -> Control:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 10)
	var l := Label.new()
	l.text = titel
	l.custom_minimum_size.x = 120
	l.add_theme_color_override("font_color", Stil.TEXT_GEDAEMPFT)
	h.add_child(l)
	inhalt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h.add_child(inhalt)
	return h

func _bau_aussehen(s: VBoxContainer) -> void:
	s.add_child(Stil.titel(Tx.t("1 · Aussehen"), 26))
	var g := String(_a["g"])
	# Geschlecht
	var gz := HBoxContainer.new()
	gz.add_theme_constant_override("separation", 8)
	for o in [["mann", "Männlich"], ["frau", "Weiblich"]]:
		var b := Stil.knopf(Tx.t(o[1]), 44)
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.toggle_mode = true
		b.button_pressed = (g == o[0])
		b.pressed.connect(func():
			_a["g"] = o[0]
			_a["frisur"] = FRISUREN[o[0]][1][0]
			if o[0] == "frau":
				_a["bart"] = "ohne"
			_neu())
		gz.add_child(b)
	s.add_child(_wahl(Tx.t("Geschlecht"), gz))
	s.add_child(_wahl(Tx.t("Frisur"), _pfeile("frisur", FRISUREN[g])))
	if g == "mann":
		s.add_child(_wahl(Tx.t("Bart"), _pfeile("bart", BAERTE)))
	s.add_child(_wahl(Tx.t("Haarfarbe"), _farben("haar", HAAR)))
	s.add_child(_wahl(Tx.t("Hautfarbe"), _farben("haut", HAUT)))
	var platz := Control.new()
	platz.size_flags_vertical = Control.SIZE_EXPAND_FILL
	s.add_child(platz)
	var z := HBoxContainer.new()
	z.add_theme_constant_override("separation", 8)
	var ab := Stil.knopf(Tx.t("Abmelden"), 52)
	ab.pressed.connect(func(): Konto.abmelden())
	z.add_child(ab)
	var w := Stil.knopf(Tx.t("Weiter zur Startwaffe"), 52)
	w.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	w.pressed.connect(func(): _schritt = 2; _neu())
	z.add_child(w)
	s.add_child(z)

func _pfeile(feld: String, liste: Array) -> Control:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 8)
	var idx := 0
	for i in liste.size():
		if liste[i][0] == _a[feld]:
			idx = i
	var links := Stil.knopf("◀", 44)
	links.custom_minimum_size.x = 56
	links.pressed.connect(func(): _a[feld] = liste[(idx + liste.size() - 1) % liste.size()][0]; _neu())
	var name := Label.new()
	name.text = Tx.t(liste[idx][1])
	name.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	name.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var rechts := Stil.knopf("▶", 44)
	rechts.custom_minimum_size.x = 56
	rechts.pressed.connect(func(): _a[feld] = liste[(idx + 1) % liste.size()][0]; _neu())
	h.add_child(links)
	h.add_child(name)
	h.add_child(rechts)
	return h

func _farben(feld: String, liste: Array) -> Control:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 10)
	var name := Label.new()
	for f in liste:
		var b := Button.new()
		b.custom_minimum_size = Vector2(44, 44)
		b.focus_mode = Control.FOCUS_NONE
		var an: bool = (_a[feld] == f[0])
		var st := Stil.box(f[2], Stil.GOLD if an else Stil.RAHMEN, 22, 3 if an else 1)
		for n in ["normal", "hover", "pressed", "focus"]:
			b.add_theme_stylebox_override(n, st)
		b.pressed.connect(func(): _a[feld] = f[0]; _neu())
		h.add_child(b)
		if an:
			name.text = Tx.t(f[1])
	h.add_child(name)
	return h

func _bau_waffe(s: VBoxContainer) -> void:
	s.add_child(Stil.titel(Tx.t("2 · Startwaffe"), 26))
	var z := HBoxContainer.new()
	z.add_theme_constant_override("separation", 8)
	z.size_flags_vertical = Control.SIZE_EXPAND_FILL
	for w in WAFFEN:
		var b := Button.new()
		b.toggle_mode = true
		b.focus_mode = Control.FOCUS_NONE
		b.button_pressed = (_waffe == w[0])
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.size_flags_vertical = Control.SIZE_EXPAND_FILL
		b.text = "%s\n%s\n\n%s" % [Tx.t(w[1]), Tx.t(w[2]), Tx.t(w[3])]
		b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		b.add_theme_font_size_override("font_size", 16)
		var st := Stil.box(Stil.GRUND_HELL, Stil.GOLD if _waffe == w[0] else Stil.RAHMEN, 8, 3 if _waffe == w[0] else 1)
		for n in ["normal", "hover", "pressed", "focus"]:
			b.add_theme_stylebox_override(n, st)
		b.pressed.connect(func(): _waffe = w[0]; _neu())
		z.add_child(b)
	s.add_child(z)
	_fehler = Label.new()
	_fehler.add_theme_color_override("font_color", Stil.FEHLER)
	_fehler.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	s.add_child(_fehler)
	var u := HBoxContainer.new()
	u.add_theme_constant_override("separation", 8)
	var zu := Stil.knopf(Tx.t("Zurück zum Aussehen"), 52)
	zu.pressed.connect(func(): _schritt = 1; _neu())
	u.add_child(zu)
	var ok := Stil.knopf(Tx.t("Abenteuer beginnen"), 52)
	ok.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	ok.pressed.connect(func(): Netz.held_erstellen({"aussehen": _a.duplicate(), "waffe": _waffe}))
	u.add_child(ok)
	s.add_child(u)
