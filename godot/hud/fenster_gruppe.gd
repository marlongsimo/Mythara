extends Control
## Gruppenfenster „Zusammen spielen“ im Theme-Look (hud/riftmere.tres, Varianten „Gr…“ und „SetRahmen“; gemessen an „#ez-konto .tafel.menue.gruppe“, Logik aus client/src/gruppe.ts gruppenTafel):
## dunkle Goldtafel mit Titel und Zierlinie, darunter scrollend: (Aufbruch), Einladungen, Deine Gruppe (Mitglieder), Freunde, Freundschaftsanfragen, Namensfeld, Gruppe auflösen/verlassen.
## Öffnen: hud.fenster_oeffnen("gruppe", "gruppe", daten). `daten` (Dictionary, alles optional; sonst Spielzustand.gruppe im selben Format):
##   konto: bool (false = nur Hinweis „nur mit Konto“) · code: String (leer = keine Gruppe) · fuehrer: bool · mitglieder: [{name, held, fuehrer}] · freunde: [{handle}] · anfragen: [{handle}] (an mich)
##   angefragt: [handle] (von mir) · einladungen: [{id, von, code}] · eingeladen: [handle] · meldung: String · fehler: String · auf: {ort: String} (Aufbruch: „Gemeinsam nach <Ort>“, Knopf „Gemeinsam aufbrechen“)
## Aktionen (nur wenn Netz die Funktion hat; sonst Signal aktion(name, arg)): Netz.gruppe_gruenden() · gruppe_verlassen() · gruppe_einladen(handle) · einladung_antworten(id, ja) ·
##   freund_anfragen(handle) · freund_antworten(handle, ja) · gruppe_aufbrechen(). Besitzer: HUD.
signal schliessen
signal aktion(name: String, arg)
static func frei() -> bool: return true
static func titel() -> String: return "Zusammen spielen"

const P := 3.0
const RAND := 14.0
const TAFEL := Vector2(440.2, 259.1)
const BR := 418.3
static var _merk: Dictionary = {}
var daten: Dictionary = {}
var _wurzel: Control
var _eingabe: LineEdit
var _y := 0.0
var _inh: Control

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP

func _ready() -> void:
	theme = Riftmere.theme()
	if daten.is_empty():
		daten = _merk
	if daten.is_empty():
		var d = Spielzustand.get("gruppe")
		daten = d if d is Dictionary else {}
	if daten.is_empty():
		daten = {"konto": true}
	_merk = daten
	var hud := GhHilfe.hud_von(self)
	position = Vector2.ZERO
	size = hud.size
	gui_input.connect(func(e: InputEvent):
		if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			FZier.verbraucht()
			_zu())
	var dunkel := ColorRect.new()
	dunkel.color = Color(5.0 / 255.0, 4.0 / 255.0, 9.0 / 255.0, 0.75)
	dunkel.size = size
	dunkel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(dunkel)
	_bauen()

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE:
		get_viewport().set_input_as_handled()
		_zu()

func _zu() -> void:
	_merk = {}
	schliessen.emit()

func _tun(name: String, arg = null) -> void:
	aktion.emit(name, arg)
	var f: String = {"gruenden": "gruppe_gruenden", "verlassen": "gruppe_verlassen", "einladen": "gruppe_einladen", "einladung": "einladung_antworten", "anfragen": "freund_anfragen", "freund": "freund_antworten", "aufbrechen": "gruppe_aufbrechen"}.get(name, "")
	if f != "" and Netz.has_method(f):
		if arg is Array:
			Netz.callv(f, arg)
		elif arg != null:
			Netz.call(f, arg)
		else:
			Netz.call(f)

# ── Bausteine (alle Maße in CSS-Punkten, y läuft in _y mit) ──
func _label(variante: String, text: String, pos: Vector2, breite := 0.0, ausrichtung := HORIZONTAL_ALIGNMENT_LEFT, umbruch := false) -> Label:
	var l := Label.new()
	l.theme_type_variation = variante
	if umbruch:
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART   # vor Text und Breite setzen
	l.text = text
	l.position = pos * P
	if breite > 0.0:
		l.size.x = breite * P
	l.horizontal_alignment = ausrichtung
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

func _zeilen(text: String, variante: String, w: float) -> int:
	var l := Label.new()
	l.theme_type_variation = variante
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.text = text
	l.size = Vector2(w * P, 10.0)
	l.visible = false
	add_child(l)
	var n := l.get_line_count()
	remove_child(l)
	l.free()
	return maxi(1, n)

func _text(variante: String, text: String, mitte := false) -> void:
	var n := _zeilen(text, variante, BR)
	var l := _label(variante, text, Vector2(0, _y), BR, HORIZONTAL_ALIGNMENT_CENTER if mitte else HORIZONTAL_ALIGNMENT_LEFT, true)
	l.size = Vector2(BR * P, n * 11.0 * P)
	_inh.add_child(l)
	_y += n * (11.5 if variante == "GrKlein" else 12.4) + 6.0

func _h3(text: String) -> void:
	_inh.add_child(_label("GrH3", text.to_upper(), Vector2(0, _y)))
	_y += 17.0

func _knopf(r: Rect2, text: String, tat: Callable) -> Button:
	var b := Button.new()
	b.theme_type_variation = "GrKnopf"
	b.text = text
	b.focus_mode = Control.FOCUS_NONE
	b.position = r.position * P
	b.size = r.size * P
	b.pressed.connect(tat)
	_inh.add_child(b)
	return b

## Reihe (Name fett, kleiner Zusatz, Knöpfe rechts); gibt die Höhe zurück
func _reihe(name: String, klein: String, krone: bool, knoepfe: Array, blau := "") -> void:
	var h := 28.0 if not knoepfe.is_empty() else 26.0
	var pn := Panel.new()
	pn.theme_type_variation = "GrReihe"
	pn.position = Vector2(0, _y) * P
	pn.size = Vector2(BR, h) * P
	pn.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_inh.add_child(pn)
	var x := 8.5
	if krone:
		var c := Control.new()
		c.position = Vector2(8.0, _y + 8.0) * P
		c.size = Vector2(36, 28)
		c.mouse_filter = Control.MOUSE_FILTER_IGNORE
		c.draw.connect(func(): c.draw_colored_polygon(PackedVector2Array([Vector2(0, 26), Vector2(3, 6), Vector2(11, 16), Vector2(18, 2), Vector2(25, 16), Vector2(33, 6), Vector2(36, 26)]), Color("ffd36a")))
		_inh.add_child(c)
		x = 8.0 + 14.0
	var nl := _label("GrName", name, Vector2(x, _y + 6.0))
	_inh.add_child(nl)
	var nw := nl.get_theme_font("font").get_string_size(name, HORIZONTAL_ALIGNMENT_LEFT, -1, 28).x / P
	if klein != "":
		_inh.add_child(_label("GrKlein", klein, Vector2(x + nw + 4.0, _y + 8.0)))
	if blau != "":
		_inh.add_child(_label("GrDa", blau, Vector2(0, _y + 8.0), BR - 8.0, HORIZONTAL_ALIGNMENT_RIGHT))
	var kx := BR - 6.0
	for k in knoepfe:
		var t: String = k[0]
		var bw := maxf(t.length() * 5.6 + 12.0, 20.0)
		kx -= bw
		_knopf(Rect2(kx, _y + (h - 20.0) * 0.5, bw, 20.0), t, k[1])
		kx -= 4.0
	_y += h + 3.6

func _bauen() -> void:
	if _wurzel and is_instance_valid(_wurzel):
		remove_child(_wurzel)
		_wurzel.queue_free()
	var tafel := TAFEL * P
	var o := Vector2(RAND, RAND) * P
	_wurzel = Control.new()
	_wurzel.scale = Vector2(Riftmere.PX, Riftmere.PX)
	_wurzel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_wurzel)
	var rahmen := Panel.new()
	rahmen.theme_type_variation = "SetRahmen"
	rahmen.size = tafel + o * 2.0
	rahmen.mouse_filter = Control.MOUSE_FILTER_STOP
	_wurzel.add_child(rahmen)
	_wurzel.position = Vector2((size.x - (tafel.x + o.x * 2.0) * Riftmere.PX) * 0.5, (size.y - (tafel.y + o.y * 2.0) * Riftmere.PX) * 0.5)
	var kopf := Control.new()
	kopf.position = o
	kopf.size = tafel
	kopf.clip_contents = true
	kopf.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_wurzel.add_child(kopf)
	var auf: Dictionary = daten.get("auf", {}) if daten.get("auf") is Dictionary else {}
	var titel := Tx.t("Gemeinsam nach {1}", [String(auf.get("ort", ""))]) if not auf.is_empty() else Tx.t("Zusammen spielen")
	kopf.add_child(_label("FensterTitel", titel.to_upper(), Vector2(10.9, 6.6)))
	var zu := Button.new()
	zu.theme_type_variation = "SetZu"
	zu.text = "✕"
	zu.focus_mode = Control.FOCUS_NONE
	zu.position = Vector2(409.4 - 3.0, 9.5 - 3.0) * P
	zu.size = Vector2(27.3, 27.3) * P
	zu.pressed.connect(func(): _zu())
	kopf.add_child(zu)
	var zl := Panel.new()
	zl.theme_type_variation = "Zierlinie"
	zl.position = Vector2(10.9, 31.6) * P - Vector2(0, 2.0)
	zl.size = Vector2(418.3 * P, 4.0)
	zl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	kopf.add_child(zl)
	var ra := Control.new()
	ra.position = Vector2(10.9 + 418.3 * 0.5, 31.6) * P - Vector2(9, 9)
	ra.size = Vector2(18, 18)
	ra.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ra.draw.connect(func():
		ra.draw_colored_polygon(PackedVector2Array([Vector2(9, 0), Vector2(18, 9), Vector2(9, 18), Vector2(0, 9)]), Color("e0b860"))
		ra.draw_colored_polygon(PackedVector2Array([Vector2(9, 3), Vector2(15, 9), Vector2(9, 15), Vector2(3, 9)]), Color("1c150d")))
	kopf.add_child(ra)
	# scrollender Inhalt
	var sc := ScrollContainer.new()
	sc.position = Vector2(10.9, 36.5) * P
	sc.size = Vector2(BR + 2.0, TAFEL.y - 36.5 - 6.0) * P
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	sc.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	kopf.add_child(sc)
	_inh = Control.new()
	_inh.mouse_filter = Control.MOUSE_FILTER_PASS
	sc.add_child(_inh)
	_y = 4.0
	_inhalt()
	_inh.custom_minimum_size = Vector2(BR, _y + 4.0) * P

func _inhalt() -> void:
	var konto: bool = bool(daten.get("konto", true))
	var code := String(daten.get("code", ""))
	var gruppe := code != ""
	var fuehrer: bool = bool(daten.get("fuehrer", false))
	var auf: Dictionary = daten.get("auf", {}) if daten.get("auf") is Dictionary else {}
	var mitglieder: Array = daten.get("mitglieder", [])
	if not auf.is_empty() and gruppe and fuehrer:
		var n := maxi(1, mitglieder.size())
		_knopf(Rect2(0, _y, BR, 33.0), Tx.t("Gemeinsam aufbrechen") + "  (" + Tx.t("{1} von 3 dabei", [n]) + ")", func(): _tun("aufbrechen"))
		_y += 36.6
		_text("GrKlein", Tx.t("Wer noch nicht da ist, kommt nach, sobald er die Einladung annimmt."), true)
	if not konto:
		_text("GrText", Tx.t("Zusammen spielen geht nur mit Konto, damit jeder seinen Fortschritt behält."))
	else:
		var einl: Array = daten.get("einladungen", [])
		if not einl.is_empty():
			_h3(Tx.t("Einladungen"))
			for e in einl:
				var id = e.get("id", "")
				_reihe(String(e.get("von", "")), Tx.t("lädt dich ein"), false, [[Tx.t("Mitspielen"), func(): _tun("einladung", [id, true])], ["✕", func(): _tun("einladung", [id, false])]])
		if gruppe:
			_h3(Tx.t("Deine Gruppe"))
			if mitglieder.is_empty():
				_text("GrKlein", Tx.t("verbinde …"))
			for m in mitglieder:
				_reihe(String(m.get("name", "")), String(m.get("held", "")), bool(m.get("fuehrer", false)), [])
			_text("GrKlein", Tx.t("Lade bis zu zwei Freunde ein. Sobald du einen Kampf betrittst, kommen alle, die da sind, mit hinein.") if fuehrer else Tx.t("Sobald der Anführer einen Kampf betritt, wirst du geholt – egal, wo du gerade bist."), true)
		else:
			_text("GrText", Tx.t("Spielt die Kampagnen zu zweit oder zu dritt. Einer führt und erlebt die Geschichte, die anderen kämpfen mit. Erfahrung, Seelensplitter und Siege bekommt jeder für sich."))
		var fehler := String(daten.get("fehler", ""))
		if fehler != "":
			_text("GrFehler", fehler)
		if not gruppe:
			_knopf(Rect2(0, _y, BR, 33.0), Tx.t("Gruppe gründen und Freunde einladen"), func(): _tun("gruenden"))
			_y += 38.0
		_h3(Tx.t("Freunde"))
		var freunde: Array = daten.get("freunde", [])
		var im_kreis := {}
		for m in mitglieder:
			im_kreis[String(m.get("name", "")).to_lower()] = true
		var schon := {}
		for h in daten.get("eingeladen", []):
			schon[String(h)] = true
		if freunde.is_empty():
			_text("GrKlein", Tx.t("Noch keine Freunde. Füge unten jemanden über seinen Spielernamen hinzu."))
		for f in freunde:
			var h := String(f.get("handle", ""))
			if gruppe and fuehrer:
				if im_kreis.has(h.to_lower()):
					_reihe(h, "", false, [], Tx.t("in der Gruppe"))
				else:
					_reihe(h, "", false, [[Tx.t("erneut einladen") if schon.has(h) else Tx.t("Einladen"), func(): _tun("einladen", h)]])
			else:
				_reihe(h, "", false, [])
		var anf: Array = daten.get("anfragen", [])
		if not anf.is_empty():
			_h3(Tx.t("Freundschaftsanfragen"))
			for a in anf:
				var h2 := String(a.get("handle", ""))
				_reihe(h2, "", false, [[Tx.t("Annehmen"), func(): _tun("freund", [h2, true])], ["✕", func(): _tun("freund", [h2, false])]])
		var angefragt: Array = daten.get("angefragt", [])
		if not angefragt.is_empty():
			var ns: Array = []
			for a in angefragt:
				ns.append(String(a))
			_text("GrKlein", Tx.t("Angefragt: {1}", [", ".join(ns)]))
		_eingabe = LineEdit.new()
		_eingabe.theme_type_variation = "GrEingabe"
		_eingabe.placeholder_text = Tx.t("Spielername")
		_eingabe.max_length = 24
		_eingabe.position = Vector2(0, _y) * P
		_eingabe.size = Vector2(BR - 52.0, 30.0) * P
		_eingabe.text_submitted.connect(func(_t): _anfrage())
		_inh.add_child(_eingabe)
		_knopf(Rect2(BR - 48.0, _y, 48.0, 30.0), Tx.t("Hinzufügen"), func(): _anfrage())
		_y += 34.0
		var meldung := String(daten.get("meldung", ""))
		if meldung != "":
			_text("GrDa", meldung)
		if gruppe:
			_knopf(Rect2(0, _y, BR, 30.0), Tx.t("Gruppe auflösen") if fuehrer else Tx.t("Gruppe verlassen"), func(): _tun("verlassen"))
			_y += 34.0
	_text("GrKlein", Tx.t("Deine Freunde sind dieselben wie im Würfelspiel. Du nimmst deinen Helden aus „Mein Team“ mit."))

func _anfrage() -> void:
	var h := _eingabe.text.strip_edges() if _eingabe else ""
	if h != "":
		_tun("anfragen", h)
		_eingabe.text = ""

static func testdaten(art: String) -> Dictionary:
	var basis := {"konto": true, "code": "QXTRMA", "fuehrer": true,
		"einladungen": [{"id": "e1", "von": "Mira", "code": "ABCDEF"}],
		"mitglieder": [{"name": "Torvald", "held": "Schildwächter", "fuehrer": true}, {"name": "Bram", "held": "Waldläufer", "fuehrer": false}],
		"freunde": [{"handle": "Bram"}, {"handle": "Lene"}], "anfragen": [{"handle": "Odo"}], "eingeladen": []}
	if art == "leer":
		return {"konto": true, "freunde": [], "mitglieder": []}
	return basis
