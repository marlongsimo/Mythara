extends Control
## Gruppenfenster „Zusammen spielen“, Nachbau von gruppenTafel() (gruppe.ts) mit dem Stil von .tafel.menue.gruppe (index.html):
## dunkle Tafel mit Goldrand, Titel mit Zierlinie, Einladungen, Deine Gruppe (mit Code), Freunde, Freundschaftsanfragen, Namensfeld, Gruppe auflösen/verlassen.
## Öffnen: hud.fenster_oeffnen("gruppe", "gruppe", daten). `daten` (Dictionary, alles optional; sonst Spielzustand.gruppe im selben Format):
##   konto: bool (false = nur Hinweis „nur mit Konto“)      code: String (6 Buchstaben der Gruppe, leer = keine Gruppe)      fuehrer: bool
##   mitglieder: [{name, held, fuehrer}]   (held = Anzeigename des Helden)      freunde: [{handle}]      anfragen: [{handle}]  (an mich)
##   angefragt: [handle]  (von mir)      einladungen: [{id, von, code}]      eingeladen: [handle]  (schon eingeladen)
##   meldung: String      fehler: String      auf: {ort: String}  (Aufbruch: Titel „Gemeinsam nach <Ort>“ und Knopf „Gemeinsam aufbrechen“)
## Aktionen (nur wenn Netz die Funktion hat; sonst Signal aktion(name, arg)):
##   Netz.gruppe_gruenden()                 – neue Gruppe gründen
##   Netz.gruppe_verlassen()                – Gruppe auflösen/verlassen
##   Netz.gruppe_einladen(handle)           – Freund einladen
##   Netz.einladung_antworten(id, ja: bool) – Einladung annehmen/ablehnen
##   Netz.freund_anfragen(handle)           – Freundschaftsanfrage senden
##   Netz.freund_antworten(handle, ja: bool)
##   Netz.gruppe_aufbrechen()               – (nur mit auf) gemeinsam aufbrechen
## Besitzer: HUD (Fenster gruppe).
signal schliessen
signal aktion(name: String, arg)
static func titel() -> String: return "Zusammen spielen"
static func groesse() -> Vector2: return Vector2(682, 748)

const Z := 1.1                        # Oberflächenmaß des Live-Spiels bei 923 px Höhe (uz)
const W := 682.0
const IX := 16.0                      # Innenrand links/rechts
const GOLD := Color("c99a3c")
const C_H2 := Color("f6e2b0")
const C_H3 := Color("c9a85a")
const C_TEXT := Color("efe2c4")
const C_LEISE := Color("a8966a")
const C_BLAU := Color("9fdcff")
const C_KNOPF := Color("e6d3a3")
static var _merk: Dictionary = {}
var daten: Dictionary = {}
var _hoehe := 0.0
var _eingabe: LineEdit

func _ready() -> void:
	if daten.is_empty():
		daten = _merk
	if daten.is_empty():
		var d = Spielzustand.get("gruppe")
		daten = d if d is Dictionary else {}
	if daten.is_empty():
		daten = {"konto": true}
	_merk = daten
	_bauen.call_deferred()

func _bauen() -> void:
	for k in get_children():
		k.queue_free()
	var ys := _layout(false, 0.0)
	_hoehe = ys
	var pos := FZier.hud_mitte(self, Vector2(W, _hoehe))
	FZier.lf_leeren(self, pos, Vector2(W, _hoehe))
	FZier.abdunkeln(self, Color(5.0 / 255, 4.0 / 255, 9.0 / 255, 0.75), func(): _zu())
	# Tafel
	var tex := FZier.rund_tex(int(W), int(_hoehe), 15.0, GOLD, func(_u: float, v: float) -> Color:
		return Color("261d12").lerp(Color("100d07"), clampf(v, 0.0, 1.0)), 1.0, "gr_tafel_%d" % int(_hoehe))
	FZier.bild(self, tex, Vector2.ZERO)
	var innen := FZier.rund_tex(int(W) - 14, int(_hoehe) - 14, 9.0, Color("5d4517"), func(_u: float, _v: float) -> Color: return Color(0, 0, 0, 0), 1.0, "gr_innen_%d" % int(_hoehe))
	FZier.bild(self, innen, Vector2(7, 7))
	_layout(true, 0.0)
	mouse_filter = Control.MOUSE_FILTER_STOP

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

# ── Layout: gemessen am Live-Spiel (Koordinaten in Bildpunkten, Tafel 682 breit); zeichnen = false misst nur ──
func _layout(zeichnen: bool, _x: float) -> float:
	var y := 14.0
	var konto: bool = daten.get("konto", true)
	var code := String(daten.get("code", ""))
	var fuehrer: bool = daten.get("fuehrer", false)
	var mitglieder: Array = daten.get("mitglieder", [])
	var auf = daten.get("auf", null)
	var in_gruppe := code != ""
	var titel_s: String = Tx.t("Gemeinsam nach {1}", [auf.get("ort", "")]) if auf is Dictionary else Tx.t("Zusammen spielen")
	if zeichnen:
		var f2 := FZier.mit_abstand(FZier.cinzel(), 20, 0.05)
		var l := FZier.text_f(self, titel_s.to_upper(), Vector2(IX, y - 0.5), f2, 19.8, C_H2)
		l.add_theme_color_override("font_shadow_color", Color.BLACK)
		l.add_theme_constant_override("shadow_offset_y", 2)
		_zierlinie(Vector2(IX, y + 35.0 + 1.0), W - 2.0 * IX)
		var zu := FZier.rund_zu(self, Vector2(635, 14), 33.0, Color("b08a3c"), Color("1a140d"), Color("f0d48a"))
		zu.pressed.connect(_zu)
	y += 35.0 + 15.0
	if not konto:
		y = _absatz(zeichnen, y, Tx.t("Zusammen spielen geht nur mit Konto, damit jeder seinen Fortschritt behält."), C_TEXT, 14.0 * Z, false)
		return y + 16.0
	if auf is Dictionary and fuehrer:
		var n := maxi(1, mitglieder.size())
		y = _grossknopf(zeichnen, y, Tx.t("Gemeinsam aufbrechen") + "  (" + Tx.t("{1} von 3 dabei", [n]) + ")", func(): _tun("aufbrechen"), true) + 6.0
		y = _absatz(zeichnen, y, Tx.t("Wer noch nicht da ist, kommt nach, sobald er die Einladung annimmt."), C_LEISE, 11.5 * Z, false)
		y += 6.0
	# Einladungen an mich
	var ein: Array = daten.get("einladungen", [])
	if ein.size() > 0:
		y = _h3(zeichnen, y, Tx.t("Einladungen"))
		for e in ein:
			y = _zeile(zeichnen, y, String(e.get("von", "")), Tx.t("lädt dich ein"), "", [[Tx.t("Mitspielen"), func(): _tun("einladung", [e.get("id", ""), true])], ["x", func(): _tun("einladung", [e.get("id", ""), false])]], 46.0, C_LEISE) + 5.0
		y += 11.0
	if in_gruppe:
		y = _h3(zeichnen, y, Tx.t("Deine Gruppe"))
		y = _code(zeichnen, y, code)
		for m in mitglieder:
			var held := String(m.get("held", ""))
			y = _zeile(zeichnen, y, String(m.get("name", "")), held, "krone" if m.get("fuehrer", false) else "", [], 40.0, C_LEISE, true) + 6.0
		if mitglieder.is_empty():
			y = _absatz(zeichnen, y, Tx.t("verbinde …"), C_LEISE, 11.5 * Z, false) + 4.0
		y += 4.0
		y = _absatz(zeichnen, y, Tx.t("Lade bis zu zwei Freunde ein. Sobald du einen Kampf betrittst, kommen alle, die da sind, mit hinein.") if fuehrer else Tx.t("Sobald der Anführer einen Kampf betritt, wirst du geholt – egal, wo du gerade bist."), C_LEISE, 11.5 * Z, true)
		y += 16.0 - 1.0
		var fehler := String(daten.get("fehler", ""))
		if fehler != "":
			y = _absatz(zeichnen, y, fehler, Color("ffb0a0"), 11.5 * Z, true) + 6.0
	else:
		var fehler2 := String(daten.get("fehler", ""))
		y = _absatz(zeichnen, y, Tx.t("Spielt die Kampagnen zu zweit oder zu dritt. Einer führt und erlebt die Geschichte, die anderen kämpfen mit. Erfahrung, Seelensplitter und Siege bekommt jeder für sich."), C_TEXT, 14.0 * Z * 0.909, true) + 6.0
		if fehler2 != "":
			y = _absatz(zeichnen, y, fehler2, Color("ffb0a0"), 11.5 * Z, true) + 6.0
		y = _grossknopf(zeichnen, y, Tx.t("Gruppe gründen und Freunde einladen"), func(): _tun("gruenden"), false) + 8.0
	# Freunde
	var freunde: Array = daten.get("freunde", [])
	y = _h3(zeichnen, y, Tx.t("Freunde"))
	if freunde.is_empty():
		y = _absatz(zeichnen, y, Tx.t("Noch keine Freunde. Füge unten jemanden über seinen Spielernamen hinzu."), C_LEISE, 11.5 * Z, false) + 4.0
	var im_kreis := {}
	for m in mitglieder:
		im_kreis[String(m.get("name", "")).to_lower()] = true
	var schon: Array = daten.get("eingeladen", [])
	for fr in freunde:
		var h := String(fr.get("handle", ""))
		var knoepfe: Array = []
		var rechts := ""
		if in_gruppe and fuehrer:
			if im_kreis.has(h.to_lower()):
				rechts = Tx.t("in der Gruppe")
			else:
				knoepfe = [[Tx.t("erneut einladen") if schon.has(h) else Tx.t("Einladen"), func(): _tun("einladen", h)]]
		y = _zeile(zeichnen, y, h, rechts, "", knoepfe, 38.0 if knoepfe.is_empty() else 46.0, C_BLAU) + 5.0
	y += 11.0
	var anfragen: Array = daten.get("anfragen", [])
	if anfragen.size() > 0:
		y = _h3(zeichnen, y, Tx.t("Freundschaftsanfragen"))
		for a in anfragen:
			var h2 := String(a.get("handle", ""))
			y = _zeile(zeichnen, y, h2, "", "", [[Tx.t("Annehmen"), func(): _tun("freund", [h2, true])], ["x", func(): _tun("freund", [h2, false])]], 46.0, C_LEISE) + 5.0
		y += 7.0
	var angefragt: Array = daten.get("angefragt", [])
	if angefragt.size() > 0:
		y = _absatz(zeichnen, y, Tx.t("Angefragt: {1}", [", ".join(angefragt)]), C_LEISE, 11.5 * Z, true) + 6.0
	# Namensfeld + Hinzufügen
	y += 0.0
	y = _namensfeld(zeichnen, y) + 6.0
	if in_gruppe:
		y = _grossknopf(zeichnen, y, Tx.t("Gruppe auflösen") if fuehrer else Tx.t("Gruppe verlassen"), func(): _tun("verlassen"), false) + 5.0
	var meldung := String(daten.get("meldung", ""))
	if meldung != "":
		y = _absatz(zeichnen, y, meldung, C_BLAU, 11.5 * Z, true) + 4.0
	y = _absatz(zeichnen, y, Tx.t("Deine Freunde sind dieselben wie im Würfelspiel. Du nimmst deinen Helden aus „Mein Team“ mit."), C_LEISE, 11.5 * Z, true)
	return y + 15.0

# ── Bausteine ──
func _zierlinie(p: Vector2, br: float) -> void:
	var c := Control.new()
	c.position = p
	c.size = Vector2(br, 8)
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.draw.connect(func():
		for i in int(br):
			var a := 1.0
			var u := float(i) / br
			if u < 0.15:
				a = u / 0.15
			elif u > 0.85:
				a = (1.0 - u) / 0.15
			c.draw_line(Vector2(i, 1), Vector2(i + 1, 1), Color(GOLD.r, GOLD.g, GOLD.b, a), 1.0)
		var m := Vector2(br * 0.5, 1.0)
		c.draw_colored_polygon(PackedVector2Array([m + Vector2(0, -4), m + Vector2(4, 0), m + Vector2(0, 4), m + Vector2(-4, 0)]), Color("1c150d"))
		c.draw_polyline(PackedVector2Array([m + Vector2(0, -4), m + Vector2(4, 0), m + Vector2(0, 4), m + Vector2(-4, 0), m + Vector2(0, -4)]), Color("e0b860"), 1.0, true))
	add_child(c)

func _h3(zeichnen: bool, y: float, t: String) -> float:
	if zeichnen:
		var f := FZier.mit_abstand(FZier.cinzel(), 14, 0.14)
		FZier.text_f(self, t.to_upper(), Vector2(IX, y - 1.0), f, 14.3, C_H3)
	return y + 28.0

func _absatz(zeichnen: bool, y: float, t: String, farbe: Color, px: float, mitte: bool) -> float:
	var f := FZier.inter()
	var br := W - 2.0 * IX
	var lh := px * 1.45
	var n := FZier.zeilen_f(t, f, px, br)
	if zeichnen:
		FZier.text_f(self, t, Vector2(IX, y), f, px, farbe, br, HORIZONTAL_ALIGNMENT_CENTER if mitte else HORIZONTAL_ALIGNMENT_LEFT, lh)
	return y + n * lh

func _code(zeichnen: bool, y: float, code: String) -> float:
	if zeichnen:
		var f := FZier.mit_abstand(FZier.cinzel(), 48, 0.25)
		var l := FZier.text_f(self, code, Vector2(IX, y - 2.0), f, 48.4, C_BLAU, W - 2.0 * IX, HORIZONTAL_ALIGNMENT_LEFT)
		l.add_theme_color_override("font_shadow_color", Color(127.0 / 255, 212.0 / 255, 1.0, 0.35))
		l.add_theme_constant_override("shadow_outline_size", 8)
	return y + 65.0 + 11.0

func _zeile(zeichnen: bool, y: float, name: String, klein: String, symbol: String, knoepfe: Array, h: float, klein_farbe: Color, fett_name := false) -> float:
	if not zeichnen:
		return y + h
	var br := W - 2.0 * IX - 1.0
	var tex := FZier.rund_tex(int(br), int(h), 4.4, Color("5d4517"), func(_u: float, _v: float) -> Color: return Color(0, 0, 0, 0.35), 1.0, "gr_li_%d_%d" % [int(br), int(h)])
	FZier.bild(self, tex, Vector2(IX, y))
	var f := FZier.inter_fett()
	var x := IX + 12.0
	if symbol == "krone":
		_krone(Vector2(x + 1.0, y + h * 0.5 - 7.0))
		x += 17.0
	var nl := FZier.text_f(self, name, Vector2(x, y + (h - f.get_height(15) * 1.0) * 0.5 - 1.0), f, 15.4, C_TEXT)
	var nb := f.get_string_size(name, HORIZONTAL_ALIGNMENT_LEFT, -1, 15).x * 15.4 / 15.0
	var rx := IX + br - 12.0
	# Knöpfe von rechts
	for i in range(knoepfe.size() - 1, -1, -1):
		var k: Array = knoepfe[i]
		var t := String(k[0])
		var w := 35.0 if t == "x" else FZier.cinzel().get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, 13).x + 24.0
		rx -= w
		_knopf(Rect2(rx, y + (h - 31.0) * 0.5, w, 31.0), t, k[1], 13.2)
		rx -= 8.0
	if klein != "":
		klein = Tx.t(klein)
		var fk := FZier.inter()
		var kb := fk.get_string_size(klein, HORIZONTAL_ALIGNMENT_LEFT, -1, 13).x * 13.6 / 13.0
		if knoepfe.is_empty() and klein_farbe == C_BLAU:
			FZier.text_f(self, klein, Vector2(IX + br - 12.0 - kb, y + (h - 15.0) * 0.5 + 0.5), fk, 13.6, klein_farbe)
		elif knoepfe.is_empty():
			FZier.text_f(self, klein, Vector2(x + nb + 5.0, y + (h - 15.0) * 0.5 + 2.0), fk, 13.6, klein_farbe)
		else:
			FZier.text_f(self, klein, Vector2(rx + 8.0 - 9.0 - kb, y + (h - 15.0) * 0.5 + 0.5), fk, 13.6, klein_farbe)
	return y + h

func _krone(p: Vector2) -> void:
	var c := Control.new()
	c.position = p
	c.size = Vector2(14, 14)
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.draw.connect(func():
		var f := Color("efe2c4")
		c.draw_colored_polygon(PackedVector2Array([Vector2(1, 11), Vector2(0, 3), Vector2(4, 7), Vector2(7, 1), Vector2(10, 7), Vector2(14, 3), Vector2(13, 11)]), f)
		c.draw_rect(Rect2(1, 12, 12, 2), f))
	add_child(c)

func _knopf(r: Rect2, t: String, tat: Callable, px: float) -> void:
	var host := Control.new()
	host.position = r.position
	host.size = r.size
	add_child(host)
	var n_t := FZier.rund_tex(int(r.size.x), int(r.size.y), 3.3, Color("b08a3c"), FZier.gradient([Color("2c2216"), Color("1a140d")]), 1.0, "gr_k_%d_%d" % [int(r.size.x), int(r.size.y)])
	var h_t := FZier.rund_tex(int(r.size.x), int(r.size.y), 3.3, Color("f0d48a"), FZier.gradient([Color("2c2216"), Color("1a140d")]), 1.0, "gr_kh_%d_%d" % [int(r.size.x), int(r.size.y)])
	var bild := FZier.bild(host, n_t, Vector2.ZERO)
	if t == "x":
		var kz := Control.new()
		kz.size = r.size
		kz.mouse_filter = Control.MOUSE_FILTER_IGNORE
		kz.draw.connect(func(): FZier.kreuz(kz, r.size * 0.5, 3.8, C_KNOPF, 1.3))
		host.add_child(kz)
	else:
		var f := FZier.cinzel()
		var l := FZier.text_f(host, t, Vector2(0, (r.size.y - f.get_height(13) * px / 13.0) * 0.5), f, px, C_KNOPF, r.size.x, HORIZONTAL_ALIGNMENT_CENTER)
		l.size.x = r.size.x
	host.mouse_entered.connect(func(): bild.texture = h_t)
	host.mouse_exited.connect(func(): bild.texture = n_t)
	FZier.klickbar(host, tat)

func _grossknopf(zeichnen: bool, y: float, t: String, tat: Callable, haupt: bool) -> float:
	var h := 50.0
	if zeichnen:
		var br := W - 2.0 * IX - 1.0
		var host := Control.new()
		host.position = Vector2(IX, y)
		host.size = Vector2(br, h)
		add_child(host)
		var rand := Color("c99a3c") if haupt else Color("5d4517")
		var n_t := FZier.rund_tex(int(br), int(h), 3.3, rand, FZier.gradient([Color("2c2216"), Color("1a140d")]), 1.0, "gr_g_%d_%s" % [int(br), haupt])
		var h_t := FZier.rund_tex(int(br), int(h), 3.3, Color("f0d48a"), FZier.gradient([Color("2c2216"), Color("1a140d")]), 1.0, "gr_gh_%d" % int(br))
		var bild := FZier.bild(host, n_t, Vector2.ZERO)
		var f := FZier.mit_abstand(FZier.cinzel(), 17, 0.04)
		var l := FZier.text_f(host, t, Vector2(0, (h - f.get_height(17) * 16.5 / 17.0) * 0.5), f, 16.5, C_KNOPF, br, HORIZONTAL_ALIGNMENT_CENTER)
		l.size.x = br
		host.mouse_entered.connect(func(): bild.texture = h_t)
		host.mouse_exited.connect(func(): bild.texture = n_t)
		FZier.klickbar(host, tat)
	return y + h

func _namensfeld(zeichnen: bool, y: float) -> float:
	var h := 48.0
	if zeichnen:
		var bt := Tx.t("Hinzufügen")
		var bw := maxf(71.0, FZier.cinzel().get_string_size(bt, HORIZONTAL_ALIGNMENT_LEFT, -1, 15).x * 15.4 / 15.0 + 36.0)
		var br := 649.0 - bw - 9.0
		var tex := FZier.rund_tex(int(br), 45, 3.3, Color("b08a3c"), func(_u: float, _v: float) -> Color: return Color(0, 0, 0, 0.45), 1.0, "gr_feld_%d" % int(br))
		FZier.bild(self, tex, Vector2(IX, y + 3.0))
		_eingabe = LineEdit.new()
		_eingabe.position = Vector2(IX + 1.0, y + 4.0)
		_eingabe.size = Vector2(br - 2.0, 43.0)
		_eingabe.max_length = 24
		_eingabe.placeholder_text = Tx.t("Spielername")
		_eingabe.add_theme_font_override("font", FZier.fein("res://hud/schrift/inter-latin-400-normal.woff2"))
		_eingabe.add_theme_font_size_override("font_size", 18)
		_eingabe.add_theme_color_override("font_color", Color("fff3d2"))
		_eingabe.add_theme_color_override("font_placeholder_color", Color(0.62, 0.58, 0.5, 1.0))
		_eingabe.add_theme_color_override("caret_color", Color("fff3d2"))
		var leer := StyleBoxEmpty.new()
		leer.content_margin_left = 13.0
		for k in ["normal", "focus", "read_only"]:
			_eingabe.add_theme_stylebox_override(k, leer)
		_eingabe.text_submitted.connect(func(_t): _anfrage())
		add_child(_eingabe)
		_knopf(Rect2(IX + 649.0 - bw, y, bw, 48.0), bt, _anfrage, 15.4)
	return y + h

func _anfrage() -> void:
	var h := _eingabe.text.strip_edges() if _eingabe else ""
	if h != "":
		_tun("anfragen", h)
		_eingabe.text = ""

func _input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and (e as InputEventKey).keycode == KEY_ESCAPE and is_visible_in_tree():
		get_viewport().set_input_as_handled()
		_zu()

static func testdaten(art: String) -> Dictionary:
	var basis := {"konto": true, "code": "QXTRMA", "fuehrer": true,
		"einladungen": [{"id": "e1", "von": "Mira", "code": "ABCDEF"}],
		"mitglieder": [{"name": "Torvald", "held": "Schildwächter", "fuehrer": true}, {"name": "Bram", "held": "Waldläufer", "fuehrer": false}],
		"freunde": [{"handle": "Bram"}, {"handle": "Lene"}], "anfragen": [{"handle": "Odo"}], "eingeladen": []}
	if art == "leer":
		return {"konto": true, "freunde": [], "mitglieder": []}
	return basis
