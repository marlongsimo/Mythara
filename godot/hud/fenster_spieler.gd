extends Control
## Freunde-Fenster im Theme-Look (hud/riftmere.tres, Varianten „Fr…“; gebacken aus „#ez-konto .tafel.freunde“ des Originals, Logik aus client/src/freunde.ts freundeTafel):
## dunkle Goldtafel in der Bildschirmmitte über abgedunkeltem Spiel – Titel + „n von m online“, offene Anfragen (Annehmen/Ablehnen), Liste (Punkt, Name, Stand, Flüstern, Teleport),
## „Noch keine Freunde.“, „Gesendet an: …“, Eingabe „Name des Spielers“ + Hinzufügen. Maße in Bildpunkten (3 × CSS-Punkt, Handy quer).
## Daten tolerant aus Spielzustand: freunde = [{n, online, ort, kampf, zuletzt}], freunde_anfragen = [name], freunde_gesendet = [name], freunde_geladen (bool).
## Aktionen nur über Netz.freund_anfrage(name), Netz.freund_antwort(name, ja), Netz.fluestern(name), Netz.zu_freund(name), falls vorhanden. Besitzer: HUD.
signal schliessen
static func frei() -> bool: return true
static func titel() -> String: return "Freunde"

const P := 3.0
const RAND := 14.0
const BREITE := 340.8
const SPIEGEL := Color(5.0 / 255.0, 4.0 / 255.0, 9.0 / 255.0, 0.75)
var _wurzel: Control
var _eingabe: LineEdit
var _hinweis := ""
var _hoehe := 245.5

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP

func _ready() -> void:
	theme = Riftmere.theme()
	var hud := GhHilfe.hud_von(self)
	position = Vector2.ZERO
	size = hud.size
	gui_input.connect(func(e: InputEvent):
		if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			FZier.verbraucht()
			schliessen.emit())
	var dunkel := ColorRect.new()
	dunkel.color = SPIEGEL
	dunkel.size = size
	dunkel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(dunkel)
	if Spielzustand.has_signal("freunde_geaendert"):
		Spielzustand.freunde_geaendert.connect(_neu)
	_bauen()

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE:
		schliessen.emit()
		get_viewport().set_input_as_handled()

func _neu() -> void:
	_bauen.call_deferred()

# ── Daten ──
func _freunde() -> Array:
	var f = GhHilfe.zustand("freunde")
	return f if f is Array else []

func _liste(name: String) -> Array:
	var f = GhHilfe.zustand(name)
	return f if f is Array else []

func _geladen() -> bool:
	var g = GhHilfe.zustand("freunde_geladen")
	return g == true

static func _zuletzt(z) -> String:
	if z == null or String(z) == "":
		return Tx.t("Noch nie in der Welt")
	var t := Time.get_unix_time_from_datetime_string(String(z))
	var s := maxf(0.0, Time.get_unix_time_from_system() - float(t))
	if s < 120.0:
		return Tx.t("Gerade eben online")
	if s < 3600.0:
		return Tx.t("Zuletzt online vor {1} Min.", [roundi(s / 60.0)])
	if s < 86400.0:
		return Tx.t("Zuletzt online vor {1} Std.", [roundi(s / 3600.0)])
	var d := roundi(s / 86400.0)
	return Tx.t("Zuletzt online vor {1} Tag", [d]) if d == 1 else Tx.t("Zuletzt online vor {1} Tagen", [d])

static func _gebiet(o) -> String:
	var s := String(o) if o != null else ""
	var m := {"waldweg": "Kreuzwald", "rathaus_oben": "Rathaus"}
	if m.has(s):
		return m[s]
	return s.capitalize() if s != "" else ""

# ── Bausteine ──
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

func _flaeche(variante: String, r: Rect2, pad := 3.0) -> Panel:
	var pn := Panel.new()
	pn.theme_type_variation = variante
	pn.position = (r.position - Vector2(pad, pad)) * P
	pn.size = (r.size + Vector2(pad, pad) * 2.0) * P
	pn.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return pn

func _knopf(variante: String, r: Rect2, text: String, pad := 3.0) -> Button:
	var b := Button.new()
	b.theme_type_variation = variante
	b.text = text
	b.focus_mode = Control.FOCUS_NONE
	b.position = (r.position - Vector2(pad, pad)) * P
	b.size = (r.size + Vector2(pad, pad) * 2.0) * P
	return b

## kleine Zeichen auf runden Knöpfen: Briefumschlag (Flüstern) und Pfeil (Teleport) – die Schrift hat die Zeichen nicht
func _zeichen(b: Button, art: String) -> void:
	var c := Control.new()
	c.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.draw.connect(func():
		var m := c.size * 0.5
		var k := Color("ffe7b0") if not b.disabled else Color("ffe7b0")
		if art == "brief":
			var r := Rect2(m - Vector2(8, 5.5), Vector2(16, 11))
			c.draw_rect(r, k, false, 2.2)
			c.draw_polyline(PackedVector2Array([r.position + Vector2(0.5, 0.5), m + Vector2(0, 1.5), r.position + Vector2(r.size.x - 0.5, 0.5)]), k, 2.0, true)
		else:
			c.draw_line(m + Vector2(-9, 0), m + Vector2(8, 0), k, 2.4, true)
			c.draw_polyline(PackedVector2Array([m + Vector2(3, -5), m + Vector2(8, 0), m + Vector2(3, 5)]), k, 2.4, true))
	b.add_child(c)

## Breite eines Knopfes aus dem Text (CSS-Punkte): Schrift 25 Bildpunkte + 8,5 Rand je Seite
func _kb(variante: String, text: String, min_b := 22.0) -> float:
	return maxf(theme.get_font("font", variante).get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, 25).x / P + 17.0, min_b)

func _bauen() -> void:
	if _wurzel and is_instance_valid(_wurzel):
		remove_child(_wurzel)
		_wurzel.queue_free()
	var liste := _freunde()
	var an: Array = _liste("freunde_anfragen")
	var von: Array = _liste("freunde_gesendet")
	var geladen := _geladen()
	var online := 0
	for f in liste:
		if bool(f.get("online", false)):
			online += 1
	var sort := liste.duplicate()
	sort.sort_custom(func(a, b):
		var ao := bool(a.get("online", false))
		var bo := bool(b.get("online", false))
		if ao != bo:
			return ao
		return String(a.get("n", "")).naturalnocasecmp_to(String(b.get("n", ""))) < 0)
	# Höhe: Kopf, Anfragen, Liste (scrollt ab 4,5 Reihen), Gesendet, Eingabe
	var y_anf := 37.9
	var anf_h := an.size() * 33.9 + maxi(an.size() - 1, 0) * 3.6
	var y_liste := y_anf + (anf_h + 3.6 if an.size() > 0 else 0.0)
	var reihen := maxi(sort.size(), 1) if not sort.is_empty() else 2
	var liste_h := minf(reihen * 28.3 - 2.8, 6.0 * 28.3)
	var y_off := y_liste + liste_h + 5.7
	var y_neu := y_off + (14.0 if von.size() > 0 else 0.0) + (14.0 if _hinweis != "" else 0.0) + 5.0
	_hoehe = y_neu + 27.0 + 9.0
	var hud := GhHilfe.hud_von(self)
	size = hud.size
	_wurzel = Control.new()
	_wurzel.scale = Vector2(Riftmere.PX, Riftmere.PX)
	_wurzel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_wurzel)
	var tafel := Vector2(BREITE, _hoehe) * P
	var o := Vector2(RAND, RAND) * P
	var rahmen := Panel.new()
	rahmen.theme_type_variation = "SetRahmen"
	rahmen.size = tafel + o * 2.0
	rahmen.mouse_filter = Control.MOUSE_FILTER_STOP
	_wurzel.add_child(rahmen)
	_wurzel.position = Vector2((size.x - (tafel.x + o.x * 2.0) * Riftmere.PX) * 0.5, (size.y - (tafel.y + o.y * 2.0) * Riftmere.PX) * 0.5)
	var inh := Control.new()
	inh.position = o
	inh.size = tafel
	inh.clip_contents = true
	inh.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_wurzel.add_child(inh)
	# Kopf
	inh.add_child(_label("FensterTitel", Tx.t("Freunde").to_upper(), Vector2(10.9, 6.6)))
	var zahl := Tx.t("{1} von {2} online", [online, liste.size()]) if geladen else Tx.t("wird geladen …")
	inh.add_child(_label("FrKopfKlein", zahl.to_upper(), Vector2(11.0, 13.6), 290.5, HORIZONTAL_ALIGNMENT_RIGHT))
	var zu := _knopf("SetZu", Rect2(BREITE - 31.4, 9.5, 21.3, 21.3), "✕")
	zu.pressed.connect(func(): schliessen.emit())
	inh.add_child(zu)
	var zl := Panel.new()
	zl.theme_type_variation = "Zierlinie"
	zl.position = Vector2(10.9, 32.3) * P - Vector2(0, 2.0)
	zl.size = Vector2(BREITE - 21.8, 4.0 / P) * P
	zl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inh.add_child(zl)
	var ra := Control.new()
	ra.position = Vector2(184.6, 32.3) * P - Vector2(9, 9)
	ra.size = Vector2(18, 18)
	ra.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ra.draw.connect(func():
		ra.draw_colored_polygon(PackedVector2Array([Vector2(9, 0), Vector2(18, 9), Vector2(9, 18), Vector2(0, 9)]), Color("e0b860"))
		ra.draw_colored_polygon(PackedVector2Array([Vector2(9, 3), Vector2(15, 9), Vector2(9, 15), Vector2(3, 9)]), Color("1c150d")))
	inh.add_child(ra)
	# Anfragen
	for i in an.size():
		var name := String(an[i]) if not (an[i] is Dictionary) else String(an[i].get("handle", ""))
		var ry := y_anf + i * 37.5
		inh.add_child(_flaeche("FrAnfrage", Rect2(10.9, ry, 318.9, 33.9)))
		inh.add_child(_label("FrAnfName", name, Vector2(19.4, ry + 4.5)))
		inh.add_child(_label("FrAnfKlein", Tx.t("möchte dein Freund sein"), Vector2(19.4, ry + 18.9)))
		var jt := Tx.t("Annehmen").to_upper()
		var nt := Tx.t("Ablehnen").to_upper()
		var nw := _kb("FrNein", nt)
		var jw := _kb("FrJa", jt)
		var ja := _knopf("FrJa", Rect2(10.9 + 318.9 - 8.5 - nw - 4.3 - jw, ry + 6.3, jw, 21.3), jt)
		ja.pressed.connect(func():
			if Netz.has_method("freund_antwort"):
				Netz.call("freund_antwort", name, true))
		inh.add_child(ja)
		var nein := _knopf("FrNein", Rect2(10.9 + 318.9 - 8.5 - nw, ry + 6.3, nw, 21.3), nt)
		nein.pressed.connect(func():
			if Netz.has_method("freund_antwort"):
				Netz.call("freund_antwort", name, false))
		inh.add_child(nein)
	# Liste
	if sort.is_empty():
		var t1 := _label("FrLeerTitel", Tx.t("Noch keine Freunde."), Vector2(10.9, y_liste + 26.0), 318.9, HORIZONTAL_ALIGNMENT_CENTER)
		inh.add_child(t1)
		var t2 := _label("FrKlein", Tx.t("Tippe im Spiel oder im Chat auf einen Spieler und wähle „Freund hinzufügen“."), Vector2(10.9, y_liste + 38.0), 318.9, HORIZONTAL_ALIGNMENT_CENTER)
		inh.add_child(t2)
	else:
		var sc := ScrollContainer.new()
		sc.position = Vector2(10.9 - 3.0, y_liste - 3.0) * P
		sc.size = Vector2(318.9 + 6.0, liste_h + 6.0) * P
		sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
		sc.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
		inh.add_child(sc)
		var fl := Control.new()
		fl.custom_minimum_size = Vector2(318.9 + 6.0, sort.size() * 28.3 + 4.0) * P
		fl.mouse_filter = Control.MOUSE_FILTER_PASS
		sc.add_child(fl)
		for i in sort.size():
			var f: Dictionary = sort[i]
			var n := String(f.get("n", ""))
			var on := bool(f.get("online", false))
			var kampf := bool(f.get("kampf", false))
			var ry := 3.0 + i * 28.3
			fl.add_child(_flaeche("FrLiKampf" if (on and kampf) else ("FrLiOn" if on else "FrLi"), Rect2(3.0, ry, 316.1, 25.5)))
			var dot := Control.new()
			dot.position = Vector2(3.0 + 6.0, ry + 10.0) * P
			dot.size = Vector2(26, 26)
			dot.mouse_filter = Control.MOUSE_FILTER_IGNORE
			dot.draw.connect(func():
				var c := Color("ff8a5a") if (on and kampf) else (Color("8fe07a") if on else Color("4a3c26"))
				var r := Color("ffc0a0") if (on and kampf) else (Color("c8ffb0") if on else Color("6d5632"))
				var m := Vector2(13, 13)
				dot.draw_colored_polygon(PackedVector2Array([m + Vector2(0, -11), m + Vector2(11, 0), m + Vector2(0, 11), m + Vector2(-11, 0)]), r)
				dot.draw_colored_polygon(PackedVector2Array([m + Vector2(0, -8), m + Vector2(8, 0), m + Vector2(0, 8), m + Vector2(-8, 0)]), c))
			fl.add_child(dot)
			fl.add_child(_label("FrName" if on else "FrNameAus", n.to_upper(), Vector2(3.0 + 19.9, ry + 2.3)))
			var st := (Tx.t("Im Kampf · {1}", [_gebiet(f.get("ort"))]) if kampf else Tx.t("Online · {1}", [_gebiet(f.get("ort"))])) if on else _zuletzt(f.get("zuletzt"))
			fl.add_child(_label("FrKlein", st, Vector2(3.0 + 19.9, ry + 14.6)))
			var b1 := _knopf("FrFk", Rect2(3.0 + 259.3, ry + 2.1, 22.7, 21.3), "")
			b1.disabled = not on
			b1.modulate = Color(1, 1, 1, 1.0 if on else 0.3)
			_zeichen(b1, "brief")
			b1.tooltip_text = Tx.t("Flüstern")
			b1.pressed.connect(func():
				if Netz.has_method("fluestern"):
					Netz.call("fluestern", n)
				schliessen.emit())
			fl.add_child(b1)
			var b2 := _knopf("FrFk", Rect2(3.0 + 287.7, ry + 2.1, 22.7, 21.3), "")
			b2.disabled = not on
			b2.modulate = Color(1, 1, 1, 1.0 if on else 0.3)
			_zeichen(b2, "pfeil")
			b2.tooltip_text = Tx.t("Teleport zu {1}", [n])
			b2.pressed.connect(func():
				if Netz.has_method("zu_freund"):
					Netz.call("zu_freund", n))
			fl.add_child(b2)
	# Gesendet / Hinweis
	var yy := y_off
	if von.size() > 0:
		var namen: Array = []
		for v in von:
			namen.append(String(v) if not (v is Dictionary) else String(v.get("handle", "")))
		inh.add_child(_label("FrKlein", Tx.t("Gesendet an: {1}", [", ".join(namen)]), Vector2(10.9, yy)))
		yy += 14.0
	if _hinweis != "":
		inh.add_child(_label("FrAnfKlein", _hinweis, Vector2(10.9, yy)))
	# Eingabe
	_eingabe = LineEdit.new()
	_eingabe.theme_type_variation = "FrInput"
	_eingabe.placeholder_text = Tx.t("Name des Spielers")
	_eingabe.max_length = 24
	_eingabe.position = Vector2(10.9 - 3.0, y_neu + 2.1 - 3.0) * P
	var at := Tx.t("Hinzufügen").to_upper()
	var aw := _kb("FrAdd", at, 36.6)
	_eingabe.size = Vector2(318.9 - aw - 4.3 + 6.0, 22.7 + 6.0) * P
	_eingabe.text_submitted.connect(func(_t): _senden())
	inh.add_child(_eingabe)
	var add := _knopf("FrAdd", Rect2(10.9 + 318.9 - aw, y_neu, aw, 22.7), at)
	add.pressed.connect(func(): _senden())
	inh.add_child(add)

func _senden() -> void:
	var n := _eingabe.text.strip_edges()
	if n == "":
		return
	if Netz.has_method("freund_anfrage"):
		Netz.call("freund_anfrage", n)
	_hinweis = Tx.t("Anfrage an {1} gesendet.", [n])
	_bauen.call_deferred()
