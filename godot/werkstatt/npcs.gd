extends Node3D
## NPCs in der Werkstatt.
## Bearbeitbar: die Bewohner und Wachen der Region (regionen/<r>/spiel.json → "figuren": id, rolle, figur, x, y, links) – setzen, verschieben, löschen.
## Händler und Quest-Figuren (Entscheidung des Nutzers 15.12.): verschiebbar und drehbar über realtime/welt/npc_orte.json (Systeme, #439):
##   laeden: {laden-id: {x, y, blick: [bx, by], vor: [x, y]}}, figuren: {figur-id: {x, y, blick}} in Weltfeldern; vor wandert mit.
##   Die Liste, wer wo steht, kommt aus netz/npcs.json (Händler „laden_<id>“, Quest-Figuren mit ihrer id). Prüfung: test/npc-orte.test.mjs.

var w
var spiel: Dictionary = {}       ## spiel.json der Region
var feste: Dictionary = {}       ## netz/npcs.json (id -> {art, name, x, y, laden|quest})
var figuren_arten: Array = []    ## bekannte Werte für „figur“ (aus allen spiel.json)
var gewaehlt := -1               ## Index in spiel["figuren"]
var _neu := ""
var _ziehen := false
var _ziehen_vorher := {}
var _schmutzig := false
var _an := false
var _knoten: Node3D
var _leiste: VBoxContainer
var _modelle := {}               ## Index -> Node3D
const ORTE := "realtime/welt/npc_orte.json"
var orte: Dictionary = {}        ## npc_orte.json
var _orte_schmutzig := false
var fest_wahl := {}              ## {"art": "laeden"|"figuren", "id": String}
var _feste_knoten := {}          ## "art/id" -> Node3D
var _orte_vorher := {}

func _init(werkstatt) -> void:
	w = werkstatt

func _ready() -> void:
	_knoten = Node3D.new()
	add_child(_knoten)
	visible = false
	var f := FileAccess.open("res://netz/npcs.json", FileAccess.READ)
	if f != null:
		var d = JSON.parse_string(f.get_as_text())
		if d is Dictionary:
			feste = d

func region_geladen() -> void:
	if figuren_arten.is_empty():
		var s := {}
		for r in w.quelle.regionen():
			var sp = w.quelle.json("realtime/welt/regionen/%s/spiel.json" % r["id"])
			if sp is Dictionary:
				for fg in sp.get("figuren", []):
					s[String(fg.get("figur", ""))] = true
		figuren_arten = s.keys()
		figuren_arten.sort()
	if orte.is_empty():
		var o = w.quelle.json(ORTE)
		orte = o if o is Dictionary else {}
	fest_wahl = {}
	var d = w.quelle.json(w.region_pfad("spiel.json"))
	spiel = d if d is Dictionary else {}
	_schmutzig = false
	gewaehlt = -1
	_zeichnen()

func sichtbar(an: bool) -> void:
	_an = an
	visible = an
	if an:
		_zeichnen()

func _liste() -> Array:
	if not spiel.has("figuren"):
		spiel["figuren"] = []
	return spiel["figuren"]

func _art(figur: String) -> String:
	if figur == "wache":
		return "stadtwache3d"
	for a in ["npc_" + figur, figur + "3d", figur]:
		if w.haupt.FIG.has(a):
			return a
		if ResourceLoader.exists("res://modelle/figuren/%s.glb" % a):
			w.haupt.FIG[a] = {"pfad": "res://modelle/figuren/%s.glb" % a, "h": 2.0, "tempo": 2.0, "ruhe": "ruhe", "lauf": "gehen"}
			return a
	return "npc_marktfrau"

func _figur(art: String, pos: Vector3, blick: float, text: String, farbe: Color) -> Node3D:
	var fg: Dictionary = w.haupt._figur_bauen(art)
	var n: Node3D = fg["wurzel"]
	n.position = pos
	n.rotation.y = blick
	_knoten.add_child(n)
	if fg.has("ap") and fg["ap"] != null:
		w.haupt._anim(fg, "ruhe")
	var t := Label3D.new()
	t.text = text
	t.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	t.no_depth_test = true
	t.font_size = 36
	t.pixel_size = 0.011
	t.outline_size = 8
	t.modulate = farbe
	t.position = Vector3(0, 2.4, 0)
	n.add_child(t)
	return n

func _zeichnen() -> void:
	if not _an:
		return
	for c in _knoten.get_children():
		c.queue_free()
	_modelle.clear()
	var r: Dictionary = w.region
	var rect := Rect2(w.ox, w.oz, float(r["chunks"][0]) * 32.0, float(r["chunks"][1]) * 32.0).grow(16.0)
	_feste_knoten.clear()
	for id in feste:
		var e: Dictionary = feste[id]
		var p := Vector2(float(e["x"]), float(e["y"]))
		var blick := float(e.get("blick", 0.0))
		var ort := _ort_von(id)
		var farbe := Color(0.8, 0.8, 0.8)
		if not ort.is_empty():
			var o: Dictionary = orte[ort["art"]][ort["id"]]
			p = Vector2(float(o["x"]) - 6400.0, float(o["y"]) - 6400.0)
			blick = atan2(float(o["blick"][0]), float(o["blick"][1]))
			farbe = Color(1, 1, 0.5) if fest_wahl == ort else Color(1, 0.75, 0.45)
		if not rect.has_point(p):
			continue
		var wo := "Händler" if e.has("laden") else "Quest-Figur"
		var n := _figur(_art(String(e.get("art", "npc")).replace("npc.", "")), Vector3(p.x, w.haupt._h(p.x, p.y), p.y), blick, "%s\n%s" % [e.get("name", id), wo], farbe)
		if not ort.is_empty():
			_feste_knoten[ort["art"] + "/" + ort["id"]] = n
	var liste := _liste()
	for i in liste.size():
		var e: Dictionary = liste[i]
		var x: float = w.ox + float(e["x"])
		var z: float = w.oz + float(e["y"])
		var wahl := i == gewaehlt
		_modelle[i] = _figur(_art(String(e.get("figur", ""))), Vector3(x, w.haupt._h(x, z), z), PI if e.get("links", false) else 0.0,
			"%s\n%s" % [e.get("id", ""), e.get("rolle", "")], Color(1, 1, 0.5) if wahl else Color(0.7, 1, 0.75))
	_leiste_fuellen()

# ───────────────────────── Eingabe ─────────────────────────
func _treffer(px: Vector2) -> int:
	var cam: Camera3D = w.kamera.cam
	var best := -1
	var bd := 30.0
	for i in _modelle:
		var p: Vector3 = (_modelle[i] as Node3D).position + Vector3(0, 1.0, 0)
		if cam.is_position_behind(p):
			continue
		var d := cam.unproject_position(p).distance_to(px)
		if d < bd:
			bd = d
			best = i
	return best

## Eintrag in npc_orte.json zu einer id aus netz/npcs.json
func _ort_von(id: String) -> Dictionary:
	if id.begins_with("laden_") and orte.get("laeden", {}).has(id.substr(6)):
		return {"art": "laeden", "id": id.substr(6)}
	if orte.get("figuren", {}).has(id):
		return {"art": "figuren", "id": id}
	return {}

func _fest_treffer(px: Vector2) -> Dictionary:
	var cam: Camera3D = w.kamera.cam
	var best := {}
	var bd := 30.0
	for k in _feste_knoten:
		var p: Vector3 = (_feste_knoten[k] as Node3D).position + Vector3(0, 1.0, 0)
		if cam.is_position_behind(p):
			continue
		var d := cam.unproject_position(p).distance_to(px)
		if d < bd:
			bd = d
			best = {"art": String(k).get_slice("/", 0), "id": String(k).get_slice("/", 1)}
	return best

func _fest_eingabe(ev: InputEvent) -> bool:
	if ev is InputEventMouseMotion and _ziehen and not fest_wahl.is_empty():
		var p = w.boden_treffer((ev as InputEventMouseMotion).position)
		if p != null:
			var o: Dictionary = orte[fest_wahl["art"]][fest_wahl["id"]]
			var nx := snappedf(p.x + 6400.0, 0.1)
			var ny := snappedf(p.z + 6400.0, 0.1)
			if o.has("vor"):
				o["vor"] = [snappedf(float(o["vor"][0]) + nx - float(o["x"]), 0.1), snappedf(float(o["vor"][1]) + ny - float(o["y"]), 0.1)]
			o["x"] = nx
			o["y"] = ny
			var n: Node3D = _feste_knoten.get(fest_wahl["art"] + "/" + fest_wahl["id"])
			if n != null:
				n.position = Vector3(p.x, w.haupt._h(p.x, p.z), p.z)
		return true
	if ev is InputEventMouseButton and not (ev as InputEventMouseButton).pressed and _ziehen and not fest_wahl.is_empty():
		_ziehen = false
		_orte_aenderung(_orte_vorher, "NPC verschieben")
		return true
	return false

## Undo über Schnappschuss von npc_orte.json
func _orte_aenderung(vorher: Dictionary, name: String) -> void:
	var nachher := orte.duplicate(true)
	if nachher == vorher:
		_zeichnen()
		return
	w.undo.create_action(name)
	w.undo.add_do_method(_orte_setzen.bind(nachher))
	w.undo.add_undo_method(_orte_setzen.bind(vorher))
	w.undo.commit_action()

func _orte_setzen(d: Dictionary) -> void:
	orte = d.duplicate(true)
	_orte_schmutzig = true
	w.geaendert_markieren()
	_zeichnen()

## Blick um 90° drehen (Kundenstelle dreht mit)
func fest_drehen() -> void:
	if fest_wahl.is_empty():
		return
	var vorher := orte.duplicate(true)
	var o: Dictionary = orte[fest_wahl["art"]][fest_wahl["id"]]
	var b: Array = o["blick"]
	o["blick"] = [-float(b[1]), float(b[0])]
	if o.has("vor"):
		var dx := float(o["vor"][0]) - float(o["x"])
		var dy := float(o["vor"][1]) - float(o["y"])
		o["vor"] = [snappedf(float(o["x"]) - dy, 0.1), snappedf(float(o["y"]) + dx, 0.1)]
	_orte_aenderung(vorher, "NPC drehen")

func eingabe(ev: InputEvent) -> bool:
	if _fest_eingabe(ev):
		return true
	if ev is InputEventMouseMotion and _ziehen:
		var p = w.boden_treffer((ev as InputEventMouseMotion).position)
		if p != null:
			var e: Dictionary = _liste()[gewaehlt]
			e["x"] = snappedf(p.x - w.ox, 0.1)
			e["y"] = snappedf(p.z - w.oz, 0.1)
			(_modelle[gewaehlt] as Node3D).position = Vector3(p.x, w.haupt._h(p.x, p.z), p.z)
		return true
	if not (ev is InputEventMouseButton and (ev as InputEventMouseButton).button_index == MOUSE_BUTTON_LEFT):
		return false
	var mb := ev as InputEventMouseButton
	if not mb.pressed:
		if _ziehen:
			_ziehen = false
			var neu: Dictionary = (_liste()[gewaehlt] as Dictionary).duplicate(true)
			if neu != _ziehen_vorher:
				_eintrag_roh(gewaehlt, _ziehen_vorher)
				_eintrag_setzen(gewaehlt, neu, "NPC verschieben")
		return true
	var p = w.boden_treffer(mb.position)
	if _neu != "" and p != null:
		var n := 0
		for e in _liste():
			var id := String(e.get("id", ""))
			if id.begins_with("ws_npc_") and id.substr(7).is_valid_int():
				n = maxi(n, int(id.substr(7)))
		_einfuegen({"id": "ws_npc_%d" % (n + 1), "rolle": "npc", "figur": _neu, "x": snappedf(p.x - w.ox, 0.1), "y": snappedf(p.z - w.oz, 0.1)})
		_neu = ""
		return true
	gewaehlt = _treffer(mb.position)
	fest_wahl = {}
	if gewaehlt >= 0:
		_ziehen = true
		_ziehen_vorher = (_liste()[gewaehlt] as Dictionary).duplicate(true)
	else:
		fest_wahl = _fest_treffer(mb.position)
		if not fest_wahl.is_empty():
			_ziehen = true
			_orte_vorher = orte.duplicate(true)
	_zeichnen()
	return true

func loeschen() -> void:
	if gewaehlt < 0:
		return
	var i := gewaehlt
	var alt: Dictionary = (_liste()[i] as Dictionary).duplicate(true)
	w.undo.create_action("NPC löschen")
	w.undo.add_do_method(_entfernen_roh.bind(i))
	w.undo.add_undo_method(_einfuegen_roh.bind(i, alt))
	w.undo.commit_action()

func abbrechen() -> void:
	_neu = ""
	_ziehen = false

func _eintrag_setzen(i: int, neu: Dictionary, name: String) -> void:
	var alt: Dictionary = (_liste()[i] as Dictionary).duplicate(true)
	w.undo.create_action(name)
	w.undo.add_do_method(_eintrag_roh.bind(i, neu.duplicate(true)))
	w.undo.add_undo_method(_eintrag_roh.bind(i, alt))
	w.undo.commit_action()

func _eintrag_roh(i: int, werte: Dictionary) -> void:
	var e: Dictionary = _liste()[i]
	e.clear()
	e.merge(werte.duplicate(true))
	_geaendert()

func _einfuegen(e: Dictionary) -> void:
	var i := _liste().size()
	w.undo.create_action("NPC setzen")
	w.undo.add_do_method(_einfuegen_roh.bind(i, e))
	w.undo.add_undo_method(_entfernen_roh.bind(i))
	w.undo.commit_action()
	gewaehlt = i
	_zeichnen()

func _einfuegen_roh(i: int, e: Dictionary) -> void:
	_liste().insert(i, e.duplicate(true))
	_geaendert()

func _entfernen_roh(i: int) -> void:
	_liste().remove_at(i)
	gewaehlt = -1
	_geaendert()

func _geaendert() -> void:
	_schmutzig = true
	w.geaendert_markieren()
	_zeichnen()

func _orte_speichern() -> void:
	if not _orte_schmutzig or orte.is_empty():
		return
	var Q = preload("res://werkstatt/quelle.gd")
	var alt: String = w.quelle.text(ORTE)
	var bekannt := {}
	for z in alt.split("\n"):
		var t := z.strip_edges().trim_suffix(",")
		var i := t.find("\": {")
		if t.begins_with("\"") and i > 0 and t.ends_with("}"):
			var e = JSON.parse_string(t.substr(i + 3))
			if e is Dictionary:
				bekannt[t.substr(0, i + 1) + Q._kompakt(e)] = t
	var teile: PackedStringArray = []
	for k in orte:
		if k == "laeden" or k == "figuren":
			var zeilen: PackedStringArray = []
			for id in orte[k]:
				var neu := JSON.stringify(String(id)) + ": " + Q._kompakt(orte[k][id])
				zeilen.append("  " + String(bekannt.get(JSON.stringify(String(id)) + Q._kompakt(orte[k][id]), neu)))
			teile.append(" %s: {\n%s\n }" % [JSON.stringify(k), ",\n".join(zeilen)])
		else:
			teile.append(" %s: %s" % [JSON.stringify(k), Q.python_json(orte[k], 1, 1)])
	w.quelle.schreiben(ORTE, "{\n" + ",\n".join(teile) + "\n}\n", "Händler und Quest-Figuren")
	_orte_schmutzig = false

func speichern() -> void:
	_orte_speichern()
	if not _schmutzig or spiel.is_empty():
		return
	w.quelle.json_schreiben(w.region_pfad("spiel.json"), spiel, "NPCs in %s" % w.region.get("name", ""))
	_schmutzig = false

# ───────────────────────── Werkzeug-Leiste ─────────────────────────
func ui_bauen(c: VBoxContainer) -> void:
	var t := Label.new()
	t.text = "NPCs"
	t.add_theme_font_size_override("font_size", 16)
	c.add_child(t)
	var h := Label.new()
	h.text = "Grün = Bewohner und Wachen dieser Region.\nOrange = Händler und Quest-Figuren (verschieben, drehen).\nGrau = ohne Eintrag in npc_orte.json (nur Anzeige).\nNeue Bewohner: Figur unten wählen und in die Welt klicken."
	h.autowrap_mode = TextServer.AUTOWRAP_WORD
	h.custom_minimum_size.x = 220
	c.add_child(h)
	var liste := ItemList.new()
	liste.custom_minimum_size.y = 160
	liste.focus_mode = Control.FOCUS_NONE
	for a in figuren_arten:
		liste.add_item(a)
	liste.item_selected.connect(func(k):
		_neu = liste.get_item_text(k)
		liste.deselect_all()
		w.ui.meldung("„%s“ setzen: in die Welt klicken." % _neu))
	c.add_child(liste)
	_leiste = VBoxContainer.new()
	_leiste.size_flags_vertical = Control.SIZE_EXPAND_FILL
	c.add_child(_leiste)
	_leiste_fuellen()

func _leiste_fuellen() -> void:
	if _leiste == null or not is_instance_valid(_leiste):
		return
	for k in _leiste.get_children():
		k.queue_free()
	if not fest_wahl.is_empty():
		var o: Dictionary = orte[fest_wahl["art"]][fest_wahl["id"]]
		var l0 := Label.new()
		l0.text = "%s „%s“\nWeltfeld %s | %s" % ["Händler" if fest_wahl["art"] == "laeden" else "Quest-Figur", fest_wahl["id"], str(o["x"]), str(o["y"])]
		_leiste.add_child(l0)
		var b := Button.new()
		b.text = "Drehen ↻ (90°)"
		b.focus_mode = Control.FOCUS_NONE
		b.pressed.connect(fest_drehen)
		_leiste.add_child(b)
		var h := Label.new()
		h.text = "Liest der Server: nach dem Merge braucht es „Welt live“." + ("\nDie Kundenstelle wandert mit." if o.has("vor") else "")
		h.autowrap_mode = TextServer.AUTOWRAP_WORD
		h.custom_minimum_size.x = 220
		h.modulate = Color(1, 1, 1, 0.7)
		_leiste.add_child(h)
		return
	if gewaehlt < 0 or gewaehlt >= _liste().size():
		return
	var i := gewaehlt
	var e: Dictionary = _liste()[i]
	var l := Label.new()
	l.text = "%s · %s" % [e.get("id", ""), e.get("figur", "")]
	_leiste.add_child(l)
	var rolle := OptionButton.new()
	rolle.focus_mode = Control.FOCUS_NONE
	for r in ["npc", "wache"]:
		rolle.add_item(r)
		if r == String(e.get("rolle", "npc")):
			rolle.select(rolle.item_count - 1)
	if String(e.get("rolle", "")) == "haendler":
		rolle.add_item("haendler")
		rolle.select(rolle.item_count - 1)
		rolle.disabled = true
	rolle.item_selected.connect(func(k):
		var neu := e.duplicate(true); neu["rolle"] = rolle.get_item_text(k)
		_eintrag_setzen(i, neu, "Rolle"))
	_leiste.add_child(rolle)
	var lk := CheckBox.new()
	lk.text = "Schaut nach links"
	lk.button_pressed = bool(e.get("links", false))
	lk.focus_mode = Control.FOCUS_NONE
	lk.toggled.connect(func(an):
		var neu := e.duplicate(true)
		if an: neu["links"] = true
		else: neu.erase("links")
		_eintrag_setzen(i, neu, "Blickrichtung"))
	_leiste.add_child(lk)
