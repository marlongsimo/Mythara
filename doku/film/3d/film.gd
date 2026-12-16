extends Node3D
# Riftmere-Lorefilm: baut je Szene eine 3D-Welt per Code und spielt sie ab.
# Aufruf (Bilder schreiben):
#   godot --path doku/film/3d --write-movie aus/f.png --fixed-fps 30 --quit-after <bilder> -- szene=sturm
# Die Zeit läuft fest mit 1/30 s pro Bild, damit jede Aufnahme gleich aussieht.

const WELLEN := [
	Vector4(1.0, 0.3, 0.22, 60.0), Vector4(0.7, 0.8, 0.20, 31.0), Vector4(1.0, -0.4, 0.18, 17.0),
	Vector4(0.3, 1.0, 0.15, 9.0), Vector4(-0.6, 1.0, 0.12, 5.0)]
const GRUEN := Color(0.35, 1.0, 0.6)

var szene := "sturm"
var t := 0.0
var env: Environment
var meer_mat: ShaderMaterial
var meer_staerke := 1.0
var himmel_mat: ShaderMaterial
var segel_mats: Array[ShaderMaterial] = []
var kamera: Camera3D
var mond: DirectionalLight3D
var blitzlicht: DirectionalLight3D
var schiff: Node3D
var vormast: Node3D          # oberer Teil des Vormasts (kann brechen)
var turm := {}               # Leuchtturm: lampe, licht, strahl
var gestalt_knoten: Node3D
var blitzstrahl: Node3D
var gischt: GPUParticles3D
var r := RandomNumberGenerator.new()

func _ready() -> void:
	for a in OS.get_cmdline_user_args():
		var kv := a.split("=")
		if kv.size() == 2 and kv[0] == "szene": szene = kv[1]
		if kv.size() == 2 and kv[0] == "t0": t = float(kv[1])
	r.seed = 7
	umgebung()
	kamera = Camera3D.new()
	kamera.fov = 42
	add_child(kamera)
	kamera.make_current()
	call("bau_" + szene)
	_process(0.0)

func _process(delta: float) -> void:
	t += delta
	meer_mat.set_shader_parameter("zeit", t)
	meer_mat.set_shader_parameter("staerke", meer_staerke)
	himmel_mat.set_shader_parameter("zeit", t)
	for m in segel_mats: m.set_shader_parameter("zeit", t)
	call("lauf_" + szene)

# =====================================================================
# Bausteine
# =====================================================================
func wellenhoehe(p: Vector2, zeit: float) -> float:
	var y := 0.0
	for w in WELLEN:
		var k: float = TAU / w.w
		var c := sqrt(9.8 / k)
		var d := Vector2(w.x, w.y).normalized()
		var f: float = k * (d.dot(p) - c * zeit)
		y += (w.z * meer_staerke / k) * sin(f)
	return y

func umgebung() -> void:
	himmel_mat = ShaderMaterial.new()
	himmel_mat.shader = load("res://himmel.gdshader")
	var sky := Sky.new()
	sky.sky_material = himmel_mat
	sky.radiance_size = Sky.RADIANCE_SIZE_64
	env = Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 1.4
	env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	env.tonemap_mode = Environment.TONE_MAPPER_AGX
	env.tonemap_exposure = 1.25
	env.glow_enabled = true
	env.glow_intensity = 0.9
	env.glow_bloom = 0.08
	env.glow_hdr_threshold = 0.9
	env.fog_enabled = true
	env.fog_light_color = Color(0.06, 0.075, 0.085)
	env.fog_density = 0.0035
	env.fog_sky_affect = 0.25
	env.volumetric_fog_enabled = true
	env.volumetric_fog_density = 0.008
	env.volumetric_fog_albedo = Color(0.6, 0.65, 0.7)
	env.volumetric_fog_length = 160.0
	env.adjustment_enabled = true
	env.adjustment_contrast = 1.08
	env.adjustment_saturation = 0.9
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	mond = DirectionalLight3D.new()
	mond.light_color = Color(0.62, 0.75, 0.8)
	mond.light_energy = 0.55
	mond.rotation_degrees = Vector3(-25, 20, 0)
	mond.shadow_enabled = true
	mond.light_volumetric_fog_energy = 1.5
	add_child(mond)
	var fuell := DirectionalLight3D.new()
	fuell.light_color = Color(0.6, 0.7, 0.8)
	fuell.light_energy = 0.3
	fuell.light_specular = 0.0
	fuell.rotation_degrees = Vector3(-15, 200, 0)
	add_child(fuell)
	blitzlicht = DirectionalLight3D.new()
	blitzlicht.light_color = Color(0.7, 1.0, 0.85)
	blitzlicht.light_energy = 0.0
	blitzlicht.rotation_degrees = Vector3(-50, -10, 0)
	add_child(blitzlicht)
	meer()
	himmel_mat.set_shader_parameter("riss", 0.0)

func meer() -> void:
	var pm := PlaneMesh.new()
	pm.size = Vector2(700, 700)
	pm.subdivide_width = 420
	pm.subdivide_depth = 420
	meer_mat = ShaderMaterial.new()
	meer_mat.shader = load("res://meer.gdshader")
	pm.material = meer_mat
	var mi := MeshInstance3D.new()
	mi.mesh = pm
	mi.position = Vector3(0, 0, -150)
	mi.extra_cull_margin = 20
	mi.add_to_group("meer")
	add_child(mi)
	# äußeres Meer bis zum Horizont (grob, etwas tiefer)
	var aussen := PlaneMesh.new()
	aussen.size = Vector2(4000, 4000)
	aussen.subdivide_width = 200
	aussen.subdivide_depth = 200
	aussen.material = meer_mat
	var ma := MeshInstance3D.new()
	ma.mesh = aussen
	ma.position = Vector3(0, -1.5, -150)
	ma.extra_cull_margin = 20
	ma.add_to_group("meer")
	add_child(ma)

func mat(farbe: Color, rau := 0.85, leucht := Color.BLACK, energie := 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = farbe
	m.roughness = rau
	if energie > 0.0:
		m.emission_enabled = true
		m.emission = leucht
		m.emission_energy_multiplier = energie
	return m

func leuchtmat(farbe: Color, energie: float, alpha := 1.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.albedo_color = Color(farbe.r, farbe.g, farbe.b, alpha)
	m.emission_enabled = true
	m.emission = farbe
	m.emission_energy_multiplier = energie
	if alpha < 1.0:
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
		m.cull_mode = BaseMaterial3D.CULL_DISABLED
	return m

func holzmat(farbe := Color(0.20, 0.13, 0.08)) -> StandardMaterial3D:
	var m := mat(farbe, 0.8)
	var nt := NoiseTexture2D.new()
	var n := FastNoiseLite.new()
	n.frequency = 0.02
	nt.noise = n
	nt.width = 512
	nt.height = 64
	nt.seamless = true
	m.albedo_texture = nt
	m.uv1_scale = Vector3(1, 6, 1)
	return m

func stab(a: Vector3, b: Vector3, rad: float, m: Material) -> MeshInstance3D:
	var cm := CylinderMesh.new()
	cm.top_radius = rad
	cm.bottom_radius = rad
	cm.height = max(a.distance_to(b), 0.01)
	cm.radial_segments = 8
	cm.rings = 1
	cm.material = m
	var mi := MeshInstance3D.new()
	mi.mesh = cm
	if rad < 0.1: mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.position = (a + b) * 0.5
	var dir := (b - a).normalized()
	var achse := Vector3.UP.cross(dir)
	if achse.length() > 0.0001:
		mi.basis = Basis(achse.normalized(), Vector3.UP.angle_to(dir))
	elif dir.y < 0:
		mi.basis = Basis(Vector3.RIGHT, PI)
	return mi

func kasten(pos: Vector3, groesse: Vector3, m: Material, eltern: Node3D = null) -> MeshInstance3D:
	var bm := BoxMesh.new()
	bm.size = groesse
	bm.material = m
	var mi := MeshInstance3D.new()
	mi.mesh = bm
	mi.position = pos
	(eltern if eltern else self).add_child(mi)
	return mi

func kugel(pos: Vector3, radius: float, m: Material, eltern: Node3D = null, hoehe := -1.0) -> MeshInstance3D:
	var sm := SphereMesh.new()
	sm.radius = radius
	sm.height = radius * 2.0 if hoehe < 0 else hoehe
	sm.material = m
	var mi := MeshInstance3D.new()
	mi.mesh = sm
	mi.position = pos
	(eltern if eltern else self).add_child(mi)
	return mi

func fels(p: Vector3, menge: int, groesse: float, streu: Vector3, farbe := Color(0.07, 0.08, 0.08)) -> void:
	var fm := mat(farbe, 0.95)
	for i in menge:
		var mi := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = groesse * r.randf_range(0.5, 1.0)
		sm.height = sm.radius * r.randf_range(0.8, 1.4)
		sm.radial_segments = 10
		sm.rings = 6
		sm.material = fm
		mi.mesh = sm
		mi.position = p + Vector3(r.randf_range(-1, 1) * streu.x, r.randf_range(-1, 0.4) * streu.y, r.randf_range(-1, 1) * streu.z)
		mi.rotation = Vector3(r.randf() * 3, r.randf() * 3, r.randf() * 3)
		add_child(mi)

# ---------- Das Schiff „Seeschwalbe“ (Zweimaster, ca. 26 m) ----------
# segel_art: 0 = gerefft (Hafen), 1 = volle Segel
func baue_schiff(segel_art := 1, mit_vormast := true, mit_laterne := true) -> Node3D:
	var s := Node3D.new()
	var holz := holzmat()
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var spanten := []
	var n := 24
	for i in n + 1:
		var u := float(i) / n
		var x := lerpf(-12.0, 13.0, u)
		var breite := 4.2 * pow(max(0.0, 1.0 - pow(abs(u - 0.42) / 0.58, 2.2)), 0.55) + 0.05
		if u < 0.1: breite = max(breite, 3.0 - (0.1 - u) * 6.0)
		var deck := 1.6 + 1.6 * pow(abs(u - 0.45) / 0.55, 2.0)
		var kiel := -3.2 + 1.2 * pow(abs(u - 0.45) / 0.55, 3.0)
		var q := [Vector2(breite, deck), Vector2(breite * 1.02, deck - 1.2), Vector2(breite * 0.92, (deck + kiel) * 0.45),
			Vector2(breite * 0.62, kiel + 0.7), Vector2(0.0, kiel)]
		var ring := []
		for e in q: ring.append(Vector3(x, e.y, e.x))
		for j in range(q.size() - 2, -1, -1): ring.append(Vector3(x, q[j].y, -q[j].x))
		spanten.append(ring)
	for i in n:
		var a: Array = spanten[i]
		var b: Array = spanten[i + 1]
		for j in a.size() - 1:
			st.set_uv(Vector2(float(i) / n * 4.0, float(j) / a.size()))
			st.add_vertex(a[j]); st.add_vertex(b[j]); st.add_vertex(b[j + 1])
			st.add_vertex(a[j]); st.add_vertex(b[j + 1]); st.add_vertex(a[j + 1])
		st.add_vertex(a[0]); st.add_vertex(a[a.size() - 1]); st.add_vertex(b[b.size() - 1])
		st.add_vertex(a[0]); st.add_vertex(b[b.size() - 1]); st.add_vertex(b[0])
	st.generate_normals()
	var rumpf := MeshInstance3D.new()
	rumpf.mesh = st.commit()
	var rm := holz.duplicate()
	rm.cull_mode = BaseMaterial3D.CULL_DISABLED
	rumpf.material_override = rm
	s.add_child(rumpf)
	kasten(Vector3(-9.5, 3.6, 0), Vector3(5.5, 1.8, 5.6), holz, s)
	var dunkel := mat(Color(0.08, 0.06, 0.04), 0.9)
	for seite in [-1.0, 1.0]:
		for i in 12:
			var x := lerpf(-8.0, 9.0, i / 11.0)
			s.add_child(stab(Vector3(x, 1.7, seite * 3.9), Vector3(x, 2.7, seite * 3.9), 0.06, dunkel))
		s.add_child(stab(Vector3(-8, 2.7, seite * 3.9), Vector3(9, 2.7, seite * 3.6), 0.08, dunkel))
	var mastmat := mat(Color(0.16, 0.11, 0.07), 0.8)
	var tau := mat(Color(0.05, 0.04, 0.03), 0.9)
	# Hauptmast (hinten) fest, Vormast (vorn) mit Bruchstelle bei 8 m
	var masten := [[-1.5, 24.0, false], [6.5, 21.0, true]]
	for m in masten:
		var mx: float = m[0]
		var h: float = m[1]
		var bricht: bool = m[2]
		var oben: Node3D = s
		if bricht:
			s.add_child(stab(Vector3(mx, 1.0, 0), Vector3(mx, 8.0, 0), 0.32, mastmat))
			if not mit_vormast:
				# Stumpf mit Splittern
				s.add_child(stab(Vector3(mx, 8.0, 0), Vector3(mx + 0.3, 9.2, 0.2), 0.18, mastmat))
				continue
			vormast = Node3D.new()
			vormast.position = Vector3(mx, 8.0, 0)
			s.add_child(vormast)
			oben = vormast
			oben.add_child(stab(Vector3(0, 0, 0), Vector3(0, h - 8.0, 0), 0.3, mastmat))
		else:
			s.add_child(stab(Vector3(mx, 1.0, 0), Vector3(mx, h, 0), 0.32, mastmat))
		var bezug := Vector3(0, -8.0, 0) if bricht else Vector3(mx, 0, 0)
		for k in 3:
			var y := 7.5 + k * (h - 8.0) / 3.0
			var b := 10.5 - k * 2.2
			var rah := Node3D.new()
			rah.position = bezug
			rah.rotation.y = -0.6
			oben.add_child(rah)
			rah.add_child(stab(Vector3(0, y + 4.0, -b * 0.5), Vector3(0, y + 4.0, b * 0.5), 0.14, mastmat))
			if segel_art == 1:
				rah.add_child(segel(Vector3(0.3, y + 1.4, 0), Vector2(b * 0.95, 5.2), 1.3 - k * 0.2))
			else:
				# aufgetuchtes Segel als Wulst an der Rah
				var w := stab(Vector3(0.2, y + 3.6, -b * 0.45), Vector3(0.2, y + 3.6, b * 0.45), 0.35, mat(Color(0.42, 0.39, 0.32), 0.95))
				rah.add_child(w)
		for seite in [-1.0, 1.0]:
			for i in 3:
				s.add_child(stab(Vector3(mx - 1.0 + i, 2.6, seite * 3.9), Vector3(mx, (h - 2.0) if not bricht else 8.0, 0), 0.035, tau))
	s.add_child(stab(Vector3(12.0, 3.0, 0), Vector3(20.0, 6.0, 0), 0.22, mastmat))
	if mit_vormast:
		for st2 in [stab(Vector3(20.0, 6.0, 0), Vector3(6.5, 20.5, 0), 0.04, tau), stab(Vector3(6.5, 20.5, 0), Vector3(-1.5, 23.5, 0), 0.04, tau)]:
			st2.add_to_group("stag")
			s.add_child(st2)
	s.add_child(stab(Vector3(-1.5, 23.5, 0), Vector3(-12.0, 4.5, 0), 0.04, tau))
	if mit_laterne:
		kugel(Vector3(-12.4, 5.2, 0), 0.3, mat(Color(1, 0.8, 0.5), 0.5, Color(1.0, 0.65, 0.3), 8.0), s)
		var ll := OmniLight3D.new()
		ll.light_color = Color(1.0, 0.68, 0.35)
		ll.light_energy = 3.0
		ll.omni_range = 14.0
		ll.position = Vector3(-12.4, 5.2, 0)
		s.add_child(ll)
	return s

func segel(pos: Vector3, groesse: Vector2, bauch: float) -> MeshInstance3D:
	var pm := PlaneMesh.new()
	pm.orientation = PlaneMesh.FACE_X
	pm.size = Vector2(groesse.x, groesse.y)
	pm.subdivide_width = 18
	pm.subdivide_depth = 10
	var m := ShaderMaterial.new()
	m.shader = load("res://segel.gdshader")
	m.set_shader_parameter("bauch", bauch)
	segel_mats.append(m)
	pm.material = m
	var mi := MeshInstance3D.new()
	mi.mesh = pm
	mi.position = pos
	return mi

func schiff_auf_wellen(px: float, pz: float, gier: float, tief := 0.6) -> void:
	var mitte := Vector2(px, pz)
	var vorn := wellenhoehe(mitte + Vector2(10, 0).rotated(-gier), t)
	var hinten := wellenhoehe(mitte + Vector2(-10, 0).rotated(-gier), t)
	var links := wellenhoehe(mitte + Vector2(0, -4).rotated(-gier), t)
	var rechts := wellenhoehe(mitte + Vector2(0, 4).rotated(-gier), t)
	var y := (vorn + hinten + links + rechts) * 0.25
	schiff.position = Vector3(px, y - tief, pz)
	schiff.rotation = Vector3(atan2(rechts - links, 8.0) * 0.8, gier, atan2(vorn - hinten, 20.0) * 0.9)

# ---------- Leuchtturm ----------
func leuchtturm(p: Vector3, felsen := true) -> void:
	var fm := mat(Color(0.07, 0.08, 0.08), 0.95)
	if felsen: fels(p, 9, 22.0, Vector3(35, 6, 15))
	var stein := mat(Color(0.55, 0.52, 0.46), 0.9)
	var cm := CylinderMesh.new()
	cm.top_radius = 2.6
	cm.bottom_radius = 3.8
	cm.height = 26
	cm.material = stein
	var tm := MeshInstance3D.new()
	tm.mesh = cm
	tm.position = p + Vector3(0, 23, 0)
	add_child(tm)
	var lm := mat(Color(1, 0.85, 0.6), 0.5, Color(1.0, 0.7, 0.35), 40.0)
	turm["lampe_mat"] = lm
	turm["lampe"] = kugel(p + Vector3(0, 37.5, 0), 1.6, lm)
	var dm := CylinderMesh.new()
	dm.top_radius = 0.1
	dm.bottom_radius = 3.0
	dm.height = 3
	dm.material = fm
	var dach := MeshInstance3D.new()
	dach.mesh = dm
	dach.position = p + Vector3(0, 40.5, 0)
	add_child(dach)
	var l := OmniLight3D.new()
	l.light_color = Color(1.0, 0.72, 0.4)
	l.light_energy = 6.0
	l.omni_range = 90.0
	l.light_volumetric_fog_energy = 4.0
	l.position = p + Vector3(0, 37.5, 0)
	add_child(l)
	turm["licht"] = l
	turm["pos"] = p + Vector3(0, 37.5, 0)

func turm_farbe(gruen: float, staerke: float) -> void:
	var c := Color(1.0, 0.7, 0.35).lerp(GRUEN, gruen)
	turm["lampe_mat"].emission = c
	turm["lampe_mat"].emission_energy_multiplier = 40.0 * staerke
	turm["licht"].light_color = c
	turm["licht"].light_energy = 6.0 * staerke

func lichtstrahl(pos: Vector3) -> Node3D:
	# zwei gegenläufige Lichtkegel, die sich drehen
	var k := Node3D.new()
	k.position = pos
	add_child(k)
	for seite in [1.0, -1.0]:
		var cm := CylinderMesh.new()
		cm.top_radius = 0.8
		cm.bottom_radius = 14.0
		cm.height = 160.0
		cm.radial_segments = 16
		cm.material = leuchtmat(GRUEN, 1.5, 0.07)
		var mi := MeshInstance3D.new()
		mi.mesh = cm
		mi.rotation = Vector3(0, 0, -PI / 2 * seite)
		mi.position = Vector3(80.0 * seite, 0, 0)
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		k.add_child(mi)
	return k

# ---------- Gestalt im Umhang (der Held, ohne Gesicht) ----------
func gestalt(pos: Vector3, mit_buendel := false) -> Node3D:
	# Drehkörper: Umhang mit Kapuze, leicht nach vorn geneigt
	var g := Node3D.new()
	g.position = pos
	add_child(g)
	var stoff := mat(Color(0.09, 0.08, 0.07), 0.95)
	var profil := [Vector2(0.0, 0.0), Vector2(0.52, 0.0), Vector2(0.47, 0.25), Vector2(0.40, 0.7), Vector2(0.33, 1.1),
		Vector2(0.30, 1.3), Vector2(0.27, 1.42), Vector2(0.15, 1.5), Vector2(0.17, 1.58), Vector2(0.19, 1.72),
		Vector2(0.15, 1.86), Vector2(0.06, 1.94), Vector2(0.0, 1.96)]
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var seg := 20
	for i in profil.size() - 1:
		for j in seg:
			var w0 := TAU * j / seg
			var w1 := TAU * (j + 1) / seg
			var a0: Vector2 = profil[i]
			var a1: Vector2 = profil[i + 1]
			# Umhang hinten etwas weiter, Schultern breiter als tief
			var f := func(p: Vector2, w: float) -> Vector3:
				var sx: float = 1.0 if p.y < 1.25 else 1.15
				var hinten: float = 1.0 + 0.12 * maxf(0.0, -cos(w)) * (1.0 - p.y / 2.0)
				return Vector3(sin(w) * p.x * sx, p.y, cos(w) * p.x * 0.85 * hinten)
			var v00: Vector3 = f.call(a0, w0)
			var v01: Vector3 = f.call(a0, w1)
			var v10: Vector3 = f.call(a1, w0)
			var v11: Vector3 = f.call(a1, w1)
			st.add_vertex(v00); st.add_vertex(v10); st.add_vertex(v11)
			st.add_vertex(v00); st.add_vertex(v11); st.add_vertex(v01)
	st.generate_normals()
	var mi := MeshInstance3D.new()
	mi.mesh = st.commit()
	var m2 := stoff.duplicate()
	m2.cull_mode = BaseMaterial3D.CULL_DISABLED
	mi.material_override = m2
	mi.name = "Umhang"
	g.add_child(mi)
	if mit_buendel:
		kugel(Vector3(0.12, 1.35, -0.32), 0.26, mat(Color(0.35, 0.28, 0.18), 0.9), g)
	return g

# ---------- Teilchen ----------
func teilchen(menge: int, farbe: Color, leucht: float, dicke: float, laenge: float, tempo: float, ort := Vector3(10, 70, -20), feld := Vector3(110, 5, 80)) -> GPUParticles3D:
	var p := GPUParticles3D.new()
	p.amount = menge
	p.lifetime = 3.0
	p.preprocess = 4.0
	p.fixed_fps = 30
	p.visibility_aabb = AABB(Vector3(-200, -80, -200), Vector3(400, 200, 400))
	p.position = ort
	var pm := ParticleProcessMaterial.new()
	pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pm.emission_box_extents = feld
	pm.direction = Vector3(0.35, -1, 0.1)
	pm.spread = 4.0
	pm.initial_velocity_min = tempo
	pm.initial_velocity_max = tempo * 1.4
	pm.gravity = Vector3(0, -9.8, 0)
	pm.particle_flag_align_y = true
	p.process_material = pm
	var cm := CylinderMesh.new()
	cm.top_radius = dicke
	cm.bottom_radius = dicke * 0.3
	cm.height = laenge
	cm.radial_segments = 4
	cm.rings = 1
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.albedo_color = farbe
	if leucht > 0.0:
		m.emission_enabled = true
		m.emission = farbe
		m.emission_energy_multiplier = leucht
	else:
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		m.albedo_color.a = 0.35
	cm.material = m
	p.draw_pass_1 = cm
	add_child(p)
	return p

func spritzer(ort: Vector3, menge := 1500) -> GPUParticles3D:
	var p := GPUParticles3D.new()
	p.amount = menge
	p.lifetime = 2.2
	p.one_shot = true
	p.explosiveness = 0.9
	p.emitting = false
	p.fixed_fps = 30
	p.visibility_aabb = AABB(Vector3(-60, -20, -60), Vector3(120, 80, 120))
	p.position = ort
	var pm := ParticleProcessMaterial.new()
	pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
	pm.emission_sphere_radius = 4.0
	pm.direction = Vector3(0, 1, 0)
	pm.spread = 45.0
	pm.initial_velocity_min = 8.0
	pm.initial_velocity_max = 20.0
	pm.gravity = Vector3(0, -14, 0)
	pm.scale_min = 0.8
	pm.scale_max = 3.0
	p.process_material = pm
	var qm := QuadMesh.new()
	qm.size = Vector2(1.6, 1.6)
	var sm := StandardMaterial3D.new()
	sm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	sm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	sm.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	sm.albedo_texture = glanz_textur()
	sm.albedo_color = Color(0.75, 0.82, 0.82, 0.55)
	sm.vertex_color_use_as_albedo = true
	qm.material = sm
	var fc := Gradient.new()
	fc.set_color(0, Color(1, 1, 1, 1))
	fc.set_color(1, Color(1, 1, 1, 0))
	var ft := GradientTexture1D.new()
	ft.gradient = fc
	pm.color_ramp = ft
	p.draw_pass_1 = qm
	add_child(p)
	return p

func blitz_bauen(von: Vector3, bis: Vector3) -> Node3D:
	var k := Node3D.new()
	add_child(k)
	var m := leuchtmat(Color(0.8, 1.0, 0.92), 25.0)
	var punkte := [von]
	var n := 18
	for i in range(1, n):
		var f := float(i) / n
		punkte.append(von.lerp(bis, f) + Vector3(r.randf_range(-1, 1), r.randf_range(-0.3, 0.3), r.randf_range(-1, 1)) * 9.0 * sin(f * PI))
	punkte.append(bis)
	for i in punkte.size() - 1:
		k.add_child(stab(punkte[i], punkte[i + 1], 0.09, m))
		if i % 5 == 3:
			var p: Vector3 = punkte[i]
			var q := p + Vector3(r.randf_range(-14, 14), r.randf_range(-16, -6), r.randf_range(-8, 8))
			var mitte := p.lerp(q, 0.5) + Vector3(r.randf_range(-3, 3), 0, r.randf_range(-3, 3))
			k.add_child(stab(p, mitte, 0.05, m))
			k.add_child(stab(mitte, q, 0.04, m))
	for i in range(0, punkte.size(), 3):
		glanz(punkte[i], 14.0, Color(0.6, 1.0, 0.8), 0.5, k)
	k.visible = false
	return k

func wackeln(staerke: float) -> Vector3:
	return Vector3(sin(t * 37.0) + sin(t * 23.0), sin(t * 31.0 + 1.0) + sin(t * 17.0), 0) * staerke

func himmel_sturm(riss: float) -> void:
	himmel_mat.set_shader_parameter("riss_az", 0.45)
	himmel_mat.set_shader_parameter("riss_hoehe", 0.2)
	himmel_mat.set_shader_parameter("riss", riss)

func blitze(extra := 0.0) -> float:
	var b: float = max(0.0, pow(sin(t * 0.9), 60.0)) + max(0.0, pow(sin(t * 0.37 + 1.3), 120.0)) + extra
	himmel_mat.set_shader_parameter("blitz", b)
	blitzlicht.light_energy = min(b, 1.0) * 1.8
	return b

# =====================================================================
# Szenen (Teil III: Der Ruf)
# =====================================================================

# 13 – Jenseits des Endlosen Meeres: eine Gestalt auf den Klippen, grünes Licht am Horizont
func bau_traum() -> void:
	meer_staerke = 0.35
	himmel_mat.set_shader_parameter("sterne", 1.0)
	himmel_mat.set_shader_parameter("wolken", 0.45)
	himmel_mat.set_shader_parameter("riss_az", 0.0)
	himmel_mat.set_shader_parameter("riss_hoehe", 0.015)
	env.volumetric_fog_density = 0.004
	mond.light_energy = 0.6
	mond.rotation_degrees = Vector3(-20, 160, 0)
	# Klippe im Vordergrund
	fels(Vector3(0, -3, 18), 10, 9.0, Vector3(14, 2, 6), Color(0.16, 0.17, 0.18))
	fels(Vector3(0, 0.6, 15.3), 4, 3.2, Vector3(1.5, 0.2, 1.2), Color(0.16, 0.17, 0.18))
	gestalt_knoten = gestalt(Vector3(0, 3.0, 15))
	var gl := OmniLight3D.new()
	gl.light_color = GRUEN
	gl.light_energy = 0.0
	gl.omni_range = 40.0
	gl.position = Vector3(0, 6, -12)
	add_child(gl)
	# ferne Vision: Turm über drei Wellen, nur als grüner Schemen
	leuchtturm(Vector3(0, -4, -420), false)
	turm_farbe(1.0, 0.0)

func lauf_traum() -> void:
	var puls := 0.5 + 0.5 * sin(t * 0.8)
	himmel_mat.set_shader_parameter("riss", 0.25 + 0.35 * smoothstep(2.0, 8.0, t) * (0.7 + 0.3 * puls))
	turm_farbe(1.0, smoothstep(4.0, 9.0, t) * (0.6 + 0.4 * puls))
	gestalt_knoten.get_node("Umhang").rotation.z = sin(t * 1.7) * 0.03
	kamera.position = Vector3(1.6 - t * 0.06, 3.4, 23.0 - t * 0.25)
	kamera.look_at(Vector3(0, 9.0, -200), Vector3.UP)

# 14 – Hafen im Morgengrauen: die Gestalt geht mit ihrem Bündel an Bord
func bau_hafen() -> void:
	meer_staerke = 0.12
	himmel_mat.set_shader_parameter("wolken", 0.6)
	himmel_mat.set_shader_parameter("daemmer", 0.7)
	himmel_mat.set_shader_parameter("daemmer_az", 0.3)
	himmel_mat.set_shader_parameter("daemmerfarbe", Color(0.75, 0.48, 0.38))
	himmel_mat.set_shader_parameter("horizont", Color(0.16, 0.15, 0.18))
	himmel_mat.set_shader_parameter("oben", Color(0.05, 0.08, 0.13))
	env.fog_light_color = Color(0.10, 0.11, 0.14)
	env.volumetric_fog_density = 0.004
	env.volumetric_fog_albedo = Color(0.7, 0.7, 0.75)
	mond.light_color = Color(1.0, 0.82, 0.68)
	mond.light_energy = 0.9
	mond.rotation_degrees = Vector3(-8, 160, 0)
	schiff = baue_schiff(0)
	add_child(schiff)
	schiff.position = Vector3(0, -0.4, -7.5)
	# Steg
	var holz := holzmat(Color(0.26, 0.19, 0.12))
	kasten(Vector3(0, 1.2, 0), Vector3(60, 0.3, 4), holz)
	for i in 13:
		for z in [-1.8, 1.8]:
			add_child(stab(Vector3(-28 + i * 4.7, -4, z), Vector3(-28 + i * 4.7, 2.2, z), 0.2, holz))
	# Fässer und Kisten
	for i in 6:
		var x := r.randf_range(-25, 20)
		kasten(Vector3(x, 1.85, r.randf_range(-1.0, 1.2)), Vector3(1, 1, 1), holz).rotation.y = r.randf()
	for i in 4:
		var lp := Vector3(-24 + i * 14, 2.2, 1.8)
		add_child(stab(lp, lp + Vector3(0, 2.6, 0), 0.08, holz))
		kugel(lp + Vector3(0, 2.8, 0), 0.18, mat(Color(1, 0.8, 0.5), 0.5, Color(1, 0.65, 0.3), 6.0))
		var ol := OmniLight3D.new()
		ol.light_color = Color(1, 0.68, 0.35)
		ol.light_energy = 1.5
		ol.omni_range = 8
		ol.position = lp + Vector3(0, 2.8, 0)
		add_child(ol)
	gestalt_knoten = gestalt(Vector3(-22, 1.35, 0.3), true)
	gestalt_knoten.rotation.y = -PI / 2

func lauf_hafen() -> void:
	var x := -22.0 + t * 1.25
	gestalt_knoten.position = Vector3(x, 1.35 + abs(sin(t * 4.0)) * 0.05, 0.3)
	gestalt_knoten.get_node("Umhang").rotation.z = sin(t * 4.0) * 0.04
	schiff_auf_wellen(0, -7.5, 0.0, 0.4)
	kamera.position = Vector3(x - 7.0, 3.4, 6.5)
	kamera.look_at(Vector3(x + 8.0, 4.0, -4.0), Vector3.UP)

# 15 – Die Seeschwalbe auf offenem Meer unter Sternen
func bau_ueberfahrt() -> void:
	meer_staerke = 0.45
	himmel_mat.set_shader_parameter("sterne", 1.0)
	himmel_mat.set_shader_parameter("wolken", 0.5)
	himmel_mat.set_shader_parameter("daemmer", 0.5)
	himmel_mat.set_shader_parameter("daemmer_az", -0.6)
	himmel_mat.set_shader_parameter("daemmerfarbe", Color(0.3, 0.35, 0.6))
	mond.light_energy = 0.8
	schiff = baue_schiff(1)
	add_child(schiff)

func lauf_ueberfahrt() -> void:
	var px := t * 3.0
	schiff_auf_wellen(px, 0, -0.25)
	var w := 0.9 + t * 0.045
	kamera.position = Vector3(px + cos(w) * 48.0, 7.5, sin(w) * 48.0)
	kamera.look_at(Vector3(px + 2.0, 9.0, 0), Vector3.UP)

# 16 – Der Splittersturm; der Vormast bricht
const BRUCH := 6.5
func bau_sturm() -> void:
	himmel_sturm(1.0)
	schiff = baue_schiff(1)
	add_child(schiff)
	leuchtturm(Vector3(150, 0, -100))
	teilchen(900, GRUEN, 9.0, 0.05, 1.8, 30.0)
	teilchen(5000, Color(0.55, 0.62, 0.6), 0.0, 0.012, 1.1, 40.0)
	blitzstrahl = blitz_bauen(Vector3(30, 140, -60), Vector3(6.5, 21, 0))
	gischt = spritzer(Vector3.ZERO)

func lauf_sturm() -> void:
	meer_staerke = 1.0 + 0.25 * smoothstep(3.0, 8.0, t)
	var schlag := 1.0 if (t > BRUCH - 0.15 and t < BRUCH + 0.25) else 0.0
	var b := blitze(schlag * 0.9)
	himmel_mat.set_shader_parameter("riss", 1.0 + 0.3 * sin(t * 1.3) + b)
	turm_farbe(0.0, 0.85 + sin(t * 2.0) * 0.12)
	var gier := 0.95 * -1.0
	schiff_auf_wellen(-6.0 + t * 1.2, 0, gier)
	# Blitz schlägt in den Vormast, der obere Teil kippt über Bord
	blitzstrahl.visible = schlag > 0.0 and fmod(t * 30.0, 3.0) < 2.0
	if blitzstrahl.visible:
		blitzstrahl.position = (schiff.global_transform * Vector3(6.5, 21, 0)) - Vector3(6.5, 21, 0)
	var f := clampf((t - BRUCH) / 1.8, 0.0, 1.0)
	var fall := f * f * (3.0 - 2.0 * f)
	vormast.rotation = Vector3(-fall * 1.45, 0, -fall * 0.35)
	for st2 in get_tree().get_nodes_in_group("stag"): st2.visible = t < BRUCH
	if t > BRUCH + 1.6 and not gischt.emitting and gischt.get_meta("los", false) == false:
		var spitze: Vector3 = vormast.global_transform * Vector3(0, 10, 0)
		gischt.global_position = Vector3(spitze.x, 0.5, spitze.z)
		gischt.emitting = true
		gischt.set_meta("los", true)
	# Kamera: weit, beim Bruch heran und wackeln
	var nah := smoothstep(BRUCH - 0.5, BRUCH + 2.5, t)
	var kpos := Vector3(-32 + t * 0.9, 14.0 + wellenhoehe(Vector2(-32, 50), t) * 0.3, 50).lerp(Vector3(-14 + t * 0.6, 9.0, 34), nah)
	var stoss := exp(-max(t - BRUCH, 0.0) * 1.5) * (1.0 if t > BRUCH else 0.0)
	kamera.position = kpos + wackeln(0.12 + stoss * 0.6)
	kamera.look_at(schiff.position + Vector3(6, 8, -8), Vector3.UP)

# 17 – Das Wrack an den Felsen; das Leuchtfeuer flammt grün auf
func bau_leuchtfeuer() -> void:
	himmel_sturm(0.6)
	meer_staerke = 0.7
	schiff = baue_schiff(1, false)
	add_child(schiff)
	schiff.position = Vector3(10, -1.2, -12)
	schiff.rotation = Vector3(0.35, 2.3, -0.12)
	fels(Vector3(12, -2, -10), 8, 8.0, Vector3(16, 2, 8))
	fels(Vector3(-30, 6, -70), 12, 24.0, Vector3(30, 8, 20))
	leuchtturm(Vector3(-30, 26, -80), false)
	teilchen(2500, Color(0.55, 0.62, 0.6), 0.0, 0.012, 1.1, 40.0)
	turm["strahl"] = lichtstrahl(turm["pos"])
	turm["strahl"].visible = false

func lauf_leuchtfeuer() -> void:
	blitze()
	var an := smoothstep(3.0, 4.2, t)
	var flacker := 0.0 if t < 2.6 else (0.5 + 0.5 * sin(t * 40.0)) * (1.0 - an)
	turm_farbe(an, 0.7 + flacker * 1.5 + an * 2.2)
	turm["strahl"].visible = an > 0.05
	turm["strahl"].rotation.y = t * 0.9
	himmel_mat.set_shader_parameter("riss", 0.6 + an * 0.6)
	env.volumetric_fog_density = 0.008 + an * 0.006
	kamera.position = Vector3(30 - t * 0.6, 3.5 + t * 0.25, 26)
	kamera.look_at(Vector3(-18, 22 + t * 0.6, -70), Vector3.UP)

# =====================================================================
# Bausteine für Land, Stern, Türme, Karte
# =====================================================================
const SIEGEL := [Vector2(0.17, 0.64), Vector2(0.31, 0.56), Vector2(0.40, 0.43), Vector2(0.53, 0.36),
	Vector2(0.66, 0.24), Vector2(0.74, 0.43), Vector2(0.62, 0.62), Vector2(0.84, 0.60)]
var land_mat: ShaderMaterial
var stern_knoten: Node3D
var stern_halo: MeshInstance3D
var stern_licht: OmniLight3D
var risse: Array = []
var liste: Array = []      # allgemeine Objektliste je Szene
var liste2: Array = []
var kerze: OmniLight3D
var flamme: MeshInstance3D

func land(hoehe := 60.0, plateau := 0.0, groesse := 1600.0) -> void:
	var pm := PlaneMesh.new()
	pm.size = Vector2(groesse, groesse)
	pm.subdivide_width = 320
	pm.subdivide_depth = 320
	land_mat = ShaderMaterial.new()
	land_mat.shader = load("res://land.gdshader")
	land_mat.set_shader_parameter("hoehe", hoehe)
	land_mat.set_shader_parameter("flach_mitte", plateau)
	pm.material = land_mat
	var mi := MeshInstance3D.new()
	mi.mesh = pm
	mi.extra_cull_margin = hoehe
	add_child(mi)

func nacht(sterne := 1.0) -> void:
	env.volumetric_fog_density = 0.0015
	env.fog_density = 0.0012
	himmel_mat.set_shader_parameter("sterne", sterne)
	himmel_mat.set_shader_parameter("wolken", 0.35)
	mond.light_energy = 0.45

func glanz_textur() -> GradientTexture2D:
	var gr := Gradient.new()
	gr.set_color(0, Color(1, 1, 1, 1))
	gr.set_color(1, Color(1, 1, 1, 0))
	gr.add_point(0.15, Color(1, 1, 1, 0.55))
	var gt := GradientTexture2D.new()
	gt.gradient = gr
	gt.fill = GradientTexture2D.FILL_RADIAL
	gt.fill_from = Vector2(0.5, 0.5)
	gt.fill_to = Vector2(1.0, 0.5)
	gt.width = 256
	gt.height = 256
	return gt

func glanz(pos: Vector3, groesse: float, farbe: Color, energie: float, eltern: Node3D = null) -> MeshInstance3D:
	var qm := QuadMesh.new()
	qm.size = Vector2(groesse, groesse)
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	m.albedo_texture = glanz_textur()
	m.albedo_color = farbe * energie
	m.no_depth_test = false
	qm.material = m
	var mi := MeshInstance3D.new()
	mi.mesh = qm
	mi.position = pos
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	(eltern if eltern else self).add_child(mi)
	return mi

# Der Seelenstern: heller Kern, Strahlenkranz, Licht
func seelenstern(pos: Vector3, radius: float) -> void:
	stern_knoten = Node3D.new()
	stern_knoten.position = pos
	add_child(stern_knoten)
	kugel(Vector3.ZERO, radius, leuchtmat(Color(0.85, 1.0, 0.9), 14.0), stern_knoten)
	stern_halo = glanz(Vector3.ZERO, radius * 14.0, Color(0.55, 1.0, 0.75), 0.9, stern_knoten)
	glanz(Vector3.ZERO, radius * 5.0, Color(0.9, 1.0, 0.95), 1.2, stern_knoten)
	stern_licht = OmniLight3D.new()
	stern_licht.light_color = Color(0.7, 1.0, 0.85)
	stern_licht.light_energy = 3.0
	stern_licht.omni_range = 2000.0
	stern_licht.omni_attenuation = 0.2
	stern_licht.light_volumetric_fog_energy = 0.0
	stern_knoten.add_child(stern_licht)
	# Risslinien für das Zerbrechen (anfangs unsichtbar)
	var rm := leuchtmat(Color(0.2, 1.0, 0.5), 30.0)
	for i in 14:
		var a := Vector3(r.randf_range(-1, 1), r.randf_range(-1, 1), 1.0).normalized() * radius * 1.01
		var b := (a + Vector3(r.randf_range(-0.9, 0.9), r.randf_range(-0.9, 0.9), 0) * radius).normalized() * radius * 1.01
		var s := stab(a, b, radius * 0.035, rm)
		s.visible = false
		stern_knoten.add_child(s)
		risse.append(s)

func seelen_aufstieg(menge := 400) -> GPUParticles3D:
	var p := GPUParticles3D.new()
	p.amount = menge
	p.lifetime = 12.0
	p.preprocess = 12.0
	p.fixed_fps = 30
	p.visibility_aabb = AABB(Vector3(-600, -50, -600), Vector3(1200, 800, 1200))
	p.position = Vector3(0, 10, -150)
	var pm := ParticleProcessMaterial.new()
	pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pm.emission_box_extents = Vector3(350, 5, 200)
	pm.direction = Vector3(0, 1, 0)
	pm.spread = 10.0
	pm.initial_velocity_min = 6.0
	pm.initial_velocity_max = 12.0
	pm.gravity = Vector3(0, 1.5, 0)
	pm.scale_min = 0.6
	pm.scale_max = 1.4
	var sc := Curve.new()
	sc.add_point(Vector2(0, 0))
	sc.add_point(Vector2(0.15, 1))
	sc.add_point(Vector2(0.8, 0.8))
	sc.add_point(Vector2(1, 0))
	var ct := CurveTexture.new()
	ct.curve = sc
	pm.scale_curve = ct
	p.process_material = pm
	var qm := QuadMesh.new()
	qm.size = Vector2(2.4, 2.4)
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	m.albedo_texture = glanz_textur()
	m.albedo_color = Color(0.8, 1.0, 0.9) * 2.5
	qm.material = m
	p.draw_pass_1 = qm
	add_child(p)
	return p

func splitterregen(ort: Vector3, menge: int, tempo: float) -> GPUParticles3D:
	var p := GPUParticles3D.new()
	p.amount = menge
	p.lifetime = 6.0
	p.one_shot = true
	p.explosiveness = 0.85
	p.emitting = false
	p.fixed_fps = 30
	p.visibility_aabb = AABB(Vector3(-1500, -800, -1500), Vector3(3000, 1600, 3000))
	p.position = ort
	var pm := ParticleProcessMaterial.new()
	pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
	pm.emission_sphere_radius = 8.0
	pm.direction = Vector3(0, -0.2, 1)
	pm.spread = 180.0
	pm.initial_velocity_min = tempo * 0.4
	pm.initial_velocity_max = tempo
	pm.gravity = Vector3(0, -30, 0)
	pm.particle_flag_align_y = true
	p.process_material = pm
	var cm := CylinderMesh.new()
	cm.top_radius = 0.6
	cm.bottom_radius = 0.1
	cm.height = 14.0
	cm.radial_segments = 4
	cm.rings = 1
	cm.material = leuchtmat(GRUEN, 10.0)
	p.draw_pass_1 = cm
	add_child(p)
	return p

func magierturm(pos: Vector3, h: float) -> Node3D:
	var k := Node3D.new()
	k.position = pos
	add_child(k)
	var stein := mat(Color(0.42, 0.40, 0.37), 0.9)
	var cm := CylinderMesh.new()
	cm.top_radius = 3.2
	cm.bottom_radius = 4.6
	cm.height = h
	cm.material = stein
	var mi := MeshInstance3D.new()
	mi.mesh = cm
	mi.position = Vector3(0, h / 2, 0)
	k.add_child(mi)
	var spitze := Node3D.new()
	spitze.position = Vector3(0, h, 0)
	spitze.name = "Spitze"
	k.add_child(spitze)
	var kr := CylinderMesh.new()
	kr.top_radius = 4.4
	kr.bottom_radius = 3.4
	kr.height = 3.0
	kr.material = stein
	var km := MeshInstance3D.new()
	km.mesh = kr
	km.position = Vector3(0, 1.5, 0)
	spitze.add_child(km)
	var dm := CylinderMesh.new()
	dm.top_radius = 0.05
	dm.bottom_radius = 4.8
	dm.height = 9.0
	dm.material = mat(Color(0.12, 0.13, 0.17), 0.7)
	var dach := MeshInstance3D.new()
	dach.mesh = dm
	dach.position = Vector3(0, 7.5, 0)
	spitze.add_child(dach)
	var fm := mat(Color(1, 0.8, 0.5), 0.5, Color(1.0, 0.72, 0.4), 5.0)
	for i in 5:
		var w := TAU * i / 5.0 + pos.x
		var y := h * (0.3 + 0.12 * i)
		var fe := kasten(Vector3(sin(w) * 3.9, y, cos(w) * 3.9), Vector3(0.7, 1.4, 0.7), fm, k)
		fe.rotation.y = w
	return k

func steinkreis(mitte: Vector3, n: int, radius: float) -> Array:
	var steine := []
	var sm := mat(Color(0.30, 0.30, 0.28), 0.95)
	for i in n:
		var w := TAU * i / n
		var piv := Node3D.new()
		piv.position = mitte + Vector3(sin(w) * radius, 2.2, cos(w) * radius)
		piv.rotation.y = w
		add_child(piv)
		var st := kasten(Vector3.ZERO, Vector3(1.6, 4.4, 0.9), sm.duplicate(), piv)
		st.name = "Stein"
		steine.append(piv)
	return steine

func baum(pos: Vector3, h: float) -> void:
	add_child(stab(pos, pos + Vector3(0, h * 0.3, 0), h * 0.03, mat(Color(0.1, 0.07, 0.05))))
	var cm := CylinderMesh.new()
	cm.top_radius = 0.05
	cm.bottom_radius = h * 0.22
	cm.height = h * 0.8
	cm.radial_segments = 8
	cm.material = mat(Color(0.05, 0.08, 0.06), 0.95)
	var mi := MeshInstance3D.new()
	mi.mesh = cm
	mi.position = pos + Vector3(0, h * 0.6, 0)
	add_child(mi)

# Karte auf einem Tisch, Siegel als Steine, Kerze
func kartentisch() -> void:
	nacht(0.0)
	for n in get_tree().get_nodes_in_group("meer"): n.visible = false
	himmel_mat.set_shader_parameter("wolken", 0.0)
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.01, 0.01, 0.012)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.13, 0.11, 0.09)
	env.ambient_light_energy = 1.0
	env.volumetric_fog_enabled = false
	env.fog_enabled = false
	mond.light_energy = 0.0
	kasten(Vector3(0, -0.06, 0), Vector3(6, 0.12, 4.5), holzmat(Color(0.22, 0.14, 0.08)))
	var pm := PlaneMesh.new()
	pm.size = Vector2(4.0, 3.0)
	var km := StandardMaterial3D.new()
	km.albedo_texture = bild("res://karte.jpg")
	km.roughness = 0.9
	pm.material = km
	var karte := MeshInstance3D.new()
	karte.mesh = pm
	karte.position = Vector3(0, 0.005, 0)
	add_child(karte)
	for i in SIEGEL.size():
		var p := kartenpunkt(i)
		var m := leuchtmat(Color(1.0, 0.75, 0.3), 0.0)
		var g := kugel(p + Vector3(0, 0.02, 0), 0.045, m)
		liste.append(m)
		var gl := OmniLight3D.new()
		gl.light_color = Color(1.0, 0.75, 0.35)
		gl.light_energy = 0.0
		gl.omni_range = 0.6
		gl.position = p + Vector3(0, 0.1, 0)
		add_child(gl)
		liste2.append(gl)
	# Kerze
	var cmesh := CylinderMesh.new()
	cmesh.top_radius = 0.07
	cmesh.bottom_radius = 0.07
	cmesh.height = 0.5
	cmesh.material = mat(Color(0.85, 0.8, 0.7), 0.6)
	var c := MeshInstance3D.new()
	c.mesh = cmesh
	c.position = Vector3(2.4, 0.25, -1.6)
	add_child(c)
	flamme = kugel(Vector3(2.4, 0.58, -1.6), 0.035, leuchtmat(Color(1.0, 0.7, 0.3), 12.0), null, 0.12)
	kerze = OmniLight3D.new()
	kerze.light_color = Color(1.0, 0.7, 0.4)
	kerze.light_energy = 5.0
	kerze.omni_range = 10.0
	kerze.shadow_enabled = true
	kerze.position = Vector3(2.4, 0.7, -1.6)
	add_child(kerze)

func kartenpunkt(i: int) -> Vector3:
	var uv: Vector2 = SIEGEL[i]
	return Vector3((uv.x - 0.5) * 4.0, 0.0, (uv.y - 0.5) * 3.0)

func siegel_an(i: int, f: float) -> void:
	liste[i].emission_energy_multiplier = 8.0 * f
	liste[i].albedo_color = Color(1.0, 0.75, 0.3) * (0.2 + f)
	liste2[i].light_energy = 0.8 * f

# =====================================================================
# Teil I – Der Stern
# =====================================================================
# 1 – Ein grüner Lichtpunkt wird zum Stern
func bau_stern_auf() -> void:
	nacht(1.0)
	land(70.0)
	seelenstern(Vector3(0, 260, -700), 9.0)
	env.tonemap_exposure = 1.0

func lauf_stern_auf() -> void:
	var f := smoothstep(1.0, 9.0, t)
	stern_knoten.scale = Vector3.ONE * lerpf(0.05, 1.0, f)
	stern_licht.light_energy = 3.0 * f
	kamera.position = Vector3(0, 40, 120)
	kamera.look_at(Vector3(0, lerpf(40, 160, smoothstep(0, 10, t)), -700), Vector3.UP)

# 2 – Seelen steigen zum Stern auf
func bau_seelenstern() -> void:
	nacht(0.8)
	land(70.0)
	seelenstern(Vector3(0, 260, -700), 9.0)
	seelen_aufstieg()

func lauf_seelenstern() -> void:
	stern_halo.scale = Vector3.ONE * (1.0 + 0.05 * sin(t * 1.5))
	kamera.position = Vector3(-60 + t * 5.0, 55, 160 - t * 4.0)
	kamera.look_at(Vector3(0, 120, -600), Vector3.UP)

# 3 – Die Türme von Mythara zapfen den Stern an
func bau_mythara() -> void:
	nacht(0.7)
	land(60.0, 90.0)
	seelenstern(Vector3(60, 330, -500), 9.0)
	var boden := 60.0 * 0.35
	for i in 6:
		var w := TAU * i / 6.0 + 0.3
		liste2.append(magierturm(Vector3(sin(w) * 60, boden - 1.0, cos(w) * 60), 34.0 + (i % 3) * 8.0))
	var steine := steinkreis(Vector3(0, boden, 0), 8, 14.0)
	for s in steine:
		var m := leuchtmat(GRUEN, 4.0, 0.6)
		var faden := stab(s.position + Vector3(0, 2.3, 0), stern_knoten.position, 0.18, m)
		add_child(faden)
		liste.append(m)

func lauf_mythara() -> void:
	for i in liste.size():
		liste[i].emission_energy_multiplier = 3.0 + 2.5 * sin(t * 3.0 + i)
	stern_halo.scale = Vector3.ONE * (1.0 - 0.15 * smoothstep(0.0, 12.0, t) + 0.05 * sin(t * 6.0))
	var w := 0.4 + t * 0.05
	kamera.position = Vector3(sin(w) * 120, 55, cos(w) * 120)
	kamera.look_at(Vector3(0, 40, 0), Vector3.UP)

# 4 – Der Magierkrieg: Blitze zwischen den Türmen, der Himmel reißt auf
func bau_magierkrieg() -> void:
	bau_mythara()
	himmel_sturm(0.0)
	himmel_mat.set_shader_parameter("riss_az", 0.0)
	himmel_mat.set_shader_parameter("riss_hoehe", 0.35)
	for i in 6:
		var a: Node3D = liste2[i]
		var b: Node3D = liste2[(i + 2) % 6]
		var bl := blitz_bauen(a.position + Vector3(0, 38, 0), b.position + Vector3(0, 36, 0))
		liste.append(bl)
	gischt = spritzer(liste2[1].position + Vector3(0, 42, 0), 400)
	var trumm := BoxMesh.new()
	trumm.size = Vector3(1.2, 0.8, 1.0)
	trumm.material = mat(Color(0.35, 0.33, 0.3), 0.9)
	gischt.draw_pass_1 = trumm
	gischt.process_material.initial_velocity_max = 25.0
	blitzstrahl = Node3D.new()
	add_child(blitzstrahl)

func lauf_magierkrieg() -> void:
	var takt := int(t * 5.0)
	var aktiv := 0
	for i in liste.size():
		var o = liste[i]
		if o is Node3D:
			o.visible = ((takt + i * 3) % 7 == 0) and t > 0.5
			if o.visible: aktiv += 1
		else:
			o.emission_energy_multiplier = 3.0 + 3.0 * sin(t * 9.0 + i)
	var b := aktiv * 0.5
	himmel_mat.set_shader_parameter("blitz", b * 0.5)
	blitzlicht.light_energy = b * 1.5
	himmel_mat.set_shader_parameter("riss", smoothstep(4.0, 9.0, t) * 3.0)
	# ein Turm verliert seine Spitze
	if t > 5.0:
		var sp: Node3D = liste2[1].get_node("Spitze")
		var f := t - 5.0
		sp.position = Vector3(f * 3.0, 34.0 + 8.0 - 4.9 * f * f, f * 1.5)
		sp.rotation = Vector3(f * 0.8, 0, f * 0.6)
		if not gischt.emitting and not gischt.get_meta("los", false):
			gischt.emitting = true
			gischt.set_meta("los", true)
	var w := 0.4 + t * 0.07
	kamera.position = Vector3(sin(w) * 110, 45, cos(w) * 110) + wackeln(0.4 + smoothstep(4.0, 7.0, t) * 0.8)
	kamera.look_at(Vector3(0, 60, 0), Vector3.UP)

# 5 – Die Steine werden umgedreht, der Riss schließt sich
func bau_siegel() -> void:
	nacht(0.6)
	land(60.0, 90.0)
	himmel_sturm(2.5)
	himmel_mat.set_shader_parameter("riss_az", 0.0)
	himmel_mat.set_shader_parameter("riss_hoehe", 0.35)
	liste = steinkreis(Vector3(0, 21.0, 0), 8, 14.0)
	for s in liste:
		var st: MeshInstance3D = s.get_node("Stein")
		st.mesh.material.emission_enabled = true
		st.mesh.material.emission = GRUEN
		st.mesh.material.emission_energy_multiplier = 0.0
	var gl := OmniLight3D.new()
	gl.light_color = GRUEN
	gl.omni_range = 40.0
	gl.light_energy = 0.0
	gl.position = Vector3(0, 6, 0) + Vector3(0, 21.0, 0)
	add_child(gl)
	stern_licht = gl

func lauf_siegel() -> void:
	var fertig := 0.0
	for i in liste.size():
		var f := smoothstep(1.0 + i * 0.9, 2.0 + i * 0.9, t)
		var s: Node3D = liste[i]
		s.rotation.x = f * PI
		var st: MeshInstance3D = s.get_node("Stein")
		st.mesh.material.emission_energy_multiplier = f * (1.5 + 3.0 * exp(-(t - 2.0 - i * 0.9) * 2.0) * (1.0 if t > 2.0 + i * 0.9 else 0.0))
		fertig += f
	fertig /= liste.size()
	himmel_mat.set_shader_parameter("riss", 2.5 * (1.0 - fertig))
	stern_licht.light_energy = 2.0 * fertig
	var w := 2.6 - t * 0.05
	kamera.position = Vector3(sin(w) * 34, 27, cos(w) * 34)
	kamera.look_at(Vector3(0, 26, 0), Vector3.UP)

# 6 – Die Wacht: Festung an der Küste, Laternen, das Banner
func bau_wacht() -> void:
	meer_staerke = 0.3
	himmel_mat.set_shader_parameter("wolken", 0.6)
	himmel_mat.set_shader_parameter("daemmer", 0.9)
	himmel_mat.set_shader_parameter("daemmer_az", -0.4)
	himmel_mat.set_shader_parameter("sterne", 0.5)
	mond.light_color = Color(1.0, 0.75, 0.55)
	mond.light_energy = 0.6
	mond.rotation_degrees = Vector3(-10, 150, 0)
	fels(Vector3(0, 0, -20), 14, 20.0, Vector3(50, 4, 14), Color(0.16, 0.16, 0.15))
	var stein := mat(Color(0.38, 0.36, 0.33), 0.9)
	kasten(Vector3(0, 18, -22), Vector3(80, 10, 4), stein)
	for i in 9:
		kasten(Vector3(-40 + i * 10, 24, -20.5), Vector3(4, 2, 1.5), stein)
	for x in [-40.0, 40.0]:
		var cm := CylinderMesh.new()
		cm.top_radius = 7
		cm.bottom_radius = 8
		cm.height = 34
		cm.material = stein
		var tm := MeshInstance3D.new()
		tm.mesh = cm
		tm.position = Vector3(x, 17, -22)
		add_child(tm)
	# Banner der Wacht
	for x in [-20.0, 20.0]:
		var qm := QuadMesh.new()
		qm.size = Vector2(5, 7.5)
		var bm := StandardMaterial3D.new()
		bm.albedo_texture = bild("res://wappen.png")
		bm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
		bm.cull_mode = BaseMaterial3D.CULL_DISABLED
		bm.roughness = 0.9
		qm.material = bm
		var b := MeshInstance3D.new()
		b.mesh = qm
		b.position = Vector3(x, 18.5, -19.9)
		add_child(b)
	# Wächter mit Laternen auf der Mauer
	for i in 4:
		var g := gestalt(Vector3(-30 + i * 18, 23.0, -21.5))
		g.scale = Vector3.ONE * 1.1
		var l := kugel(Vector3(0.45, 1.0, 0.3), 0.12, mat(Color(1, 0.8, 0.5), 0.5, Color(1, 0.65, 0.3), 10.0), g)
		var ol := OmniLight3D.new()
		ol.light_color = Color(1, 0.68, 0.35)
		ol.light_energy = 2.0
		ol.omni_range = 9.0
		ol.position = l.position
		g.add_child(ol)
		liste.append(g)

func lauf_wacht() -> void:
	for i in liste.size():
		var g: Node3D = liste[i]
		g.position.x = -30 + i * 18 + sin(t * 0.3 + i) * 3.0
	kamera.position = Vector3(-8 + t * 0.8, 6 + t * 0.5, 45 - t * 0.6)
	kamera.look_at(Vector3(0, 20, -20), Vector3.UP)

# 7 – Der Bote zieht eine Linie von Siegel zu Siegel
func bau_bote() -> void:
	kartentisch()
	var gold := leuchtmat(Color(1.0, 0.75, 0.3), 3.0)
	for i in SIEGEL.size() - 1:
		var s := stab(kartenpunkt(i) + Vector3(0, 0.012, 0), kartenpunkt(i + 1) + Vector3(0, 0.012, 0), 0.012, gold)
		s.visible = false
		add_child(s)
		risse.append(s)
	gestalt_knoten = gestalt(kartenpunkt(0))
	gestalt_knoten.scale = Vector3.ONE * 0.07

func lauf_bote() -> void:
	var weg := clampf((t - 0.8) / 9.5, 0.0, 1.0) * (SIEGEL.size() - 1)
	for i in risse.size():
		var f := clampf(weg - i, 0.0, 1.0)
		var s: MeshInstance3D = risse[i]
		s.visible = f > 0.0
		var a := kartenpunkt(i) + Vector3(0, 0.012, 0)
		var b := kartenpunkt(i + 1) + Vector3(0, 0.012, 0)
		var e := a.lerp(b, f)
		s.mesh.height = max(a.distance_to(e), 0.001)
		s.position = (a + e) * 0.5
	for i in SIEGEL.size():
		siegel_an(i, clampf((weg - i + 0.3) * 3.0, 0.0, 1.0))
	var k := int(floor(weg))
	var pos := kartenpunkt(min(k, SIEGEL.size() - 1)).lerp(kartenpunkt(min(k + 1, SIEGEL.size() - 1)), weg - k)
	gestalt_knoten.position = pos
	kerze.light_energy = 5.0 + 0.4 * sin(t * 13.0) + 0.2 * sin(t * 31.0)
	kamera.position = Vector3(-1.2 + t * 0.12, 2.6 - t * 0.05, 2.6 - t * 0.05)
	kamera.look_at(Vector3(0.2 + t * 0.03, 0, 0), Vector3.UP)

# =====================================================================
# Teil II – Der Himmelsriss
# =====================================================================
# 9 – Der Seelenstern zerbricht, Splitter regnen
func bau_sternbruch() -> void:
	nacht(0.8)
	land(70.0)
	seelenstern(Vector3(0, 260, -700), 9.0)
	gischt = splitterregen(Vector3(0, 260, -700), 700, 160.0)
	teilchen(1200, GRUEN, 9.0, 0.25, 9.0, 60.0, Vector3(0, 300, -350), Vector3(450, 10, 300)).emitting = false
	himmel_sturm(0.0)
	himmel_mat.set_shader_parameter("riss_az", 0.0)
	himmel_mat.set_shader_parameter("riss_hoehe", 0.3)

func lauf_sternbruch() -> void:
	const KNALL := 5.0
	var vor := smoothstep(1.0, KNALL, t)
	for i in risse.size():
		risse[i].visible = vor * risse.size() > i and t < KNALL
	stern_knoten.visible = t < KNALL + 0.2
	stern_knoten.scale = Vector3.ONE * (1.0 + vor * 0.3 + (sin(t * 40.0) * 0.04 * vor))
	var blitz: float = clampf(1.0 - (t - KNALL) * 1.5, 0.0, 1.0) if t > KNALL else 0.0
	himmel_mat.set_shader_parameter("blitz", blitz * 2.0)
	blitzlicht.light_energy = blitz * 3.0
	himmel_mat.set_shader_parameter("riss", smoothstep(KNALL, KNALL + 3.0, t) * 2.0)
	if t > KNALL and not gischt.get_meta("los", false):
		gischt.emitting = true
		gischt.set_meta("los", true)
		for c in get_children():
			if c is GPUParticles3D and c != gischt: c.emitting = true
	kamera.position = Vector3(0, 35, 160 - t * 2.0) + wackeln(vor * 0.3 + blitz * 2.0)
	kamera.look_at(Vector3(0, 150 - smoothstep(KNALL, 14.0, t) * 90.0, -600), Vector3.UP)

# 10 – Die Siegel verlöschen eins nach dem anderen
func bau_siegel_aus() -> void:
	kartentisch()
	for i in SIEGEL.size(): siegel_an(i, 1.0)

func lauf_siegel_aus() -> void:
	for i in SIEGEL.size():
		var aus := 1.0 + i * 0.85
		var f := 1.0 - smoothstep(aus, aus + 0.5, t)
		siegel_an(SIEGEL.size() - 1 - i, f * (1.0 if t < aus - 0.4 else (0.6 + 0.4 * sin(t * 50.0))))
	var k := 1.0 - smoothstep(8.0, 9.5, t)
	kerze.light_energy = (5.0 + 0.5 * sin(t * 17.0)) * k
	flamme.visible = k > 0.05
	kamera.position = Vector3(0.6, 3.0, 1.4 - t * 0.05)
	kamera.look_at(Vector3(0.3, 0, -0.1), Vector3.UP)

# 11 – Der letzte Bote verschwindet im Nebel
func bau_bote_nebel() -> void:
	nacht(0.0)
	land(40.0, 120.0)
	env.volumetric_fog_density = 0.05
	env.volumetric_fog_albedo = Color(0.7, 0.75, 0.8)
	mond.light_energy = 0.7
	var boden := 40.0 * 0.35
	for i in 40:
		var x := r.randf_range(-40, 40)
		if abs(x) < 4: x += sign(x) * 5 if x != 0 else 5
		baum(Vector3(x, boden, r.randf_range(-90, 10)), r.randf_range(8, 15))
	gestalt_knoten = gestalt(Vector3(0, boden, 0))
	gestalt_knoten.rotation.y = PI
	var l := kugel(Vector3(0.45, 1.0, -0.3), 0.1, mat(Color(1, 0.8, 0.5), 0.5, Color(1, 0.65, 0.3), 10.0), gestalt_knoten)
	l.name = "Laterne"
	kerze = OmniLight3D.new()
	kerze.light_color = Color(1, 0.68, 0.35)
	kerze.light_energy = 3.0
	kerze.omni_range = 10.0
	kerze.light_volumetric_fog_energy = 3.0
	kerze.position = l.position
	gestalt_knoten.add_child(kerze)

func lauf_bote_nebel() -> void:
	var boden := 40.0 * 0.35
	gestalt_knoten.position = Vector3(sin(t * 0.3) * 0.5, boden + abs(sin(t * 4.0)) * 0.04, -4.0 - t * 1.6)
	kerze.light_energy = 3.0 * (1.0 - smoothstep(6.0, 9.5, t)) * (0.9 + 0.1 * sin(t * 11.0))
	kamera.position = Vector3(0.8, boden + 2.2, 6.0)
	kamera.look_at(Vector3(0, boden + 1.5, -30), Vector3.UP)

# =====================================================================
# Teil IV
# =====================================================================
# 22 – Das grüne Licht springt auf die Gestalt über
func bau_bote_licht() -> void:
	nacht(1.0)
	himmel_sturm(0.3)
	meer_staerke = 0.4
	var stein := mat(Color(0.45, 0.43, 0.4), 0.9)
	kasten(Vector3(0, 40, 0), Vector3(14, 0.6, 14), stein)
	for i in 8:
		var w := TAU * i / 8.0
		add_child(stab(Vector3(sin(w) * 6, 40, cos(w) * 6), Vector3(sin(w) * 6, 41.4, cos(w) * 6), 0.08, mat(Color(0.1, 0.1, 0.1))))
	kasten(Vector3(0, 41.4, 0), Vector3(12.4, 0.1, 12.4), mat(Color(0.1, 0.1, 0.1))).visible = false
	turm["lampe_mat"] = leuchtmat(GRUEN, 8.0)
	turm["lampe"] = kugel(Vector3(0, 42.2, 0), 0.7, turm["lampe_mat"])
	glanz(Vector3(0, 42.2, 0), 7.0, Color(0.5, 1.0, 0.7), 1.0)
	var l := OmniLight3D.new()
	l.light_color = GRUEN
	l.light_energy = 6.0
	l.omni_range = 30.0
	l.position = Vector3(0, 42.2, 0)
	add_child(l)
	turm["licht"] = l
	gestalt_knoten = gestalt(Vector3(0, 40.3, 4.0))
	gestalt_knoten.rotation.y = PI
	var um: MeshInstance3D = gestalt_knoten.get_node("Umhang")
	var gm: StandardMaterial3D = um.material_override
	gm.emission_enabled = true
	gm.emission = GRUEN
	gm.emission_energy_multiplier = 0.0
	# Lichtstrom von der Lampe zur Gestalt
	var p := GPUParticles3D.new()
	p.amount = 300
	p.lifetime = 1.2
	p.fixed_fps = 30
	p.emitting = false
	p.position = Vector3(0, 42.2, 0)
	p.visibility_aabb = AABB(Vector3(-20, -20, -20), Vector3(40, 40, 40))
	var pm := ParticleProcessMaterial.new()
	pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
	pm.emission_sphere_radius = 1.2
	pm.direction = Vector3(0, -0.25, 1)
	pm.spread = 8.0
	pm.initial_velocity_min = 3.0
	pm.initial_velocity_max = 4.0
	pm.gravity = Vector3.ZERO
	p.process_material = pm
	var qm := QuadMesh.new()
	qm.size = Vector2(0.35, 0.35)
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	m.albedo_texture = glanz_textur()
	m.albedo_color = Color(0.5, 1.0, 0.7) * 3.0
	qm.material = m
	p.draw_pass_1 = qm
	add_child(p)
	gischt = p

func lauf_bote_licht() -> void:
	var f := smoothstep(2.0, 4.0, t)
	gischt.emitting = t > 2.0 and t < 8.5
	var gm: StandardMaterial3D = gestalt_knoten.get_node("Umhang").material_override
	gm.emission_energy_multiplier = smoothstep(3.0, 8.0, t) * 2.5
	turm["lampe_mat"].emission_energy_multiplier = 8.0 + f * 6.0 * (0.8 + 0.2 * sin(t * 8.0))
	turm["licht"].light_energy = 6.0 + f * 5.0
	var blitz: float = exp(-pow((t - 8.5) * 3.0, 2.0))
	himmel_mat.set_shader_parameter("blitz", blitz * 1.5)
	blitzlicht.light_color = GRUEN
	blitzlicht.light_energy = blitz * 3.0
	var w := 0.6 + t * 0.06
	kamera.position = Vector3(sin(w) * 9.0, 42.5, 4.0 + cos(w) * 9.0)
	kamera.look_at(Vector3(0, 41.6, 2.0), Vector3.UP)

func bild(pfad: String) -> ImageTexture:
	# ohne Godot-Import laden (das Projekt hat keinen .godot-Ordner im Repo)
	var img := Image.load_from_file(ProjectSettings.globalize_path(pfad))
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)
