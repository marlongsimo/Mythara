extends Node3D
## Boden malen: Pinsel auf dem Feldraster der Regionen (realtime/welt/regionen/<r>/gelaende.txt, ein Zeichen je Feld).
## Die Anzeige folgt sofort (Geländeart-Bild der Spielwelt wird nachgeführt), gespeichert wird beim Speichern in die gelaende.txt aller berührten Regionen.
## Auch die Wege malen über setze() in den Boden.

var w
var arten: Array = []          ## aus bibliothek/gelaende.json
var art := "."                 ## gewähltes Zeichen
var groesse := 2               ## Pinsel-Radius in Feldern
var _regionen: Array = []      ## [{id, x0, y0, b, h}] in Weltfeldern (nur Oberwelt)
var _zeilen := {}              ## Regions-id -> PackedStringArray (geladen)
var _schmutzig := {}           ## Regions-id -> true
var _bild: Image               ## Arbeitskopie des Geländeart-Bilds der Spielwelt
var _bild_neu := false
var _chunks_neu := {}
var _strich: Dictionary = {}   ## Weltfeld (Vector2i) -> altes Zeichen, im laufenden Pinselstrich
var _malen := false
var _zeiger: MeshInstance3D
var _an := false

func _init(werkstatt) -> void:
	w = werkstatt

func _ready() -> void:
	var g = w.quelle.json("realtime/welt/bibliothek/gelaende.json")
	if g is Dictionary:
		arten = g["arten"]
	_zeiger = MeshInstance3D.new()
	var tm := TorusMesh.new()
	tm.inner_radius = 0.92
	tm.outer_radius = 1.0
	tm.rings = 32
	_zeiger.mesh = tm
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.albedo_color = Color(1, 0.9, 0.3)
	m.no_depth_test = true
	_zeiger.material_override = m
	_zeiger.visible = false
	add_child(_zeiger)

func region_geladen() -> void:
	if _regionen.is_empty():
		for r in w.quelle.regionen():
			if String(r.get("ebene", "")) in ["untergrund", "innen"]:
				continue
			_regionen.append({"id": String(r["id"]), "x0": int(r["ursprung"][0]) * 32, "y0": int(r["ursprung"][1]) * 32, "b": int(r["chunks"][0]) * 32, "h": int(r["chunks"][1]) * 32, "fl": String(r["id"]).begins_with("fl_")})
		_regionen.sort_custom(func(a, b): return int(a["fl"]) < int(b["fl"]))
		_gespeichertes_zeigen()

## Beim Start: Boden aus dem Zwischenspeicher (eigene, noch nicht ins Spiel gebaute Änderungen und geholte Stände) zeigen.
## Die Spielwelt im Hintergrund kommt aus dem Godot-Schnappschuss; ohne das wären gemalte Felder nach einem Neustart unsichtbar,
## würden aber trotzdem gespeichert und veröffentlicht (Fehler #515).
func _gespeichertes_zeigen() -> void:
	var gel = w.haupt.gelaende_obj
	if gel == null or gel.splat_b.is_empty():
		return
	var zeichen := String(gel.zeichen)
	var n := 0
	for r in _regionen:
		var pfad := "realtime/welt/regionen/%s/gelaende.txt" % r["id"]
		if not FileAccess.file_exists(w.quelle.CACHE + pfad):
			continue
		var z := _zeilen_von(String(r["id"]))
		for ly in z.size():
			var zeile: String = z[ly]
			var fz: int = int(r["y0"]) + ly - 6400 - int(gel.z0)
			if fz < 0 or fz >= gel.h:
				continue
			for lx in zeile.length():
				var fx: int = int(r["x0"]) + lx - 6400 - int(gel.x0)
				if fx < 0 or fx >= gel.b:
					continue
				var i: int = gel.splat_b[fz * gel.b + fx]
				if i < zeichen.length() and zeichen[i] != zeile[lx]:
					_anzeige(int(r["x0"]) + lx, int(r["y0"]) + ly, zeile[lx])
					n += 1
	if n > 0:
		print("WERKSTATT gespeicherter Boden gezeigt: ", n, " Felder")

func sichtbar(an: bool) -> void:
	_an = an
	_zeiger.visible = an

# ───────────────────────── Felder lesen und setzen ─────────────────────────
func _region_von(wx: int, wy: int) -> Dictionary:
	for r in _regionen:
		if wx >= r["x0"] and wy >= r["y0"] and wx < r["x0"] + r["b"] and wy < r["y0"] + r["h"]:
			return r
	return {}

func _zeilen_von(id: String) -> PackedStringArray:
	if not _zeilen.has(id):
		var t: String = w.quelle.text("realtime/welt/regionen/%s/gelaende.txt" % id)
		_zeilen[id] = t.split("\n", false)
	return _zeilen[id]

## Zeichen des Weltfelds (oder "" außerhalb)
func zeichen_bei(wx: int, wy: int) -> String:
	var r := _region_von(wx, wy)
	if r.is_empty():
		return ""
	var z := _zeilen_von(r["id"])
	var ly: int = wy - int(r["y0"])
	var lx: int = wx - int(r["x0"])
	if ly >= z.size() or lx >= z[ly].length():
		return ""
	return z[ly][lx]

## Setzt ein Feld (Weltfeld) und führt die Anzeige nach; gibt das alte Zeichen zurück
func setze(wx: int, wy: int, c: String) -> String:
	var r := _region_von(wx, wy)
	if r.is_empty():
		return ""
	var z := _zeilen_von(r["id"])
	var ly: int = wy - int(r["y0"])
	var lx: int = wx - int(r["x0"])
	if ly >= z.size() or lx >= z[ly].length():
		return ""
	var alt: String = z[ly][lx]
	if alt == c:
		return alt
	var zeile: String = z[ly]
	z[ly] = zeile.substr(0, lx) + c + zeile.substr(lx + 1)
	_zeilen[r["id"]] = z
	_schmutzig[r["id"]] = true
	_anzeige(wx, wy, c)
	return alt

func _anzeige(wx: int, wy: int, c: String) -> void:
	var gel = w.haupt.gelaende_obj
	var fx: int = wx - 6400 - int(gel.x0)
	var fz: int = wy - 6400 - int(gel.z0)
	if fx < 0 or fz < 0 or fx >= gel.b or fz >= gel.h:
		return
	var i: int = String(gel.zeichen).find(c)
	if i < 0:
		return
	if _bild == null:
		_bild = (gel.typ_tex as ImageTexture).get_image()
	gel.splat_b[fz * gel.b + fx] = i
	_wasser_vorschau(fx, fz, int(gel.nass_art[i]) == 1)
	_bild.set_pixel(fx, fz, Color8(i, i, i, 255) if _bild.get_format() != Image.FORMAT_R8 else Color8(i, 0, 0, 255))
	_bild_neu = true
	_chunks_neu[w.haupt.welt_mgr._chunk_von(float(wx - 6400), float(wy - 6400))] = true

## Wasser vorab zeigen: Mulde (60 cm) und Wasserspiegel an den vier Ecken des Felds; drei.mjs rechnet beim Bauen die echte Mulde.
var _vorschau := {}   ## Gitterecke (Vector2i) -> [Höhe vorher, Wasser vorher] (Bildwerte)
func _wasser_vorschau(fx: int, fz: int, nass: bool) -> void:
	var gel = w.haupt.gelaende_obj
	for q in [Vector2i(0, 0), Vector2i(1, 0), Vector2i(0, 1), Vector2i(1, 1)]:
		var e: Vector2i = Vector2i(fx, fz) + q
		var i: int = (e.y * (gel.b + 1) + e.x) * 3
		if i + 1 >= gel.hoehe_b.size():
			continue
		var h: int = int(gel.hoehe_b[i]) * 256 + int(gel.hoehe_b[i + 1])
		var wv: int = int(gel.wasser_b[i]) * 256 + int(gel.wasser_b[i + 1])
		if nass and not _vorschau.has(e) and wv == 0:
			_vorschau[e] = [h, wv]
			var neu_h := maxi(0, h - 60)
			gel.hoehe_b[i] = neu_h >> 8
			gel.hoehe_b[i + 1] = neu_h & 255
			var spiegel := maxi(1, h - 15)
			gel.wasser_b[i] = spiegel >> 8
			gel.wasser_b[i + 1] = spiegel & 255
		elif not nass and _vorschau.has(e):
			# nur zurück, wenn kein Nachbarfeld dieser Ecke mehr Wasser ist
			var noch := false
			for n in [Vector2i(-1, -1), Vector2i(0, -1), Vector2i(-1, 0), Vector2i(0, 0)]:
				var f: Vector2i = e + n
				if f.x >= 0 and f.y >= 0 and f.x < gel.b and f.y < gel.h and int(gel.nass_art[gel.splat_b[f.y * gel.b + f.x]]) == 1:
					noch = true
			if not noch:
				var alt: Array = _vorschau[e]
				_vorschau.erase(e)
				gel.hoehe_b[i] = int(alt[0]) >> 8
				gel.hoehe_b[i + 1] = int(alt[0]) & 255
				gel.wasser_b[i] = int(alt[1]) >> 8
				gel.wasser_b[i + 1] = int(alt[1]) & 255

func _process(_dt: float) -> void:
	if _bild_neu:
		_bild_neu = false
		(w.haupt.gelaende_obj.typ_tex as ImageTexture).update(_bild)
	if not _malen and not _chunks_neu.is_empty():
		# Gras und Kleinkram der berührten Chunks neu bauen
		for k in _chunks_neu:
			if w.haupt.welt_mgr.chunks.has(k):
				w.haupt.welt_mgr._entladen(k)
		w.haupt.welt_mgr.letzter_held = Vector2i(-9999, -9999)
		_chunks_neu.clear()

func speichern() -> void:
	for id in _schmutzig:
		var z: PackedStringArray = _zeilen[id]
		w.quelle.schreiben("realtime/welt/regionen/%s/gelaende.txt" % id, "\n".join(z) + "\n", "Boden in %s" % id)
	_schmutzig.clear()

## Mehrere Felder auf einmal mit Rückgängig (Wege nutzen das): felder = {Vector2i: neues Zeichen}
func felder_setzen(felder: Dictionary, name: String) -> void:
	var alt := {}
	for f in felder:
		alt[f] = zeichen_bei(f.x, f.y)
	w.undo.create_action(name)
	w.undo.add_do_method(_felder.bind(felder))
	w.undo.add_undo_method(_felder.bind(alt))
	w.undo.commit_action()

func _felder(felder: Dictionary) -> void:
	for f in felder:
		if String(felder[f]) != "":
			setze(f.x, f.y, felder[f])
	w.geaendert_markieren()

# ───────────────────────── Pinsel ─────────────────────────
func eingabe(ev: InputEvent) -> bool:
	if ev is InputEventMouseMotion:
		var p = w.boden_treffer((ev as InputEventMouseMotion).position)
		if p != null:
			_zeiger.position = p + Vector3(0, 0.2, 0)
			_zeiger.scale = Vector3.ONE * (groesse + 0.5)
			_zeiger.rotation = Vector3.ZERO
			if _malen:
				_tupfen(p)
		return _malen
	if ev is InputEventMouseButton and (ev as InputEventMouseButton).button_index == MOUSE_BUTTON_LEFT:
		var mb := ev as InputEventMouseButton
		if mb.pressed:
			if mb.alt_pressed:
				# Pipette: Bodenart unter der Maus übernehmen
				var p = w.boden_treffer(mb.position)
				if p != null:
					var c := zeichen_bei(int(floor(p.x)) + 6400, int(floor(p.z)) + 6400)
					if c != "":
						art = c
						w.ui.modus_setzen("boden")
				return true
			_malen = true
			_strich = {}
			var p = w.boden_treffer(mb.position)
			if p != null:
				_tupfen(p)
		else:
			if _malen:
				_malen = false
				_strich_abschliessen()
		return true
	return false

func _tupfen(p: Vector3) -> void:
	var cx := int(floor(p.x)) + 6400
	var cz := int(floor(p.z)) + 6400
	for dz in range(-groesse, groesse + 1):
		for dx in range(-groesse, groesse + 1):
			if dx * dx + dz * dz > groesse * groesse + groesse:
				continue
			var f := Vector2i(cx + dx, cz + dz)
			if _strich.has(f):
				continue
			var alt := setze(f.x, f.y, art)
			if alt != "":
				_strich[f] = alt

func _strich_abschliessen() -> void:
	if _strich.is_empty():
		return
	var neu := {}
	for f in _strich:
		neu[f] = art
	var alt := _strich.duplicate()
	w.undo.create_action("Boden malen")
	w.undo.add_do_method(_felder.bind(neu))
	w.undo.add_undo_method(_felder.bind(alt))
	w.undo.commit_action(false)   # schon gemalt
	w.geaendert_markieren()
	_strich = {}

# ───────────────────────── Werkzeug-Leiste ─────────────────────────
func ui_bauen(c: VBoxContainer) -> void:
	var t := Label.new()
	t.text = "Boden malen"
	t.add_theme_font_size_override("font_size", 16)
	c.add_child(t)
	var h := Label.new()
	h.text = "Linke Maus malt. Alt+Klick nimmt die Bodenart unter der Maus."
	h.autowrap_mode = TextServer.AUTOWRAP_WORD
	h.custom_minimum_size.x = 220
	c.add_child(h)
	var gl := Label.new()
	gl.text = "Pinselgröße: %d" % (groesse * 2 + 1)
	c.add_child(gl)
	var sl := HSlider.new()
	sl.min_value = 0
	sl.max_value = 8
	sl.value = groesse
	sl.focus_mode = Control.FOCUS_NONE
	sl.value_changed.connect(func(v): groesse = int(v); gl.text = "Pinselgröße: %d" % (groesse * 2 + 1))
	c.add_child(sl)
	var liste := ItemList.new()
	liste.size_flags_vertical = Control.SIZE_EXPAND_FILL
	liste.focus_mode = Control.FOCUS_NONE
	for a in arten:
		var bild := Image.create(16, 16, false, Image.FORMAT_RGB8)
		bild.fill(Color(String(a.get("farbe", "#808080"))))
		var i := liste.add_item("%s  „%s“" % [a.get("name", a["id"]), a["zeichen"]], ImageTexture.create_from_image(bild))
		liste.set_item_metadata(i, String(a["zeichen"]))
		if String(a["zeichen"]) == art:
			liste.select(i)
	liste.item_selected.connect(func(i): art = String(liste.get_item_metadata(i)))
	c.add_child(liste)
