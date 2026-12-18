extends Control
## Werte der Ausrüstung (Knopf „i“ im Ausrüstungsfenster; Web: client/src/rahmen.ts ausruestungsWerte, Wunsch des Nutzers 16.12.).
## Links die angelegten Plätze (antippen = ablegen), rechts die Werte aller angelegten Teile zusammengezählt: Angriff, Abwehr, Waffe, Besonderheiten
## (gegen Familien, Passiv, aktive Sets). Daneben öffnet der Rucksack – antippen legt an, so sieht man die Werte sofort.
## Maße nachladbar (netz/einstellungen.json „werte.*“). Daten: netz/gegenstaende.json (w, bonus, abwehr, passiv), netz/sets.json. Besitzer: HUD.
signal schliessen
static func titel() -> String: return "Werte der Ausrüstung"
static func frei() -> bool: return true

const P := 3.0
const RAND := 14.0
const X0 := 14.0
const GOLD := Color("ffd36a")
const HELL := Color("f3e3b5")
const BLASS := Color("b9a57c")
const GRUEN := Color("8fe07a")
const ROT := Color("e48a7a")
var daten: Dictionary = {}
var _wurzel: Control
var _ruck: Control

func _ready() -> void:
	theme = Riftmere.theme()
	var hud := GhHilfe.hud_von(self)
	position = Vector2.ZERO
	size = hud.size if hud != null else get_viewport().get_visible_rect().size
	RTafel.abdunkeln(self, RTafel.DUNKEL, func(): schliessen.emit())
	if Spielzustand.has_signal("inventar_geaendert"):
		Spielzustand.inventar_geaendert.connect(func(): if is_inside_tree(): _bauen())
	_bauen()
	if daten.get("ohne_rucksack") != true:
		_andocken.call_deferred()

func _exit_tree() -> void:
	if is_instance_valid(_ruck):
		_ruck.queue_free()

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE:
		get_viewport().set_input_as_handled()
		schliessen.emit()

## Rucksack daneben (wie Laden und Bank): Tippen legt an bzw. benutzt
func _andocken() -> void:
	var h := GhHilfe.hud_von(self)
	if h == null or not h.has_method("rucksack_beigabe_oeffnen"):
		return
	var rs: Control = load("res://hud/fenster_inventar.gd").new()
	h.rucksack_beigabe_oeffnen(rs)
	_ruck = rs

# ── Werte ──
static func _angelegt() -> Dictionary:
	var inv = Spielzustand.get("inventar")
	return inv["ausgeruestet"] if inv is Dictionary and inv.get("ausgeruestet") is Dictionary else {}

## Summen der angelegten Teile (wie rahmen.ts werteZeichnen): {angriff: {…}, abwehr: {nah, fern, magie}, waffe: {…} | {}, besonders: [Text]}
static func summen(angelegt: Dictionary) -> Dictionary:
	var ang := {"geschick": 0.0, "staerke": 0.0, "fernAngriff": 0.0, "fernStaerke": 0.0, "genau": 0.0, "magieStaerke": 0.0, "magieSchaden": 0.0}
	var ab := {"nah": 0.0, "fern": 0.0, "magie": 0.0}
	var waffe := {}
	var bes: Array = []
	var ids: Array = []
	for pl in angelegt:
		var id := String(angelegt[pl])
		if id == "":
			continue
		ids.append(id)
		var g: Dictionary = Netz.gegenstand(id)
		var w: Dictionary = g.get("w", {}) if g.get("w") is Dictionary else {}
		var b: Dictionary = g.get("bonus", {}) if g.get("bonus") is Dictionary else {}
		for k in ang:
			ang[k] += float(w.get(k, 0)) + float(b.get(k, 0))
		var a: Dictionary = g.get("abwehr", {}) if g.get("abwehr") is Dictionary else {}
		for k in ab:
			ab[k] += float(a.get(k, 0))
		if not w.is_empty() and String(g.get("platz", "")) == "waffe":
			waffe = w
		for fam in (w.get("gegen", {}) as Dictionary if w.get("gegen") is Dictionary else {}):
			bes.append(Tx.t("+%d %% gegen %s") % [roundi(float(w["gegen"][fam]) * 100.0), Tx.t(String(fam).capitalize())])
		if g.get("passiv") is Dictionary:
			bes.append(Tx.t("%s: %d %% je Treffer") % [Tx.t(String(g["passiv"].get("name", ""))), roundi(float(g["passiv"].get("chance", 0)) * 100.0)])
	for s in sets_aktiv(ids):
		bes.append("%s: %s" % [Tx.t(String(s.get("name", ""))), Tx.t(String(s.get("text", "")))])
	return {"angriff": ang, "abwehr": ab, "waffe": waffe, "besonders": bes}

static var _sets = null
## Aktive Sets: alle Teile angelegt (netz/sets.json)
static func sets_aktiv(ids: Array) -> Array:
	if _sets == null:
		_sets = {}
		if FileAccess.file_exists("res://netz/sets.json"):
			var j = JSON.parse_string(FileAccess.get_file_as_string("res://netz/sets.json"))
			if j is Dictionary:
				_sets = j
	var aus: Array = []
	for k in _sets:
		var s: Dictionary = _sets[k]
		if (s.get("teile", []) as Array).all(func(t): return t in ids):
			aus.append(s)
	return aus

static func _vz(v: float) -> String:
	var t: String = str(absi(roundi(v))) if is_equal_approx(v, roundf(v)) else str(snappedf(absf(v), 0.1)).replace(".", ",")
	return ("−" + t) if v < 0 else ("+" + t)

# ── Aufbau ──
func _bauen() -> void:
	if _wurzel and is_instance_valid(_wurzel):
		_wurzel.queue_free()
	var h := GhHilfe.hud_von(self)
	var css := 923.0 / 393.0
	var nb: Rect2 = h.nutzbar() if h != null and h.has_method("nutzbar") else Rect2(Vector2.ZERO, size)
	# Breite: vom linken Rand bis vor den angedockten Rucksack (wie der Laden), Höhe: so hoch wie es passt
	var rs_links := nb.end.x - (852.0 - 763.4) * css - 6.0 * css - 177.0 * css
	var links_pt := Werte.zahl("werte.links", 14.0)
	var b := clampf((rs_links - 8.0 * css - nb.position.x - links_pt * css) / css - 2.0 * RAND, 280.0, Werte.zahl("werte.breite_max", 460.0))
	var hh := clampf(nb.size.y / css - 2.0 * RAND - 8.0, 220.0, Werte.zahl("werte.hoehe_max", 330.0))
	var pos := Vector2(nb.position.x / css + links_pt + RAND, nb.position.y / css + (nb.size.y / css - hh) * 0.5)
	var inh := RTafel.tafel(self, "SetRahmen", Vector2(b, hh), RAND, pos)
	_wurzel = inh.get_parent()
	inh.add_child(RTafel.label("BwTitel", Tx.t("Werte der Ausrüstung"), Vector2(X0, 8.0), b - 2.0 * X0, HORIZONTAL_ALIGNMENT_CENTER))
	RTafel.zierlinie(inh, b * 0.5 - 110.0, 34.0, 220.0)
	var z := RTafel.knopf("SetZu", Rect2(b - 31.0, 4.0, 21.3, 21.3), 3.0)
	z.text = "✕"
	z.pressed.connect(func(): schliessen.emit())
	inh.add_child(z)
	var an := _angelegt()
	# Links: Plätze (Kreuz)
	var slot := Werte.zahl("werte.feld", 34.0)
	var lu := 3.0
	var A = load("res://hud/fenster_ausruestung.gd")
	var py0 := 44.0
	for p in A.plaetze():
		var pl: String = p[0]
		var id := String(an.get(pl, ""))
		var r := Rect2(X0 + float(p[1]) * (slot + lu), py0 + float(p[2]) * (slot + lu), slot, slot)
		inh.add_child(RTafel.panel("BwKarte", r, 0.0))
		var tr := TextureRect.new()
		tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
		tr.position = (r.position + Vector2(3, 3)) * P
		tr.size = (r.size - Vector2(6, 6)) * P
		if id != "":
			tr.texture = Bhl.ding_tex(id)
		else:
			tr.texture = GhBau.svg_tex("platz_" + pl, GhBau.strich_svg(A.PLATZBILD.get(pl, "")), roundi(slot * P * 0.55), Color("cdb98a"))
			tr.modulate = Color(1, 1, 1, 0.3)
			tr.position = (r.position + r.size * 0.22) * P
			tr.size = r.size * 0.56 * P
		inh.add_child(tr)
		if id != "":
			var k := Button.new()
			k.flat = true
			k.focus_mode = Control.FOCUS_NONE
			k.position = r.position * P
			k.size = r.size * P
			k.tooltip_text = Bhl.name_von(id)
			k.set_meta("werte_platz", pl)
			k.pressed.connect(func(): Netz.inventar_ausziehen(pl))   # antippen = ablegen (wie im Ausrüstungsfenster)
			inh.add_child(k)
	# Rechts: Werte
	var wx := X0 + 3.0 * (slot + lu) + 14.0
	var ww := b - wx - X0
	var s := summen(an)
	var fs := Werte.zahl("werte.zeile", 15.0)
	var y := [44.0]   # Zeilenposition (Array: die kleinen Funktionen unten schreiben sie fort)
	var kopf := func(t: String):
		var l := RTafel.label("BwName", t, Vector2(wx, y[0]), ww)
		l.add_theme_color_override("font_color", GOLD)
		inh.add_child(l)
		y[0] += fs + 2.0
	var zeile := func(name: String, wert: String, farbe: Color):
		var l := RTafel.label("BwText", name, Vector2(wx + 6.0, y[0]), ww * 0.62)
		l.add_theme_color_override("font_color", HELL)
		inh.add_child(l)
		var v := RTafel.label("BwText", wert, Vector2(wx + ww * 0.62, y[0]), ww * 0.38 - 6.0, HORIZONTAL_ALIGNMENT_RIGHT)
		v.add_theme_color_override("font_color", farbe)
		v.set_meta("werte_zahl", name)
		inh.add_child(v)
		y[0] += fs
	var zahl := func(name: String, v: float):
		zeile.call(name, _vz(v), ROT if v < 0 else (BLASS if v == 0 else GRUEN))
	var ang: Dictionary = s["angriff"]
	kopf.call(Tx.t("Angriff"))
	zahl.call(Tx.t("Geschick"), ang["geschick"])
	zahl.call(Tx.t("Stärke"), ang["staerke"])
	zahl.call(Tx.t("Fernkampf"), ang["fernAngriff"])
	if ang["fernStaerke"] != 0.0:
		zahl.call(Tx.t("Fern-Stärke"), ang["fernStaerke"])
	zahl.call(Tx.t("Magie"), ang["genau"])
	if ang["magieStaerke"] != 0.0:
		zahl.call(Tx.t("Magie-Stärke"), ang["magieStaerke"])
	if ang["magieSchaden"] != 0.0:
		zahl.call(Tx.t("Magie-Schaden"), ang["magieSchaden"])
	y[0] += 4.0
	kopf.call(Tx.t("Abwehr"))
	var ab: Dictionary = s["abwehr"]
	zahl.call(Tx.t("Nahkampf"), ab["nah"])
	zahl.call(Tx.t("Fernkampf"), ab["fern"])
	zahl.call(Tx.t("Magie"), ab["magie"])
	y[0] += 4.0
	kopf.call(Tx.t("Waffe"))
	var W: Dictionary = s["waffe"]
	if W.is_empty():
		zeile.call(Tx.t("Fäuste"), "–", BLASS)
	else:
		zeile.call(Tx.t("Tempo"), Tx.t("%d Ticks") % int(W.get("ticks", 4)), HELL)
		var rw := 1.0 if String(W.get("art", "nah")) == "nah" or float(W.get("reich", 0)) <= 0.0 else float(W.get("reich", 1))
		zeile.call(Tx.t("Reichweite"), str(roundi(rw)) if is_equal_approx(rw, roundf(rw)) else str(snappedf(rw, 0.1)).replace(".", ","), HELL)
	var bes: Array = s["besonders"]
	if not bes.is_empty():
		y[0] += 4.0
		kopf.call(Tx.t("Besonderheiten"))
		for t in bes:
			var l := RTafel.label("BwText", String(t), Vector2(wx + 6.0, y[0]), ww - 6.0)
			l.add_theme_color_override("font_color", Color("c8f0b8"))
			l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			inh.add_child(l)
			l.size = Vector2((ww - 12.0) * P, fs * 3.0 * P)
			y[0] += fs * 3.0
	# unten links: Hinweis
	var hin := RTafel.label("BwText", Tx.t("Antippen legt ab · im Rucksack antippen legt an"), Vector2(X0, hh - 20.0), wx - X0 - 6.0)
	hin.add_theme_color_override("font_color", BLASS)
	hin.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	hin.add_theme_font_size_override("font_size", int(theme.get_font_size("font_size", "BwText") * 0.8))
	inh.add_child(hin)
