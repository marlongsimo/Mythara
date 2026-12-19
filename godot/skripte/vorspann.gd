extends Node
## Vorspann (KANON 11.12.): hinter der durchsichtigen Anmelde-/Willkommensseite fährt die Kamera langsam in einer Schleife über den
## Brunnenplatz der Waldmark – Abenddämmerung, warmes Licht, Rauch aus den Dächern, einige Leute gehen (nur Deko, lokal).
## Wenig Leistung: 30-FPS-Deckel, Ferne leicht unscharf. Ein-/Ausschalten: an(bool). Der Darsteller schaltet ihn bis zur ersten „start“-Nachricht ein.

const MITTE := Vector2(48.0, 33.0)     # Brunnenplatz (Godot-Koordinaten)
var _umlauf := clampf(Werte.zahl("weltbild.vorspann_umlauf", 80.0), 30, 240)
var _rauch_radius := clampf(Werte.zahl("weltbild.vorspann_rauch_radius", 26.0), 5, 60)
var _blickwinkel := clampf(Werte.zahl("weltbild.vorspann_blickwinkel", 33.0), 25, 65)
var _kreis := clampf(Werte.zahl("weltbild.vorspann_kreis", 15.5), 10, 25)
var _rollen := clampf(Werte.zahl("weltbild.vorspann_rollen", 1.4), 0, 4)
var _rauchzahl := clampi(Werte.ganz("weltbild.vorspann_rauchzahl", 8), 0, 16)
var haupt: Node
var aktiv := false
var warte_an := false
var _t := 0.0
var _tempo := 1.0     # nur für Vorschau-Videos (Argument vtempo=3 fährt dreimal so schnell)
var _gespeichert := {}
var _rauch: Array = []
var _leute: Array = []                  # {fg, a: Vector2, b: Vector2, t: float, tempo: float}
var _gebaut := false

func starten(h: Node) -> void:
	haupt = h
	for a in OS.get_cmdline_user_args():
		if a.begins_with("vtempo="):
			_tempo = float(a.substr(7))

func an(ein: bool) -> void:
	if ein == aktiv or haupt == null:
		return
	aktiv = ein
	if ein:
		_gespeichert = {"fps": Engine.max_fps}
		Engine.max_fps = 30
		_abend(true)
		if not _gebaut:
			_bauen()
		for r in _rauch:
			(r as Node3D).visible = true
		for l in _leute:
			(l["fg"]["wurzel"] as Node3D).visible = true
		if haupt.held != null and not haupt.held.is_empty():
			(haupt.held["wurzel"] as Node3D).visible = false
	else:
		Engine.max_fps = int(_gespeichert.get("fps", 0))
		_abend(false)
		for r in _rauch:
			(r as Node3D).visible = false
		for l in _leute:
			(l["fg"]["wurzel"] as Node3D).visible = false
		# Kamera zurück an den Helden-Arm (main.gd _kamera_setzen)
		haupt.kamera.transform = Transform3D(Basis.IDENTITY, Vector3(0, 0, haupt.dist))
		haupt.kamera.attributes = null

func _abend(ein: bool) -> void:
	var licht: DirectionalLight3D = haupt.licht
	var env: Environment = haupt.env_live
	if ein:
		_gespeichert["lc"] = licht.light_color
		_gespeichert["le"] = licht.light_energy
		_gespeichert["lb"] = licht.basis
		_gespeichert["bg"] = env.background_color
		_gespeichert["fog"] = env.fog_light_color
		_gespeichert["fb"] = env.fog_depth_begin
		_gespeichert["fe"] = env.fog_depth_end
		_gespeichert["amb"] = env.ambient_light_color
		_gespeichert["ambe"] = env.ambient_light_energy
		_gespeichert["glow_i"] = env.glow_intensity
		_gespeichert["glow_t"] = env.glow_hdr_threshold
		_gespeichert["glow_b"] = env.glow_bloom
		_gespeichert["kon"] = env.adjustment_contrast
		_gespeichert["sat"] = env.adjustment_saturation
		_gespeichert["fov"] = haupt.kamera.fov
		# Filmlook: Bloom in den Lichtern, kräftiger Kontrast, warme Sättigung, engere Brennweite (Teleobjektiv-Anmutung)
		env.glow_enabled = true
		env.glow_intensity = 1.0
		env.glow_hdr_threshold = 0.85
		env.glow_bloom = 0.12
		env.adjustment_enabled = true
		env.adjustment_contrast = 1.16
		env.adjustment_saturation = 1.12
		haupt.kamera.fov = _blickwinkel
		# Farbgebung „goldene Stunde“: Schatten violett-kühl, Mitteltöne warm orange, Lichter golden (Farbverlauf nach Helligkeit)
		_gespeichert["lut"] = env.adjustment_color_correction
		var gr := Gradient.new()
		gr.offsets = PackedFloat32Array([0.0, 0.35, 0.7, 1.0])
		gr.colors = PackedColorArray([Color("1c1030"), Color("7a4a52"), Color("f0a468"), Color("fff0c8")])
		var lut := GradientTexture1D.new()
		lut.gradient = gr
		lut.width = 256
		env.adjustment_color_correction = lut
		_gespeichert["bgm"] = env.background_mode
		_gespeichert["sky"] = env.sky
		licht.light_color = Color("ffa760")                      # tiefe, warme Sonne
		licht.light_energy = float(_gespeichert["le"]) * 1.0
		licht.basis = Basis.looking_at(Vector3(-22, -11, -16).normalized())   # flacher Einfall, lange Schatten
		# Himmel: Verlauf von tiefem Blauviolett oben über Rosa zu glühendem Orange am Horizont
		var himmel := ProceduralSkyMaterial.new()
		himmel.sky_top_color = Color("3b4a8a")
		himmel.sky_horizon_color = Color("ff9a5e")
		himmel.ground_horizon_color = Color("e0875a")
		himmel.ground_bottom_color = Color("4a3a52")
		himmel.sky_curve = 0.22
		himmel.sun_angle_max = 28.0
		himmel.sun_curve = 0.06
		var sky := Sky.new()
		sky.sky_material = himmel
		env.sky = sky
		env.background_mode = Environment.BG_SKY
		env.fog_light_color = Color("ff9a5a")                    # Dunst in Horizontfarbe
		_gespeichert["fsa"] = env.fog_sky_affect
		env.fog_sky_affect = 0.15                                # Himmelsverlauf nicht vom Dunst überdecken
		env.fog_depth_begin = 24.0
		env.fog_depth_end = 120.0
		env.fog_sun_scatter = 0.35
		env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
		env.ambient_light_color = Color("b79bc4")                 # helle, kühle Aufhellung: Schattenseiten nicht mehr schwarz
		env.ambient_light_energy = float(_gespeichert["ambe"]) * 1.7
		var ca := CameraAttributesPractical.new()                 # Ferne leicht unscharf
		ca.dof_blur_far_enabled = true
		ca.dof_blur_far_distance = 26.0
		ca.dof_blur_far_transition = 18.0
		ca.dof_blur_amount = 0.06
		haupt.kamera.attributes = ca
	else:
		licht.light_color = _gespeichert.get("lc", licht.light_color)
		licht.light_energy = _gespeichert.get("le", licht.light_energy)
		licht.basis = _gespeichert.get("lb", licht.basis)
		env.adjustment_color_correction = _gespeichert.get("lut", null)
		env.glow_intensity = _gespeichert.get("glow_i", env.glow_intensity)
		env.glow_hdr_threshold = _gespeichert.get("glow_t", env.glow_hdr_threshold)
		env.glow_bloom = _gespeichert.get("glow_b", env.glow_bloom)
		env.adjustment_contrast = _gespeichert.get("kon", env.adjustment_contrast)
		env.adjustment_saturation = _gespeichert.get("sat", env.adjustment_saturation)
		haupt.kamera.fov = _gespeichert.get("fov", haupt.kamera.fov)
		env.background_mode = _gespeichert.get("bgm", env.background_mode)
		env.sky = _gespeichert.get("sky", env.sky)
		env.background_color = _gespeichert.get("bg", env.background_color)
		env.fog_light_color = _gespeichert.get("fog", env.fog_light_color)
		env.fog_sky_affect = _gespeichert.get("fsa", env.fog_sky_affect)
		env.fog_depth_begin = _gespeichert.get("fb", env.fog_depth_begin)
		env.fog_depth_end = _gespeichert.get("fe", env.fog_depth_end)
		env.ambient_light_color = _gespeichert.get("amb", env.ambient_light_color)
		env.ambient_light_energy = _gespeichert.get("ambe", env.ambient_light_energy)

func _bauen() -> void:
	_gebaut = true
	# Rauch: weiche Schwaden (Billboard mit weichem Rand) aus den Schornsteinen der Häuser rund um den Platz
	var weich := GradientTexture2D.new()
	var gv := Gradient.new()
	gv.set_color(0, Color(1, 1, 1, 0.9))
	gv.set_color(1, Color(1, 1, 1, 0.0))
	weich.gradient = gv
	weich.fill = GradientTexture2D.FILL_RADIAL
	weich.fill_from = Vector2(0.5, 0.5)
	weich.fill_to = Vector2(1.0, 0.5)
	weich.width = 64
	weich.height = 64
	var n := 0
	for h in haupt.neue_haeuser:
		var hn := h as Node3D
		var p: Vector3 = hn.position
		if Vector2(p.x, p.z).distance_to(MITTE) > _rauch_radius or n >= _rauchzahl:
			continue
		var kasten := _kasten(hn)
		if kasten.size.y < 2.0:
			continue
		var r := CPUParticles3D.new()
		r.amount = 22
		r.lifetime = 8.0
		r.preprocess = 8.0
		r.direction = Vector3(0.3, 1.0, 0.05)
		r.spread = 7.0
		r.initial_velocity_min = 0.55
		r.initial_velocity_max = 0.85
		r.gravity = Vector3(0.22, 0.0, 0.06)         # leichter Wind treibt die Schwaden seitwärts
		r.damping_min = 0.05
		r.damping_max = 0.1
		var quad := QuadMesh.new()
		quad.size = Vector2(1.0, 1.0)
		var m := StandardMaterial3D.new()
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
		m.vertex_color_use_as_albedo = true
		m.albedo_texture = weich
		m.particles_anim_h_frames = 1
		m.particles_anim_v_frames = 1
		quad.material = m
		r.mesh = quad
		var rampe := Gradient.new()                    # Farbe: warmes Grau, blendet ein und aus
		rampe.offsets = PackedFloat32Array([0.0, 0.12, 0.7, 1.0])
		rampe.colors = PackedColorArray([Color(0.95, 0.88, 0.82, 0.0), Color(0.9, 0.84, 0.8, 0.5), Color(0.82, 0.78, 0.78, 0.3), Color(0.8, 0.78, 0.8, 0.0)])
		r.color_ramp = rampe
		var wachsen := Curve.new()
		wachsen.add_point(Vector2(0.0, 0.35))
		wachsen.add_point(Vector2(1.0, 1.0))
		r.scale_amount_curve = wachsen
		r.scale_amount_min = 1.6
		r.scale_amount_max = 2.6
		# Schornstein: an einer Ecke des Dachs, knapp unter der Oberkante
		var ecke := Vector3(kasten.position.x + kasten.size.x * 0.72, kasten.position.y + kasten.size.y - 0.3, kasten.position.z + kasten.size.z * 0.3)
		r.position = ecke
		r.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		haupt.add_child(r)
		_rauch.append(r)
		n += 1
	# Goldene Staubflocken im Gegenlicht (schweben langsam über dem Platz)
	var staub := CPUParticles3D.new()
	staub.amount = 70
	staub.lifetime = 9.0
	staub.preprocess = 9.0
	staub.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
	staub.emission_box_extents = Vector3(18, 4, 18)
	staub.direction = Vector3(0.4, 0.3, 0.1)
	staub.spread = 60.0
	staub.initial_velocity_min = 0.1
	staub.initial_velocity_max = 0.35
	staub.gravity = Vector3(0.05, 0.02, 0.0)
	var punkt := SphereMesh.new()
	punkt.radius = 0.035
	punkt.height = 0.07
	punkt.radial_segments = 6
	punkt.rings = 3
	var pm := StandardMaterial3D.new()
	pm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	pm.albedo_color = Color(1.0, 0.82, 0.5, 1.0)
	pm.emission_enabled = true
	pm.emission = Color(1.0, 0.7, 0.3)
	pm.emission_energy_multiplier = 2.5
	punkt.material = pm
	staub.mesh = punkt
	staub.position = Vector3(MITTE.x, haupt._h(MITTE.x, MITTE.y) + 4.0, MITTE.y)
	staub.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	haupt.add_child(staub)
	_rauch.append(staub)
	# Lichtstrahlen: wenige lange, sehr zarte additive Streifen schräg durch den Platz (Sonne tief im Westen)
	var strahl_tex := GradientTexture2D.new()
	var sg := Gradient.new()
	sg.set_color(0, Color(1.0, 0.75, 0.45, 0.0))
	sg.set_color(1, Color(1.0, 0.75, 0.45, 0.0))
	sg.add_point(0.5, Color(1.0, 0.78, 0.5, 0.20))
	strahl_tex.gradient = sg
	strahl_tex.fill_from = Vector2(0, 0.5)
	strahl_tex.fill_to = Vector2(1, 0.5)
	strahl_tex.width = 64
	strahl_tex.height = 4
	for i in 5:
		var q := MeshInstance3D.new()
		var qm := QuadMesh.new()
		qm.size = Vector2(2.4 + i * 0.5, 34.0)
		var sm := StandardMaterial3D.new()
		sm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		sm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		sm.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
		sm.cull_mode = BaseMaterial3D.CULL_DISABLED
		sm.albedo_texture = strahl_tex
		sm.no_depth_test = false
		qm.material = sm
		q.mesh = qm
		q.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		q.position = Vector3(MITTE.x - 6.0 + i * 5.0, haupt._h(MITTE.x, MITTE.y) + 11.0, MITTE.y - 10.0 + i * 3.0)
		q.rotation = Vector3(deg_to_rad(-62.0), deg_to_rad(58.0), 0.0)
		haupt.add_child(q)
		_rauch.append(q)
	# Leute: wenige bekannte NPC-Modelle gehen zwischen zwei Punkten auf dem Platz hin und her
	var wege := [
		["npc_agnes", Vector2(44, 30), Vector2(52, 36), 0.9],
		["npc_kraeuterfrau", Vector2(53, 38), Vector2(46, 42), 0.8],
		["npc_marktfrau", Vector2(41, 36), Vector2(45, 28), 0.7],
		["npc_kauffrau", Vector2(50, 29), Vector2(56, 33), 0.85],
	]
	for w in wege:
		var art: String = haupt.figuren_verwalter._art_fuer(String(w[0]), "")
		if art == "" or not haupt.FIG.has(art):
			continue
		var fg: Dictionary = haupt._figur_bauen(art)
		if fg.is_empty():
			continue
		haupt.add_child(fg["wurzel"])
		_leute.append({"fg": fg, "a": w[1], "b": w[2], "t": randf(), "tempo": float(w[3])})

func _kasten(n: Node3D) -> AABB:
	var k := AABB()
	var erster := true
	var stapel: Array = [n]
	while not stapel.is_empty():
		var c: Node = stapel.pop_back()
		stapel.append_array(c.get_children())
		if c is MeshInstance3D:
			var b: AABB = (c as MeshInstance3D).global_transform * (c as MeshInstance3D).get_aabb()
			k = b if erster else k.merge(b)
			erster = false
	return k

func schritt(dt: float) -> void:
	if not aktiv or haupt == null:
		return
	_t += dt * _tempo
	# Kamera: filmische Schleife – tiefe Fahrt knapp über dem Platz, die langsam über die Dächer aufsteigt und wieder absinkt; Blick wandert
	var a := _t / _umlauf * TAU
	var r := _kreis + 4.0 * sin(a * 2.0 + 0.6)
	var hoehe := 5.2 + 4.8 * (0.5 - 0.5 * cos(a * 2.0)) + 0.4 * sin(a * 7.0)   # Kranfahrt: tief → hoch → tief
	var gb: float = haupt._h(MITTE.x, MITTE.y)
	var ziel := Vector3(MITTE.x + 1.6 * sin(a * 3.0), gb + 2.6 + 1.4 * (0.5 - 0.5 * cos(a * 2.0)), MITTE.y + 1.6 * cos(a * 3.0))
	var pos := Vector3(MITTE.x + cos(a) * r, gb + hoehe, MITTE.y + sin(a) * r)
	haupt.rig.transform = Transform3D.IDENTITY
	var t := Transform3D(Basis.IDENTITY, pos).looking_at(ziel, Vector3.UP)
	t.basis = t.basis * Basis(Vector3(0, 0, 1), deg_to_rad(_rollen * sin(a * 2.0)))   # sanftes Rollen wie bei einer Handkamera am Kran
	haupt.kamera.global_transform = t
	# Leute gehen
	for l in _leute:
		var fg: Dictionary = l["fg"]
		var a2: Vector2 = l["a"]
		var b2: Vector2 = l["b"]
		var laenge := maxf(a2.distance_to(b2), 0.1)
		l["t"] = float(l["t"]) + dt * float(l["tempo"]) / laenge
		var u := fposmod(float(l["t"]), 2.0)
		var f := u if u <= 1.0 else 2.0 - u
		var p2 := a2.lerp(b2, f)
		var w := fg["wurzel"] as Node3D
		var richtung := (b2 - a2) * (1.0 if u <= 1.0 else -1.0)
		w.position = Vector3(p2.x, haupt.gelaende_obj.steh_hoehe(p2.x, p2.y), p2.y)
		w.rotation.y = lerp_angle(w.rotation.y, atan2(richtung.x, richtung.y), 0.15)
		haupt._anim(fg, fg["lauf"])
