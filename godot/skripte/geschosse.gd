extends Node3D
## Geschosse der Kampfwelt (Pfeil, Bolzen, Zauber-, Feuerkugel): Spielzustand.geschosse = {id: {art, pos: Vector2 (Godot-Felder)}}.
## Der Server rechnet sie; hier wird nur gezeichnet: gleitet weich zur Stelle, zeigt in Flugrichtung, Kugeln pulsieren
## (wie welt3d/geschosse3d.ts, vereinfacht). Verschwindet ein Geschoss beim Server, verlischt es nach kurzer Zeit.

const HOEHE := 1.05
var haupt: Node
var gel
var da := {}      # id -> {"w": Node3D, "pos": Vector2, "weg": float}

func starten(h: Node) -> void:
	haupt = h
	gel = h.gelaende_obj
	name = "Geschosse"

func _mat(farbe: Color, leuchtet := false) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = farbe
	if leuchtet:
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.emission_enabled = true
		m.emission = farbe
	else:
		m.roughness = 0.7
	return m

func _stab(r: float, l: float, farbe: Color, x: float) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var c := CylinderMesh.new()
	c.top_radius = r
	c.bottom_radius = r
	c.height = l
	mi.mesh = c
	mi.rotation.z = -PI / 2.0
	mi.position.x = x
	mi.material_override = _mat(farbe)
	return mi

func _spitze(r: float, l: float, farbe: Color, x: float) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var c := CylinderMesh.new()
	c.top_radius = 0.0
	c.bottom_radius = r
	c.height = l
	mi.mesh = c
	mi.rotation.z = -PI / 2.0
	mi.position.x = x
	mi.material_override = _mat(farbe)
	return mi

## entlang +x gebaut, Größe wie im Web (MASS 1,7)
func _modell(art: String) -> Node3D:
	var w := Node3D.new()
	var dreh := Node3D.new()
	dreh.name = "dreh"
	w.add_child(dreh)
	if art == "pfeil":
		dreh.add_child(_stab(0.009, 0.62, Color("8a5a2b"), -0.02))
		dreh.add_child(_spitze(0.024, 0.09, Color("d4dbe3"), 0.33))
		dreh.add_child(_stab(0.03, 0.03, Color("b8372b"), -0.3))
	elif art == "bolzen":
		dreh.add_child(_stab(0.014, 0.3, Color("4a3322"), -0.02))
		dreh.add_child(_spitze(0.032, 0.08, Color("9aa3ad"), 0.17))
	else:
		var feuer := art == "feuer"
		var kern := MeshInstance3D.new()
		var s := SphereMesh.new()
		s.radius = 0.06 if not feuer else 0.075
		s.height = s.radius * 2.0
		kern.mesh = s
		kern.material_override = _mat(Color(1, 1, 1), true)
		dreh.add_child(kern)
		var hof := MeshInstance3D.new()
		var s2 := SphereMesh.new()
		s2.radius = 0.16
		s2.height = 0.32
		hof.mesh = s2
		var hm := _mat(Color(1.0, 0.55, 0.15, 0.45) if feuer else Color(0.45, 0.7, 1.0, 0.45), true)
		hm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		hof.material_override = hm
		hof.name = "hof"
		w.add_child(hof)
	w.scale = Vector3.ONE * 1.7
	return w

func aktualisieren(dt: float) -> void:
	var liste = Spielzustand.get("geschosse")
	var t := Time.get_ticks_msec() / 1000.0
	if liste is Dictionary:
		for id in liste:
			var e: Dictionary = liste[id]
			var p: Vector2 = e.get("pos", Vector2.ZERO)
			if not da.has(id):
				var w := _modell(String(e.get("art", "pfeil")))
				add_child(w)
				w.position = Vector3(p.x, gel.steh_hoehe(p.x, p.y) + HOEHE, p.y)
				da[id] = {"w": w, "pos": p, "weg": -1.0}
			da[id]["pos"] = p
			da[id]["weg"] = -1.0
	for id in da.keys():
		var d: Dictionary = da[id]
		var w2: Node3D = d["w"]
		if not (liste is Dictionary and (liste as Dictionary).has(id)):
			if float(d["weg"]) < 0.0:
				d["weg"] = 0.0
			d["weg"] = float(d["weg"]) + dt
			if float(d["weg"]) > 0.25:
				w2.queue_free()
				da.erase(id)
				continue
		var ziel: Vector2 = d["pos"]
		var aktuell := Vector2(w2.position.x, w2.position.z)
		var neu := aktuell.lerp(ziel, clampf(dt * 14.0, 0.0, 1.0))
		var r := neu - aktuell
		if r.length() > 0.001:
			w2.rotation.y = atan2(-r.y, r.x)   # +x -> Flugrichtung in der Bodenebene
		w2.position = Vector3(neu.x, gel.steh_hoehe(neu.x, neu.y) + HOEHE, neu.y)
		var dr := w2.get_node_or_null("dreh")
		if dr != null:
			(dr as Node3D).rotation.x += dt * 12.0
		var hof := w2.get_node_or_null("hof")
		if hof != null:
			(hof as Node3D).scale = Vector3.ONE * (1.0 + 0.2 * sin(t * 12.0))
