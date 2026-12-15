extends Node3D
## Gegnerlager und Streutiere (realtime/welt/lager.json, Eingabe von werkzeug/weltzonen.py – laut Welt von Hand änderbar, Prüfung test/welt-lager.test.mjs).
## lager: {nr, name, reg, x, y (Weltfelder), g: {Gegnerart: Anzahl}, st: [Stufe von, bis]}, streutiere: {x, y, art}.
## Lager anklicken = wählen, ziehen = verschieben, Entf = löschen, „Neues Lager“ bzw. „Neues Tier“ und dann in die Welt klicken.

const DATEI := "realtime/welt/lager.json"
var w
var daten: Dictionary = {}
var arten: Array = []          ## bekannte Gegnerarten (daten/welt/gegner.json)
var gewaehlt := {}             ## {"liste": "lager"|"streutiere", "i": int}
var _neu := ""                 ## "lager" | "tier" | ""
var _ziehen := false
var _ziehen_vorher := {}
var _schmutzig := false
var _an := false
var _knoten: Node3D
var _mat_lager: StandardMaterial3D
var _mat_tier: StandardMaterial3D
var _mat_wahl: StandardMaterial3D
var _leiste: VBoxContainer
var _orte: Array = []          ## [Name, x, y] wie in test/welt-lager.test.mjs (Stadt, Dorf, Gehöft aus ortsnamen.json)
var _ringe: Array = []         ## neue Wälle aus waelle.json: [x0, y0, x1, y1]

func _init(werkstatt) -> void:
	w = werkstatt

func _ready() -> void:
	_mat_lager = _mat(Color(0.85, 0.2, 0.15, 0.55))
	_mat_tier = _mat(Color(0.95, 0.75, 0.3, 0.8))
	_mat_wahl = _mat(Color(1, 1, 0.5, 0.9))
	_mat_streif = _mat(Color(1.0, 0.6, 0.2, 0.45))
	_mat_leine = _mat(Color(0.9, 0.3, 0.9, 0.35))
	_knoten = Node3D.new()
	add_child(_knoten)
	visible = false

## Standardwerte und Grenzen (Format von Systeme 15.12.): nur geschrieben, wenn geändert
const REGLER := {
	"radius": ["Größe", 1.0, 8.0, "Abstand der Ringe, in denen die Gegner stehen"],
	"wandern": ["Umherstreifen", 0.0, 10.0, "wie weit die Gegner um ihren Platz laufen"],
	"leine": ["Verfolgungsweite", 6.0, 20.0, "wie weit sie dir folgen, bevor sie umkehren"],
}
var _mat_streif: StandardMaterial3D
var _mat_leine: StandardMaterial3D
var _aggro := {}         ## Gegnerart -> Aggro-Reichweite (shared/config.ts); -1 = friedlich
var _aggro_std := 5.5

func gegner_zahl(l: Dictionary) -> int:
	var n := 0
	for a in l.get("g", {}):
		n += int(l["g"][a])
	return n

func wert(l: Dictionary, k: String) -> float:
	if l.has(k):
		return clampf(float(l[k]), REGLER[k][1], REGLER[k][2])
	match k:
		"radius": return 3.0 if gegner_zahl(l) > 8 else 2.0
		"wandern": return 4.0
		_: return 14.0

## Halbmesser der Aufstellung: Gegner 1 in der Mitte, dann Ringe mit 6, 12, 18 Plätzen im Abstand radius, 2·radius, 3·radius
## Feste Lager (lager.json „plaetze“, seit 15.12.): ohne „radius“ und passend zur Gegnerzahl stehen die Gegner genau dort
func feste_plaetze(l: Dictionary) -> Array:
	if l.has("radius") or not (l.get("plaetze") is Array):
		return []
	var p: Array = l["plaetze"]
	return p if p.size() == gegner_zahl(l) else []

func aufstellung(l: Dictionary) -> float:
	var fest := feste_plaetze(l)
	if not fest.is_empty():
		var m := 0.0
		for v in fest:
			m = maxf(m, Vector2(float(v[0]), float(v[1])).length())
		return m
	var n := gegner_zahl(l)
	var r := wert(l, "radius")
	return 0.0 if n <= 1 else (r if n <= 7 else (2.0 * r if n <= 19 else 3.0 * r))

func _kreis(mitte: Vector3, r: float, dicke: float, m: Material) -> MeshInstance3D:
	var k := MeshInstance3D.new()
	var tm := TorusMesh.new()
	tm.inner_radius = maxf(0.05, r - dicke)
	tm.outer_radius = r + dicke
	tm.rings = 64
	k.mesh = tm
	k.material_override = m
	k.position = mitte
	_knoten.add_child(k)
	return k

func _aggro_lesen() -> void:
	var t: String = w.quelle.text("realtime/shared/config.ts")
	if t == "":
		return
	var rs := RegEx.create_from_string("AGGRO:\\s*([\\d.]+)")
	var m := rs.search(t)
	if m:
		_aggro_std = float(m.get_string(1))
	var ra := RegEx.create_from_string("(?m)^ {2}([a-z_0-9]+): \\{ name:")
	var treffer := ra.search_all(t)
	for zi in treffer.size():
		var z: RegExMatch = treffer[zi]
		var ende: int = treffer[zi + 1].get_start() if zi + 1 < treffer.size() else t.length()
		var rest: String = t.substr(z.get_end(), ende - z.get_end())
		if rest.contains("aggressiv: false"):
			_aggro[z.get_string(1)] = -1.0
			continue
		var am := RegEx.create_from_string("aggroReich:\\s*([\\d.]+)").search(rest)
		if am:
			_aggro[z.get_string(1)] = float(am.get_string(1))

## Wegsicherheit wie test/welt-wegsicher.test.mjs: Abstand zum nächsten Wegfeld > wandern + Aggro + 2 (je Gegner; hier vom Rand der Aufstellung)
func weg_warnung(l: Dictionary) -> String:
	var aggro := -1.0
	for a in l.get("g", {}):
		var ag: float = _aggro.get(a, _aggro_std)
		aggro = maxf(aggro, ag)
	if aggro < 0.0:
		return ""
	var noetig := wert(l, "wandern") + aggro + 2.0
	var aufst := aufstellung(l)
	var such := int(ceil(noetig + aufst)) + 1
	var cx := int(floor(float(l["x"])))
	var cy := int(floor(float(l["y"])))
	var best := INF
	for dy in range(-such, such + 1):
		for dx in range(-such, such + 1):
			var d := Vector2(dx, dy).length()
			if d >= best or d > such:
				continue
			if String(w.boden.zeichen_bei(cx + dx, cy + dy)) in ["e", "k", "p"]:
				best = d
	if best - aufst < noetig:
		return "Zu nah am Weg: %.0f Felder, nötig %.0f (Umherstreifen %.0f + Angriffsweite %.1f + 2). Weniger umherstreifen oder das Lager weiter weg setzen." % [maxf(0.0, best - aufst), noetig, wert(l, "wandern"), aggro]
	return ""

func _mat(c: Color) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.albedo_color = c
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.no_depth_test = true
	return m

func region_geladen() -> void:
	if daten.is_empty():
		var d = w.quelle.json(DATEI)
		daten = d if d is Dictionary else {"lager": [], "streutiere": []}
		var gj = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/gegner.json"))
		if gj is Dictionary:
			arten = (gj["typen"] as Dictionary).keys()
			arten.sort()
		var o = w.quelle.json("realtime/welt/ortsnamen.json")
		if o is Dictionary:
			for e in o.get("orte", []):
				if String(e.get("art", "")) in ["Stadt", "Dorf"]:
					_orte.append([e["name"], float(e["x"]), float(e["y"])])
			for g in o.get("gebiete", []):
				if String(g.get("art", "")) in ["Stadt", "Dorf", "Gehöft"] and g.has("schrift"):
					_orte.append([g["name"], float(g["schrift"][0]), float(g["schrift"][1])])
		_aggro_lesen()
		var wl = w.quelle.json("realtime/welt/waelle.json")
		var wl_liste: Array = wl if wl is Array else (wl.get("waelle", wl.get("eintraege", [])) if wl is Dictionary else [])
		for e in wl_liste:
			if e is Dictionary and not e.get("bestehend", false) and e.has("ring"):
				_ringe.append(e["ring"])
	gewaehlt = {}
	_zeichnen()

func sichtbar(an: bool) -> void:
	_an = an
	visible = an
	if an:
		_zeichnen()

func _g(x: float, y: float) -> Vector3:
	var gx := x - 6400.0
	var gz := y - 6400.0
	return Vector3(gx, w.haupt._h(gx, gz), gz)

## nur Lager/Tiere in der Nähe der Region (Region + 64 Felder Rand)
func _nah(x: float, y: float) -> bool:
	var r: Dictionary = w.region
	var x0 := float(r["ursprung"][0]) * 32.0 - 64.0
	var y0 := float(r["ursprung"][1]) * 32.0 - 64.0
	return x >= x0 and y >= y0 and x <= x0 + float(r["chunks"][0]) * 32.0 + 128.0 and y <= y0 + float(r["chunks"][1]) * 32.0 + 128.0

func _zeichnen() -> void:
	if not _an:
		return
	for c in _knoten.get_children():
		c.queue_free()
	for i in (daten.get("lager", []) as Array).size():
		var l: Dictionary = daten["lager"][i]
		if not _nah(float(l["x"]), float(l["y"])):
			continue
		var wahl: bool = gewaehlt.get("liste", "") == "lager" and int(gewaehlt.get("i", -1)) == i
		var n := 0
		for a in l.get("g", {}):
			n += int(l["g"][a])
		# Kreise: Aufstellung (innen), Umherstreifen (Aufstellung + wandern), Verfolgen (leine)
		var mitte := _g(float(l["x"]), float(l["y"])) + Vector3(0, 0.3, 0)
		var aufst := aufstellung(l)
		var ring := _kreis(mitte, maxf(aufst, 0.8), 0.25 if not wahl else 0.4, _mat_wahl if wahl else _mat_lager)
		for v in feste_plaetze(l):
			var pk := MeshInstance3D.new()
			var pm := SphereMesh.new()
			pm.radius = 0.35
			pm.height = 0.7
			pk.mesh = pm
			pk.material_override = _mat_wahl if wahl else _mat_lager
			pk.position = _g(float(l["x"]) + float(v[0]), float(l["y"]) + float(v[1])) + Vector3(0, 0.5, 0)
			_knoten.add_child(pk)
		if wahl:
			_kreis(mitte, aufst + wert(l, "wandern"), 0.15, _mat_streif)
			_kreis(mitte, wert(l, "leine"), 0.12, _mat_leine)
		var t := Label3D.new()
		t.text = "%s (%d)\n%s" % [l.get("name", "Lager"), n, _arten_text(l)]
		t.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		t.no_depth_test = true
		t.font_size = 48
		t.pixel_size = 0.02
		t.outline_size = 10
		t.modulate = Color(1, 1, 0.6) if wahl else Color(1, 0.85, 0.8)
		t.position = ring.position + Vector3(0, 3.0, 0)
		_knoten.add_child(t)
	for i in (daten.get("streutiere", []) as Array).size():
		var s: Dictionary = daten["streutiere"][i]
		if not _nah(float(s["x"]), float(s["y"])):
			continue
		var wahl: bool = gewaehlt.get("liste", "") == "streutiere" and int(gewaehlt.get("i", -1)) == i
		var k := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = 0.6
		sm.height = 1.2
		k.mesh = sm
		k.material_override = _mat_wahl if wahl else _mat_tier
		k.position = _g(float(s["x"]), float(s["y"])) + Vector3(0, 0.8, 0)
		_knoten.add_child(k)
		var t := Label3D.new()
		t.text = String(s.get("art", ""))
		t.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		t.no_depth_test = true
		t.font_size = 36
		t.pixel_size = 0.02
		t.outline_size = 8
		t.position = k.position + Vector3(0, 1.2, 0)
		_knoten.add_child(t)
	_leiste_fuellen()

func _arten_text(l: Dictionary) -> String:
	var t: PackedStringArray = []
	for a in l.get("g", {}):
		t.append("%d× %s" % [int(l["g"][a]), a])
	return ", ".join(t)

# ───────────────────────── Treffer und Eingabe ─────────────────────────
func _treffer(px: Vector2) -> Dictionary:
	var cam: Camera3D = w.kamera.cam
	var best := {}
	var bd := 40.0
	for liste in ["lager", "streutiere"]:
		for i in (daten.get(liste, []) as Array).size():
			var e: Dictionary = daten[liste][i]
			if not _nah(float(e["x"]), float(e["y"])):
				continue
			var p := _g(float(e["x"]), float(e["y"]))
			if cam.is_position_behind(p):
				continue
			var d := cam.unproject_position(p).distance_to(px)
			if d < bd:
				bd = d
				best = {"liste": liste, "i": i}
	return best

func eingabe(ev: InputEvent) -> bool:
	if ev is InputEventMouseMotion and _ziehen:
		var p = w.boden_treffer((ev as InputEventMouseMotion).position)
		if p != null:
			var e: Dictionary = daten[gewaehlt["liste"]][gewaehlt["i"]]
			e["x"] = int(roundf(p.x + 6400.0))
			e["y"] = int(roundf(p.z + 6400.0))
			_zeichnen()
		return true
	if not (ev is InputEventMouseButton and (ev as InputEventMouseButton).button_index == MOUSE_BUTTON_LEFT):
		return false
	var mb := ev as InputEventMouseButton
	if not mb.pressed:
		if _ziehen:
			_ziehen = false
			var e: Dictionary = daten[gewaehlt["liste"]][gewaehlt["i"]]
			var neu := e.duplicate(true)
			if neu != _ziehen_vorher:
				_eintrag_roh(gewaehlt["liste"], gewaehlt["i"], _ziehen_vorher)
				_eintrag_setzen(gewaehlt["liste"], gewaehlt["i"], neu, "Lager verschieben")
		return true
	var p = w.boden_treffer(mb.position)
	if _neu != "" and p != null:
		var x := int(roundf(p.x + 6400.0))
		var y := int(roundf(p.z + 6400.0))
		if _neu == "lager":
			var vorbild := _naechstes_lager(x, y)
			var nr := 0
			for l in daten["lager"]:
				nr = maxi(nr, int(l.get("nr", 0)))
			_einfuegen("lager", {"nr": nr + 1, "name": "Neues Lager", "reg": vorbild.get("reg", ""), "x": x, "y": y,
				"g": (vorbild.get("g", {"wolf": 6}) as Dictionary).duplicate(), "st": (vorbild.get("st", [1, 5]) as Array).duplicate()})
		else:
			_einfuegen("streutiere", {"x": x, "y": y, "art": "feldhase"})
		_neu = ""
		return true
	gewaehlt = _treffer(mb.position)
	if not gewaehlt.is_empty():
		_ziehen = true
		_ziehen_vorher = (daten[gewaehlt["liste"]][gewaehlt["i"]] as Dictionary).duplicate(true)
	_zeichnen()
	return true

func _naechstes_lager(x: int, y: int) -> Dictionary:
	var best := {}
	var bd := INF
	for l in daten.get("lager", []):
		var d := Vector2(float(l["x"]) - x, float(l["y"]) - y).length()
		if d < bd:
			bd = d
			best = l
	return best

func loeschen() -> void:
	if gewaehlt.is_empty():
		return
	var liste: String = gewaehlt["liste"]
	var i: int = gewaehlt["i"]
	var alt: Dictionary = (daten[liste][i] as Dictionary).duplicate(true)
	w.undo.create_action("Lager löschen")
	w.undo.add_do_method(_entfernen_roh.bind(liste, i))
	w.undo.add_undo_method(_einfuegen_roh.bind(liste, i, alt))
	w.undo.commit_action()

func abbrechen() -> void:
	_neu = ""
	_ziehen = false

# ───────────────────────── Änderungen (mit Rückgängig) ─────────────────────────
func _eintrag_setzen(liste: String, i: int, neu: Dictionary, name: String) -> void:
	var alt: Dictionary = (daten[liste][i] as Dictionary).duplicate(true)
	w.undo.create_action(name)
	w.undo.add_do_method(_eintrag_roh.bind(liste, i, neu.duplicate(true)))
	w.undo.add_undo_method(_eintrag_roh.bind(liste, i, alt))
	w.undo.commit_action()

func _eintrag_roh(liste: String, i: int, werte: Dictionary) -> void:
	var e: Dictionary = daten[liste][i]
	e.clear()
	e.merge(werte.duplicate(true))
	_geaendert()

func _einfuegen(liste: String, e: Dictionary) -> void:
	var i: int = (daten[liste] as Array).size()
	w.undo.create_action("Neues Lager" if liste == "lager" else "Neues Tier")
	w.undo.add_do_method(_einfuegen_roh.bind(liste, i, e))
	w.undo.add_undo_method(_entfernen_roh.bind(liste, i))
	w.undo.commit_action()
	gewaehlt = {"liste": liste, "i": i}
	_zeichnen()

func _einfuegen_roh(liste: String, i: int, e: Dictionary) -> void:
	(daten[liste] as Array).insert(i, e.duplicate(true))
	_geaendert()

func _entfernen_roh(liste: String, i: int) -> void:
	(daten[liste] as Array).remove_at(i)
	gewaehlt = {}
	_geaendert()

func _geaendert() -> void:
	_schmutzig = true
	w.geaendert_markieren()
	_zeichnen()

func speichern() -> void:
	if not _schmutzig:
		return
	w.quelle.json_schreiben(DATEI, daten, "Gegnerlager")
	_schmutzig = false

# ───────────────────────── Werkzeug-Leiste ─────────────────────────
func ui_bauen(c: VBoxContainer) -> void:
	var t := Label.new()
	t.text = "Gegnerlager"
	t.add_theme_font_size_override("font_size", 16)
	c.add_child(t)
	var h := Label.new()
	h.text = "Rot = Lager, gelb = einzelne Tiere.\nAnklicken = wählen, ziehen = verschieben, Entf = löschen."
	h.autowrap_mode = TextServer.AUTOWRAP_WORD
	h.custom_minimum_size.x = 220
	c.add_child(h)
	var reihe := HBoxContainer.new()
	reihe.add_child(_k("Neues Lager", func(): _neu = "lager"; w.ui.meldung("In die Welt klicken, wo das Lager hin soll.")))
	reihe.add_child(_k("Neues Tier", func(): _neu = "tier"; w.ui.meldung("In die Welt klicken, wo das Tier hin soll.")))
	c.add_child(reihe)
	_leiste = VBoxContainer.new()
	_leiste.size_flags_vertical = Control.SIZE_EXPAND_FILL
	c.add_child(_leiste)
	_leiste_fuellen()

func _leiste_fuellen() -> void:
	if _leiste == null or not is_instance_valid(_leiste):
		return
	for k in _leiste.get_children():
		k.queue_free()
	if gewaehlt.is_empty():
		var l := Label.new()
		l.text = "Nichts gewählt."
		_leiste.add_child(l)
		return
	var liste: String = gewaehlt["liste"]
	var i: int = gewaehlt["i"]
	var e: Dictionary = daten[liste][i]
	if liste == "streutiere":
		_leiste.add_child(_titel("Einzelnes Tier"))
		_leiste.add_child(_arten_wahl(String(e.get("art", "")), func(a):
			var neu := e.duplicate(true); neu["art"] = a
			_eintrag_setzen(liste, i, neu, "Tierart")))
		return
	_leiste.add_child(_titel("Lager Nr. %s" % str(e.get("nr", ""))))
	var name := LineEdit.new()
	name.text = String(e.get("name", ""))
	name.text_submitted.connect(func(s):
		var neu := e.duplicate(true); neu["name"] = s
		_eintrag_setzen(liste, i, neu, "Lagername"))
	_leiste.add_child(name)
	var g := GridContainer.new()
	g.columns = 3
	_leiste.add_child(g)
	for a in e.get("g", {}):
		var l := Label.new()
		l.text = a
		g.add_child(l)
		var sp := SpinBox.new()
		sp.min_value = 1
		sp.max_value = 20
		sp.value = int(e["g"][a])
		var art: String = a
		sp.value_changed.connect(func(v):
			var neu := e.duplicate(true); neu["g"][art] = int(v)
			_eintrag_setzen(liste, i, neu, "Anzahl"))
		g.add_child(sp)
		g.add_child(_k("✕", func():
			var neu := e.duplicate(true); (neu["g"] as Dictionary).erase(art)
			_eintrag_setzen(liste, i, neu, "Art entfernen")))
	_leiste.add_child(_arten_wahl("", func(a):
		if a == "" or (e["g"] as Dictionary).has(a):
			return
		var neu := e.duplicate(true); neu["g"][a] = 4
		_eintrag_setzen(liste, i, neu, "Art dazu"), "+ Gegnerart dazu"))
	# Stufe: Feld ausgeblendet (Nutzer 15.12. „Stufe weg“), der Wert in lager.json bleibt unverändert
	for k in ["radius", "wandern", "leine"]:
		var zeile := VBoxContainer.new()
		var kopf := Label.new()
		kopf.text = "%s: %s Felder%s" % [REGLER[k][0], str(wert(e, k)), "" if e.has(k) else " (Standard)"]
		kopf.tooltip_text = REGLER[k][3]
		kopf.autowrap_mode = TextServer.AUTOWRAP_WORD
		kopf.custom_minimum_size.x = 240
		zeile.add_child(kopf)
		var rg := HSlider.new()
		rg.min_value = REGLER[k][1]
		rg.max_value = REGLER[k][2]
		rg.step = 0.5
		rg.value = wert(e, k)
		rg.custom_minimum_size.x = 240
		rg.focus_mode = Control.FOCUS_NONE
		rg.tooltip_text = REGLER[k][3]
		var kk: String = k
		rg.value_changed.connect(func(v): kopf.text = "%s: %s Felder" % [REGLER[kk][0], str(v)])
		rg.drag_ended.connect(func(geaendert):
			if not geaendert:
				return
			var neu := e.duplicate(true)
			neu[kk] = rg.value if fmod(rg.value, 1.0) != 0.0 else int(rg.value)
			_eintrag_setzen(liste, i, neu, REGLER[kk][0]))
		zeile.add_child(rg)
		_leiste.add_child(zeile)
	if e.has("radius") or e.has("wandern") or e.has("leine"):
		_leiste.add_child(_k("Regler auf Standard", func():
			var neu := e.duplicate(true)
			for k in ["radius", "wandern", "leine"]:
				neu.erase(k)
			_eintrag_setzen(liste, i, neu, "Regler zurück")))
	var ww := weg_warnung(e)
	if ww != "":
		var wl := Label.new()
		wl.text = "⚠ " + ww
		wl.modulate = Color(1, 0.7, 0.4)
		wl.autowrap_mode = TextServer.AUTOWRAP_WORD
		wl.custom_minimum_size.x = 220
		_leiste.add_child(wl)
	var legende := Label.new()
	legende.text = "Kreise: rot = Aufstellung, orange = Umherstreifen, lila = Verfolgen."
	legende.modulate = Color(1, 1, 1, 0.6)
	legende.autowrap_mode = TextServer.AUTOWRAP_WORD
	legende.custom_minimum_size.x = 220
	_leiste.add_child(legende)
	var n := 0
	for a in e.get("g", {}):
		n += int(e["g"][a])
	var hw := Label.new()
	hw.text = "%d Gegner (Lagerplan: 6–12 je Lager)" % n
	hw.modulate = Color(1, 0.6, 0.5) if (n < 6 or n > 12) else Color(1, 1, 1, 0.7)
	_leiste.add_child(hw)
	for f in regeln(e):
		var fl := Label.new()
		fl.text = "✖ " + f
		fl.modulate = Color(1, 0.55, 0.5)
		fl.autowrap_mode = TextServer.AUTOWRAP_WORD
		_leiste.add_child(fl)

## Regeln wie test/welt-lager.test.mjs: ≥ 60 Felder von jedem Ort, ≥ 10 von den neuen Wällen, 6–12 Gegner
func regeln(l: Dictionary) -> Array:
	var aus: Array = []
	if l.has("quest") or l.has("plaetze"):   # Quest- und feste Lager stehen bewusst an Orten
		return aus
	for o in _orte:
		var d := Vector2(float(l["x"]) - o[1], float(l["y"]) - o[2]).length()
		if d < 60.0:
			aus.append("nur %d Felder von %s (mind. 60)" % [int(d), o[0]])
	for r in _ringe:
		if float(l["x"]) > float(r[0]) - 10 and float(l["x"]) < float(r[2]) + 10 and float(l["y"]) > float(r[1]) - 10 and float(l["y"]) < float(r[3]) + 10:
			aus.append("im oder am Wall")
			break
	return aus

func _arten_wahl(jetzt: String, f: Callable, leer := "") -> OptionButton:
	var o := OptionButton.new()
	o.focus_mode = Control.FOCUS_NONE
	if leer != "":
		o.add_item(leer)
	for a in arten:
		o.add_item(a)
		if a == jetzt:
			o.select(o.item_count - 1)
	o.item_selected.connect(func(k): f.call("" if (leer != "" and k == 0) else o.get_item_text(k)))
	return o

func _titel(t: String) -> Label:
	var l := Label.new()
	l.text = t
	l.add_theme_font_size_override("font_size", 15)
	return l

func _k(text: String, f: Callable) -> Button:
	var b := Button.new()
	b.text = text
	b.focus_mode = Control.FOCUS_NONE
	b.pressed.connect(f)
	return b
