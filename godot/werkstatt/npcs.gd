extends Node3D
## NPCs in der Werkstatt.
## Bearbeitbar: die Bewohner und Wachen der Region (regionen/<r>/spiel.json → "figuren": id, rolle, figur, x, y, links) – setzen, verschieben, löschen.
## Nur Anzeige (grau beschriftet): Händler (realtime/shared/laeden.ts) und Quest-Figuren (realtime/shared/quests.ts) aus netz/npcs.json –
## die stehen im Code der Rollen Systeme bzw. Quests; Verschieben dort nur nach Absprache.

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
	for id in feste:
		var e: Dictionary = feste[id]
		var p := Vector2(float(e["x"]), float(e["y"]))
		if not rect.has_point(p):
			continue
		var wo := "Händler (laeden.ts)" if e.has("laden") else "Quest (quests.ts)"
		_figur(_art(String(e.get("art", "npc")).replace("npc.", "")), Vector3(p.x, w.haupt._h(p.x, p.y), p.y), float(e.get("blick", 0.0)), "%s\n%s" % [e.get("name", id), wo], Color(0.8, 0.8, 0.8))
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

func eingabe(ev: InputEvent) -> bool:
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
	if gewaehlt >= 0:
		_ziehen = true
		_ziehen_vorher = (_liste()[gewaehlt] as Dictionary).duplicate(true)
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

func speichern() -> void:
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
	h.text = "Grün = Bewohner und Wachen dieser Region (bearbeitbar).\nGrau = Händler und Quest-Figuren (nur Anzeige, stehen im Spielcode).\nFigur unten wählen und in die Welt klicken."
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
