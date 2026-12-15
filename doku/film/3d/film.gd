extends Node3D
# Riftmere-Lorefilm: baut eine 3D-Szene per Code und spielt sie ab.
# Aufruf (Bilder schreiben):
#   godot --path doku/film/3d --write-movie aus/f.png --fixed-fps 30 --quit-after <bilder> -- szene=sturm t0=0
# Die Zeit läuft fest mit 1/30 s pro Bild, damit jede Aufnahme gleich aussieht.

const WELLEN := [
	Vector4(1.0, 0.3, 0.22, 60.0), Vector4(0.7, 0.8, 0.20, 31.0), Vector4(1.0, -0.4, 0.18, 17.0),
	Vector4(0.3, 1.0, 0.15, 9.0), Vector4(-0.6, 1.0, 0.12, 5.0)]

var szene := "sturm"
var t0 := 0.0
var t := 0.0
var meer_mat: ShaderMaterial
var himmel_mat: ShaderMaterial
var segel_mats: Array[ShaderMaterial] = []
var schiff: Node3D
var kamera: Camera3D
var blitzlicht: DirectionalLight3D
var mond: DirectionalLight3D
var turmlicht: OmniLight3D
var turmlampe: MeshInstance3D

func _ready() -> void:
	for a in OS.get_cmdline_user_args():
		var kv := a.split("=")
		if kv.size() == 2:
			if kv[0] == "szene": szene = kv[1]
			elif kv[0] == "t0": t0 = float(kv[1])
	t = t0
	umgebung()
	himmel_mat.set_shader_parameter("riss_az", 0.45)
	himmel_mat.set_shader_parameter("riss_hoehe", 0.2)
	meer()
	schiff = baue_schiff()
	add_child(schiff)
	leuchtturm(Vector3(150, 0, -100))
	hagel()
	kamera = Camera3D.new()
	kamera.fov = 42
	add_child(kamera)
	kamera.make_current()
	_process(0.0)

# ---------- Welle wie im Shader (nur Höhe, für das Schaukeln) ----------
func wellenhoehe(p: Vector2, zeit: float) -> float:
	var y := 0.0
	for w in WELLEN:
		var k: float = TAU / w.w
		var c := sqrt(9.8 / k)
		var d := Vector2(w.x, w.y).normalized()
		var f: float = k * (d.dot(p) - c * zeit)
		y += (w.z / k) * sin(f)
	return y

# ---------- Umgebung ----------
func umgebung() -> void:
	himmel_mat = ShaderMaterial.new()
	himmel_mat.shader = load("res://himmel.gdshader")
	var sky := Sky.new()
	sky.sky_material = himmel_mat
	sky.radiance_size = Sky.RADIANCE_SIZE_64
	var env := Environment.new()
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
	add_child(mi)

func mat(farbe: Color, rau := 0.85, leucht := Color.BLACK, energie := 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = farbe
	m.roughness = rau
	if energie > 0.0:
		m.emission_enabled = true
		m.emission = leucht
		m.emission_energy_multiplier = energie
	return m

func holzmat() -> StandardMaterial3D:
	var m := mat(Color(0.20, 0.13, 0.08), 0.8)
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

func stab(a: Vector3, b: Vector3, r: float, m: Material) -> MeshInstance3D:
	var cm := CylinderMesh.new()
	cm.top_radius = r
	cm.bottom_radius = r
	cm.height = a.distance_to(b)
	cm.radial_segments = 8
	cm.rings = 1
	cm.material = m
	var mi := MeshInstance3D.new()
	mi.mesh = cm
	if r < 0.1: mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.position = (a + b) * 0.5
	var dir := (b - a).normalized()
	var achse := Vector3.UP.cross(dir)
	if achse.length() > 0.0001:
		mi.basis = Basis(achse.normalized(), Vector3.UP.angle_to(dir))
	return mi

# ---------- Das Schiff „Seeschwalbe“ (Zweimaster, ca. 26 m) ----------
func baue_schiff() -> Node3D:
	var s := Node3D.new()
	var holz := holzmat()
	# Rumpf als Spanten-Loft
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var spanten := []
	var n := 24
	for i in n + 1:
		var u := float(i) / n           # 0 = Heck, 1 = Bug
		var x := lerpf(-12.0, 13.0, u)
		var breite := 4.2 * pow(max(0.0, 1.0 - pow(abs(u - 0.42) / 0.58, 2.2)), 0.55) + 0.05
		if u < 0.1: breite = max(breite, 3.0 - (0.1 - u) * 6.0)
		var deck := 1.6 + 1.6 * pow(abs(u - 0.45) / 0.55, 2.0)
		var kiel := -3.2 + 1.2 * pow(abs(u - 0.45) / 0.55, 3.0)
		var querschnitt := [
			Vector2(breite, deck), Vector2(breite * 1.02, deck - 1.2), Vector2(breite * 0.92, (deck + kiel) * 0.45),
			Vector2(breite * 0.62, kiel + 0.7), Vector2(0.0, kiel)]
		var ring := []
		for q in querschnitt: ring.append(Vector3(x, q.y, q.x))
		for j in range(querschnitt.size() - 2, -1, -1):
			var q: Vector2 = querschnitt[j]
			ring.append(Vector3(x, q.y, -q.x))
		spanten.append(ring)
	for i in n:
		var a: Array = spanten[i]
		var b: Array = spanten[i + 1]
		for j in a.size() - 1:
			st.set_uv(Vector2(float(i) / n * 4.0, float(j) / a.size()))
			st.add_vertex(a[j]); st.add_vertex(b[j]); st.add_vertex(b[j + 1])
			st.add_vertex(a[j]); st.add_vertex(b[j + 1]); st.add_vertex(a[j + 1])
		# Deck
		st.add_vertex(a[0]); st.add_vertex(a[a.size() - 1]); st.add_vertex(b[b.size() - 1])
		st.add_vertex(a[0]); st.add_vertex(b[b.size() - 1]); st.add_vertex(b[0])
	st.generate_normals()
	var rumpf := MeshInstance3D.new()
	rumpf.mesh = st.commit()
	rumpf.material_override = holz
	var rm := holz.duplicate()
	rm.cull_mode = BaseMaterial3D.CULL_DISABLED
	rumpf.material_override = rm
	s.add_child(rumpf)
	# Achterkastell und Reling
	var kastell := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(5.5, 1.8, 5.6)
	bm.material = holz
	kastell.mesh = bm
	kastell.position = Vector3(-9.5, 3.6, 0)
	s.add_child(kastell)
	var dunkel := mat(Color(0.08, 0.06, 0.04), 0.9)
	for seite in [-1.0, 1.0]:
		for i in 12:
			var x := lerpf(-8.0, 9.0, i / 11.0)
			s.add_child(stab(Vector3(x, 1.7, seite * 3.9), Vector3(x, 2.7, seite * 3.9), 0.06, dunkel))
		s.add_child(stab(Vector3(-8, 2.7, seite * 3.9), Vector3(9, 2.7, seite * 3.6), 0.08, dunkel))
	# Masten, Rahen, Segel
	var mastmat := mat(Color(0.16, 0.11, 0.07), 0.8)
	var tau := mat(Color(0.05, 0.04, 0.03), 0.9)
	var masten := [[-1.5, 24.0], [6.5, 21.0]]
	for m in masten:
		var mx: float = m[0]
		var h: float = m[1]
		s.add_child(stab(Vector3(mx, 1.0, 0), Vector3(mx, h, 0), 0.32, mastmat))
		for k in 3:
			var y := 7.5 + k * (h - 8.0) / 3.0
			var b := 10.5 - k * 2.2
			var rah := Node3D.new()
			rah.position = Vector3(mx, 0, 0)
			rah.rotation.y = -0.6  # Rahen angebrasst, Segel stehen schräg im Wind
			s.add_child(rah)
			rah.add_child(stab(Vector3(0, y + 4.0, -b * 0.5), Vector3(0, y + 4.0, b * 0.5), 0.14, mastmat))
			rah.add_child(segel(Vector3(0.3, y + 1.4, 0), Vector2(b * 0.95, 5.2), 1.3 - k * 0.2))
		# Wanten
		for seite in [-1.0, 1.0]:
			for i in 3:
				s.add_child(stab(Vector3(mx - 1.0 + i, 2.6, seite * 3.9), Vector3(mx, h - 2.0, 0), 0.035, tau))
	# Bugspriet und Stagen
	s.add_child(stab(Vector3(12.0, 3.0, 0), Vector3(20.0, 6.0, 0), 0.22, mastmat))
	s.add_child(stab(Vector3(20.0, 6.0, 0), Vector3(6.5, 20.5, 0), 0.04, tau))
	s.add_child(stab(Vector3(6.5, 20.5, 0), Vector3(-1.5, 23.5, 0), 0.04, tau))
	s.add_child(stab(Vector3(-1.5, 23.5, 0), Vector3(-12.0, 4.5, 0), 0.04, tau))
	# Laterne am Heck
	var lat := MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 0.3
	sm.height = 0.6
	sm.material = mat(Color(1, 0.8, 0.5), 0.5, Color(1.0, 0.65, 0.3), 8.0)
	lat.mesh = sm
	lat.position = Vector3(-12.4, 5.2, 0)
	s.add_child(lat)
	var ll := OmniLight3D.new()
	ll.light_color = Color(1.0, 0.68, 0.35)
	ll.light_energy = 3.0
	ll.omni_range = 14.0
	ll.position = lat.position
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

# ---------- Leuchtturm auf einer Felsinsel ----------
func leuchtturm(p: Vector3) -> void:
	var fels := mat(Color(0.07, 0.08, 0.08), 0.95)
	var r := RandomNumberGenerator.new()
	r.seed = 4
	for i in 9:
		var mi := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = r.randf_range(10, 22)
		sm.height = sm.radius * r.randf_range(0.8, 1.3)
		sm.radial_segments = 12
		sm.rings = 6
		sm.material = fels
		mi.mesh = sm
		mi.position = p + Vector3(r.randf_range(-35, 35), r.randf_range(-6, 4), r.randf_range(-15, 15))
		mi.rotation = Vector3(r.randf(), r.randf(), r.randf())
		add_child(mi)
	var stein := mat(Color(0.55, 0.52, 0.46), 0.9)
	var cm := CylinderMesh.new()
	cm.top_radius = 2.6
	cm.bottom_radius = 3.8
	cm.height = 26
	cm.material = stein
	var turm := MeshInstance3D.new()
	turm.mesh = cm
	turm.position = p + Vector3(0, 23, 0)
	add_child(turm)
	turmlampe = MeshInstance3D.new()
	var sm2 := SphereMesh.new()
	sm2.radius = 1.6
	sm2.height = 3.2
	sm2.material = mat(Color(1, 0.85, 0.6), 0.5, Color(1.0, 0.7, 0.35), 40.0)
	turmlampe.mesh = sm2
	turmlampe.position = p + Vector3(0, 37.5, 0)
	add_child(turmlampe)
	var dach := MeshInstance3D.new()
	var dm := CylinderMesh.new()
	dm.top_radius = 0.1
	dm.bottom_radius = 3.0
	dm.height = 3
	dm.material = fels
	dach.mesh = dm
	dach.position = p + Vector3(0, 40.5, 0)
	add_child(dach)
	turmlicht = OmniLight3D.new()
	turmlicht.light_color = Color(1.0, 0.72, 0.4)
	turmlicht.light_energy = 6.0
	turmlicht.omni_range = 90.0
	turmlicht.light_volumetric_fog_energy = 4.0
	turmlicht.position = turmlampe.position
	add_child(turmlicht)

# ---------- Grüner Splitterhagel und Regen ----------
func hagel() -> void:
	add_child(teilchen(900, Color(0.35, 1.0, 0.6), 9.0, 0.05, 1.8, 30.0))
	add_child(teilchen(5000, Color(0.55, 0.62, 0.6), 0.0, 0.012, 1.1, 40.0))

func teilchen(menge: int, farbe: Color, leucht: float, dicke: float, laenge: float, tempo: float) -> GPUParticles3D:
	var p := GPUParticles3D.new()
	p.amount = menge
	p.lifetime = 3.0
	p.preprocess = 4.0
	p.fixed_fps = 30
	p.visibility_aabb = AABB(Vector3(-150, -20, -150), Vector3(300, 120, 300))
	p.position = Vector3(10, 70, -20)
	var pm := ParticleProcessMaterial.new()
	pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pm.emission_box_extents = Vector3(110, 5, 80)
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
	return p

# ---------- Ablauf ----------
func _process(delta: float) -> void:
	t += delta
	meer_mat.set_shader_parameter("zeit", t)
	himmel_mat.set_shader_parameter("zeit", t)
	for m in segel_mats: m.set_shader_parameter("zeit", t)
	# Blitze
	var blitz: float = max(0.0, pow(sin(t * 0.9), 60.0)) + max(0.0, pow(sin(t * 0.37 + 1.3), 120.0))
	himmel_mat.set_shader_parameter("blitz", blitz)
	himmel_mat.set_shader_parameter("riss", 1.0 + 0.3 * sin(t * 1.3) + blitz)
	blitzlicht.light_energy = blitz * 2.5
	turmlicht.light_energy = 5.0 + sin(t * 2.0) * 0.8
	# Schiff reitet auf den Wellen
	var px := -6.0 + t * 1.2
	var mitte := Vector2(px, 0)
	var vorn := wellenhoehe(mitte + Vector2(10, 0), t)
	var hinten := wellenhoehe(mitte + Vector2(-10, 0), t)
	var links := wellenhoehe(mitte + Vector2(0, -4), t)
	var rechts := wellenhoehe(mitte + Vector2(0, 4), t)
	var y := (vorn + hinten + links + rechts) * 0.25
	schiff.position = Vector3(px, y - 0.6, 0)
	schiff.rotation = Vector3(atan2(rechts - links, 8.0) * 0.8, -0.95, atan2(vorn - hinten, 20.0) * 0.9)
	# Kamera: tief über dem Wasser, langsame Fahrt
	var kpos := Vector3(-32 + t * 0.9, 14.0 + wellenhoehe(Vector2(-32, 50), t) * 0.3, 50)
	kamera.position = kpos
	kamera.look_at(schiff.position + Vector3(6, 8, -8), Vector3.UP)
