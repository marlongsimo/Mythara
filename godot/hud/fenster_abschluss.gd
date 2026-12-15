class_name FensterAbschluss
extends Control
## Quest-Abschlussfenster (abschluss.ts, #77): „Quest abgeschlossen!“ mit Questname und Glückwunsch, die Belohnungen als Felder, Questpunkte, optionale Wahl, „Okay“ holt den Lohn ab.
## Maße in CSS-Punkten (Original .ez-abschluss), gebackene Bilder im Theme (AbKasten, AbLohn, AbPunkte, AbWopt, AbWoptAn, AbOkay). Texte/Lohn: hud/daten/quest_texte.json (QuestText.texte).
## Öffnen: hud.fenster_oeffnen("abschluss", "abschluss", {"id": quest_id}). Okay → Netz.quest_abholen(id, wahl). Auswahl (Wahl): Antippen wählt (Großansicht mit Werten fehlt noch).
## Besitzer: HUD.
signal schliessen
static func titel() -> String: return "Quest abgeschlossen"
static func frei() -> bool: return true

const P := 3.0
const BREITE := 600.0
const PAD_X := 12.0
const PAD_Y := 10.0
const LUECKE := 7.0
const BERUFE := {"bergbau": "Bergbau", "fischen": "Fischen", "holzfaellerei": "Holzfällerei", "holzkunst": "Holzkunst", "kochen": "Kochen", "kraeuterkunde": "Kräuterkunde", "schmieden": "Schmieden", "schneiderei": "Schneiderei", "splitterbinden": "Splitterbinden"}
const SKILLS := {"geschick": "Geschick", "staerke": "Stärke", "fernkampf": "Fernkampf", "magie": "Magie", "lp": "Lebenspunkte", "defense": "Defense"}

var daten: Dictionary = {}
var _id := ""
var _wahl := ""
var _okay: Button
var _okay_text: Label
var _opts: Dictionary = {}   # id -> [Panel aus, Panel an]
var _w: Control

func _ready() -> void:
	theme = Riftmere.theme()
	var hud := GhHilfe.hud_von(self)
	position = Vector2.ZERO
	size = hud.size
	mouse_filter = Control.MOUSE_FILTER_STOP
	var dunkel := ColorRect.new()
	dunkel.color = Color(0, 0, 0, 0.45)
	dunkel.size = size
	dunkel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(dunkel)
	_id = String(daten.get("id", ""))
	_bauen()

func _zeilen(text: String, variante: String, breite_pt: float) -> int:
	var f: Font = theme.get_font("font", variante)
	var fs: int = theme.get_font_size("font_size", variante)
	return maxi(1, int(round(f.get_multiline_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, breite_pt * P, fs).y / (fs * 1.2 if f.get_height(fs) <= 0 else f.get_height(fs)))))

func _hoehe(text: String, variante: String, breite_pt: float) -> float:
	var f: Font = theme.get_font("font", variante)
	var fs: int = theme.get_font_size("font_size", variante)
	return f.get_multiline_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, breite_pt * P, fs).y / P

func _text(parent: Control, variante: String, text: String, x: float, y: float, breite_pt: float, ausr := HORIZONTAL_ALIGNMENT_LEFT) -> float:
	var l := RTafel.label(variante, text, Vector2(x, y), breite_pt, ausr)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var h := _hoehe(text, variante, breite_pt)
	l.size.y = h * P
	parent.add_child(l)
	return h

func _lohnzeilen(qt: Dictionary) -> Array:
	var aus: Array = []
	for z in qt.get("lohn", []):
		match String(z.get("art", "")):
			"xp":
				aus.append({"icon": "res://hud/bilder/sk_%s.webp" % String(z.k), "b": "+%s XP" % _zahl(int(z.n)), "s": Tx.t(SKILLS.get(String(z.k), String(z.k)))})
			"beruf":
				aus.append({"icon": "res://hud/bilder/sk_b_%s.webp" % String(z.k), "b": "+%s XP" % _zahl(int(z.n)), "s": Tx.t(BERUFE.get(String(z.k), String(z.k)))})
			"splitter":
				aus.append({"ding": "splitter", "b": _zahl(int(z.n)), "s": Tx.t("Splitter")})
			"gegenstand":
				var g: Dictionary = Netz.gegenstand(String(z.g))
				aus.append({"ding": String(z.g), "b": ("%d × " % int(z.n) if int(z.n) > 1 else "") + String(g.get("name", z.g)), "s": String(g.get("art", ""))})
			"ladungen":
				var g2: Dictionary = Netz.gegenstand(String(z.g))
				aus.append({"ding": String(z.g), "b": "+%d %s" % [int(z.n), Tx.t("Ladungen")], "s": String(g2.get("name", z.g))})
	return aus

static func _zahl(n: int) -> String:
	var s := str(n)
	var aus := ""
	for i in s.length():
		if i > 0 and (s.length() - i) % 3 == 0:
			aus += "."
		aus += s[i]
	return aus

func _wahlen(qt: Dictionary) -> Array:
	for z in qt.get("lohn", []):
		if String(z.get("art", "")) == "wahl":
			return z.get("optionen", [])
	return []

func _icon(parent: Control, z: Dictionary, x: float, y: float, d: float) -> void:
	var t: Texture2D = null
	if z.has("icon") and ResourceLoader.exists(String(z["icon"])):
		t = load(String(z["icon"]))
	elif z.has("ding"):
		t = Bhl.ding_tex(String(z["ding"]))
	if t == null:
		return
	var r := TextureRect.new()
	r.texture = t
	r.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	r.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	r.position = Vector2(x, y) * P
	r.size = Vector2(d, d) * P
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(r)

func _bauen() -> void:
	var qt := QuestText.texte(_id)
	if qt.is_empty():
		schliessen.emit()
		return
	var innen := BREITE - 2.0 * PAD_X
	var lohn := _lohnzeilen(qt)
	var wahl := _wahlen(qt)
	var glueck := String(qt.get("glueckwunsch", ""))
	var danach := String(qt.get("danach", ""))
	var punkte := int(qt.get("punkte", 0))
	# ── Höhen ──
	var y := PAD_Y
	var kopf_h := 43.0 + 9.0
	var glueck_h := _hoehe("„" + glueck + "“", "AbGlueck", innen) if glueck != "" else 0.0
	var spalten := 2 if punkte > 0 else 3
	var lw := innen - (104.0 + 12.0 if punkte > 0 else 0.0)
	var colw := (lw - 6.0) / 2.0
	var zeilen := int(ceil(float(lohn.size()) / 2.0))
	var liste_h := zeilen * 36.0 + maxi(0, zeilen - 1) * 6.0
	var rumpf_h := maxf(liste_h, 79.0 if punkte > 0 else 0.0)
	var wahl_h := 0.0
	var wbreit := 0.0
	if not wahl.is_empty():
		var n := mini(wahl.size(), 5)
		wbreit = (innen - (n - 1) * 6.0) / n
		wahl_h = 17.0 + 3.0 + ceil(float(wahl.size()) / float(n)) * 38.0 + (ceil(float(wahl.size()) / float(n)) - 1.0) * 6.0
	var danach_h := (_hoehe("Neu: " + danach, "AbDanach", innen)) if danach != "" else 0.0
	var h := PAD_Y * 2.0 + kopf_h
	var teile: Array = [glueck_h, rumpf_h, wahl_h, danach_h, 33.0]
	for t in teile:
		if t > 0.0:
			h += LUECKE + t
	var max_h := 393.0 - 16.0
	var ueber := maxf(0.0, h - max_h)
	var liste_sicht := liste_h
	if ueber > 0.0:
		liste_sicht = maxf(36.0, liste_h - ueber)
		rumpf_h -= liste_h - liste_sicht
		h -= liste_h - liste_sicht
	# ── Kasten ──
	_w = Control.new()
	_w.scale = Vector2(Riftmere.PX, Riftmere.PX)
	_w.size = Vector2(BREITE, h) * P
	var hs := size
	_w.position = Vector2((hs.x - BREITE * P * Riftmere.PX) * 0.5, (hs.y - h * P * Riftmere.PX) * 0.5)
	add_child(_w)
	_w.add_child(RTafel.panel("AbKasten", Rect2(0, 0, BREITE, h), 0.0))
	var inh := Control.new()
	inh.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_w.add_child(inh)
	var x0 := PAD_X
	# Kopf: Stern, Überschrift, Questname, Trennlinie
	var stern := RTafel.label("AbStern", "★", Vector2(x0, y), 30.0, HORIZONTAL_ALIGNMENT_CENTER)
	stern.size.y = 30.0 * P
	stern.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	inh.add_child(stern)
	inh.add_child(RTafel.label("AbH2", Tx.t(String(qt.get("abschlussTitel", "Quest abgeschlossen!"))), Vector2(x0 + 42.0, y), innen - 42.0))
	inh.add_child(RTafel.label("AbTitel", Tx.t(String(qt.get("titel", ""))), Vector2(x0 + 42.0, y + 24.0), innen - 42.0))
	var lin := TextureRect.new()
	var gr := Gradient.new()
	gr.colors = PackedColorArray([Color(0.79, 0.6, 0.24, 0.0), Color("c99a3c"), Color("c99a3c"), Color(0.79, 0.6, 0.24, 0.0)])
	gr.offsets = PackedFloat32Array([0.0, 0.15, 0.85, 1.0])
	var gt := GradientTexture1D.new()
	gt.gradient = gr
	lin.texture = gt
	lin.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	lin.position = Vector2(x0, y + kopf_h - 1.0) * P
	lin.size = Vector2(innen, 1.0) * P
	lin.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inh.add_child(lin)
	y += kopf_h + LUECKE
	if glueck != "":
		_text(inh, "AbGlueck", "„" + glueck + "“", x0, y, innen)
		y += glueck_h + LUECKE
	# Rumpf: Lohnfelder (2 Spalten, vertikal scrollbar wenn zu hoch) + Questpunkte
	var sc := ScrollContainer.new()
	sc.position = Vector2(x0, y) * P
	sc.size = Vector2(lw, liste_sicht) * P
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	sc.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER if liste_sicht >= liste_h else ScrollContainer.SCROLL_MODE_AUTO
	inh.add_child(sc)
	var fl := Control.new()
	fl.custom_minimum_size = Vector2(lw, liste_h) * P
	fl.mouse_filter = Control.MOUSE_FILTER_PASS
	sc.add_child(fl)
	for i in lohn.size():
		var z: Dictionary = lohn[i]
		var cx := (i % 2) * (colw + 6.0)
		var cy := (i / 2) * 42.0
		fl.add_child(RTafel.panel("AbLohn", Rect2(cx, cy, colw, 36.0), 0.0))
		_icon(fl, z, cx + 9.0, cy + 5.0, 26.0)
		var lb := RTafel.label("AbLohnB", String(z["b"]), Vector2(cx + 44.0, cy + 2.5), colw - 52.0)
		lb.clip_text = true
		lb.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		fl.add_child(lb)
		var ls := RTafel.label("AbLohnS", String(z["s"]), Vector2(cx + 44.0, cy + 19.0), colw - 52.0)
		ls.clip_text = true
		ls.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		fl.add_child(ls)
	if punkte > 0:
		var px := x0 + lw + 12.0
		inh.add_child(RTafel.panel("AbPunkte", Rect2(px, y, 104.0, rumpf_h), 0.0))
		var pb := RTafel.label("AbPunkteB", "+%d" % punkte, Vector2(px, y + 8.0), 104.0, HORIZONTAL_ALIGNMENT_CENTER)
		inh.add_child(pb)
		inh.add_child(RTafel.label("AbPunkteS", Tx.t("Questpunkt") if punkte == 1 else Tx.t("Questpunkte"), Vector2(px, y + 37.0), 104.0, HORIZONTAL_ALIGNMENT_CENTER))
		var stand := int(Spielzustand.questpunkte) + punkte
		inh.add_child(RTafel.label("AbPunkteEm", "%s %d" % [Tx.t("Stand:"), stand], Vector2(px, y + 57.0), 104.0, HORIZONTAL_ALIGNMENT_CENTER))
	y += rumpf_h + LUECKE
	# Wahl
	if not wahl.is_empty():
		var h3 := RTafel.label("AbWahlH3", Tx.t("Wähle eine Belohnung"), Vector2(x0, y), 300.0)
		inh.add_child(h3)
		var hbreit: float = theme.get_font("font", "AbWahlH3").get_string_size(h3.text, HORIZONTAL_ALIGNMENT_LEFT, -1, theme.get_font_size("font_size", "AbWahlH3")).x / P
		var hk := RTafel.label("AbWahlK", Tx.t("antippen zum Ansehen"), Vector2(x0 + hbreit + 6.0, y + 1.5), 200.0)
		inh.add_child(hk)
		y += 20.0
		var n := mini(wahl.size(), 5)
		for i in wahl.size():
			var o: Dictionary = wahl[i]
			var ox := x0 + (i % n) * (wbreit + 6.0)
			var oy := y + (i / n) * 44.0
			var oid := String(o.id)
			var aus := RTafel.panel("AbWopt", Rect2(ox, oy, wbreit, 38.0), 0.0)
			var an := RTafel.panel("AbWoptAn", Rect2(ox, oy, wbreit, 38.0), 0.0)
			an.visible = false
			inh.add_child(aus)
			inh.add_child(an)
			_opts[oid] = [aus, an]
			var g: Dictionary = Netz.gegenstand(String(o.g))
			_icon(inh, {"ding": String(o.g)}, ox + 8.0, oy + 4.0, 30.0)
			var nm := String(o.get("name", g.get("name", o.g)))
			var wb := RTafel.label("AbWoptB", ("%d × " % int(o.n) if int(o.n) > 1 else "") + nm, Vector2(ox + 44.0, oy + 2.0), wbreit - 70.0)
			wb.clip_text = true
			wb.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
			inh.add_child(wb)
			var ws := RTafel.label("AbWoptS", String(g.get("art", "")), Vector2(ox + 44.0, oy + 19.0), wbreit - 52.0)
			ws.clip_text = true
			inh.add_child(ws)
			var haken := RTafel.label("AbWoptB", "✓", Vector2(ox + wbreit - 20.0, oy + 4.0), 14.0)
			haken.add_theme_color_override("font_color", Color("8fe07a"))
			haken.visible = false
			inh.add_child(haken)
			_opts[oid].append(haken)
			var knopf := Button.new()
			knopf.flat = true
			knopf.focus_mode = Control.FOCUS_NONE
			knopf.position = Vector2(ox, oy) * P
			knopf.size = Vector2(wbreit, 38.0) * P
			knopf.pressed.connect(func(): _waehlen(oid))
			inh.add_child(knopf)
		var wz: float = ceil(float(wahl.size()) / float(n))
		y += wz * 38.0 + (wz - 1.0) * 6.0 + LUECKE
	if danach != "":
		var dl := RTafel.label("AbDanach", "", Vector2(x0, y), innen)
		dl.text = "Neu: " + danach
		dl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		dl.size.y = danach_h * P
		dl.visible = false   # RichText für den grünen „Neu:“-Anfang
		inh.add_child(dl)
		var rt := RichTextLabel.new()
		rt.bbcode_enabled = true
		rt.scroll_active = false
		rt.theme_type_variation = ""
		rt.add_theme_font_override("normal_font", theme.get_font("font", "AbDanach"))
		rt.add_theme_font_size_override("normal_font_size", theme.get_font_size("font_size", "AbDanach"))
		rt.add_theme_color_override("default_color", Color("cdb98a"))
		rt.text = "[color=#8fe07a][b]%s[/b][/color] %s" % [Tx.t("Neu:"), Tx.t(danach)]
		rt.position = Vector2(x0, y) * P
		rt.size = Vector2(innen, danach_h) * P
		rt.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inh.add_child(rt)
		y += danach_h + LUECKE
	# Okay
	var okay_w := 150.0
	_okay = RTafel.knopf("AbOkay", Rect2((BREITE - okay_w) * 0.5, y, okay_w, 33.0), 0.0)
	_okay_text = RTafel.label("AbOkayText", "", Vector2(0, 0), okay_w, HORIZONTAL_ALIGNMENT_CENTER)
	_okay_text.size.y = 33.0 * P
	_okay_text.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_okay.add_child(_okay_text)
	_okay.pressed.connect(_abholen)
	inh.add_child(_okay)
	_okay_zeigen(wahl.is_empty())

func _okay_zeigen(frei_: bool) -> void:
	_okay.disabled = not frei_
	_okay_text.text = Tx.t("Okay") if frei_ else Tx.t("Erst wählen")
	_okay_text.modulate = Color(1, 1, 1, 1.0 if frei_ else 0.6)

func _waehlen(oid: String) -> void:
	_wahl = oid
	for k in _opts:
		var a: Array = _opts[k]
		(a[1] as Control).visible = k == oid
		(a[2] as Control).visible = k == oid
	_okay_zeigen(true)

func _abholen() -> void:
	if _okay.disabled:
		return
	Netz.quest_abholen(_id, _wahl)
	schliessen.emit()

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE and not _okay.disabled:
		get_viewport().set_input_as_handled()

static func testdaten(variante: String) -> Dictionary:
	return {"id": "die_gesperrte_strasse" if variante != "wahl" else "ankerholm_gestrandet"}
