class_name FensterBosswahl
extends Control
## Wahl am Boss-Eingang (bosswahl.ts, #125): zwei Karten „Öffentlich“ / „Eigene Instanz“, bei gefährlichem Tod erst eine Rückfrage („Ich weiß, was ich tue“ / „Umkehren“, „Bei diesem Boss nicht mehr fragen“).
## Öffnen: hud.fenster_oeffnen("bosswahl", "bosswahl", {"instanz": I, "ziel": Vector2 (Godot-Felder)}) – I = Eintrag aus Netz.instanzen()/boss_eingang(ziel) (id, name, eintritt, tod_oeffentlich, tod_instanz).
## Nach der Wahl (und der Rückfrage bei „gefährlich“): Netz.boss_betreten(id, wahl, ziel) (wählt beim Server, springt hinein); alternativ daten.weiter = Callable(wahl) statt dessen. Maße in Bildschirmpunkten (Messung am Original, 852×393), Bilder gebacken (BwKarte, BwKarteZuletzt, BwJa, BwNein). Besitzer: HUD.
signal schliessen
static func titel() -> String: return "Boss"
static func frei() -> bool: return true

const P := 3.0
const RAND := 14.0
const B := 397.6
const INNEN := 361.5
const X0 := 18.0
const KARTE_B := 177.2
const SYMBILD := {"🛡": "res://hud/bilder/am_sym_1f6e1.png", "☠": "res://hud/bilder/am_sym_2620.png"}
const TODTEXT := {
	"sicher": {"sym": "🛡", "titel": "Sicher", "kurz": "Wer hier fällt, verliert nichts.", "zusatz": ""},
	"gefaehrlich": {"sym": "☠", "titel": "Gefährlich", "kurz": "Wer hier fällt, verliert alles außer dem, was sich nicht tauschen lässt.", "zusatz": "Was du nicht verlieren willst, bring vorher zur Bank."},
}
var daten: Dictionary = {}
var _wurzel: Control
var _merk := false

func _ready() -> void:
	if daten.has("instanz"):
		var d: Dictionary = (daten["instanz"] as Dictionary).duplicate()
		d["ziel"] = daten.get("ziel", Vector2.ZERO)
		if daten.has("weiter"):
			d["weiter"] = daten["weiter"]
		daten = d
	theme = Riftmere.theme()
	var hud := GhHilfe.hud_von(self)
	position = Vector2.ZERO
	size = hud.size
	RTafel.abdunkeln(self, RTafel.DUNKEL, func(): schliessen.emit())
	if daten.has("frage"):   # nur für Bildschirmfotos: gleich die Rückfrage zeigen
		_frage(String(daten["frage"]))
	else:
		_karten()

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE:
		get_viewport().set_input_as_handled()
		schliessen.emit()

# ── Merken: letzte Wahl und „nicht mehr fragen“ liegen im Netz (je Instanz, Gerät/Server) ──
func _id() -> String:
	return String(daten.get("id", ""))

func _zuletzt() -> String:
	return Netz.boss_wahl_zuletzt(_id())

func _ohne_frage() -> bool:
	return Netz.boss_ohne_frage(_id())

func _tod(wahl: String) -> String:
	return String(daten.get("tod_oeffentlich" if wahl == "oeffentlich" else "tod_instanz", "normal"))

func _hoehe(text: String, variante: String, breite_pt: float) -> float:
	var f: Font = theme.get_font("font", variante)
	var fs: int = theme.get_font_size("font_size", variante)
	return f.get_multiline_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, breite_pt * P, fs).y / P

## Zeile aus Symbol (Bild, falls die Schrift es nicht kann) und Text, mittig in x..x+breite
func _symtext(inh: Control, variante: String, sym: String, text: String, x: float, y: float, breite: float, d: float) -> void:
	var hb := HBoxContainer.new()
	hb.alignment = BoxContainer.ALIGNMENT_CENTER
	hb.add_theme_constant_override("separation", int(3.0 * P))
	hb.position = Vector2(x, y) * P
	hb.size = Vector2(breite, d + 2.0) * P
	hb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	if SYMBILD.has(sym):
		var tr := TextureRect.new()
		tr.texture = load(String(SYMBILD[sym]))
		tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		tr.custom_minimum_size = Vector2(d, d) * P
		tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
		hb.add_child(tr)
	var l := Label.new()
	l.theme_type_variation = variante
	l.text = text
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	hb.add_child(l)
	inh.add_child(hb)

func _neu(h: float) -> Control:
	if _wurzel and is_instance_valid(_wurzel):
		_wurzel.queue_free()
	var inh := RTafel.tafel(self, "SetRahmen", Vector2(B, h), RAND)
	_wurzel = inh.get_parent()
	return inh

func _kopf(inh: Control) -> void:
	var t := RTafel.label("BwTitel", String(daten.get("name", "")), Vector2(X0, 16.6), INNEN, HORIZONTAL_ALIGNMENT_CENTER)
	inh.add_child(t)
	RTafel.zierlinie(inh, 72.3, 44.3, 253.1)
	var z := RTafel.knopf("SetZu", Rect2(B - 31.0, 9.6 - 3.0, 21.3, 21.3), 3.0)
	z.text = "✕"
	z.pressed.connect(func(): schliessen.emit())
	inh.add_child(z)

func _band(inh: Control, art: String, y: float, gross: bool) -> float:
	var T: Dictionary = TODTEXT[art]
	var sicher := art == "sicher"
	var innen := INNEN - 24.0
	var kurz := Tx.t(String(T["kurz"])) if not gross else Tx.t("Wirklich eintreten? Wer hier fällt, verliert alles außer dem Nicht-Handelbaren.")
	var vt := "BwBandSichT" if sicher else "BwBandGefT"
	var kh := _hoehe(kurz, vt, innen)
	var zus := Tx.t(String(T["zusatz"])) if String(T["zusatz"]) != "" else ""
	var zh: float = _hoehe(zus, "BwBandGefT", innen) * 0.92 if zus != "" else 0.0
	var pad := 12.0 if gross else 7.0
	var kopf_h := 19.0 if gross else 16.0
	var h := 2.0 + pad * 2.0 + kopf_h + 2.0 + kh + (2.0 + zh if zh > 0.0 else 0.0)
	inh.add_child(RTafel.panel("BwSicher" if sicher else "BwGefaehrlich", Rect2(X0, y, INNEN, h), 0.0))
	_symtext(inh, "BwBandSicher" if sicher else ("BwBandGefGross" if gross else "BwBandGef"), String(T["sym"]), Tx.t(String(T["titel"])), X0, y + 1.0 + pad, INNEN, kopf_h - 2.0)
	var sl := RTafel.label(vt, kurz, Vector2(X0 + 12.0, y + 1.0 + pad + kopf_h + 2.0), innen, HORIZONTAL_ALIGNMENT_CENTER)
	sl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	sl.size.y = kh * P
	inh.add_child(sl)
	if zh > 0.0:
		var zl := RTafel.label("BwBandGefT", zus, Vector2(X0 + 12.0, y + 1.0 + pad + kopf_h + 2.0 + kh + 2.0), innen, HORIZONTAL_ALIGNMENT_CENTER)
		zl.modulate = Color(1, 1, 1, 0.85)
		zl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		inh.add_child(zl)
	return h

func _karten() -> void:
	var eintritt := String(daten.get("eintritt", ""))
	var t_oe := _tod("oeffentlich")
	var t_in := _tod("instanz")
	var gleich := t_oe == t_in
	var G: Dictionary = Netz.gegenstand(eintritt) if eintritt != "" else {}
	var hat := Netz.anzahl_im_rucksack(eintritt) if eintritt != "" else 0
	var zuletzt := _zuletzt()
	var texte := [Tx.t("In der offenen Welt – wer da ist, kämpft mit. Jeder mit genug Schaden bekommt eigene Beute."), Tx.t("Du kämpfst allein, niemand stört.")]
	var band_h := 0.0
	var y := 55.3
	var sicht_band := gleich and t_oe != "normal"
	if sicht_band:
		band_h = (_band_hoehe(t_oe)) + 2.0 + 10.0
	var klein_tod := not gleich
	var karte_h := 105.1 + (4.0 + 13.4 if klein_tod else 0.0)
	var h := 55.3 + band_h + karte_h + 15.1
	var inh := _neu(h)
	_kopf(inh)
	if sicht_band:
		_band(inh, t_oe, y, false)
		y += band_h
	var namen := [Tx.t("Öffentlich"), Tx.t("Eigene Instanz")]
	var syms := ["👥", "🛡️"]
	var arten := ["oeffentlich", "instanz"]
	var tods := [t_oe, t_in]
	for i in 2:
		var x := X0 + i * (KARTE_B + 7.1)
		var gew: bool = zuletzt == arten[i]
		inh.add_child(RTafel.panel("BwKarteZuletzt" if gew else "BwKarte", Rect2(x, y, KARTE_B, karte_h), 0.0))
		if i == 1:
			_symtext(inh, "BwSym", "🛡", "", x, y + 6.0, KARTE_B, 20.0)
		else:
			inh.add_child(RTafel.label("BwSym", syms[i], Vector2(x, y + 5.0), KARTE_B, HORIZONTAL_ALIGNMENT_CENTER))
		inh.add_child(RTafel.label("BwName", namen[i], Vector2(x, y + 29.0), KARTE_B, HORIZONTAL_ALIGNMENT_CENTER))
		var sl := RichTextLabel.new()
		sl.bbcode_enabled = true
		sl.scroll_active = false
		sl.add_theme_font_override("normal_font", theme.get_font("font", "BwText"))
		sl.add_theme_font_size_override("normal_font_size", theme.get_font_size("font_size", "BwText"))
		sl.add_theme_color_override("default_color", Color("cdb98a"))
		sl.text = "[center]%s[/center]" % texte[i]
		sl.position = Vector2(x + 8.6, y + 49.4) * P
		sl.size = Vector2(KARTE_B - 17.2, 36.0) * P
		sl.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inh.add_child(sl)
		var em := RichTextLabel.new()
		em.bbcode_enabled = true
		em.scroll_active = false
		em.fit_content = false
		em.add_theme_font_override("normal_font", theme.get_font("font", "BwEintritt"))
		em.add_theme_font_size_override("normal_font_size", theme.get_font_size("font_size", "BwEintritt"))
		var fehlt := i == 1 and not G.is_empty() and hat < 1
		em.add_theme_color_override("default_color", Color("ff8a6a") if fehlt else Color("ffd36a"))
		if i == 1 and not G.is_empty():
			em.text = "[center]%s [color=#b9a57c](%s)[/color][/center]" % [Tx.t("Eintritt: 1 %s") % String(G.get("name", eintritt)), Tx.t("du hast %d") % hat]
		else:
			em.text = "[center]%s[/center]" % Tx.t("Kein Eintritt")
		em.position = Vector2(x, y + 87.0) * P
		em.size = Vector2(KARTE_B, 14.0) * P
		em.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inh.add_child(em)
		if klein_tod and tods[i] != "normal":
			var sich: bool = tods[i] == "sicher"
			_symtext(inh, "BwTodKlSicher" if sich else "BwTodKlGef", String(TODTEXT[tods[i]]["sym"]), Tx.t(String(TODTEXT[tods[i]]["titel"])), x, y + 102.0, KARTE_B, 11.0)
		var k := Button.new()
		k.flat = true
		k.focus_mode = Control.FOCUS_NONE
		k.position = Vector2(x, y) * P
		k.size = Vector2(KARTE_B, karte_h) * P
		var w: String = arten[i]
		k.pressed.connect(func(): _gewaehlt(w))
		inh.add_child(k)

func _band_hoehe(art: String) -> float:
	var T: Dictionary = TODTEXT[art]
	var kh := _hoehe(Tx.t(String(T["kurz"])), "BwBandSichT" if art == "sicher" else "BwBandGefT", INNEN - 24.0)
	var zh := _hoehe(Tx.t(String(T["zusatz"])), "BwBandGefT", INNEN - 24.0) * 0.92 if String(T["zusatz"]) != "" else 0.0
	return 2.0 + 14.0 + 16.0 + 2.0 + kh + (2.0 + zh if zh > 0.0 else 0.0)

func _gewaehlt(w: String) -> void:
	if _tod(w) == "gefaehrlich" and not _ohne_frage():
		_frage(w)
		return
	_los(w)

func _los(w: String) -> void:
	var weiter = daten.get("weiter")
	var id := _id()
	var ziel: Vector2 = daten.get("ziel", Vector2.ZERO)
	schliessen.emit()
	if weiter is Callable and (weiter as Callable).is_valid():
		(weiter as Callable).call(w)
	else:
		Netz.boss_betreten(id, w, ziel)

func _frage(w: String) -> void:
	var gross_h := 12.0 * 2.0 + 19.0 + 2.0 + _hoehe(Tx.t("Wirklich eintreten? Wer hier fällt, verliert alles außer dem Nicht-Handelbaren."), "BwBandGefT", INNEN - 28.0) + 2.0 + 14.0 + 2.0
	var inh := _neu(55.3 + gross_h + 8.5 + 30.2 + 6.4 + 11.4 + 20.0)
	_kopf(inh)
	_band(inh, "gefaehrlich", 55.3, true)
	var y := 55.3 + gross_h + 8.5
	var ja := RTafel.knopf("BwJa", Rect2(X0, y, KARTE_B, 30.2), 0.0)
	var jt := RTafel.label("BwJaText", Tx.t("Ich weiß, was ich tue"), Vector2(0, 0), KARTE_B, HORIZONTAL_ALIGNMENT_CENTER)
	jt.size.y = 30.2 * P
	jt.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	ja.add_child(jt)
	ja.pressed.connect(func():
		if _merk:
			Netz.boss_ohne_frage_merken(_id())
		_los(w))
	inh.add_child(ja)
	var nein := RTafel.knopf("BwNein", Rect2(X0 + KARTE_B + 7.1, y, KARTE_B, 30.2), 0.0)
	var nt := RTafel.label("BwNeinText", Tx.t("Umkehren"), Vector2(0, 0), KARTE_B, HORIZONTAL_ALIGNMENT_CENTER)
	nt.size.y = 30.2 * P
	nt.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	nein.add_child(nt)
	nein.pressed.connect(func(): _karten())
	inh.add_child(nein)
	var mk := Button.new()
	mk.flat = true
	mk.focus_mode = Control.FOCUS_NONE
	mk.text = "☐  " + Tx.t("Bei diesem Boss nicht mehr fragen")
	mk.add_theme_font_override("font", theme.get_font("font", "BwMerk"))
	mk.add_theme_font_size_override("font_size", theme.get_font_size("font_size", "BwMerk"))
	for fc in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		mk.add_theme_color_override(fc, Color("cdb98a"))
	mk.position = Vector2(X0 + 40.0, y + 30.2 + 1.0) * P
	mk.pressed.connect(func():
		_merk = not _merk
		mk.text = ("☑  " if _merk else "☐  ") + Tx.t("Bei diesem Boss nicht mehr fragen"))
	inh.add_child(mk)

static func testdaten(variante: String) -> Dictionary:
	var d := {"id": "test_boss", "name": "Der Wächter von Rabenmoor", "eintritt": "ritterschwert", "tod_oeffentlich": "sicher", "tod_instanz": "gefaehrlich", "weiter": Callable()}
	d = {"instanz": d, "ziel": Vector2.ZERO}
	if variante == "gleich":
		d["instanz"]["tod_instanz"] = "sicher"
	elif variante == "frage":
		d["instanz"]["frage"] = "instanz"
	elif variante == "normal":
		d["instanz"]["tod_oeffentlich"] = "normal"
		d["instanz"]["tod_instanz"] = "normal"
		d["instanz"]["eintritt"] = ""
	return d
