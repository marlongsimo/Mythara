extends Node3D
## Gelände heben, senken, glätten, ebnen – und Wasser malen.
## Höhe: regionen/<r>/hoehen.json ({"hinweis", "werte"}: Zusatzhöhe je Eckpunkt in Hundertsteln eines Feldes, (Breite+1) × (Höhe+1), zeilenweise).
## Das Format liest werkzeug/welt/drei.mjs schon heute und rechnet es zur gerechneten Höhe dazu; fehlt die Datei, legt die Werkstatt sie an.
## Die Höhe ist reine Darstellung (Server, Kollision und Kampf rechnen in der Ebene).
## Wasser: Bodenzeichen (~ Fluss/Wasser, w ruhig, o Moor) in gelaende.txt über boden.gd; die Mulde legt drei.mjs beim Bauen selbst an,
## die Werkstatt zeigt sie vorab (Wasserfläche und Absenkung nur zur Ansicht).

const HINWEIS := "Zusatzhöhe je Eckpunkt in Hundertsteln eines Feldes, (Breite+1) × (Höhe+1), zeilenweise"
var w
var werkzeug := "heben"        ## heben | senken | glaetten | ebnen | wasser
var groesse := 3
var staerke := 0.25            ## Meter je Tupfer
var wasser_art := "~"
var _regionen: Array = []
var _werte := {}               ## Region -> PackedInt32Array
var _schmutzig := {}
var _malen := false
var _strich := {}              ## Weltecke (Vector2i) -> Höhe vorher (cm, Zusatz)
var _ebene_h := 0.0
var _neu_bauen := 0.0
var _zeiger: MeshInstance3D
var _an := false

func _init(werkstatt) -> void:
	w = werkstatt

func _ready() -> void:
	_zeiger = MeshInstance3D.new()
	var tm := TorusMesh.new()
	tm.inner_radius = 0.92
	tm.outer_radius = 1.0
	tm.rings = 32
	_zeiger.mesh = tm
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.albedo_color = Color(0.5, 0.9, 1.0)
	m.no_depth_test = true
	_zeiger.material_override = m
	_zeiger.visible = false
	add_child(_zeiger)

func region_geladen() -> void:
	if _regionen.is_empty():
		_regionen = w.boden._regionen
		_gespeichertes_zeigen()

## Beim Start: gespeicherte Höhen (Zwischenspeicher) gegenüber dem mitgelieferten Stand zeigen – wie boden._gespeichertes_zeigen
func _gespeichertes_zeigen() -> void:
	var n := 0
	for r in _regionen:
		var pfad := "realtime/welt/regionen/%s/hoehen.json" % r["id"]
		if not FileAccess.file_exists(w.quelle.CACHE + pfad):
			continue
		var jetzt := _werte_von(r)
		var basis = JSON.parse_string(w.quelle._basis_text(pfad)) if w.quelle._basis_text(pfad) != "" else null
		var alt: Array = basis.get("werte", []) if basis is Dictionary else []
		var bb: int = int(r["b"]) + 1
		for i in jetzt.size():
			var d: int = jetzt[i] - (int(alt[i]) if i < alt.size() else 0)
			if d != 0:
				_anzeige_um(int(r["x0"]) + i % bb, int(r["y0"]) + i / bb, d)
				n += 1
	if n > 0:
		print("WERKSTATT gespeicherte Höhen gezeigt: ", n, " Punkte")

func sichtbar(an: bool) -> void:
	_an = an
	_zeiger.visible = an

# ───────────────────────── Eckpunkte ─────────────────────────
func _region_von(wx: int, wy: int) -> Dictionary:
	for r in _regionen:
		if wx >= r["x0"] and wy >= r["y0"] and wx <= r["x0"] + r["b"] and wy <= r["y0"] + r["h"]:
			return r
	return {}

func _werte_von(r: Dictionary) -> PackedInt32Array:
	var id: String = r["id"]
	if not _werte.has(id):
		var n: int = (int(r["b"]) + 1) * (int(r["h"]) + 1)
		var a := PackedInt32Array()
		var j = w.quelle.json("realtime/welt/regionen/%s/hoehen.json" % id)
		if j is Dictionary and (j.get("werte", []) as Array).size() == n:
			for v in j["werte"]:
				a.append(int(v))
		else:
			a.resize(n)
			a.fill(0)
		_werte[id] = a
	return _werte[id]

func zusatz(wx: int, wy: int) -> int:
	var r := _region_von(wx, wy)
	if r.is_empty():
		return 0
	return _werte_von(r)[(wy - int(r["y0"])) * (int(r["b"]) + 1) + (wx - int(r["x0"]))]

## Zusatzhöhe einer Weltecke setzen (cm) und die Anzeige nachführen
func setze(wx: int, wy: int, cm: int) -> void:
	var r := _region_von(wx, wy)
	if r.is_empty():
		return
	var a := _werte_von(r)
	var i: int = (wy - int(r["y0"])) * (int(r["b"]) + 1) + (wx - int(r["x0"]))
	var diff := cm - a[i]
	if diff == 0:
		return
	a[i] = cm
	_werte[r["id"]] = a
	_schmutzig[r["id"]] = true
	_anzeige_um(wx, wy, diff)

func _anzeige_um(wx: int, wy: int, diff_cm: int) -> void:
	var gel = w.haupt.gelaende_obj
	var fx: int = wx - 6400 - int(gel.x0)
	var fz: int = wy - 6400 - int(gel.z0)
	if fx < 0 or fz < 0 or fx > gel.b or fz > gel.h:
		return
	var i: int = (fz * (gel.b + 1) + fx) * 3
	var v: int = clampi(int(gel.hoehe_b[i]) * 256 + int(gel.hoehe_b[i + 1]) + diff_cm, 0, 65535)
	gel.hoehe_b[i] = v >> 8
	gel.hoehe_b[i + 1] = v & 255
	# Wasserspiegel hebt sich mit (sonst steht das Wasser in der Luft bzw. unter dem Boden)
	if gel.wasser_b.size() > i + 1 and (int(gel.wasser_b[i]) > 0 or int(gel.wasser_b[i + 1]) > 0):
		var wv: int = clampi(int(gel.wasser_b[i]) * 256 + int(gel.wasser_b[i + 1]) + diff_cm, 1, 65535)
		gel.wasser_b[i] = wv >> 8
		gel.wasser_b[i + 1] = wv & 255
	var k: Vector2i = w.haupt.welt_mgr._chunk_von(float(wx - 6400), float(wy - 6400))
	for dz in range(-1, 2):
		for dx in range(-1, 2):
			_chunks[k + Vector2i(dx, dz)] = true

var _chunks := {}
func _process(dt: float) -> void:
	_neu_bauen -= dt
	if not _chunks.is_empty() and (_neu_bauen <= 0.0 or not _malen):
		_neu_bauen = 0.2
		for k in _chunks:
			if w.haupt.welt_mgr.chunks.has(k):
				w.haupt.welt_mgr._entladen(k)
		w.haupt.welt_mgr.letzter_held = Vector2i(-9999, -9999)
		_chunks.clear()
		if not _malen:
			for n in w.knoten.values():
				w.modelle.platzieren(n, n.get_meta("eintrag"), w.ox, w.oz)

func speichern() -> void:
	for id in _schmutzig:
		var t := text(w.quelle.text("realtime/welt/regionen/%s/hoehen.json" % id), _hinweis(id), Array(_werte[id]))
		w.quelle.schreiben("realtime/welt/regionen/%s/hoehen.json" % id, t, "Gelände in %s" % id)
	_schmutzig.clear()

func _hinweis(id: String) -> String:
	var j = w.quelle.json("realtime/welt/regionen/%s/hoehen.json" % id)
	return String(j.get("hinweis", HINWEIS)) if j is Dictionary else HINWEIS

## Datei im Stil der bisherigen (kompakt; Umlaute als \uXXXX oder direkt; Zeilenende wie vorher)
static func text(alt: String, hinweis: String, werte: Array) -> String:
	var h := JSON.stringify(hinweis)
	if alt == "" or alt.contains("\\u00"):
		h = _ascii(h)
	var t := "{\"hinweis\":%s,\"werte\":[%s]}" % [h, ",".join(PackedStringArray(werte.map(func(v): return str(int(v)))))]
	return t + ("\n" if alt.ends_with("\n") else "")

## Wie Pythons json.dump (ensure_ascii): Umlaute als \uXXXX
static func _ascii(s: String) -> String:
	var aus := ""
	for i in s.length():
		var c := s.unicode_at(i)
		aus += s[i] if c < 128 else "\\u%04x" % c
	return aus

# ───────────────────────── Pinsel ─────────────────────────
func eingabe(ev: InputEvent) -> bool:
	if ev is InputEventMouseMotion:
		var p = w.boden_treffer((ev as InputEventMouseMotion).position)
		if p != null:
			_zeiger.position = p + Vector3(0, 0.3, 0)
			_zeiger.scale = Vector3.ONE * (groesse + 0.5)
			if _malen:
				_tupfen(p)
		return _malen
	if ev is InputEventMouseButton and (ev as InputEventMouseButton).button_index == MOUSE_BUTTON_LEFT:
		var mb := ev as InputEventMouseButton
		if mb.pressed:
			var p = w.boden_treffer(mb.position)
			if p == null:
				return true
			_malen = true
			_strich = {}
			_wasser_strich = {}
			_ebene_h = float(zusatz(int(roundf(p.x)) + 6400, int(roundf(p.z)) + 6400))
			_tupfen(p)
		elif _malen:
			_malen = false
			_strich_abschliessen()
		return true
	return false

var _wasser_strich := {}
func _tupfen(p: Vector3) -> void:
	var cx := int(roundf(p.x)) + 6400
	var cz := int(roundf(p.z)) + 6400
	if werkzeug == "wasser":
		for dz in range(-groesse, groesse + 1):
			for dx in range(-groesse, groesse + 1):
				if dx * dx + dz * dz > groesse * groesse + groesse:
					continue
				var f := Vector2i(cx + dx - 1, cz + dz - 1)
				if _wasser_strich.has(f):
					continue
				var alt: String = w.boden.setze(f.x, f.y, wasser_art)
				if alt != "":
					_wasser_strich[f] = alt
		return
	var r := float(groesse) + 0.5
	for dz in range(-groesse - 1, groesse + 2):
		for dx in range(-groesse - 1, groesse + 2):
			var d := Vector2(dx, dz).length()
			if d > r:
				continue
			var e := Vector2i(cx + dx, cz + dz)
			var jetzt := zusatz(e.x, e.y)
			if not _strich.has(e):
				_strich[e] = jetzt
			var weich := 1.0 - smoothstep(0.0, r, d)
			var neu := jetzt
			match werkzeug:
				"heben":
					neu = jetzt + int(roundf(staerke * 100.0 * weich))
				"senken":
					neu = jetzt - int(roundf(staerke * 100.0 * weich))
				"ebnen":
					neu = int(roundf(lerpf(jetzt, _ebene_h, minf(1.0, weich * 1.5))))
				"glaetten":
					var s := 0
					for q in [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)]:
						s += zusatz(e.x + q.x, e.y + q.y)
					neu = int(roundf(lerpf(jetzt, s / 4.0, 0.5 * weich)))
			setze(e.x, e.y, clampi(neu, -1500, 3000))

func _strich_abschliessen() -> void:
	if not _wasser_strich.is_empty():
		var neu := {}
		for f in _wasser_strich:
			neu[f] = wasser_art
		w.undo.create_action("Wasser malen")
		w.undo.add_do_method(w.boden._felder.bind(neu))
		w.undo.add_undo_method(w.boden._felder.bind(_wasser_strich.duplicate()))
		w.undo.commit_action(false)
		w.geaendert_markieren()
		_wasser_strich = {}
	if _strich.is_empty():
		return
	var neu := {}
	for e in _strich:
		neu[e] = zusatz(e.x, e.y)
	w.undo.create_action("Gelände formen")
	w.undo.add_do_method(_ecken.bind(neu))
	w.undo.add_undo_method(_ecken.bind(_strich.duplicate()))
	w.undo.commit_action(false)
	w.geaendert_markieren()
	_strich = {}

func _ecken(werte: Dictionary) -> void:
	for e in werte:
		setze(e.x, e.y, int(werte[e]))
	w.geaendert_markieren()

# ───────────────────────── Werkzeug-Leiste ─────────────────────────
func ui_bauen(c: VBoxContainer) -> void:
	var t := Label.new()
	t.text = "Gelände und Wasser"
	t.add_theme_font_size_override("font_size", 16)
	c.add_child(t)
	var h := Label.new()
	h.text = "Linke Maus formt. Die Höhe ist nur Aussehen – laufen, kämpfen und Wege bleiben gleich."
	h.autowrap_mode = TextServer.AUTOWRAP_WORD
	h.custom_minimum_size.x = 220
	c.add_child(h)
	var gruppe := ButtonGroup.new()
	var flow := HFlowContainer.new()
	for wz in [["heben", "Heben"], ["senken", "Senken"], ["glaetten", "Glätten"], ["ebnen", "Ebnen"], ["wasser", "Wasser"]]:
		var b := Button.new()
		b.text = wz[1]
		b.toggle_mode = true
		b.button_group = gruppe
		b.focus_mode = Control.FOCUS_NONE
		b.button_pressed = wz[0] == werkzeug
		b.pressed.connect(func(): werkzeug = wz[0])
		flow.add_child(b)
	c.add_child(flow)
	c.add_child(_regler("Pinselgröße", 1, 12, groesse, func(v): groesse = int(v)))
	c.add_child(_regler("Stärke (cm)", 5, 100, staerke * 100.0, func(v): staerke = v / 100.0))
	var wl := Label.new()
	wl.text = "Wasserart (für „Wasser“)"
	c.add_child(wl)
	var wa := OptionButton.new()
	wa.focus_mode = Control.FOCUS_NONE
	for a in [["~", "Wasser / Fluss"], ["w", "Ruhiges Wasser"], ["o", "Moorwasser"]]:
		wa.add_item(a[1])
		wa.set_item_metadata(wa.item_count - 1, a[0])
	wa.item_selected.connect(func(k): wasser_art = String(wa.get_item_metadata(k)))
	c.add_child(wa)
	var f := Label.new()
	f.text = "Flüsse: im Reiter „Wege“ einen Weg mit Boden „Wasser“ ziehen – Breite = Flussbreite."
	f.autowrap_mode = TextServer.AUTOWRAP_WORD
	f.custom_minimum_size.x = 220
	f.modulate = Color(1, 1, 1, 0.75)
	c.add_child(f)

func _regler(text: String, von: float, bis: float, wert: float, f: Callable) -> Control:
	var v := VBoxContainer.new()
	var l := Label.new()
	l.text = "%s: %d" % [text, int(wert)]
	v.add_child(l)
	var s := HSlider.new()
	s.min_value = von
	s.max_value = bis
	s.value = wert
	s.focus_mode = Control.FOCUS_NONE
	s.value_changed.connect(func(x): l.text = "%s: %d" % [text, int(x)]; f.call(x))
	v.add_child(s)
	return v
