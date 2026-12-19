extends Control
## Ladenfenster im Theme-Look (hud/riftmere.tres, Varianten „Laden…“; gebacken aus „#ez-konto .tafel.laden“, Logik aus client/src/laden.ts).
## Maße in Bildpunkten (3 × CSS-Punkt, Handy quer 852×393); Wurzel skaliert mit Riftmere.PX. Keine Einzel-Stile – nur Theme.
## Titel und Händler links, Splitter rechts mit Gold-Linie, Warenraster (Name in Seltenheitsfarbe, Preis ◆, „zu teuer“ rot), Preiszeile unten.
## Rechts daneben der eigene Rucksack (Theme-Fenster): Tippen = Ankaufpreis in der Zeile, langes Drücken/Rechtsklick = Verkaufen-Menü.
## Tippen auf eine Ware = untersuchen, langes Drücken/Rechtsklick = Menü (Kaufen, Untersuchen).
##
## `daten` (Dictionary): id (aus hud/daten/laeden.json) oder laden {name, spruch, haendler, waren: [[id, preis], …]} · geld (sonst aus Spielzustand)
##   · rucksack (24 Einträge, sonst Spielzustand) · gewaehlt (Rucksackplatz für die Preiszeile, -1 keiner).
## Aktionen (falls vorhanden): Netz.laden_kaufen(laden_id, gegenstand_id) · Netz.laden_verkaufen(laden_id, platz, menge). Besitzer: HUD.
signal schliessen
static func frei() -> bool: return true
static func titel() -> String: return "Laden"

const P := 3.0
static var BREITE := Werte.zahl("fenster.laden.breite", 440.2)             ## Tafel höchstens so breit (CSS-Punkte), sonst Platz neben dem Rucksack
const RAND := 14.0
static var LINKS := Werte.zahl("fenster.laden.links", 26.0)               ## linker Rand der Tafel in CSS-Punkten (Original 14; auf Wunsch etwas weiter rechts)
static var KOPF_UNTEN := Werte.zahl("fenster.laden.kopf_unten", 42.3)          ## Raster beginnt hier (ab Tafel-Oberkante)
static var WARE_H := Werte.zahl("fenster.laden.ware_h", 67.3)
static var LUECKE := Werte.zahl("fenster.laden.luecke", 4.2)
static var RASTER_MAX := Werte.zahl("fenster.laden.raster_max", 273.0)

var daten = null
var _gewaehlt := -1
var _ruck: Control
var _wurzel: Control
var _hoehe := 206.0
var _breite := BREITE

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP

func _ready() -> void:
	theme = Riftmere.theme()
	if daten is Dictionary:
		_gewaehlt = int(daten.get("gewaehlt", -1))
	if not (daten is Dictionary and daten.has("rucksack")):
		Spielzustand.inventar_geaendert.connect(_neu)
	_andocken.call_deferred()
	_neu()

func _exit_tree() -> void:
	if is_instance_valid(_ruck):
		_ruck.queue_free()

# ── Daten ──
func _laden() -> Dictionary:
	if daten is Dictionary:
		if daten.has("laden"):
			return daten["laden"]
		return Bhl.daten().get("laeden", {}).get(String(daten.get("id", "")), {})
	return {}

func _id() -> String:
	return String(daten.get("id", "")) if daten is Dictionary else ""

func _rucksack() -> Array:
	if daten is Dictionary and daten.has("rucksack"):
		return daten["rucksack"]
	return Bhl.rucksack_aus_zustand()

func _geld() -> int:
	if daten is Dictionary and daten.has("geld"):
		return int(daten["geld"])
	var n := 0
	for p in _rucksack():
		if p != null and String(p[0]) == "splitter":
			n += int(p[1])
	return n

# ── Aufbau ──
func _neu() -> void:
	if not is_inside_tree():
		return
	for k in get_children():
		remove_child(k)
		k.queue_free()
	var L := _laden()
	var waren: Array = L.get("waren", [])
	_breite = _breite_ermitteln()
	var R := _breite - 18.0 - 28.4                # rechter Rand des Raster-Inhalts liegt bei _breite - 18; Kopf endet 28,4 davor
	var raster_b := _breite - 36.0
	var spalten := maxi(1, int((raster_b + LUECKE) / (59.2 + LUECKE)))
	var wb := (raster_b - (spalten - 1) * LUECKE) / float(spalten)
	var zeilen := int(ceil(float(waren.size()) / spalten))
	var rh := zeilen * WARE_H + maxi(zeilen - 1, 0) * LUECKE
	var r_sicht := minf(maxf(rh, WARE_H), RASTER_MAX)
	_hoehe = KOPF_UNTEN + r_sicht + 3.5 + 14.5 + 6.7
	var tafel := Vector2(_breite, _hoehe)
	size = (tafel + Vector2(RAND, RAND) * 2.0) * P * Riftmere.PX
	_wurzel = Control.new()
	_wurzel.scale = Vector2(Riftmere.PX, Riftmere.PX)
	_wurzel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_wurzel)
	var o := Vector2(RAND, RAND) * P
	var rahmen := Panel.new()
	rahmen.theme_type_variation = "LadenRahmen"
	rahmen.size = (tafel + Vector2(RAND, RAND) * 2.0) * P
	_wurzel.add_child(rahmen)
	var tl := _label("LadenTitel", Tx.t(String(L.get("name", ""))).to_upper(), Rect2(18.0, 5.4, raster_b - 30.0, 16.0), o)
	var x := _knopf("LadenZu", Rect2(_breite - 30.8, 9.5, 21.3, 21.3), "✕", o)
	x.pressed.connect(func(): schliessen.emit())
	# Kopfzeile: Händler links, Splitter rechts, Verlaufslinie darunter
	var vorname := String(L.get("haendler", "")).split(" ")[0]
	_label("LadenHaendler", Tx.t(String(L.get("haendler", ""))), Rect2(18.0, 22.4, 200.0, 13.0), o)
	var geld_text := "%s %s" % [Bhl.zahl(_geld()), Tx.t("Splitter")]
	var gl := _label("LadenGeld", geld_text, Rect2(R - 150.0, 22.4, 150.0, 13.0), o)
	gl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	var gbreite := gl.get_theme_font("font").get_string_size(geld_text, HORIZONTAL_ALIGNMENT_LEFT, -1, 26).x / P
	_raute(o + Vector2(R - gbreite - 5.2, 28.5) * P, 3.4 * P, Color("c7a8ff"))
	var linie := TextureRect.new()
	linie.texture = load("res://hud/theme/laden_kopflinie.png")
	linie.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	linie.stretch_mode = TextureRect.STRETCH_SCALE
	linie.position = o + Vector2(18.0 - 2.0, 36.5 - 18.5) * P
	linie.size = Vector2(raster_b + 4.0, 20.4) * P
	linie.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_wurzel.add_child(linie)
	# Warenraster
	var sc := ScrollContainer.new()
	sc.position = o + Vector2(18.0, KOPF_UNTEN) * P
	sc.size = Vector2(raster_b, r_sicht) * P
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_wurzel.add_child(sc)
	var fl := Control.new()
	fl.custom_minimum_size = Vector2(raster_b, rh) * P
	fl.mouse_filter = Control.MOUSE_FILTER_PASS
	sc.add_child(fl)
	var geld := _geld()
	var felder: Array = []        # [Rect2, Ware] für die Treffer-Suche
	for i in waren.size():
		var w: Array = waren[i]
		var f := _ware(String(w[0]), int(w[1]), geld, wb)
		f.position = Vector2((i % spalten) * (wb + LUECKE) - 3.0, (i / spalten) * (WARE_H + LUECKE) - 3.0) * P
		fl.add_child(f)
		felder.append([Rect2(f.position, f.size), w])
	RTafel.ohne_faenger(fl)
	RTafel.tippen(fl, func(pos: Vector2):          # Halten/Rechtsklick = Menü (Kaufen, Untersuchen); kurz antippen = untersuchen (eigene Aufgabe); Wischen scrollt
		for t in felder:
			if (t[0] as Rect2).has_point(pos):
				return t[1]
		return null,
		func(_w): pass,
		func(w): _ware_menue(String(w[0]), int(w[1])))
	# Preiszeile
	var py := KOPF_UNTEN + r_sicht + 3.5
	var trenn := ColorRect.new()
	trenn.color = Color("5a4528")
	trenn.position = o + Vector2(18.0, py) * P
	trenn.size = Vector2(raster_b * P, 1.0)
	trenn.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_wurzel.add_child(trenn)
	var pz := RichTextLabel.new()
	pz.theme_type_variation = "LadenZeile"
	pz.bbcode_enabled = true
	pz.fit_content = false
	pz.scroll_active = false
	pz.autowrap_mode = TextServer.AUTOWRAP_OFF
	pz.position = o + Vector2(18.0, py + 3.6) * P
	pz.size = Vector2(raster_b, 11.0) * P
	pz.mouse_filter = Control.MOUSE_FILTER_IGNORE
	pz.text = _zeile(L, vorname)
	_wurzel.add_child(pz)

func _label(variante: String, text: String, r: Rect2, o: Vector2) -> Label:
	var l := Label.new()
	l.theme_type_variation = variante
	l.text = text
	l.position = o + r.position * P
	l.size = r.size * P
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_wurzel.add_child(l)
	return l

func _knopf(variante: String, r: Rect2, text: String, o: Vector2) -> Button:
	var b := Button.new()
	b.theme_type_variation = variante
	b.text = text
	b.focus_mode = Control.FOCUS_NONE
	b.position = o + (r.position - Vector2(3, 3)) * P
	b.size = (r.size + Vector2(6, 6)) * P
	_wurzel.add_child(b)
	return b

## Raute ◆ (Splitter-Zeichen) – gezeichnet, weil die Schrift das Zeichen nicht hat
func _raute(mitte: Vector2, r: float, farbe: Color, ziel: Control = null) -> void:
	var c := Control.new()
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.position = mitte - Vector2(r, r)
	c.size = Vector2(r, r) * 2.0
	c.draw.connect(func(): c.draw_colored_polygon(PackedVector2Array([Vector2(r, 0), Vector2(2 * r, r), Vector2(r, 2 * r), Vector2(0, r)]), farbe))
	(ziel if ziel != null else _wurzel).add_child(c)

func _ware(g: String, preis: int, geld: int, wb: float) -> Button:
	var selt := Bhl.seltenheit(g)
	var b := Button.new()
	b.theme_type_variation = {"selten": "LadenWareSelten", "episch": "LadenWareEpisch", "legendaer": "LadenWareLegendaer"}.get(selt, "LadenWare")
	b.focus_mode = Control.FOCUS_NONE
	b.size = Vector2(wb + 6.0, WARE_H + 6.0) * P
	var nm := Bhl.name_von(g)
	b.tooltip_text = "%s – %d %s" % [nm, preis, Tx.t("Splitter")]
	var im := TextureRect.new()
	im.texture = Bhl.ding_tex(g)
	im.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	im.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	im.size = Vector2(28.2, 28.2) * P
	im.position = Vector2(3.0 + (wb - 28.2) * 0.5, 3.0 + 3.5) * P
	im.mouse_filter = Control.MOUSE_FILTER_IGNORE
	b.add_child(im)
	var nl := Label.new()
	nl.theme_type_variation = "LadenName"
	nl.text = nm
	nl.add_theme_color_override("font_color", Bhl.name_farbe(selt))
	nl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	nl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	nl.autowrap_mode = TextServer.AUTOWRAP_WORD
	nl.position = Vector2(3.0 + 2.9, 3.0 + 32.7) * P
	nl.size = Vector2(wb - 5.8, 18.7) * P
	nl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	b.add_child(nl)
	var pf := Color("c36a5a") if geld < preis else Color("e8d6ff")
	var pl := Label.new()
	pl.theme_type_variation = "LadenPreis"
	pl.text = str(preis)
	pl.add_theme_color_override("font_color", pf)
	var pw := pl.get_theme_font("font").get_string_size(pl.text, HORIZONTAL_ALIGNMENT_LEFT, -1, 26).x
	var gesamt := 8.4 * P + pw        # Raute + Lücke + Zahl
	pl.position = Vector2((wb + 6.0) * P * 0.5 - gesamt * 0.5 + 8.4 * P, (3.0 + 51.6) * P)
	pl.size = Vector2(pw + 4.0, 12.0 * P)
	pl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	b.add_child(pl)
	_raute(Vector2((wb + 6.0) * P * 0.5 - gesamt * 0.5 + 3.4 * P, (3.0 + 57.2) * P), 3.2 * P * 0.9, pf, b)

	return b

func _ware_menue(g: String, preis: int) -> void:
	_menue_zeigen(Bhl.name_von(g), Bhl.name_farbe(Bhl.seltenheit(g)), [
		{"text": Tx.t("Kaufen (◆ {1})", [preis]), "sym": "🛒", "tat": func(): _kaufen(g), "haupt": true},
		{"text": Tx.t("Untersuchen"), "sym": "🔍", "tat": func(): pass}], {"platz": "laden", "id": g})

func _kaufen(g: String) -> void:
	if not Bhl.netz("laden_kaufen", [_id(), g]):
		print("laden_kaufen ", _id(), " ", g)

func _verkaufen(i: int, n: int) -> void:
	if not Bhl.netz("laden_verkaufen", [_id(), i, n]):
		print("laden_verkaufen ", _id(), " ", i, " ", n)

## Preiszeile (BBCode): Name – Händler zahlt ◆ p je Stück … / Kauft er nicht.
func _zeile(L: Dictionary, vorname: String) -> String:
	var ruck := _rucksack()
	if _gewaehlt >= 0 and _gewaehlt < ruck.size() and ruck[_gewaehlt] != null:
		var g := String(ruck[_gewaehlt][0])
		var n := int(ruck[_gewaehlt][1])
		var p := Bhl.ankauf_preis(L, g)
		var nm := Bhl.name_von(g)
		if p < 0:
			return "[color=#f3e3b5][b]%s[/b][/color] – [color=#e48a7a]%s[/color]" % [nm, Tx.t("Splitter sind Geld.") if g == "splitter" else Tx.t("Kauft er nicht.")]
		var rest := " " + Tx.t("je Stück (alle {1}: ◆ {2})", [n, p * n]) if n > 1 else ""
		return "[color=#f3e3b5][b]%s[/b][/color] – %s [color=#c7a8ff][b]◆ %d[/b][/color]%s · %s" % [nm, Tx.t("{1} zahlt", [vorname]), p, rest, Tx.t("lange drücken: verkaufen")]
	return Tx.t("Tippe rechts im Rucksack auf einen Gegenstand: {1} sagt dir, was er zahlt.", [vorname])

# ── Menüs und Rucksack ──
## ding = {platz, id}: Server-Einträge zum Gegenstand anhängen (Gegenstand-Info, #694)
func _menue_zeigen(kopf: String, farbe: Color, akt: Array, ding := {}) -> void:
	var h := Bhl.hud_von(self)
	if h == null or not h.has_method("fenster_oeffnen"):
		return
	var p: Vector2 = h.get_local_mouse_position()
	var zeig := func(liste: Array): h.fenster_oeffnen("aktionsmenue", "aktionsmenue", {"x": p.x, "y": p.y, "gruppen": [{"kopf": kopf, "farbe": farbe, "aktionen": liste}]})
	if ding.is_empty():
		zeig.call(akt)
	else:
		FigurenMenue.ding_anhaengen(String(ding["platz"]), String(ding["id"]), akt, zeig)

## Breite der Tafel: neben dem angedockten Rucksack, höchstens BREITE
func _breite_ermitteln() -> float:
	var h := Bhl.hud_von(self)
	if h == null or not h.has_method("nutzbar"):
		return BREITE
	var nb: Rect2 = h.nutzbar()
	var css := 923.0 / 393.0
	var rs_links := nb.end.x - (852.0 - 763.4) * css - Werte.leistenabstand() * css - 177.0 * css
	var links := nb.position.x + LINKS * css
	return clampf((rs_links - clampf(Werte.zahl("fenster.laden.rucksack_abstand", 8.0), 2.0, 18.0) * css - links) / css, 300.0, BREITE)

func _andocken() -> void:
	var h := Bhl.hud_von(self)
	if h == null:
		return
	var nb: Rect2 = h.nutzbar()
	var css := 923.0 / 393.0
	position = Vector2(nb.position.x + (LINKS - RAND) * css, nb.position.y + (nb.size.y - _hoehe * css) * 0.5 - RAND * css)
	var rs: Control = load("res://hud/fenster_inventar.gd").new()
	rs.bank_modus = _rucksack_tipp
	h.rucksack_beigabe_oeffnen(rs)
	_ruck = rs

func _rucksack_tipp(i: int, id: String, lang: bool) -> void:
	if id == "":
		return
	_gewaehlt = i
	_neu()
	if not lang:
		return
	var L := _laden()
	var ruck := _rucksack()
	var n := int(ruck[i][1]) if i < ruck.size() and ruck[i] != null else 1
	var p := Bhl.ankauf_preis(L, id)
	var akt: Array = []
	if p >= 0:
		if n > 1:
			for m in [1, 5, 10]:
				if m < n:
					var mm: int = m
					akt.append({"text": Tx.t("Verkaufen: {1} (◆ {2})", [mm, p * mm]), "sym": "💰", "tat": func(): _verkaufen(i, mm)})
			akt.append({"text": Tx.t("Verkaufen: Alle {1} (◆ {2})", [n, p * n]), "sym": "💰", "tat": func(): _verkaufen(i, n), "haupt": true})
		else:
			akt.append({"text": Tx.t("Verkaufen (◆ {1})", [p]), "sym": "💰", "tat": func(): _verkaufen(i, 1), "haupt": true})
	akt.append({"text": Tx.t("Untersuchen"), "sym": "🔍", "tat": func(): pass})
	_menue_zeigen(Bhl.name_von(id), Bhl.name_farbe(Bhl.seltenheit(id)), akt, {"platz": "rucksack", "id": str(i)})
