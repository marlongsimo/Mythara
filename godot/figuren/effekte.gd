extends Node
## Effekt-Baukasten (Nutzer 17.12.: „In Zukunft soll sowas OHNE BUILD gehen“). Allgemeine Bausteine im Code, jedes Boss-Ereignis und jeder
## Spezialangriff als Rezept in res://netz/effekte.json (Paket client_daten, nachladbar). Neue Bosse/Waffen = neues Rezept, kein Build.
##
## Rezept: {"element": "eis", "teile": [ {"art": <Baustein>, "bei": Sekunden | "ende", "dauer": s, "farbe": "#rrggbb" | Element, "ort": …, …} ]}
## Bausteine: feld, ring, spirale, strahl, stoss, siegel, wolke, licht, wackeln, bewegung, text, ranken, bruch
## Orte: quelle, ziel, boden_quelle, boden_ziel, felder (Mitte der Ansage-Felder), felder_alle (jedes Feld, höchstens 16)
## „bei“: Startzeit in s; "ende" = Ablauf der Ansage (Zeit t des Ereignisses). Fehlt ein Rezept, gilt "_standard" der Gruppe.
## Gruppen: "ansage" (Boss kündigt an: Name), "spezial" (Waffen-Spezial: SpezialId), "ereignis" (bossphase, trinken, schweben, landen, …).
## Kontext (von kampf.gd): {quelle: Vector3, quelle_fg: Dictionary, ziel: Vector3|null, ziel_fg, felder: Array[Vector2] (Godot-Felder),
## t: Sekunden, name, text, b (Bewegung vom Server)}. Besitzer: Godot-Spiel.
const DATEI := "res://netz/effekte.json"
var haupt: Node
var kampf: Node
var R: Dictionary = {}

func starten(h: Node, k: Node) -> void:
	haupt = h
	kampf = k
	laden()
	var hf := FileAccess.open("res://netz/heilorte.json", FileAccess.READ)
	if hf:
		var j = JSON.parse_string(hf.get_as_text())
		if j is Dictionary:
			heilorte = j

# ───────────── Markierungen am Boden, solange ein Boss da ist ─────────────
## Heilorte der Bosse (netz/heilorte.json aus shared/bosse.ts): grüner Kreis am Boden, solange ein Boss dieser Art lebt (Rezept markierung.heilort)
var heilorte: Dictionary = {}
var _marken: Dictionary = {}   # Schlüssel "x,y,r" → Node3D
var _marken_zeit := 0.0
func _process(dt: float) -> void:
	_marken_zeit += dt
	if _marken_zeit < 0.5 or haupt == null:
		return
	_marken_zeit = 0.0
	marken_pruefen()

func marken_pruefen() -> void:
	var soll := {}
	for id in Spielzustand.gegner:
		var g: Dictionary = Spielzustand.gegner[id]
		if g.get("tot", false):
			continue
		for H in heilorte.get(String(g.get("art", "")), []):
			soll["%s,%s,%s" % [H["x"], H["y"], H["r"]]] = H
	for k in _marken.keys():
		if not soll.has(k):
			if is_instance_valid(_marken[k]):
				(_marken[k] as Node).queue_free()
			_marken.erase(k)
	var r: Dictionary = (R.get("markierung", {}) as Dictionary).get("heilort", {}) if R.get("markierung") is Dictionary else {}
	if not Werte.an("effekte.an", true):
		return
	for k in soll:
		if not _marken.has(k):
			_marken[k] = _heilort(soll[k], r)

func _heilort(H: Dictionary, r: Dictionary) -> Node3D:
	var f := farbe(r.get("farbe", "#3adf6a"), "geist")
	var w := Node3D.new()
	w.position = _boden(Vector2(float(H["x"]), float(H["y"])))
	haupt.add_child(w)
	var rad := float(H["r"])
	var scheibe := MeshInstance3D.new()
	var cm := CylinderMesh.new()
	cm.top_radius = rad
	cm.bottom_radius = rad
	cm.height = 0.02
	cm.radial_segments = 48
	scheibe.mesh = cm
	var m := _mat(f, float(r.get("deckkraft", 0.18)))
	scheibe.material_override = m
	w.add_child(scheibe)
	var tm := TorusMesh.new()
	tm.inner_radius = rad - float(r.get("rand", 0.12))
	tm.outer_radius = rad
	tm.rings = 48
	tm.ring_segments = 4
	var rand := MeshInstance3D.new()
	rand.mesh = tm
	rand.scale = Vector3(1, 0.1, 1)
	var m2 := _mat(f, float(r.get("rand_deckkraft", 0.7)))
	rand.material_override = m2
	w.add_child(rand)
	if bool(r.get("puls", true)):
		var tw := haupt.create_tween().set_loops()
		tw.tween_method(func(a: float): m2.albedo_color.a = a, 0.35, float(r.get("rand_deckkraft", 0.7)), 0.9)
		tw.tween_method(func(a: float): m2.albedo_color.a = a, float(r.get("rand_deckkraft", 0.7)), 0.35, 0.9)
		w.tree_exiting.connect(func(): tw.kill())
	return w

func laden() -> void:
	R = {}
	var f := FileAccess.open(DATEI, FileAccess.READ)
	if f:
		var j = JSON.parse_string(f.get_as_text())
		if j is Dictionary:
			R = j

## Rezept einer Gruppe nach Name; fehlt es, das Standardrezept der Gruppe (nie leer, solange die Datei da ist)
func rezept(gruppe: String, name: String) -> Dictionary:
	var g: Dictionary = R.get(gruppe, {}) if R.get(gruppe) is Dictionary else {}
	if g.get(name) is Dictionary:
		return g[name]
	return g.get("_standard", {}) if g.get("_standard") is Dictionary else {}

func farbe(wert, element: String) -> Color:
	var el: Dictionary = R.get("elemente", {}) if R.get("elemente") is Dictionary else {}
	var s := str(wert) if wert != null else ""
	if s == "" or s == "element":
		s = String(el.get(element, "#ff3a2a"))
	elif el.has(s):
		s = String(el[s])
	return Color.from_string(s, Color("ff3a2a"))

## Rezept abspielen. Gibt die Zahl der geplanten Teile zurück (für Tests).
func ausloesen(gruppe: String, name: String, ctx: Dictionary) -> int:
	if haupt == null or not Werte.an("effekte.an", true):
		return 0
	var r := rezept(gruppe, name)
	var element := String(r.get("element", ctx.get("element", "normal")))
	var n := 0
	for t in r.get("teile", []):
		if not (t is Dictionary):
			continue
		var bei = t.get("bei", 0.0)
		var s := float(ctx.get("t", 0.0)) if str(bei) == "ende" else float(bei)
		if str(bei) == "ende" and t.has("versatz"):
			s += float(t["versatz"])
		var teil: Dictionary = t
		if s <= 0.0:
			_teil(teil, ctx, element)
		else:
			haupt.get_tree().create_timer(s).timeout.connect(func(): if is_instance_valid(haupt): _teil(teil, ctx, element))
		n += 1
	return n

## Einstellungen des Spielers (Fenster Einstellungen, Barrierefreiheit): „Kampfeffekte (Partikel)“ aus = nur das Spielwichtige (Warnfelder, Name,
## Bewegung) bleibt; „Kamerawackeln“ aus = kein Wackeln
const SPIELWICHTIG := ["feld", "text", "bewegung"]
static func _cfg(key: String) -> bool:
	var cf := ConfigFile.new()
	if cf.load("user://hud_einstellungen.cfg") == OK:
		return bool(cf.get_value("anzeige", key, true))
	return true

func _teil(t: Dictionary, ctx: Dictionary, element: String) -> void:
	var f := farbe(t.get("farbe"), element)
	var art := String(t.get("art", ""))
	if not art in SPIELWICHTIG and not _cfg("fx"):
		return
	match art:
		"feld": _feld(t, ctx, f)
		"ring": for p in _orte(t, ctx): _ring(p, t, f)
		"spirale": for p in _orte(t, ctx): _spirale(p, t, f)
		"strahl": _strahl(t, ctx, f)
		"stoss": for p in _orte(t, ctx): _stoss(p, t, f)
		"siegel": for p in _orte(t, ctx): _siegel(p, t, f)
		"wolke": for p in _orte(t, ctx): _wolke(p, t, f)
		"licht": for p in _orte(t, ctx): _licht(p, t, f)
		"wackeln": _wackeln(t)
		"bewegung": _bewegung(t, ctx)
		"text": _text(t, ctx, f)
		"ranken", "bruch", "partikel":
			for p in _orte(t, ctx):
				kampf.partikel(p, String(t.get("profil", art)))
		"szene": for p in _orte(t, ctx): szene_spielen(p, t, f if t.has("farbe") else Color(0, 0, 0, 0))

# ───────────── Orte ─────────────
func _boden(v: Vector2) -> Vector3:
	return Vector3(v.x, (haupt._h(v.x, v.y) if haupt.has_method("_h") else 0.0) + 0.06, v.y)

func _orte(t: Dictionary, ctx: Dictionary) -> Array:
	var ort := String(t.get("ort", "ziel" if ctx.get("ziel") is Vector3 else "quelle"))
	var hoehe := float(t.get("hoehe", 0.0))
	var aus: Array = []
	match ort:
		"quelle", "ziel":
			var p = ctx.get(ort)
			if not (p is Vector3):
				p = ctx.get("quelle")
			if p is Vector3:
				aus.append((p as Vector3) + Vector3(0, hoehe, 0))
		"boden_quelle", "boden_ziel":
			var p = ctx.get(ort.substr(6))
			if not (p is Vector3):
				p = ctx.get("quelle")
			if p is Vector3:
				aus.append(_boden(Vector2((p as Vector3).x, (p as Vector3).z)) + Vector3(0, hoehe, 0))
		"felder":
			var fe: Array = ctx.get("felder", [])
			if not fe.is_empty():
				var m := Vector2.ZERO
				for v in fe:
					m += (v as Vector2)
				aus.append(_boden(m / fe.size()) + Vector3(0, hoehe, 0))
		"felder_alle":
			var fe: Array = ctx.get("felder", [])
			var schritt := maxi(1, int(ceil(fe.size() / 16.0)))
			for i in range(0, fe.size(), schritt):
				aus.append(_boden(fe[i] as Vector2) + Vector3(0, hoehe, 0))
	if aus.is_empty() and ctx.get("quelle") is Vector3:
		aus.append(ctx["quelle"])
	return aus

# ───────────── Hilfen ─────────────
func _mat(f: Color, alpha := 1.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.no_depth_test = false
	var c := f
	c.a = alpha
	m.albedo_color = c
	return m

func _weg(n: Node, s: float) -> void:
	haupt.get_tree().create_timer(s).timeout.connect(func(): if is_instance_valid(n): n.queue_free())

func _ausblenden(m: StandardMaterial3D, von: float, dauer: float, nach := 0.0) -> void:
	var tw := haupt.create_tween()
	if nach > 0.0:
		tw.tween_interval(nach)
	tw.tween_method(func(a: float): m.albedo_color.a = a, von, 0.0, maxf(0.05, dauer))

# ───────────── Bausteine ─────────────
## Bodenfelder der Ansage: leuchten t Sekunden (pulsierend), blitzen beim Einschlag auf und blenden aus (wie Web kampf3d ansageZeigen, Deckkraft 0,3)
func _feld(t: Dictionary, ctx: Dictionary, f: Color) -> void:
	# Nutzer 17.12.: Warnfelder IMMER in der Feldfarbe (effekte.json „feld_farbe“, rot) – die Elementfarbe gilt nur für Effekte und Teilchen
	if not t.has("farbe") and R.has("feld_farbe"):
		f = farbe(R["feld_farbe"], "normal")
	var fe: Array = ctx.get("felder", [])
	if fe.is_empty():
		return
	var dauer := maxf(0.15, float(t.get("dauer", ctx.get("t", 1.0))))
	var a0 := float(t.get("deckkraft", 0.42))
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	var q := PlaneMesh.new()
	q.size = Vector2.ONE * float(t.get("groesse", 0.92))
	mm.mesh = q
	mm.instance_count = fe.size()
	for i in fe.size():
		mm.set_instance_transform(i, Transform3D(Basis(), _boden(fe[i] as Vector2)))   # Feldmitten (boss.ts ansageFelder rechnet +0,5)
	var mi := MultiMeshInstance3D.new()
	mi.multimesh = mm
	var m := _mat(f, a0)
	mi.material_override = m
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	haupt.add_child(mi)
	var tw := haupt.create_tween()
	var puls := int(clampf(dauer / 0.5, 1.0, 20.0))
	for i in puls:
		tw.tween_method(func(a: float): m.albedo_color.a = a, a0, a0 + 0.18, dauer / puls * 0.5)
		tw.tween_method(func(a: float): m.albedo_color.a = a, a0 + 0.18, a0, dauer / puls * 0.5)
	tw.tween_method(func(a: float): m.albedo_color.a = a, 0.75, 0.0, 0.35)
	tw.tween_callback(mi.queue_free)

## flacher Ring, der sich aufweitet und verblasst
func _ring(p: Vector3, t: Dictionary, f: Color) -> void:
	var dauer := float(t.get("dauer", 0.8))
	var tm := TorusMesh.new()
	tm.inner_radius = 0.86
	tm.outer_radius = 1.0
	tm.rings = 32
	tm.ring_segments = 4
	var mi := MeshInstance3D.new()
	mi.mesh = tm
	var m := _mat(f, float(t.get("deckkraft", 0.8)))
	mi.material_override = m
	mi.position = p + Vector3(0, 0.08, 0)
	var r0 := float(t.get("von", 0.3))
	var r1 := float(t.get("bis", t.get("groesse", 2.2)))
	mi.scale = Vector3(r0, 0.15, r0)
	haupt.add_child(mi)
	var tw := haupt.create_tween()
	tw.tween_property(mi, "scale", Vector3(r1, 0.15, r1), dauer).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_QUAD)
	_ausblenden(m, m.albedo_color.a, dauer * 0.7, dauer * 0.3)
	_weg(mi, dauer + 0.1)

## Teilchen auf einer Spirale um den Punkt (Wirbelwind, Sandsturm): steigen auf, kreisen, weiten sich auf
func _spirale(p: Vector3, t: Dictionary, f: Color) -> void:
	var dauer := float(t.get("dauer", 1.2))
	var tl: CPUParticles3D = kampf._teilchen(p, int(t.get("anzahl", 70)), f, float(t.get("teilchen", 0.1)), dauer)
	tl.emission_shape = CPUParticles3D.EMISSION_SHAPE_RING
	tl.emission_ring_axis = Vector3.UP
	tl.emission_ring_radius = float(t.get("groesse", 0.9))
	tl.emission_ring_inner_radius = float(t.get("groesse", 0.9)) * 0.6
	tl.emission_ring_height = 0.0
	tl.direction = Vector3.UP
	tl.spread = 10.0
	tl.initial_velocity_min = float(t.get("steigen", 0.8))
	tl.initial_velocity_max = float(t.get("steigen", 0.8)) * 1.5
	tl.orbit_velocity_min = float(t.get("drehen", 0.6))
	tl.orbit_velocity_max = float(t.get("drehen", 0.6)) * 1.4
	tl.radial_accel_min = float(t.get("aufweiten", 0.6))
	tl.radial_accel_max = float(t.get("aufweiten", 0.6)) * 1.5
	tl.gravity = Vector3.ZERO
	tl.explosiveness = float(t.get("stoss", 0.3))
	if t.has("farbe2"):
		var tl2: CPUParticles3D = kampf._teilchen(p, int(t.get("anzahl", 70)) / 2, farbe(t["farbe2"], "normal"), float(t.get("teilchen", 0.1)) * 0.8, dauer)
		tl2.emission_shape = tl.emission_shape
		tl2.emission_ring_axis = Vector3.UP
		tl2.emission_ring_radius = tl.emission_ring_radius
		tl2.emission_ring_inner_radius = tl.emission_ring_inner_radius
		tl2.emission_ring_height = 0.0
		tl2.direction = Vector3.UP
		tl2.initial_velocity_min = tl.initial_velocity_min
		tl2.initial_velocity_max = tl.initial_velocity_max
		tl2.orbit_velocity_min = -tl.orbit_velocity_max
		tl2.orbit_velocity_max = -tl.orbit_velocity_min
		tl2.gravity = Vector3.ZERO

## heller Streifen von der Quelle zum Ziel (Eisenschuss), blendet schnell aus
func _strahl(t: Dictionary, ctx: Dictionary, f: Color) -> void:
	var a = ctx.get("quelle")
	var b = ctx.get("ziel")
	if not (a is Vector3 and b is Vector3):
		return
	var h := float(t.get("hoehe", 1.1))
	var pa: Vector3 = a + Vector3(0, h, 0)
	var pb: Vector3 = b + Vector3(0, h, 0)
	var laenge := pa.distance_to(pb)
	if laenge < 0.05:
		return
	var dauer := float(t.get("dauer", 0.35))
	var bm := BoxMesh.new()
	var br := float(t.get("breite", 0.12))
	bm.size = Vector3(br, br, laenge)
	var mi := MeshInstance3D.new()
	mi.mesh = bm
	var m := _mat(f, 0.95)
	mi.material_override = m
	haupt.add_child(mi)
	mi.global_position = (pa + pb) * 0.5
	mi.look_at(pb, Vector3.UP if absf((pb - pa).normalized().y) < 0.99 else Vector3.RIGHT)
	_ausblenden(m, 0.95, dauer)
	_weg(mi, dauer + 0.1)

## Teilchenstoß: richtung auf | ab | rund | fall (von oben), anzahl, tempo, schwerkraft, teilchen (Größe)
func _stoss(p: Vector3, t: Dictionary, f: Color) -> void:
	var dauer := float(t.get("dauer", 0.9))
	var richtung := String(t.get("richtung", "rund"))
	var start := p + (Vector3(0, float(t.get("fallhoehe", 2.6)), 0) if richtung == "fall" else Vector3(0, 0.1, 0))
	var tl: CPUParticles3D = kampf._teilchen(start, int(t.get("anzahl", 30)), f, float(t.get("teilchen", 0.08)), dauer)
	var tempo := float(t.get("tempo", 2.0))
	tl.explosiveness = float(t.get("stoss", 0.9))
	tl.gravity = Vector3(0, -float(t.get("schwerkraft", 4.0)), 0)
	match richtung:
		"auf":
			tl.direction = Vector3.UP
			tl.spread = float(t.get("streuung", 25.0))
		"ab":
			tl.direction = Vector3.DOWN
			tl.spread = float(t.get("streuung", 25.0))
		"fall":
			tl.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
			tl.emission_sphere_radius = float(t.get("groesse", 0.8))
			tl.direction = Vector3.DOWN
			tl.spread = 10.0
			tempo = float(t.get("tempo", 0.3))
		_:
			tl.direction = Vector3.UP
			tl.spread = float(t.get("streuung", 80.0))
			tl.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
			tl.emission_sphere_radius = float(t.get("groesse", 0.4))
	tl.initial_velocity_min = tempo * 0.6
	tl.initial_velocity_max = tempo

## Bodensiegel: zwei Ringe und Runenstriche, die sich drehen, aufleuchten und verblassen (Arkan-Siegel)
func _siegel(p: Vector3, t: Dictionary, f: Color) -> void:
	var dauer := float(t.get("dauer", 1.6))
	var gr := float(t.get("groesse", 1.0))
	var w := Node3D.new()
	w.position = p + Vector3(0, 0.07, 0)
	haupt.add_child(w)
	var m := _mat(f, 0.0)
	for r in [[0.86 * gr, gr], [0.52 * gr, 0.6 * gr]]:
		var tm := TorusMesh.new()
		tm.inner_radius = r[0]
		tm.outer_radius = r[1]
		tm.rings = 40
		tm.ring_segments = 4
		var mi := MeshInstance3D.new()
		mi.mesh = tm
		mi.scale = Vector3(1, 0.12, 1)
		mi.material_override = m
		w.add_child(mi)
	for i in 8:
		var bm := BoxMesh.new()
		bm.size = Vector3(0.05 * gr, 0.02, 0.24 * gr)
		var st := MeshInstance3D.new()
		st.mesh = bm
		st.material_override = m
		var wi := TAU * i / 8.0
		st.position = Vector3(cos(wi), 0, sin(wi)) * 0.73 * gr
		st.rotation.y = -wi + (0.6 if i % 2 == 0 else -0.6)
		w.add_child(st)
	var tw := haupt.create_tween()
	tw.tween_method(func(a: float): m.albedo_color.a = a, 0.0, 0.9, dauer * 0.2)
	tw.parallel().tween_property(w, "rotation:y", TAU * float(t.get("drehen", 0.5)), dauer)
	tw.tween_method(func(a: float): m.albedo_color.a = a, 0.9, 0.0, dauer * 0.3)
	_weg(w, dauer * 1.6)

## weiche Wolke (Nebel, Staub, Schwaden): große, langsam treibende, verblassende Flecken
func _wolke(p: Vector3, t: Dictionary, f: Color) -> void:
	var dauer := float(t.get("dauer", 1.8))
	var tl := CPUParticles3D.new()
	var qm := QuadMesh.new()
	qm.size = Vector2.ONE * float(t.get("teilchen", 0.9))
	var m := _mat(f, float(t.get("deckkraft", 0.35)))
	m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	m.vertex_color_use_as_albedo = true
	qm.material = m
	tl.mesh = qm
	tl.amount = int(t.get("anzahl", 18))
	tl.lifetime = dauer
	tl.one_shot = true
	tl.explosiveness = 0.7
	tl.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
	tl.emission_sphere_radius = float(t.get("groesse", 1.2))
	tl.direction = Vector3.UP
	tl.spread = 60.0
	tl.initial_velocity_min = 0.1
	tl.initial_velocity_max = float(t.get("tempo", 0.5))
	tl.gravity = Vector3(0, float(t.get("steigen", 0.1)), 0)
	var g := Gradient.new()
	g.set_color(0, Color(1, 1, 1, 1))
	g.set_color(1, Color(1, 1, 1, 0))
	tl.color_ramp = g
	tl.position = p + Vector3(0, 0.3, 0)
	haupt.add_child(tl)
	tl.emitting = true
	_weg(tl, dauer + 1.0)

func _licht(p: Vector3, t: Dictionary, f: Color) -> void:
	var dauer := float(t.get("dauer", 0.6))
	var l := OmniLight3D.new()
	l.light_color = f
	l.light_energy = float(t.get("staerke", 2.5))
	l.omni_range = float(t.get("groesse", 4.0))
	l.position = p + Vector3(0, 1.0, 0)
	haupt.add_child(l)
	var tw := haupt.create_tween()
	tw.tween_property(l, "light_energy", 0.0, dauer)
	tw.tween_callback(l.queue_free)

## Kamerawackeln (abschaltbar: Werte effekte.wackeln)
func _wackeln(t: Dictionary) -> void:
	if not Werte.an("effekte.wackeln", true) or not _cfg("wackeln"):
		return
	var kam := haupt.get_viewport().get_camera_3d()
	if kam == null:
		return
	var st := float(t.get("staerke", 0.2)) * 0.25
	var dauer := float(t.get("dauer", 0.35))
	var tw := haupt.create_tween()
	var n := int(clampf(dauer / 0.05, 2.0, 30.0))
	for i in n:
		var k := 1.0 - float(i) / n
		tw.tween_property(kam, "h_offset", randf_range(-st, st) * k, dauer / n)
		tw.parallel().tween_property(kam, "v_offset", randf_range(-st, st) * k, dauer / n)
	tw.tween_property(kam, "h_offset", 0.0, 0.05)
	tw.parallel().tween_property(kam, "v_offset", 0.0, 0.05)

## Bewegung am Modell nach Name: erst der Name vom Server (ctx.b, wenn "vom_server"), dann die Liste im Rezept; fehlt alles, Ersatz per Code
func _bewegung(t: Dictionary, ctx: Dictionary) -> void:
	var wer := String(t.get("wer", "quelle"))
	var fg: Dictionary = ctx.get(wer + "_fg", {}) if ctx.get(wer + "_fg") is Dictionary else {}
	if fg.is_empty():
		return
	var namen: Array = []
	if bool(t.get("vom_server", true)) and String(ctx.get("b", "")) != "":
		namen.append(String(ctx["b"]))
	var liste = t.get("name", [])
	namen.append_array(liste if liste is Array else [liste])
	var dauer := float(t.get("dauer", maxf(0.8, float(ctx.get("t", 0.8)))))
	var ap = fg.get("ap")
	for n in namen:
		if ap is AnimationPlayer and (ap as AnimationPlayer).has_animation(fg.get("form_clips", {}).get(String(n), String(n))):
			kampf._bewegung(fg, String(n), dauer)
			return
	_ersatz(fg, String(t.get("ersatz", "ducken")), dauer)

## Ersatzbewegung ohne passende Animation: ducken (zusammenziehen), springen, drehen, wachsen
func _ersatz(fg: Dictionary, art: String, dauer: float) -> void:
	var w = fg.get("wurzel")
	if not (w is Node3D):
		return
	var n: Node3D = w
	var tw := haupt.create_tween()
	var d := clampf(dauer, 0.3, 2.0)
	match art:
		"springen":
			var y0 := n.position.y
			tw.tween_property(n, "position:y", y0 + 0.6, d * 0.4).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_QUAD)
			tw.tween_property(n, "position:y", y0, d * 0.4).set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_QUAD)
		"drehen":
			var r0 := n.rotation.y
			tw.tween_property(n, "rotation:y", r0 + TAU, d * 0.8)
		"wachsen":
			var s0 := n.scale
			tw.tween_property(n, "scale", s0 * 1.15, d * 0.4)
			tw.tween_property(n, "scale", s0, d * 0.4)
		_:
			var s1 := n.scale
			tw.tween_property(n, "scale", Vector3(s1.x * 1.08, s1.y * 0.85, s1.z * 1.08), d * 0.6)
			tw.tween_property(n, "scale", s1, d * 0.2).set_trans(Tween.TRANS_BACK)

## Schriftzug über der Quelle („Rundumschlag!“): steigt auf und verblasst. Platzhalter {name}, {text}
func _text(t: Dictionary, ctx: Dictionary, f: Color) -> void:
	var s := String(t.get("text", "{name}!"))
	s = s.replace("{name}", Tx.t(String(ctx.get("name", "")))).replace("{text}", Tx.t(String(ctx.get("text", ""))))
	if s.strip_edges() in ["", "!"]:
		return
	var p = ctx.get(String(t.get("ort", "quelle")))
	if not (p is Vector3):
		p = ctx.get("quelle")
	if not (p is Vector3):
		return
	var l := Label3D.new()
	l.text = s
	l.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	l.no_depth_test = true
	l.fixed_size = true
	l.pixel_size = 0.0016
	l.font_size = int(t.get("groesse", 44))
	l.outline_size = 10
	l.modulate = f if t.has("farbe") else Color("ff7a5a")
	l.outline_modulate = Color(0, 0, 0, 0.9)
	l.position = (p as Vector3) + Vector3(0, float(t.get("hoehe", 3.0)), 0)
	haupt.add_child(l)
	var dauer := float(t.get("dauer", 1.6))
	var tw := haupt.create_tween()
	tw.tween_property(l, "position:y", l.position.y + 0.6, dauer)
	tw.parallel().tween_property(l, "modulate:a", 0.0, dauer * 0.4).set_delay(dauer * 0.6)
	tw.tween_callback(l.queue_free)

# ───────────── Baustein „szene“ (Nutzer 18.12., Build 2.2) ─────────────
## Eine fertige Effekt-Szene aus einem Nachlade-Paket abspielen: Partikel, Modelle, Animationen, Materialien und Shader – KEINE Skripte
## (Apple-Regel 2.5.2: kein nachgeladener Code). Teil: {art:"szene", szene:"res://effekte/<name>.tscn", ort, groesse?, farbe?, dauer?, anim?, hoehe?}.
## Erlaubt sind nur Szenen unter effekte.szene_ordner (nachladbar). Fehlt die Szene (Paket noch nicht da) oder hat sie ein Skript: nichts.
var _szene_ok := {}   ## Pfad → bool (geprüft)

## true, wenn die Szene in einem erlaubten Ordner liegt und weder sie noch ihre Abhängigkeiten ein Skript enthalten
func szene_erlaubt(pfad: String) -> bool:
	if _szene_ok.has(pfad):
		return _szene_ok[pfad]
	var ok := false
	var ordner: Array = Werte.liste("effekte.szene_ordner", ["res://effekte/"])
	if pfad.get_extension() in ["tscn", "scn", "glb"] and not ".." in pfad and ordner.any(func(o): return pfad.begins_with(String(o))) and ResourceLoader.exists(pfad):
		ok = _ohne_skript(pfad, 0)
		if ok:
			var ps = ResourceLoader.load(pfad, "PackedScene")
			if ps is PackedScene:
				var st: SceneState = (ps as PackedScene).get_state()
				for i in st.get_node_count():
					for k in st.get_node_property_count(i):
						if st.get_node_property_name(i, k) == "script":
							ok = false
			else:
				ok = false
	if not ok:
		push_warning("Effekt-Szene abgelehnt (Ordner, fehlt oder Skript): " + pfad)
	_szene_ok[pfad] = ok
	return ok

static func _ohne_skript(pfad: String, tiefe: int) -> bool:
	if tiefe > 6:
		return false
	for d in ResourceLoader.get_dependencies(pfad):
		var dp := String(d).get_slice("::", 2) if "::" in String(d) else String(d)
		var typ := String(d).get_slice("::", 1) if "::" in String(d) else ""
		if dp.ends_with(".gd") or dp.ends_with(".gdc") or dp.ends_with(".cs") or "Script" in typ:
			return false
		if (dp.ends_with(".glb") or dp.ends_with(".tscn") or dp.ends_with(".scn") or dp.ends_with(".tres") or dp.ends_with(".res")) and not _ohne_skript(dp, tiefe + 1):
			return false
	return true

func szene_spielen(p: Vector3, t: Dictionary, f: Color) -> Node3D:
	var pfad := String(t.get("szene", ""))
	if pfad == "" or not szene_erlaubt(pfad):
		return null
	var ps = ResourceLoader.load(pfad, "PackedScene")
	if not (ps is PackedScene):
		return null
	var n = (ps as PackedScene).instantiate()
	var w: Node3D
	if n is Node3D:
		w = n
	else:
		w = Node3D.new()
		w.add_child(n)
	w.name = "EffektSzene"
	w.position = p   # hoehe rechnet _orte schon ein
	w.scale = Vector3.ONE * float(t.get("groesse", 1.0))
	haupt.add_child(w)
	if f.a > 0.0:
		_szene_faerben(w, f)
	for c in [w] + w.find_children("*", "", true, false):
		if c is GPUParticles3D or c is CPUParticles3D:
			c.restart()
			c.emitting = true
		elif c is AnimationPlayer:
			var ap := c as AnimationPlayer
			var a := String(t.get("anim", ap.autoplay))
			if a == "" and ap.get_animation_list().size() > 0:
				a = ap.get_animation_list()[0]
			if a != "" and ap.has_animation(a):
				ap.play(a)
	_weg(w, maxf(0.1, float(t.get("dauer", 2.0))))
	return w

## Farbe auf Partikel, Lichter, Sprites und Materialien legen (Kopien, das Paket bleibt unverändert)
func _szene_faerben(w: Node, f: Color) -> void:
	for c in [w] + w.find_children("*", "", true, false):
		if c is CPUParticles3D:
			(c as CPUParticles3D).color = f
		elif c is GPUParticles3D and (c as GPUParticles3D).process_material is ParticleProcessMaterial:
			var m := ((c as GPUParticles3D).process_material as ParticleProcessMaterial).duplicate() as ParticleProcessMaterial
			m.color = f
			(c as GPUParticles3D).process_material = m
		elif c is Light3D:
			(c as Light3D).light_color = f
		elif c is SpriteBase3D or c is Label3D:
			c.modulate = f
		elif c is GeometryInstance3D and (c as GeometryInstance3D).material_override is StandardMaterial3D:
			var sm := ((c as GeometryInstance3D).material_override as StandardMaterial3D).duplicate() as StandardMaterial3D
			sm.albedo_color = Color(f.r, f.g, f.b, sm.albedo_color.a)
			(c as GeometryInstance3D).material_override = sm

