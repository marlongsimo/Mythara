extends Skala
## Neue Fassung der Nutzungsbedingungen bestätigen (Auftrag des Nutzers 16.12.): erscheint einmal nach dem Anmelden, wenn der Server eine neuere Fassung
## meldet (Spielzustand.konto.agb_offen, Konto._profil). Derselbe Text wie das Häkchen der Registrierung (anmeldung.gd ZUSTIMMUNG_TEXT), Knopf „Akzeptieren“.
## Liegt über der Willkommensseite und fängt alle Eingaben ab, bis bestätigt ist. Aufruf aus start.gd. Besitzer: Godot-Spiel.
const P := 3.0
const ZB := 0.59
const TB := 365.8
const PAD := 50.0
const X0 := 31.2
const BR := 303.5
var _geplant := false
var _knopf: Button
var _meldung: Label

func _ready() -> void:
	entwurf_hoehe = 923.0
	super._ready()
	theme = Riftmere.theme()
	mouse_filter = Control.MOUSE_FILTER_STOP
	neu_angeordnet.connect(_neu)
	_neu()

func _neu() -> void:
	if _geplant:
		return
	_geplant = true
	_bauen.call_deferred()

func _txt(v: String, t: String, r: Rect2) -> Label:
	var l := Label.new()
	l.theme_type_variation = v
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.text = t
	l.position = r.position * P
	l.size = r.size * P
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

func _bauen() -> void:
	_geplant = false
	for k in get_children():
		remove_child(k)
		k.queue_free()
	var k := entwurf_hoehe / 393.0
	var wpt := size.x / k
	var o := sicher.position / k
	var u := sicher.size / k
	var dunkel := ColorRect.new()
	dunkel.color = Color(0.02, 0.015, 0.01, 0.7)
	dunkel.size = size
	dunkel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(dunkel)
	var h_zb := 150.0
	var zv := minf(0.62, minf((393.0 - 40.0 - o.y - u.y) / (h_zb / ZB + 2.0 * PAD * 0.4), 0.96 * (wpt - o.x - u.x) / (TB / ZB)))
	var zf := zv / ZB
	var c := Control.new()
	c.scale = Vector2(Riftmere.PX * zf, Riftmere.PX * zf)
	c.position = Vector2(o.x + (wpt - o.x - u.x - TB * zf) * 0.5, (393.0 - h_zb * zf) * 0.5) * k
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(c)
	var rahmen := Panel.new()
	rahmen.theme_type_variation = "LgRahmen"
	rahmen.position = Vector2(-PAD, -PAD) * P
	rahmen.size = Vector2(TB + 2.0 * PAD, h_zb + 2.0 * PAD) * P
	rahmen.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.add_child(rahmen)
	c.add_child(_txt("LgH1", Tx.t("Neue Nutzungsbedingungen"), Rect2(X0, 24, BR, 16)))
	RTafel.zierlinie(c, X0 + 40, 47, BR - 80)
	var rt: RichTextLabel = load("res://hud/anmeldung.gd").zustimmung_label("LgHinweis", BR * P, 40.0 * P)
	rt.position = Vector2(X0, 56) * P
	rt.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	c.add_child(rt)
	_knopf = RTafel.knopf("LgHaupt", Rect2(X0, 100, BR, 31.9), 16.0)
	_knopf.add_child(_txt("LgHauptText", Tx.t("Akzeptieren"), Rect2(16, 16, BR, 31.9)))
	_knopf.pressed.connect(_akzeptieren)
	c.add_child(_knopf)
	_meldung = _txt("LgMeldungFehler", "", Rect2(X0, 135, BR, 13))
	c.add_child(_meldung)

func _akzeptieren() -> void:
	_knopf.disabled = true
	var ok: bool = await Konto.agb_akzeptieren(String(Spielzustand.konto.get("agb_offen", "")))
	if ok:
		queue_free()
	else:
		_knopf.disabled = false
		_meldung.text = Tx.t("Das hat nicht geklappt. Bitte versuche es noch einmal.")
