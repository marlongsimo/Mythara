extends Node
## Vorspann (KANON 11.12.): hinter der durchsichtigen Anmelde-/Willkommensseite fährt die Kamera langsam in einer Schleife über den
## Brunnenplatz der Waldmark – Abenddämmerung, warmes Licht, Rauch aus den Dächern, einige Leute gehen (nur Deko, lokal).
## Wenig Leistung: 30-FPS-Deckel, Ferne leicht unscharf. Ein-/Ausschalten: an(bool). Der Darsteller schaltet ihn bis zur ersten „start“-Nachricht ein.

const MITTE := Vector2(48.0, 33.0)     # Brunnenplatz (Godot-Koordinaten)
const UMLAUF := 80.0                    # Sekunden je Runde
const RAUCH_RADIUS := 26.0
var haupt: Node
var aktiv := false
var warte_an := false
var _t := 0.0
var _gespeichert := {}
var _rauch: Array = []
var _leute: Array = []                  # {fg, a: Vector2, b: Vector2, t: float, tempo: float}
var _gebaut := false

func starten(h: Node) -> void:
	haupt = h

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
		_gespeichert["amb"] = env.ambient_light_color
		_gespeichert["ambe"] = env.ambient_light_energy
		licht.light_color = Color("ff9a52")                      # tiefe, warme Sonne
		licht.light_energy = float(_gespeichert["le"]) * 0.9
		licht.basis = Basis.looking_at(Vector3(-26, -9, -14).normalized())   # flacher Einfall, lange Schatten
		env.background_color = Color("d99a6c")
		env.fog_light_color = Color("e0a678")
		env.ambient_light_color = Color("8d7aa8")                 # kühle, violette Schatten
		env.ambient_light_energy = float(_gespeichert["ambe"]) * 1.1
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
		env.background_color = _gespeichert.get("bg", env.background_color)
		env.fog_light_color = _gespeichert.get("fog", env.fog_light_color)
		env.ambient_light_color = _gespeichert.get("amb", env.ambient_light_color)
		env.ambient_light_energy = _gespeichert.get("ambe", env.ambient_light_energy)

func _bauen() -> void:
	_gebaut = true
	# Rauch: aus den Häusern rund um den Platz (Dachhöhe geschätzt)
	var n := 0
	for h in haupt.neue_haeuser:
		var p: Vector3 = (h as Node3D).position
		if Vector2(p.x, p.z).distance_to(MITTE) > RAUCH_RADIUS or n >= 7:
			continue
		var r := CPUParticles3D.new()
		r.amount = 18
		r.lifetime = 5.0
		r.preprocess = 5.0
		r.direction = Vector3(0.25, 1.0, 0.1)
		r.spread = 12.0
		r.initial_velocity_min = 0.7
		r.initial_velocity_max = 1.1
		r.gravity = Vector3(0.18, 0.12, 0.05)       # leichter Wind
		r.scale_amount_min = 0.9
		r.scale_amount_max = 1.5
		var kugel := SphereMesh.new()
		kugel.radius = 0.35
		kugel.height = 0.7
		kugel.radial_segments = 8
		kugel.rings = 4
		var m := StandardMaterial3D.new()
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		m.albedo_color = Color(0.86, 0.84, 0.82, 0.42)
		kugel.material = m
		r.mesh = kugel
		var verlauf := Curve.new()
		verlauf.add_point(Vector2(0, 0.3))
		verlauf.add_point(Vector2(1, 2.4))
		r.scale_amount_curve = verlauf
		r.position = Vector3(p.x + 1.2, haupt._h(p.x, p.z) + 6.6, p.z - 0.8)
		r.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		haupt.add_child(r)
		_rauch.append(r)
		n += 1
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

func schritt(dt: float) -> void:
	if not aktiv or haupt == null:
		return
	_t += dt
	# Kamera: Schleife über dem Platz, leicht schwebend
	var a := _t / UMLAUF * TAU
	var r := 17.0 + 3.0 * sin(a * 2.0)
	var hoehe := 8.5 + 2.0 * sin(a * 3.0 + 1.0)
	var ziel := Vector3(MITTE.x, haupt._h(MITTE.x, MITTE.y) + 2.2, MITTE.y)
	var pos := Vector3(MITTE.x + cos(a) * r, haupt._h(MITTE.x, MITTE.y) + hoehe, MITTE.y + sin(a) * r)
	haupt.rig.transform = Transform3D.IDENTITY
	haupt.kamera.global_transform = Transform3D(Basis.IDENTITY, pos).looking_at(ziel, Vector3.UP)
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
