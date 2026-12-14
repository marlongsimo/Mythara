extends Control
## Herstell-Auswahl „Wie viele?“ im Theme-Look (hud/riftmere.tres, Varianten „Mf…“; gebacken aus „#ez-herstellen“ des Originals, Logik aus client/src/mengenfenster.ts):
## ein Kasten über dem Chat – oben die möglichen Ergebnisse (Bild + Name + Zeile), darunter 1 · 5 · 10 · X · Alle, darunter der Hinweis. Erst die Menge wählen (wird gemerkt),
## dann das Ergebnis antippen; bei nur einem Ergebnis startet auch ein Mengenknopf sofort. X öffnet ein Zahlenfeld.
## Öffnen: hud.fenster_oeffnen("menge", "menge", daten) mit daten = {titel?: String, ergebnisse: [{id, name, zeile?, hoechstens: int, zu?: String}], los: Callable(id: String, n: int)}.
## Besitzer: HUD.
signal schliessen
static func frei() -> bool: return true
static func titel() -> String: return "Menge"

const P := 3.0
const RAND := 12.0
const BREITE := 286.3
const MENGEN := ["1", "5", "10", "x", "alle"]
static var _wahl_merk := "1"
var daten = null
var _wahl := "1"
var _x_wert := 0
var _x_an := false
var _wurzel: Control
var _eingabe: LineEdit

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP

func _ready() -> void:
	theme = Riftmere.theme()
	_wahl = _wahl_merk
	_neu()
	_platzieren.call_deferred()

func _platzieren() -> void:
	var h := Bhl.hud_von(self)
	if h == null:
		return
	var nb: Rect2 = h.nutzbar()
	var css := 923.0 / 393.0
	position = Vector2(nb.position.x + (7.1 - RAND) * css, nb.position.y + (7.1 - RAND) * css)

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE:
		schliessen.emit()
		get_viewport().set_input_as_handled()

func _ergebnisse() -> Array:
	return (daten as Dictionary).get("ergebnisse", []) if daten is Dictionary else []

func _offen() -> Array:
	return _ergebnisse().filter(func(e): return String(e.get("zu", "")) == "")

func _anzahl(e: Dictionary) -> int:
	var hoechstens := maxi(1, int(e.get("hoechstens", 1)))
	var n := 1
	match _wahl:
		"alle": n = hoechstens
		"x": n = maxi(1, _x_wert)
		_: n = int(_wahl)
	return clampi(n, 1, hoechstens)

func _starten(e: Dictionary) -> void:
	_wahl_merk = _wahl
	var n := _anzahl(e)
	var los = (daten as Dictionary).get("los")
	schliessen.emit()
	if los is Callable and (los as Callable).is_valid():
		(los as Callable).call(String(e.id), n)

func _label(variante: String, text: String, pos: Vector2, breite := 0.0, ausrichtung := HORIZONTAL_ALIGNMENT_LEFT) -> Label:
	var l := Label.new()
	l.theme_type_variation = variante
	l.text = text
	l.position = pos * P
	if breite > 0.0:
		l.size.x = breite * P
	l.horizontal_alignment = ausrichtung
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

func _knopf(variante: String, r: Rect2, text: String, pad := 3.0) -> Button:
	var b := Button.new()
	b.theme_type_variation = variante
	b.text = text
	b.focus_mode = Control.FOCUS_NONE
	b.position = (r.position - Vector2(pad, pad)) * P
	b.size = (r.size + Vector2(pad, pad) * 2.0) * P
	return b

func _neu() -> void:
	if _wurzel and is_instance_valid(_wurzel):
		_wurzel.queue_free()
		remove_child(_wurzel)
	var erg := _ergebnisse()
	var allein: Dictionary = {}
	if _offen().size() == 1:
		allein = _offen()[0]
	# Höhe: Kopf, Ergebnisse (mit Bild höher), Mengen, Hinweis, ggf. Zahlenfeld
	var bilder := false
	for e in erg:
		if Bhl.ding_tex(String(e.get("id", ""))) != null:
			bilder = true
	var herg_h := 63.8 if bilder else 34.0
	var y_herg := 29.4
	var y_menge := y_herg + herg_h + 4.3
	var y_x := y_menge + 21.5 + 3.6
	var y_hinweis := y_menge + 21.5 + 5.7 + (25.0 if _x_an else 0.0)
	var hoehe := y_hinweis + 11.0 + 6.7 + 4.0
	var tafel := Vector2(BREITE, hoehe)
	size = (tafel + Vector2(RAND, RAND) * 2.0) * P * Riftmere.PX
	_wurzel = Control.new()
	_wurzel.scale = Vector2(Riftmere.PX, Riftmere.PX)
	_wurzel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_wurzel)
	var o := Vector2(RAND, RAND) * P
	var rahmen := Panel.new()
	rahmen.theme_type_variation = "MfRahmen"
	rahmen.size = (tafel + Vector2(RAND, RAND) * 2.0) * P
	rahmen.mouse_filter = Control.MOUSE_FILTER_STOP
	_wurzel.add_child(rahmen)
	var inh := Control.new()
	inh.position = o
	inh.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_wurzel.add_child(inh)
	var titel := String((daten as Dictionary).get("titel", "")) if daten is Dictionary else ""
	inh.add_child(_label("MfTitel", Tx.t(titel if titel != "" else "Was willst du herstellen?"), Vector2(8.1, 8.9)))
	var zu := _knopf("MfZu", Rect2(259.8, 6.7, 18.5, 18.5), "✕")
	zu.pressed.connect(func(): schliessen.emit())
	inh.add_child(zu)
	# Ergebnisse (nebeneinander, scrollt seitlich bei vielen)
	var n := maxi(erg.size(), 1)
	var w := maxf((270.1 - (n - 1) * 4.3) / n, 96.0 * 0.71)
	for i in erg.size():
		var e: Dictionary = erg[i]
		var gesperrt := String(e.get("zu", "")) != ""
		var b := _knopf("MfDingZu" if gesperrt else "MfDing", Rect2(8.1 + i * (w + 4.3), y_herg, w, herg_h), "")
		b.disabled = gesperrt
		var yy := 3.0 + (5.3 if not bilder else 3.0)
		var tex := Bhl.ding_tex(String(e.get("id", "")))
		if tex != null:
			var im := TextureRect.new()
			im.texture = tex
			im.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			im.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			im.size = Vector2(28.4, 28.4) * P
			im.position = Vector2(3.0 + (w - 28.4) * 0.5, 3.0 + 4.3) * P
			im.mouse_filter = Control.MOUSE_FILTER_IGNORE
			b.add_child(im)
			yy = 3.0 + 4.3 + 28.4 + 1.4
		b.add_child(_label("MfName", Tx.t(String(e.get("name", ""))), Vector2(3.0, yy), w, HORIZONTAL_ALIGNMENT_CENTER))
		var z := ("braucht " + String(e.get("zu", ""))) if gesperrt else String(e.get("zeile", ""))
		b.add_child(_label("MfZeile", z, Vector2(3.0, yy + 13.4), w, HORIZONTAL_ALIGNMENT_CENTER))
		b.tooltip_text = String(e.get("name", ""))
		b.pressed.connect(func(): _starten(e))
		inh.add_child(b)
	# Mengen 1 · 5 · 10 · X · Alle
	for i in MENGEN.size():
		var m: String = MENGEN[i]
		var an := m == _wahl
		var s := "X" if m == "x" else (Tx.t("Alle") if m == "alle" else m)
		if m == "x" and _wahl == "x" and _x_wert > 0:
			s = "X (%d)" % _x_wert
		var b := _knopf("MfMengeAn" if an else "MfMenge", Rect2(8.1 + i * 54.2, y_menge, 51.2, 21.5), s, 3.5 if an else 3.0)
		b.pressed.connect(func():
			if m == "x":
				_wahl = "x"
				_x_an = true
				_neu()
				if is_instance_valid(_eingabe):
					_eingabe.grab_focus.call_deferred()
				return
			_wahl = m
			_x_an = false
			_neu()
			if not allein.is_empty():
				_starten(allein))
		inh.add_child(b)
	if _x_an:
		_eingabe = LineEdit.new()
		_eingabe.theme_type_variation = "Eingabe"
		_eingabe.text = str(maxi(_x_wert, 10))
		_eingabe.position = Vector2(8.1, y_x) * P
		_eingabe.size = Vector2(205.0, 21.0) * P
		inh.add_child(_eingabe)
		var ok := _knopf("MfMenge", Rect2(8.1 + 209.0, y_x, 61.0, 21.0), "OK")
		var los_x := func():
			var z := int(_eingabe.text)
			if z < 1:
				return
			_x_wert = z
			_x_an = false
			_neu()
			if not allein.is_empty():
				_starten(allein)
		ok.pressed.connect(los_x)
		_eingabe.text_submitted.connect(func(_t): los_x.call())
		inh.add_child(ok)
	inh.add_child(_label("MfHinweis", Tx.t("Menge antippen – oder das Bild.") if not allein.is_empty() else Tx.t("Menge wählen, dann antippen, was du herstellen willst."), Vector2(8.1, y_hinweis), 270.1, HORIZONTAL_ALIGNMENT_CENTER))
