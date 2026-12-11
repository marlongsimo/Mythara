extends Node3D
## Skilling-Objekte der Welt (Bäume, Erzadern, Kräuter, Pflanzen, Seelenlichter, Fangstellen, Wurmacker):
## Liste aus daten/welt/skilling.json (bauen_skilling.py, Quelle: dieselben Listen wie im Web-Spiel).
## Nur die Objekte um den Helden stehen als Knoten da; Antippen/Sammeln folgt mit dem Spielzustand vom Server.

const RADIUS := 70.0
const HALTEN := 85.0

var haupt: Node
var gel
var modelle: Array = []        # PackedScene je Modell (beim ersten Gebrauch geladen)
var namen: Array = []
var objekte: Array = []        # [Art, Modell, x, z, Maß, Schwebehöhe, Farbe]
var da := {}                   # Index -> Knoten
var _zeit := 0.0
var _ring_mat: StandardMaterial3D
var _erde_mat: StandardMaterial3D

func starten(h: Node) -> void:
	haupt = h
	gel = h.gelaende_obj
	name = "Skilling"
	var pfad := "res://daten/welt/skilling.json"
	if not FileAccess.file_exists(pfad):
		return
	var j: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(pfad))
	namen = j["modelle"]
	objekte = j["objekte"]
	modelle.resize(namen.size())
	_ring_mat = StandardMaterial3D.new()
	_ring_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_ring_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_ring_mat.albedo_color = Color(0.85, 0.95, 1.0, 0.55)
	_erde_mat = StandardMaterial3D.new()
	_erde_mat.albedo_color = Color(0.35, 0.24, 0.15)
	_erde_mat.roughness = 1.0

func aktualisieren(pos: Vector3, dt: float) -> void:
	_zeit += dt
	if _zeit < 0.5 or objekte.is_empty():
		return
	_zeit = 0.0
	for i in objekte.size():
		var o: Array = objekte[i]
		var d := Vector2(o[2] - pos.x, o[3] - pos.z).length()
		if d < RADIUS and not da.has(i):
			da[i] = _bauen(o)
		elif d > HALTEN and da.has(i):
			(da[i] as Node).queue_free()
			da.erase(i)

func _aabb(n: Node3D) -> AABB:
	var r := AABB()
	var erst := true
	var stapel: Array = [n]
	while stapel.size() > 0:
		var k: Node = stapel.pop_back()
		for c in k.get_children():
			stapel.append(c)
		if k is MeshInstance3D:
			var m := k as MeshInstance3D
			var a: AABB = (n.global_transform.affine_inverse() * m.global_transform) * m.get_aabb() if n.is_inside_tree() else m.get_aabb()
			if erst:
				r = a
				erst = false
			else:
				r = r.merge(a)
	return r

func _bauen(o: Array) -> Node3D:
	var art: String = o[0]
	var x: float = o[2]
	var z: float = o[3]
	var w := Node3D.new()
	add_child(w)
	var y: float = gel.steh_hoehe(x, z)
	if art == "fang":
		var wy: float = gel.wasser_punkt(int(floor(x - gel.x0)), int(floor(z - gel.z0)))
		w.position = Vector3(x, wy + 0.04, z)
		for r in 2:
			var t := TorusMesh.new()
			t.inner_radius = 0.34 + 0.22 * r
			t.outer_radius = 0.42 + 0.22 * r
			var mi := MeshInstance3D.new()
			mi.mesh = t
			mi.material_override = _ring_mat
			mi.scale = Vector3(1, 0.05, 1)
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			w.add_child(mi)
		return w
	if art == "wurm":
		w.position = Vector3(x, y, z)
		var s := SphereMesh.new()
		s.radius = 0.3
		s.height = 0.3
		var mi := MeshInstance3D.new()
		mi.mesh = s
		mi.material_override = _erde_mat
		mi.scale = Vector3(1, 0.5, 1)
		w.add_child(mi)
		return w
	var mi_idx: int = o[1]
	if mi_idx < 0:
		return w
	if modelle[mi_idx] == null:
		modelle[mi_idx] = load("res://modelle/skilling/%s" % namen[mi_idx])
	if modelle[mi_idx] == null:
		return w
	var inst: Node3D = (modelle[mi_idx] as PackedScene).instantiate()
	w.add_child(inst)
	w.position = Vector3(x, y + float(o[5]), z)
	# Größe wie im Web: Bäume/Kräuter/Pflanzen = Höhe, Erz = längste Seite, Seelenlicht = Maß
	var a := _aabb(inst)
	var soll: float = float(o[4])
	var ist: float = a.size.y if art in ["holz", "kraut", "pflanze"] else maxf(a.size.x, maxf(a.size.y, a.size.z))
	if ist > 0.001 and soll > 0.0:
		inst.scale = Vector3.ONE * (soll / ist)
		inst.position.y = -a.position.y * inst.scale.y   # Fuß auf den Boden
	_matt(inst)
	if art == "licht":
		var f: int = int(o[6])
		var mat := StandardMaterial3D.new()
		var c := Color.from_rgba8((f >> 16) & 255, (f >> 8) & 255, f & 255) if f != 0 else Color(0.8, 0.9, 1.0)
		mat.albedo_color = c
		mat.emission_enabled = true
		mat.emission = c
		mat.emission_energy_multiplier = 1.6
		mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		var st: Array = [inst]
		while st.size() > 0:
			var k: Node = st.pop_back()
			for cc in k.get_children():
				st.append(cc)
			if k is MeshInstance3D:
				(k as MeshInstance3D).material_override = mat
				(k as MeshInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return w

## Gelesene Materialien: nicht metallisch (ohne Umgebungsspiegelung wären metallische Flächen schwarz)
func _matt(n: Node) -> void:
	var st: Array = [n]
	while st.size() > 0:
		var k: Node = st.pop_back()
		for c in k.get_children():
			st.append(c)
		if k is MeshInstance3D:
			var mi := k as MeshInstance3D
			for i in mi.mesh.get_surface_count():
				var m := mi.get_active_material(i)
				if m is BaseMaterial3D and (m as BaseMaterial3D).metallic > 0.0:
					var d := m.duplicate() as BaseMaterial3D
					d.metallic = 0.0
					d.roughness = 0.9
					mi.set_surface_override_material(i, d)
