extends Node3D
## Sichtbare Effekte der Spezialangriffe (Port von realtime/client/src/welt3d/spezialfx.ts, Etappe 1): Partikel und leuchtende Ringe.
## Die Bewegung der Figur kommt aus dem Modell (spezial_*), hier kommt alles dazu, was man im Bild sehen soll:
##   wirbelwind   Staub und Gold, der sich spiralig um den Helden dreht, dazu ein Windring am Boden
##   arkansiegel  violettes Siegel (Ringe mit Runenstrichen) am Gegner, Funken steigen auf
##   eisenschuss  heller Streifen vom Helden zum Gegner, dann Funkenschauer am Einschlag
##   ranken       grüne Ranken-Partikel, die spiralig um den Gegner wachsen und welken
##   bruch        Steinsplitter regnen auf den Gegner, glühender Riss-Ring am Boden
## Boss-Ansagen (Einschlag): Staubring, Splitter und Bodenringe in der Farbe des Elements (vereinfacht gegenüber dem Web).
## Reine Darstellung. Auslöser: Spielzustand.kampf_ereignis mit a == "spezial" ({id, s, z}) und a == "ansage_treffer" ({name, felder}).
## Am Handy halb so viele Teilchen. Besitzer: Lead.

const FARBE_ELEMENT := {"eis": Color("4aa8ff"), "sand": Color("e0b030"), "geist": Color("3adf6a"), "stein": Color("c48a4a"), "feuer": Color("ff7a1a"), "wind": Color("e8f0ff"), "normal": Color("ff3a2a")}
## Ansage -> Element (Namen wie spezialfx.ts ANSAGE_FX)
const ANSAGE_ELEMENT := {"Frostnova": "eis", "Eisfeld": "eis", "Stampf-Ring": "stein", "Felsbrocken": "stein", "Sturzflug": "wind", "Sturmböe": "wind", "Federsturm": "wind",
	"Grabessturm": "geist", "Geisterflut": "geist", "Säbelwirbel": "geist", "Sandschlag": "sand", "Sandsturm": "sand", "Treibsand": "sand", "Rundumschlag": "normal", "Ansturm": "stein"}

var haupt: Node
var _punkt: Texture2D
var _ring_mesh: Mesh
var laufend := 0                 # Anzahl laufender Effekte (Prüfungen)

func starten(h: Node) -> void:
	haupt = h
	name = "SpezialFx"
	Spielzustand.kampf_ereignis.connect(_ereignis)

func _handy() -> bool:
	return OS.has_feature("mobile")

func _dichte(n: int) -> int:
	return maxi(4, int(round(n * (0.5 if _handy() else 1.0))))

func _hoehe(p: Vector2) -> float:
	return float(haupt.gelaende_obj.steh_hoehe(p.x, p.y)) if haupt != null and haupt.gelaende_obj != null else 0.0

func _ereignis(e: Dictionary) -> void:
	var a := String(e.get("a", ""))
	if a == "spezial":
		var von: Vector2 = e.get("pos", Vector2.ZERO)
		var ziel = null
		var zid = e.get("z", null)
		if zid != null and Spielzustand.gegner.has(int(zid)) and Spielzustand.gegner[int(zid)].has("pos"):
			ziel = Spielzustand.gegner[int(zid)]["pos"]
		start(String(e.get("s", "")), von, ziel)
	elif a == "ansage_treffer":
		var zellen: Array = e.get("zellen", [])
		boss(String(e.get("name", "")), zellen)

## Ein Effekt: von = Stelle des Helden, ziel = Stelle des Gegners (falls bekannt; Godot-Felder als Vector2)
func start(art: String, von: Vector2, ziel = null) -> void:
	var z: Vector2 = ziel if ziel is Vector2 else von + Vector2(1.6, 0.0)
	match art:
		"wirbelwind": _wirbelwind(von)
		"arkansiegel": _siegel(z)
		"eisenschuss": _schuss(von, z)
		"ranken": _ranken(z)
		"bruch": _bruch(z)

# ---- Bausteine ---------------------------------------------------------------------------------------

func _punkt_textur() -> Texture2D:
	if _punkt == null:
		var g := Gradient.new()
		g.set_color(0, Color(1, 1, 1, 1))
		g.set_color(1, Color(1, 1, 1, 0))
		var t := GradientTexture2D.new()
		t.gradient = g
		t.fill = GradientTexture2D.FILL_RADIAL
		t.fill_from = Vector2(0.5, 0.5)
		t.fill_to = Vector2(1.0, 0.5)
		t.width = 32
		t.height = 32
		_punkt = t
	return _punkt

func _aufraeumen(n: Node, dauer: float) -> void:
	laufend += 1
	get_tree().create_timer(dauer + 0.2).timeout.connect(func():
		laufend -= 1
		if is_instance_valid(n):
			n.queue_free())

## Teilchenwolke (einmalig) an p; radial/spiralig über die Parameter der CPUParticles3D
func _wolke(p: Vector2, hoch: float, farbe: Color, anzahl: int, dauer: float, groesse: float, f: Callable, additiv := true) -> CPUParticles3D:
	var c := CPUParticles3D.new()
	c.one_shot = true
	c.emitting = true
	c.amount = _dichte(anzahl)
	c.lifetime = dauer
	c.explosiveness = 0.9
	c.local_coords = false
	c.draw_order = CPUParticles3D.DRAW_ORDER_INDEX
	var q := QuadMesh.new()
	q.size = Vector2.ONE * groesse
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD if additiv else BaseMaterial3D.BLEND_MODE_MIX
	m.vertex_color_use_as_albedo = true
	m.albedo_texture = _punkt_textur()
	m.albedo_color = farbe
	q.material = m
	c.mesh = q
	var verlauf := Gradient.new()
	verlauf.set_color(0, Color(1, 1, 1, 1))
	verlauf.set_color(1, Color(1, 1, 1, 0))
	c.color_ramp = verlauf
	add_child(c)
	c.global_position = Vector3(p.x, _hoehe(p) + hoch, p.y)
	f.call(c)
	if c.has_meta("mix"):
		m.blend_mode = BaseMaterial3D.BLEND_MODE_MIX
	_aufraeumen(c, dauer)
	return c

## flacher leuchtender Ring am Boden; wächst von r0 auf r1 und blendet aus
func _ring(p: Vector2, farbe: Color, r0: float, r1: float, dauer: float, dreh := 0.0, additiv := true) -> void:
	if _ring_mesh == null:
		var t := TorusMesh.new()
		t.inner_radius = 0.9
		t.outer_radius = 1.0
		t.rings = 32
		t.ring_segments = 3
		_ring_mesh = t
	var mi := MeshInstance3D.new()
	mi.mesh = _ring_mesh
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD if additiv else BaseMaterial3D.BLEND_MODE_MIX
	m.albedo_color = Color(farbe.r, farbe.g, farbe.b, 0.9)
	m.no_depth_test = false
	mi.material_override = m
	mi.scale = Vector3(r0, 0.02, r0)
	add_child(mi)
	mi.global_position = Vector3(p.x, _hoehe(p) + 0.07, p.y)
	var tw := create_tween().set_parallel(true)
	tw.tween_property(mi, "scale", Vector3(r1, 0.02, r1), dauer)
	tw.tween_property(m, "albedo_color:a", 0.0, dauer).set_ease(Tween.EASE_IN)
	if dreh != 0.0:
		tw.tween_property(mi, "rotation:y", dreh, dauer)
	_aufraeumen(mi, dauer)

# ---- Spezialangriffe des Helden ---------------------------------------------------------------------

func _wirbelwind(v: Vector2) -> void:
	_wolke(v, 0.4, Color("d9a441"), 90, 1.1, 0.28, func(c: CPUParticles3D):
		c.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE_SURFACE
		c.emission_sphere_radius = 0.8
		c.orbit_velocity_min = 1.0
		c.orbit_velocity_max = 1.6
		c.direction = Vector3.UP
		c.spread = 70.0
		c.initial_velocity_min = 0.6
		c.initial_velocity_max = 1.8
		c.gravity = Vector3.ZERO
		c.radial_accel_min = 1.0
		c.radial_accel_max = 2.2
		c.set_meta("mix", true))
	_wolke(v, 0.6, Color.WHITE, 40, 0.9, 0.2, func(c: CPUParticles3D):
		c.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE_SURFACE
		c.emission_sphere_radius = 0.6
		c.orbit_velocity_min = -1.4
		c.orbit_velocity_max = -0.9
		c.direction = Vector3.UP
		c.spread = 60.0
		c.initial_velocity_min = 0.5
		c.initial_velocity_max = 1.3
		c.gravity = Vector3.ZERO)
	_ring(v, Color("e8b64a"), 0.4, 2.1, 0.8, 2.5, false)

func _siegel(z: Vector2) -> void:
	_ring(z, Color("8a4dff"), 0.3, 1.5, 1.6, 1.2, false)
	_ring(z, Color("5b2bd6"), 0.2, 1.1, 1.6, -2.0, false)
	_wolke(z, 0.1, Color("9a5cff"), 60, 1.6, 0.2, func(c: CPUParticles3D):
		c.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE_SURFACE
		c.emission_sphere_radius = 0.9
		c.direction = Vector3.UP
		c.spread = 15.0
		c.initial_velocity_min = 0.6
		c.initial_velocity_max = 1.6
		c.orbit_velocity_min = 0.3
		c.orbit_velocity_max = 0.6
		c.gravity = Vector3.ZERO
		c.explosiveness = 0.2
		c.set_meta("mix", true))

func _schuss(v: Vector2, z: Vector2) -> void:
	var y0 := _hoehe(v) + 1.3
	var y1 := _hoehe(z) + 1.0
	var a := Vector3(v.x, y0, v.y)
	var b := Vector3(z.x, y1, z.y)
	var l := maxf(0.5, a.distance_to(b))
	var mi := MeshInstance3D.new()
	var cy := CylinderMesh.new()
	cy.top_radius = 0.05
	cy.bottom_radius = 0.05
	cy.height = 1.0
	mi.mesh = cy
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.albedo_color = Color("dfeaff")
	mi.material_override = m
	add_child(mi)
	mi.global_position = (a + b) * 0.5
	mi.scale = Vector3(1, 0.01, 1)
	var dir := (b - a).normalized()
	mi.global_transform = Transform3D(Basis(Quaternion(Vector3.UP, dir)), (a + b) * 0.5).scaled_local(Vector3(1, 0.01, 1))
	var anim := func(k: float):
		var kopf := minf(1.0, k * 2.4)
		var schwanz := maxf(0.0, k * 2.4 - 0.7)
		var laenge := maxf(0.01, (kopf - schwanz) * l)
		var mitte := a.lerp(b, (kopf + schwanz) * 0.5)
		mi.global_transform = Transform3D(Basis(Quaternion(Vector3.UP, dir)), mitte).scaled_local(Vector3(1, laenge, 1))
		m.albedo_color.a = 1.0 - maxf(0.0, k - 0.6) / 0.4
	create_tween().tween_method(anim, 0.0, 1.0, 0.35)
	_aufraeumen(mi, 0.35)
	get_tree().create_timer(0.14).timeout.connect(func():
		_wolke(z, 1.0, Color("fff2c0"), 50, 0.9, 0.2, func(c: CPUParticles3D):
			c.emission_shape = CPUParticles3D.EMISSION_SHAPE_POINT
			c.direction = Vector3.UP
			c.spread = 90.0
			c.initial_velocity_min = 1.0
			c.initial_velocity_max = 3.2
			c.gravity = Vector3(0, -3.0, 0))
		_ring(z, Color("dfeaff"), 0.2, 1.0, 0.5))

func _ranken(z: Vector2) -> void:
	_wolke(z, 0.1, Color("2fae3c"), 110, 2.4, 0.26, func(c: CPUParticles3D):
		c.emission_shape = CPUParticles3D.EMISSION_SHAPE_RING
		c.emission_ring_radius = 0.6
		c.emission_ring_inner_radius = 0.45
		c.emission_ring_height = 0.05
		c.emission_ring_axis = Vector3.UP
		c.direction = Vector3.UP
		c.spread = 5.0
		c.initial_velocity_min = 0.5
		c.initial_velocity_max = 1.2
		c.orbit_velocity_min = 0.4
		c.orbit_velocity_max = 0.7
		c.gravity = Vector3.ZERO
		c.explosiveness = 0.15
		c.set_meta("mix", true))
	_wolke(z, 0.4, Color("7ddc5a"), 30, 2.4, 0.18, func(c: CPUParticles3D):
		c.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
		c.emission_sphere_radius = 0.5
		c.direction = Vector3.UP
		c.spread = 180.0
		c.initial_velocity_min = 0.1
		c.initial_velocity_max = 0.4
		c.gravity = Vector3.ZERO
		c.explosiveness = 0.2)
	_ring(z, Color("2fae3c"), 0.3, 1.1, 0.9, 0.0, false)

func _bruch(z: Vector2) -> void:
	_wolke(z, 2.4, Color("7a6a55"), 70, 1.6, 0.3, func(c: CPUParticles3D):
		c.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
		c.emission_sphere_radius = 0.8
		c.direction = Vector3.DOWN
		c.spread = 12.0
		c.initial_velocity_min = 1.0
		c.initial_velocity_max = 3.0
		c.gravity = Vector3(0, -6.0, 0)
		c.explosiveness = 0.5
		c.set_meta("mix", true))
	_wolke(z, 0.1, Color("ff7a1a"), 40, 1.6, 0.2, func(c: CPUParticles3D):
		c.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
		c.emission_sphere_radius = 0.9
		c.direction = Vector3.UP
		c.spread = 40.0
		c.initial_velocity_min = 0.6
		c.initial_velocity_max = 1.6
		c.gravity = Vector3(0, -1.6, 0)
		c.explosiveness = 0.3
		c.set_meta("mix", true))
	_ring(z, Color("e0620a"), 0.2, 1.6, 1.1, 0.0, false)

# ---- Boss-Ansage (Einschlag) -------------------------------------------------------------------------

## zellen: getroffene Felder (Godot-Felder als Vector2, Mitte des Feldes). Vereinfachung: Staubring und Splitter um die Mitte plus Ring in Elementfarbe.
func boss(ansage: String, zellen: Array) -> void:
	if zellen.is_empty():
		return
	var s := Vector2.ZERO
	for c in zellen:
		s += c as Vector2
	var m := s / float(zellen.size())
	var r := 0.8
	for c in zellen:
		r = maxf(r, m.distance_to(c as Vector2) + 0.5)
	r = minf(r, 9.0)
	var el := String(ANSAGE_ELEMENT.get(ansage, "normal"))
	var farbe: Color = FARBE_ELEMENT.get(el, FARBE_ELEMENT["normal"])
	_wolke(m, 0.15, farbe.lerp(Color(0.72, 0.66, 0.54), 0.5), 50, 1.2, 1.2, func(c: CPUParticles3D):
		c.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE_SURFACE
		c.emission_sphere_radius = maxf(r * 0.6, 0.6)
		c.direction = Vector3.UP
		c.spread = 80.0
		c.initial_velocity_min = 0.5
		c.initial_velocity_max = 1.5
		c.gravity = Vector3(0, -0.6, 0)
		c.set_meta("mix", true))
	_wolke(m, 0.2, farbe, 22, 0.7, 0.45, func(c: CPUParticles3D):
		c.emission_shape = CPUParticles3D.EMISSION_SHAPE_POINT
		c.direction = Vector3.UP
		c.spread = 90.0
		c.initial_velocity_min = 1.0
		c.initial_velocity_max = 2.4
		c.gravity = Vector3(0, -4.0, 0))
	_ring(m, farbe, 0.2, maxf(r, 1.0) + 0.3, 0.6, 0.0, true)
