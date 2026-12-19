extends Node3D
## Flammen im Klar-Stil, sparsam fürs Handy: weiche Billboard-Flammen (Partikel) mit Funken, flackerndes Licht und leichtem Rauch
## an Esse, Herd, Lagerfeuer, Kessel, Räucherhütte (Positionen aus Netz.handwerk()["werkstaetten"]). Gebaut nur im Umkreis des Helden,
## höchstens 3 Lichter gleichzeitig (die nächsten). Nur Optik, keine Logik.

var _radius := clampf(Werte.zahl("weltbild.flammen_radius", 32.0), 10, 60)
var _halten := maxf(_radius + 1.0, clampf(Werte.zahl("weltbild.flammen_halten", 42.0), 15, 75))
var _max_lichter := clampi(Werte.ganz("weltbild.flammen_max_lichter", 3), 0, 6)
const HOEHE := {"esse": 0.95, "feuer": 0.22, "herd": 1.0, "kessel": 0.45, "raeucherhuette": 0.9}   # Höhe der Glut über dem Boden
const STAERKE := {"esse": 0.8, "feuer": 1.0, "herd": 0.7, "kessel": 0.5, "raeucherhuette": 0.7}

var _energie := clampf(Werte.zahl("weltbild.flammen_energie", 1.7), 0, 4)
var _lichtweite := clampf(Werte.zahl("weltbild.flammen_lichtweite", 5.5), 1, 12)
var haupt: Node
var gel
var liste: Array = []          # {x, z, art}
var da := {}                   # Index -> {"w": Node3D, "licht": OmniLight3D, "phase": float}
var _zeit := 0.0
var _t := 0.0
var _flamme_tex: GradientTexture2D
var _rauch_tex: GradientTexture2D

func starten(h: Node) -> void:
	haupt = h
	gel = h.gelaende_obj
	name = "Flammen"
	for w in Netz.handwerk().get("werkstaetten", []):
		var st := String(w.get("station", ""))
		if HOEHE.has(st):
			liste.append({"x": float(w["x"]), "z": float(w["y"]), "art": st})
	_flamme_tex = _verlauf(Color(1.0, 0.95, 0.7, 1.0), Color(1.0, 0.45, 0.1, 0.0))
	_rauch_tex = _verlauf(Color(1, 1, 1, 0.8), Color(1, 1, 1, 0.0))

func _verlauf(innen: Color, aussen: Color) -> GradientTexture2D:
	var g := Gradient.new()
	g.set_color(0, innen)
	g.set_color(1, aussen)
	g.add_point(0.45, Color(innen.r, innen.g * 0.9, innen.b * 0.8, innen.a * 0.85 * (1.0 if aussen.a < 0.01 else 0.0 + 1.0)))
	var t := GradientTexture2D.new()
	t.gradient = g
	t.fill = GradientTexture2D.FILL_RADIAL
	t.fill_from = Vector2(0.5, 0.5)
	t.fill_to = Vector2(1.0, 0.5)
	t.width = 64
	t.height = 64
	return t

func _flamme(staerke: float) -> CPUParticles3D:
	var p := CPUParticles3D.new()
	p.amount = 18
	p.lifetime = 1.0
	p.direction = Vector3(0, 1, 0)
	p.spread = 14.0
	p.initial_velocity_min = 0.35 * staerke
	p.initial_velocity_max = 0.75 * staerke
	p.gravity = Vector3(0, 0.25, 0)
	var q := QuadMesh.new()
	q.size = Vector2(0.85, 1.05) * staerke
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	m.vertex_color_use_as_albedo = true
	m.albedo_texture = _flamme_tex
	q.material = m
	p.mesh = q
	var rampe := Gradient.new()      # gelb-weiß → orange → rot → aus
	rampe.offsets = PackedFloat32Array([0.0, 0.3, 0.7, 1.0])
	rampe.colors = PackedColorArray([Color(1.0, 0.97, 0.75, 1.0), Color(1.0, 0.68, 0.2, 0.95), Color(0.95, 0.28, 0.06, 0.6), Color(0.4, 0.05, 0.0, 0.0)])
	p.color_ramp = rampe
	var kurve := Curve.new()         # Flamme verjüngt sich nach oben
	kurve.add_point(Vector2(0.0, 1.0))
	kurve.add_point(Vector2(1.0, 0.2))
	p.scale_amount_curve = kurve
	p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return p

func _funken() -> CPUParticles3D:
	var p := CPUParticles3D.new()
	p.amount = 6
	p.lifetime = 1.6
	p.direction = Vector3(0, 1, 0)
	p.spread = 35.0
	p.initial_velocity_min = 0.9
	p.initial_velocity_max = 1.7
	p.gravity = Vector3(0, -0.6, 0)
	var k := SphereMesh.new()
	k.radius = 0.018
	k.height = 0.036
	k.radial_segments = 4
	k.rings = 2
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.albedo_color = Color(1.0, 0.7, 0.25)
	m.emission_enabled = true
	m.emission = Color(1.0, 0.55, 0.1)
	m.emission_energy_multiplier = 3.0
	k.material = m
	p.mesh = k
	p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return p

func _rauch() -> CPUParticles3D:
	var p := CPUParticles3D.new()
	p.amount = 6
	p.lifetime = 3.2
	p.direction = Vector3(0.2, 1, 0)
	p.spread = 8.0
	p.initial_velocity_min = 0.5
	p.initial_velocity_max = 0.8
	p.gravity = Vector3(0.12, 0.0, 0.03)
	var q := QuadMesh.new()
	q.size = Vector2(0.7, 0.7)
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	m.vertex_color_use_as_albedo = true
	m.albedo_texture = _rauch_tex
	q.material = m
	p.mesh = q
	var rampe := Gradient.new()
	rampe.offsets = PackedFloat32Array([0.0, 0.2, 1.0])
	rampe.colors = PackedColorArray([Color(0.7, 0.68, 0.66, 0.0), Color(0.7, 0.68, 0.66, 0.22), Color(0.6, 0.6, 0.62, 0.0)])
	p.color_ramp = rampe
	var kurve := Curve.new()
	kurve.add_point(Vector2(0.0, 0.4))
	kurve.add_point(Vector2(1.0, 1.8))
	p.scale_amount_curve = kurve
	p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return p

func _bauen(i: int) -> Dictionary:
	var e: Dictionary = liste[i]
	var art: String = e["art"]
	var w := Node3D.new()
	add_child(w)
	var y: float = gel.steh_hoehe(e["x"], e["z"]) + float(HOEHE[art])
	w.position = Vector3(e["x"], y, e["z"])
	w.add_child(_flamme(float(STAERKE[art])))
	w.add_child(_funken())
	var r := _rauch()
	r.position = Vector3(0, 0.5, 0)
	w.add_child(r)
	return {"w": w, "licht": null, "phase": randf() * TAU}

func aktualisieren(pos: Vector3, dt: float) -> void:
	_t += dt
	_zeit += dt
	if _zeit >= 0.5:
		_zeit = 0.0
		for i in liste.size():
			var d := Vector2(liste[i]["x"] - pos.x, liste[i]["z"] - pos.z).length()
			if d < _radius and not da.has(i):
				da[i] = _bauen(i)
			elif d > _halten and da.has(i):
				(da[i]["w"] as Node).queue_free()
				da.erase(i)
		# Lichter: nur die nächsten _max_lichter Flammen leuchten (Mobile-Renderer)
		var nah: Array = da.keys()
		nah.sort_custom(func(a, b): return Vector2(liste[a]["x"] - pos.x, liste[a]["z"] - pos.z).length() < Vector2(liste[b]["x"] - pos.x, liste[b]["z"] - pos.z).length())
		for n in nah.size():
			var e: Dictionary = da[nah[n]]
			if n < _max_lichter and e["licht"] == null:
				var l := OmniLight3D.new()
				l.light_color = Color(1.0, 0.62, 0.28)
				l.omni_range = _lichtweite
				l.shadow_enabled = false
				(e["w"] as Node3D).add_child(l)
				e["licht"] = l
			elif n >= _max_lichter and e["licht"] != null:
				(e["licht"] as Node).queue_free()
				e["licht"] = null
	# Flackern: Energie aus zwei überlagerten Sinuswellen mit Phase je Feuer
	for i in da:
		var e2: Dictionary = da[i]
		if e2["licht"] != null:
			var f := 0.82 + 0.18 * sin(_t * 9.0 + float(e2["phase"])) + 0.12 * sin(_t * 17.3 + float(e2["phase"]) * 1.7)
			(e2["licht"] as OmniLight3D).light_energy = _energie * f
