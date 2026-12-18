extends Node3D
## Wege als Linien (Format wie orte_wegenetz.json: name, breite, zeichen, punkte in Weltfeldern). Die Linien sind nur ein Hilfsmittel der Werkstatt
## und liegen in user://werkstatt/wege.json – ins Spiel kommt der Weg als Bodenzeichen in regionen/<r>/gelaende.txt (Absprache mit Welt 15.12.:
## orte_wegenetz.json und wegenetz.json erzeugt wegenetz.mjs, dort wird nichts eingetragen).
## Punkte ziehen, einfügen (Alt+Klick auf die Linie), löschen (Entf), verlängern (Shift+Klick bei gewähltem Endpunkt), abzweigen (Shift+Klick bei
## gewähltem Mittelpunkt), neuer Weg (Knopf, dann Punkte klicken, Esc/Enter beendet). Der Weg wird zugleich in den Boden gemalt (gelaende.txt),
## wie es die Welt-Skripte tun. Die Wege aus wegenetz.json und orte_wegenetz.json (von Skripten erzeugt) werden grau mitgezeigt.

const DATEI := "user://werkstatt/wege.json"
var w
var daten: Dictionary = {}
var wege: Array = []          ## Einträge von orte_wegenetz.json["wege"] (bearbeitbar)
var fern: Array = []          ## wegenetz.json["wege"] (nur Anzeige)
var gewaehlt := -1            ## Weg
var punkt := -1               ## Punkt im Weg
var _ziehen := false
var _ziehen_vorher: Array = []
var _neu_modus := false
var _linien: MeshInstance3D
var _punkte: MultiMeshInstance3D
var _mat: StandardMaterial3D
var _schmutzig := false
var _gemalt := {}             ## Weg-Index -> {Weltfeld: altes Zeichen} (in dieser Sitzung gemalt)
var _breite_sp: SpinBox
var _art_wahl: OptionButton
var _name_le: LineEdit
var _an := false
var _liste: ItemList

func _init(werkstatt) -> void:
	w = werkstatt

func _ready() -> void:
	_mat = StandardMaterial3D.new()
	_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_mat.vertex_color_use_as_albedo = true
	_mat.no_depth_test = true
	_linien = MeshInstance3D.new()
	_linien.material_override = _mat
	_linien.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_linien)
	_punkte = MultiMeshInstance3D.new()
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_colors = true
	var sm := SphereMesh.new()
	sm.radius = 0.45
	sm.height = 0.9
	mm.mesh = sm
	_punkte.multimesh = mm
	_punkte.material_override = _mat
	add_child(_punkte)
	visible = false

func region_geladen() -> void:
	if daten.is_empty():
		var d = JSON.parse_string(FileAccess.get_file_as_string(DATEI)) if FileAccess.file_exists(DATEI) else null
		daten = d if d is Dictionary else {"wege": []}
		wege = daten.get("wege", [])
		for datei in ["realtime/welt/wegenetz.json", "realtime/welt/orte_wegenetz.json"]:
			var f = w.quelle.json(datei)
			if f is Dictionary:
				fern.append_array(f.get("wege", []))
	gewaehlt = -1
	punkt = -1
	_zeichnen()

func sichtbar(an: bool) -> void:
	_an = an
	visible = an
	if an:
		_zeichnen()

func _g(p: Array) -> Vector3:
	var x := float(p[0]) - 6400.0
	var z := float(p[1]) - 6400.0
	return Vector3(x, w.haupt._h(x, z) + 0.25, z)

func _zeichnen() -> void:
	if not _an:
		return
	var m := ImmediateMesh.new()
	var punkte: Array = []
	var farben: Array = []
	m.surface_begin(Mesh.PRIMITIVE_LINES)
	for f in fern:
		_linie(m, f["punkte"], Color(0.7, 0.7, 0.7, 0.8))
	for i in wege.size():
		var c := Color(1.0, 0.85, 0.3) if i == gewaehlt else Color(0.95, 0.55, 0.2)
		_linie(m, wege[i]["punkte"], c)
		for j in (wege[i]["punkte"] as Array).size():
			punkte.append(_g(wege[i]["punkte"][j]))
			farben.append(Color(1, 1, 1) if (i == gewaehlt and j == punkt) else c)
	m.surface_end()
	_linien.mesh = m
	var mm := _punkte.multimesh
	mm.instance_count = punkte.size()
	for i in punkte.size():
		mm.set_instance_transform(i, Transform3D(Basis.IDENTITY, punkte[i]))
		mm.set_instance_color(i, farben[i])
	_felder_fuellen()

func _linie(m: ImmediateMesh, pk: Array, c: Color) -> void:
	for j in range(1, pk.size()):
		# in Stücke teilen, damit die Linie dem Gelände folgt
		var a: Array = pk[j - 1]
		var b: Array = pk[j]
		var n := maxi(1, int(Vector2(float(b[0]) - float(a[0]), float(b[1]) - float(a[1])).length() / 2.0))
		for k in n:
			var t0 := float(k) / n
			var t1 := float(k + 1) / n
			m.surface_set_color(c)
			m.surface_add_vertex(_g([lerpf(a[0], b[0], t0), lerpf(a[1], b[1], t0)]))
			m.surface_set_color(c)
			m.surface_add_vertex(_g([lerpf(a[0], b[0], t1), lerpf(a[1], b[1], t1)]))

# ───────────────────────── Treffer ─────────────────────────
func _punkt_bei(px: Vector2) -> Vector2i:
	var cam: Camera3D = w.kamera.cam
	var best := Vector2i(-1, -1)
	var bd := 14.0
	for i in wege.size():
		for j in (wege[i]["punkte"] as Array).size():
			var p := _g(wege[i]["punkte"][j])
			if cam.is_position_behind(p):
				continue
			var d := cam.unproject_position(p).distance_to(px)
			if d < bd:
				bd = d
				best = Vector2i(i, j)
	return best

func _strecke_bei(px: Vector2) -> Vector2i:
	var cam: Camera3D = w.kamera.cam
	var best := Vector2i(-1, -1)
	var bd := 10.0
	for i in wege.size():
		var pk: Array = wege[i]["punkte"]
		for j in range(1, pk.size()):
			var a := cam.unproject_position(_g(pk[j - 1]))
			var b := cam.unproject_position(_g(pk[j]))
			var q := Geometry2D.get_closest_point_to_segment(px, a, b)
			if q.distance_to(px) < bd:
				bd = q.distance_to(px)
				best = Vector2i(i, j)
	return best

func _feld(p: Vector3) -> Array:
	var r: float = w.raster if w.raster > 0.0 else 0.1
	return [snappedf(p.x + 6400.0, maxf(1.0, r) if w.raster > 0.0 else 0.1), snappedf(p.z + 6400.0, maxf(1.0, r) if w.raster > 0.0 else 0.1)]

# ───────────────────────── Eingabe ─────────────────────────
func eingabe(ev: InputEvent) -> bool:
	if ev is InputEventMouseMotion and _ziehen:
		var p = w.boden_treffer((ev as InputEventMouseMotion).position)
		if p != null:
			wege[gewaehlt]["punkte"][punkt] = _feld(p)
			_zeichnen()
		return true
	if ev is InputEventKey and ev.pressed and ((ev as InputEventKey).keycode == KEY_ENTER or (ev as InputEventKey).keycode == KEY_KP_ENTER):
		abbrechen()
		return true
	if not (ev is InputEventMouseButton and (ev as InputEventMouseButton).button_index == MOUSE_BUTTON_LEFT):
		return false
	var mb := ev as InputEventMouseButton
	if not mb.pressed:
		if _ziehen:
			_ziehen = false
			var neu: Array = (wege[gewaehlt]["punkte"] as Array).duplicate(true)
			if neu != _ziehen_vorher:
				wege[gewaehlt]["punkte"] = _ziehen_vorher
				_punkte_setzen(gewaehlt, neu, "Wegpunkt verschieben")
		return true
	var p = w.boden_treffer(mb.position)
	if _neu_modus:
		if p != null:
			var pk: Array = (wege[gewaehlt]["punkte"] as Array).duplicate(true)
			pk.append(_feld(p))
			punkt = pk.size() - 1
			_punkte_setzen(gewaehlt, pk, "Wegpunkt setzen")
		return true
	if mb.shift_pressed and gewaehlt >= 0 and punkt >= 0 and p != null:
		var pk: Array = (wege[gewaehlt]["punkte"] as Array).duplicate(true)
		if punkt == pk.size() - 1:
			pk.append(_feld(p)); punkt = pk.size() - 1
			_punkte_setzen(gewaehlt, pk, "Weg verlängern")
		elif punkt == 0:
			pk.insert(0, _feld(p))
			_punkte_setzen(gewaehlt, pk, "Weg verlängern")
		else:
			var w0: Dictionary = wege[gewaehlt]
			_weg_neu({"name": "Abzweig von " + String(w0.get("name", "")), "breite": w0.get("breite", 2), "zeichen": w0.get("zeichen", "k"), "punkte": [pk[punkt], _feld(p)]})
		return true
	if mb.alt_pressed:
		var s := _strecke_bei(mb.position)
		if s.x >= 0 and p != null:
			var pk: Array = (wege[s.x]["punkte"] as Array).duplicate(true)
			pk.insert(s.y, _feld(p))
			gewaehlt = s.x
			punkt = s.y
			_punkte_setzen(s.x, pk, "Wegpunkt einfügen")
		return true
	var t := _punkt_bei(mb.position)
	if t.x >= 0:
		gewaehlt = t.x
		punkt = t.y
		_ziehen = true
		_ziehen_vorher = (wege[gewaehlt]["punkte"] as Array).duplicate(true)
	else:
		var s := _strecke_bei(mb.position)
		gewaehlt = s.x
		punkt = -1
	_zeichnen()
	return true

func abbrechen() -> void:
	_neu_modus = false
	_ziehen = false

func punkt_loeschen() -> void:
	if gewaehlt < 0:
		return
	var pk: Array = (wege[gewaehlt]["punkte"] as Array).duplicate(true)
	if punkt >= 0 and pk.size() > 2:
		pk.remove_at(punkt)
		punkt = mini(punkt, pk.size() - 1)
		_punkte_setzen(gewaehlt, pk, "Wegpunkt löschen")
	else:
		var alt: Dictionary = wege[gewaehlt].duplicate(true)
		var i := gewaehlt
		w.undo.create_action("Weg löschen")
		w.undo.add_do_method(_weg_entfernen.bind(i))
		w.undo.add_undo_method(_weg_einsetzen.bind(i, alt))
		w.undo.commit_action()

# ───────────────────────── Änderungen (mit Rückgängig) ─────────────────────────
func _punkte_setzen(i: int, pk: Array, name: String) -> void:
	var alt: Array = (wege[i]["punkte"] as Array).duplicate(true)
	w.undo.create_action(name)
	w.undo.add_do_method(_punkte_roh.bind(i, pk))
	w.undo.add_undo_method(_punkte_roh.bind(i, alt))
	w.undo.commit_action()

func _punkte_roh(i: int, pk: Array) -> void:
	if i >= wege.size():
		return
	wege[i]["punkte"] = pk.duplicate(true)
	_neu_malen(i)
	_schmutzig = true
	w.geaendert_markieren()
	_zeichnen()

func _eigenschaft(i: int, schluessel: String, wert) -> void:
	var alt = wege[i].get(schluessel)
	w.undo.create_action("Weg ändern")
	w.undo.add_do_method(_eigenschaft_roh.bind(i, schluessel, wert))
	w.undo.add_undo_method(_eigenschaft_roh.bind(i, schluessel, alt))
	w.undo.commit_action()

func _eigenschaft_roh(i: int, schluessel: String, wert) -> void:
	wege[i][schluessel] = wert
	_neu_malen(i)
	_schmutzig = true
	w.geaendert_markieren()
	_zeichnen()

func _weg_neu(e: Dictionary) -> void:
	var i := wege.size()
	w.undo.create_action("Neuer Weg")
	w.undo.add_do_method(_weg_einsetzen.bind(i, e))
	w.undo.add_undo_method(_weg_entfernen.bind(i))
	w.undo.commit_action()
	gewaehlt = i
	punkt = (e["punkte"] as Array).size() - 1
	_zeichnen()

func _weg_einsetzen(i: int, e: Dictionary) -> void:
	wege.insert(i, e.duplicate(true))
	_gemalt_verschieben(i, 1)
	_neu_malen(i)
	_schmutzig = true
	w.geaendert_markieren()
	_zeichnen()

func _weg_entfernen(i: int) -> void:
	_unmalen(i)
	wege.remove_at(i)
	_gemalt.erase(i)
	_gemalt_verschieben(i, -1)
	gewaehlt = -1
	punkt = -1
	_schmutzig = true
	w.geaendert_markieren()
	_zeichnen()

func _gemalt_verschieben(ab: int, um: int) -> void:
	var neu := {}
	for k in _gemalt:
		neu[k + um if (k >= ab if um > 0 else k > ab) else k] = _gemalt[k]
	_gemalt = neu

## Boden unter dem Weg: alte Zeichen zurück, dann neu malen (Breite und Bodenart des Wegs)
func _unmalen(i: int) -> void:
	for f in _gemalt.get(i, {}):
		w.boden.setze(f.x, f.y, _gemalt[i][f])
	_gemalt[i] = {}

func _neu_malen(i: int) -> void:
	_unmalen(i)
	var e: Dictionary = wege[i]
	var zeichen := String(e.get("zeichen", "k"))
	var r := maxf(0.5, float(e.get("breite", 2.0)) * 0.5)
	var pk: Array = e["punkte"]
	var gemalt := {}
	for j in range(1, pk.size()):
		var a := Vector2(float(pk[j - 1][0]), float(pk[j - 1][1]))
		var b := Vector2(float(pk[j][0]), float(pk[j][1]))
		var x0 := int(floor(minf(a.x, b.x) - r)); var x1 := int(ceil(maxf(a.x, b.x) + r))
		var y0 := int(floor(minf(a.y, b.y) - r)); var y1 := int(ceil(maxf(a.y, b.y) + r))
		for y in range(y0, y1 + 1):
			for x in range(x0, x1 + 1):
				var f := Vector2i(x, y)
				if gemalt.has(f):
					continue
				var m := Vector2(x + 0.5, y + 0.5)
				if Geometry2D.get_closest_point_to_segment(m, a, b).distance_to(m) <= r:
					var alt: String = w.boden.zeichen_bei(x, y)
					if alt == "" or (alt in ["~", "w", "o", "M"] and not (zeichen in ["~", "w", "o"])):
						continue   # Wege nicht ins Wasser malen (Flüsse schon)
					gemalt[f] = alt
					w.boden.setze(x, y, zeichen)
	_gemalt[i] = gemalt

func speichern() -> void:
	if not _schmutzig:
		return
	daten["wege"] = wege
	DirAccess.make_dir_recursive_absolute(DATEI.get_base_dir())
	var f := FileAccess.open(DATEI, FileAccess.WRITE)
	f.store_string(JSON.stringify(daten, " "))
	f.close()
	_schmutzig = false

# ───────────────────────── Werkzeug-Leiste ─────────────────────────
func ui_bauen(c: VBoxContainer) -> void:
	var t := Label.new()
	t.text = "Wege"
	t.add_theme_font_size_override("font_size", 16)
	c.add_child(t)
	var h := Label.new()
	h.text = "Fluss: Weg mit Boden „Wasser“ ziehen.\nPunkt ziehen = verschieben\nAlt+Klick auf Linie = Punkt einfügen\nShift+Klick = verlängern bzw. abzweigen\nEntf = Punkt (oder Weg) löschen\nGrau = Wege der Welt-Skripte (nur Anzeige)\nDein Weg wird in den Boden gemalt."
	h.autowrap_mode = TextServer.AUTOWRAP_WORD
	h.custom_minimum_size.x = 220
	c.add_child(h)
	c.add_child(_k("Neuer Weg", func():
		_weg_neu({"name": "Neuer Weg", "breite": 2, "zeichen": "k", "punkte": []})
		_neu_modus = true
		w.ui.meldung("Punkte des neuen Wegs klicken, Enter oder Esc beendet.")))
	_name_le = LineEdit.new()
	_name_le.placeholder_text = "Name des Wegs"
	_name_le.text_submitted.connect(func(s): if gewaehlt >= 0: _eigenschaft(gewaehlt, "name", s))
	c.add_child(_name_le)
	var g := GridContainer.new()
	g.columns = 2
	c.add_child(g)
	var bl := Label.new()
	bl.text = "Breite"
	g.add_child(bl)
	_breite_sp = SpinBox.new()
	_breite_sp.min_value = 1
	_breite_sp.max_value = 8
	_breite_sp.step = 0.1
	_breite_sp.value_changed.connect(func(v): if gewaehlt >= 0 and float(wege[gewaehlt].get("breite", 2)) != v: _eigenschaft(gewaehlt, "breite", v))
	g.add_child(_breite_sp)
	var al := Label.new()
	al.text = "Boden"
	g.add_child(al)
	_art_wahl = OptionButton.new()
	_art_wahl.focus_mode = Control.FOCUS_NONE
	for a in w.boden.arten:
		if String(a["zeichen"]) == "M":
			continue   # Meer nicht als Weg/Fluss
		_art_wahl.add_item("%s „%s“" % [a.get("name", a["id"]), a["zeichen"]])
		_art_wahl.set_item_metadata(_art_wahl.item_count - 1, String(a["zeichen"]))
	_art_wahl.item_selected.connect(func(i): if gewaehlt >= 0: _eigenschaft(gewaehlt, "zeichen", String(_art_wahl.get_item_metadata(i))))
	g.add_child(_art_wahl)
	var liste := ItemList.new()
	_liste = liste
	liste.size_flags_vertical = Control.SIZE_EXPAND_FILL
	liste.focus_mode = Control.FOCUS_NONE
	liste.item_selected.connect(func(i):
		if (wege[i]["punkte"] as Array).is_empty():
			return
		gewaehlt = i
		punkt = -1
		w.kamera.zu(_g(wege[i]["punkte"][0]), 60.0)
		_zeichnen())
	c.add_child(liste)
	_felder_fuellen()

func _felder_fuellen() -> void:
	if _name_le == null or not is_instance_valid(_name_le):
		return
	if _liste.item_count != wege.size() or (gewaehlt >= 0 and gewaehlt < wege.size() and _liste.get_item_text(gewaehlt) != String(wege[gewaehlt].get("name", ""))):
		_liste.clear()
		for i in wege.size():
			_liste.add_item(String(wege[i].get("name", "Weg %d" % i)))
	var an := gewaehlt >= 0 and gewaehlt < wege.size()
	_name_le.editable = an
	_breite_sp.editable = an
	_art_wahl.disabled = not an
	if an:
		_name_le.text = String(wege[gewaehlt].get("name", ""))
		_breite_sp.set_value_no_signal(float(wege[gewaehlt].get("breite", 2)))
		for i in _art_wahl.item_count:
			if String(_art_wahl.get_item_metadata(i)) == String(wege[gewaehlt].get("zeichen", "k")):
				_art_wahl.select(i)

func _k(text: String, f: Callable) -> Button:
	var b := Button.new()
	b.text = text
	b.focus_mode = Control.FOCUS_NONE
	b.pressed.connect(f)
	return b
