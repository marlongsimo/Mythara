extends Node3D
## Riftmere – Godot-Probe. Alles in einem Skript, damit die Probe leicht zu lesen ist.
## Maße: 1 Rechenfeld der Weltdaten = 1 Meter. x nach Osten, y (Welt) = z (Godot) nach Süden.

const FIG := {
	"held": {"pfad": "res://modelle/figuren/held4mann.glb", "hoehe": 1.8, "tempo": 5.0},
	"wolf": {"pfad": "res://modelle/figuren/heidewolf3d.glb", "hoehe": 1.1, "tempo": 3.4},
	"wildschwein": {"pfad": "res://modelle/figuren/wildschwein3d.glb", "hoehe": 1.05, "tempo": 2.8},
	"bandit": {"pfad": "res://modelle/figuren/bandit3d.glb", "hoehe": 1.8, "tempo": 2.4},
}
const GEGNER_MIX := ["wolf", "wildschwein", "bandit", "wolf", "wildschwein"]
const BAUM_HOEHE := {"baum-deko-laub": 7.0, "baum-deko-tanne": 8.0}

var welt: Dictionary
var licht: DirectionalLight3D
var rig: Node3D
var kamera: Camera3D
var yaw := 0.4
var pitch := 52.0
var dist := 17.0

var held: Dictionary          # {wurzel, ap, anim, ziel, hat_ziel}
var gegner: Array = []
var szenen := {}              # Name -> PackedScene
var rng := RandomNumberGenerator.new()
var marker: MeshInstance3D

# Eingabe
var press_pos := Vector2.ZERO
var press_down := false
var moved := false
var touches := {}
var pinch_bis := 0.0
var pinch_abstand := 0.0

# Oberfläche
var info: Label
var t_info := 0.0
var schatten_an := false
var vsync_an := true
var anz_gegner := 0

func _ready() -> void:
	rng.seed = 4711
	welt = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt.json"))
	_umgebung_bauen()
	_boden_bauen()
	_glb_instanzen_bauen()
	_props_bauen()
	_gebaeude_bauen()
	_held_bauen()
	_kamera_bauen()
	_oberflaeche_bauen()
	var n0 := 50
	for a in OS.get_cmdline_user_args():
		if a.begins_with("dist="): dist = float(a.substr(5))
		if a.begins_with("n="): n0 = int(a.substr(2))
		if a.begins_with("pitch="): pitch = float(a.substr(6))
		if a == "schatten": schatten_an = true; licht.shadow_enabled = true
	_gegner_setzen(n0)

# ───────────────────────── Licht und Umgebung ─────────────────────────
func _umgebung_bauen() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color("c6dcff")
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("c6dcff").lerp(Color("5a4a30"), 0.45)
	env.ambient_light_energy = 0.8
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.0
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	licht = DirectionalLight3D.new()
	licht.light_color = Color("ffdcae")
	licht.light_energy = 1.05
	licht.rotation_degrees = Vector3(-52, 35, 0)
	licht.shadow_enabled = false
	licht.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	licht.directional_shadow_max_distance = 48.0
	licht.shadow_bias = 0.08
	add_child(licht)

# ───────────────────────── Gelände ─────────────────────────
func _boden_bauen() -> void:
	var b: float = welt["b"]
	var h: float = welt["h"]
	var tex: Texture2D = load("res://daten/boden.png")
	var m := StandardMaterial3D.new()
	m.albedo_texture = tex
	m.albedo_color = Color(0.86, 0.86, 0.86)
	m.roughness = 1.0
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	var pm := PlaneMesh.new()
	pm.size = Vector2(b, h)
	var mi := MeshInstance3D.new()
	mi.mesh = pm
	mi.material_override = m
	mi.position = Vector3(b / 2.0, 0, h / 2.0)
	add_child(mi)
	# Weites Land rundherum, in der Farbe des Waldbodens
	var m2 := StandardMaterial3D.new()
	m2.albedo_color = Color("46602f")
	m2.roughness = 1.0
	var pm2 := PlaneMesh.new()
	pm2.size = Vector2(600, 600)
	var mi2 := MeshInstance3D.new()
	mi2.mesh = pm2
	mi2.material_override = m2
	mi2.position = Vector3(b / 2.0, -0.02, h / 2.0)
	add_child(mi2)

# ───────────────────────── Modelle aus glb: als MultiMesh ─────────────────────────
func _meshes_sammeln(wurzel: Node, t: Transform3D, aus: Array) -> void:
	for c in wurzel.get_children():
		var ct := t
		if c is Node3D:
			ct = t * (c as Node3D).transform
		if c is MeshInstance3D and (c as MeshInstance3D).mesh != null:
			aus.append([(c as MeshInstance3D).mesh, ct])
		_meshes_sammeln(c, ct, aus)

func _aabb_von(teile: Array) -> AABB:
	var erst := true
	var r := AABB()
	for p in teile:
		var bb: AABB = p[1] * (p[0] as Mesh).get_aabb()
		if erst:
			r = bb
			erst = false
		else:
			r = r.merge(bb)
	return r

func _glb_instanzen_bauen() -> void:
	for pfad in welt["glb"].keys():
		var res := "res://modelle/" + String(pfad).replace("img/objekte3d/", "")
		var ps: PackedScene = load(res)
		if ps == null:
			push_warning("glb fehlt: " + res)
			continue
		var inst := ps.instantiate()
		var teile: Array = []
		_meshes_sammeln(inst, Transform3D.IDENTITY, teile)
		var bb := _aabb_von(teile)
		inst.free()
		var basis_name := res.get_file().get_basename()
		var ziel_hoehe: float = BAUM_HOEHE.get(basis_name, 0.0)
		var sk := 1.0
		if ziel_hoehe > 0.0 and bb.size.y > 0.001:
			sk = ziel_hoehe / bb.size.y
		else:
			sk = 1.0 if bb.size.y > 0.3 else 1.0
		print("glb ", basis_name, " aabb ", bb.size, " skala ", sk)
		var orte: Array = welt["glb"][pfad]
		for p in teile:
			var mm := MultiMesh.new()
			mm.transform_format = MultiMesh.TRANSFORM_3D
			mm.mesh = p[0]
			mm.instance_count = orte.size()
			for i in orte.size():
				var o: Array = orte[i]
				var s: float = float(o[2]) * sk
				var bas := Basis(Vector3.UP, -deg_to_rad(float(o[3]))).scaled(Vector3(s * (-1.0 if int(o[4]) == 1 else 1.0), s, s))
				var tr := Transform3D(bas, Vector3(o[0], 0, o[1]))
				mm.set_instance_transform(i, tr * (p[1] as Transform3D))
			var mmi := MultiMeshInstance3D.new()
			mmi.multimesh = mm
			add_child(mmi)

# ───────────────────────── Kleinteile (Platzhalter-Quader) ─────────────────────────
func _props_bauen() -> void:
	for id in welt["props"].keys():
		var d: Dictionary = welt["props"][id]
		var bm := BoxMesh.new()
		bm.size = Vector3(d["w"], d["h"], d["d"])
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color(String(d["farbe"]))
		mat.roughness = 0.9
		bm.material = mat
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.mesh = bm
		var items: Array = d["items"]
		mm.instance_count = items.size()
		for i in items.size():
			var o: Array = items[i]
			var bas := Basis(Vector3.UP, -deg_to_rad(float(o[3])))
			mm.set_instance_transform(i, Transform3D(bas, Vector3(o[0], float(d["h"]) / 2.0, o[1])))
		var mmi := MultiMeshInstance3D.new()
		mmi.multimesh = mm
		add_child(mmi)

# ───────────────────────── Gebäude aus den Bauplänen (Quader + Dach) ─────────────────────────
const WAND := {"bretter": "8a6a42", "fachwerk": "d2c3a4", "stein": "8d8a84", "blockbohlen": "7a5638", "putz": "d9cdb4", "quader": "9a968e"}
const DACH := {"ziegel": "9a4a32", "schindel": "6b4a2c", "stroh": "c8a850", "schiefer": "55606a"}

func _quad(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, d: Vector3, col: Color) -> void:
	st.set_color(col)
	for v in [a, c, b, a, d, c]:
		st.add_vertex(v)

func _tri(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, col: Color) -> void:
	st.set_color(col)
	for v in [a, c, b]:
		st.add_vertex(v)

func _gebaeude_bauen() -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for g in welt["gebaeude"]:
		var s := float(g["s"])
		var ox := float(g["x"])
		var oz := float(g["y"])
		for k in g["koerper"]:
			var x0 := ox + float(k["x"]) * s
			var x1 := x0 + float(k["b"]) * s
			var z1 := oz - float(k.get("d", 0)) * s
			var z0 := z1 - float(k["t"]) * s
			var hh := float(k["h"]) * s
			var wc := Color(String(WAND.get(k.get("wand", "bretter"), "8a6a42")))
			# Wände (von außen gesehen gegen den Uhrzeigersinn)
			_quad(st, Vector3(x0, 0, z1), Vector3(x1, 0, z1), Vector3(x1, hh, z1), Vector3(x0, hh, z1), wc)           # Süd
			_quad(st, Vector3(x1, 0, z0), Vector3(x0, 0, z0), Vector3(x0, hh, z0), Vector3(x1, hh, z0), wc * 0.85)    # Nord
			_quad(st, Vector3(x1, 0, z1), Vector3(x1, 0, z0), Vector3(x1, hh, z0), Vector3(x1, hh, z1), wc * 0.92)    # Ost
			_quad(st, Vector3(x0, 0, z0), Vector3(x0, 0, z1), Vector3(x0, hh, z1), Vector3(x0, hh, z0), wc * 0.92)    # West
			_dach(st, k.get("dach", null), x0, x1, z0, z1, hh, s)
		# Türen an der Südwand des ersten Körpers
		var k0: Dictionary = g["koerper"][0]
		var zs := oz - float(k0.get("d", 0)) * s + 0.02
		_quad(st, Vector3(ox - 0.5 * s, 0, zs), Vector3(ox + 0.5 * s, 0, zs), Vector3(ox + 0.5 * s, 1.9, zs), Vector3(ox - 0.5 * s, 1.9, zs), Color("2e2218"))
	st.generate_normals()
	var mat := StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = true
	mat.roughness = 0.95
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	st.set_material(mat)
	var mi := MeshInstance3D.new()
	mi.mesh = st.commit()
	add_child(mi)

func _dach(st: SurfaceTool, d, x0: float, x1: float, z0: float, z1: float, hh: float, s: float) -> void:
	if d == null:
		return
	var u := float(d.get("ueber", 0.3)) * s
	var dc := Color(String(DACH.get(d.get("deckung", "schindel"), "6b4a2c")))
	var ax0 := x0 - u
	var ax1 := x1 + u
	var az0 := z0 - u
	var az1 := z1 + u
	var hr := hh + float(d.get("hoehe", 1.5)) * s
	var xc := (ax0 + ax1) / 2.0
	var zc := (az0 + az1) / 2.0
	var form := String(d.get("form", "sattel"))
	var first_x := String(d.get("first", "x")) == "x"
	if form == "pult":
		_quad(st, Vector3(ax0, hh, az1), Vector3(ax1, hh, az1), Vector3(ax1, hr, az0), Vector3(ax0, hr, az0), dc)
		_tri(st, Vector3(ax1, hh, az1), Vector3(ax1, hh, az0), Vector3(ax1, hr, az0), dc * 0.85)
		_tri(st, Vector3(ax0, hh, az0), Vector3(ax0, hh, az1), Vector3(ax0, hr, az0), dc * 0.85)
		return
	if form == "zelt":
		var top := Vector3(xc, hr, zc)
		_tri(st, Vector3(ax0, hh, az1), Vector3(ax1, hh, az1), top, dc)
		_tri(st, Vector3(ax1, hh, az0), Vector3(ax0, hh, az0), top, dc * 0.85)
		_tri(st, Vector3(ax1, hh, az1), Vector3(ax1, hh, az0), top, dc * 0.92)
		_tri(st, Vector3(ax0, hh, az0), Vector3(ax0, hh, az1), top, dc * 0.92)
		return
	if form == "walm":
		var kurz := minf(ax1 - ax0, az1 - az0) / 4.0
		var r0: Vector3
		var r1: Vector3
		if first_x:
			r0 = Vector3(ax0 + kurz, hr, zc)
			r1 = Vector3(ax1 - kurz, hr, zc)
		else:
			r0 = Vector3(xc, hr, az0 + kurz)
			r1 = Vector3(xc, hr, az1 - kurz)
		var sw := Vector3(ax0, hh, az1)
		var se := Vector3(ax1, hh, az1)
		var ne := Vector3(ax1, hh, az0)
		var nw := Vector3(ax0, hh, az0)
		if first_x:
			_quad(st, sw, se, r1, r0, dc)
			_quad(st, ne, nw, r0, r1, dc * 0.85)
			_tri(st, se, ne, r1, dc * 0.92)
			_tri(st, nw, sw, r0, dc * 0.92)
		else:
			_quad(st, se, ne, r1, r0, dc * 0.92)
			_quad(st, nw, sw, r0, r1, dc * 0.92)
			_tri(st, sw, se, r1, dc)
			_tri(st, ne, nw, r0, dc * 0.85)
		return
	# Sattel
	if first_x:
		_quad(st, Vector3(ax0, hh, az1), Vector3(ax1, hh, az1), Vector3(ax1, hr, zc), Vector3(ax0, hr, zc), dc)
		_quad(st, Vector3(ax1, hh, az0), Vector3(ax0, hh, az0), Vector3(ax0, hr, zc), Vector3(ax1, hr, zc), dc * 0.85)
		_tri(st, Vector3(ax1, hh, az1), Vector3(ax1, hh, az0), Vector3(ax1, hr, zc), dc * 0.9)
		_tri(st, Vector3(ax0, hh, az0), Vector3(ax0, hh, az1), Vector3(ax0, hr, zc), dc * 0.9)
	else:
		_quad(st, Vector3(ax1, hh, az1), Vector3(ax1, hh, az0), Vector3(xc, hr, az0), Vector3(xc, hr, az1), dc * 0.92)
		_quad(st, Vector3(ax0, hh, az0), Vector3(ax0, hh, az1), Vector3(xc, hr, az1), Vector3(xc, hr, az0), dc * 0.8)
		_tri(st, Vector3(ax0, hh, az1), Vector3(ax1, hh, az1), Vector3(xc, hr, az1), dc)
		_tri(st, Vector3(ax1, hh, az0), Vector3(ax0, hh, az0), Vector3(xc, hr, az0), dc * 0.85)

# ───────────────────────── Figuren ─────────────────────────
func _ap_finden(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n
	for c in n.get_children():
		var r := _ap_finden(c)
		if r != null:
			return r
	return null

func _figur_bauen(art: String) -> Dictionary:
	var f: Dictionary = FIG[art]
	if not szenen.has(art):
		szenen[art] = load(f["pfad"])
	var inst: Node3D = (szenen[art] as PackedScene).instantiate()
	var wurzel := Node3D.new()
	wurzel.add_child(inst)
	var teile: Array = []
	_meshes_sammeln(inst, Transform3D.IDENTITY, teile)
	var bb := _aabb_von(teile)
	var sk: float = float(f["hoehe"]) / maxf(bb.size.y, 0.001)
	inst.scale = Vector3.ONE * sk
	inst.position.y = -bb.position.y * sk
	var ap := _ap_finden(inst)
	if ap != null:
		for n in ["ruhe", "laufen"]:
			if ap.has_animation(n):
				ap.get_animation(n).loop_mode = Animation.LOOP_LINEAR
	return {"wurzel": wurzel, "ap": ap, "anim": "", "tempo": f["tempo"], "ziel": Vector3.ZERO, "pause": 0.0, "art": art, "bb": bb.size * sk}

func _anim(fg: Dictionary, name: String) -> void:
	if fg["ap"] == null or fg["anim"] == name:
		return
	fg["anim"] = name
	var ap: AnimationPlayer = fg["ap"]
	if ap.has_animation(name):
		ap.play(name, 0.15)

func _held_bauen() -> void:
	held = _figur_bauen("held")
	print("held groesse ", held["bb"], " anims ", (held["ap"] as AnimationPlayer).get_animation_list() if held["ap"] != null else "keine")
	var st: Array = welt["start"]
	held["wurzel"].position = Vector3(st[0], 0, st[1])
	held["hat_ziel"] = false
	add_child(held["wurzel"])
	_anim(held, "ruhe")
	var cm := CylinderMesh.new()
	cm.top_radius = 0.45
	cm.bottom_radius = 0.45
	cm.height = 0.03
	var mm := StandardMaterial3D.new()
	mm.albedo_color = Color("ffd35a")
	mm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	cm.material = mm
	marker = MeshInstance3D.new()
	marker.mesh = cm
	marker.visible = false
	add_child(marker)

func _gegner_setzen(n: int) -> void:
	while gegner.size() > n:
		var g: Dictionary = gegner.pop_back()
		(g["wurzel"] as Node3D).queue_free()
	while gegner.size() < n:
		var art: String = GEGNER_MIX[gegner.size() % GEGNER_MIX.size()]
		var g := _figur_bauen(art)
		var p := _zufallsort()
		g["wurzel"].position = p
		g["wurzel"].rotation.y = rng.randf() * TAU
		g["pause"] = rng.randf() * 3.0
		g["laeuft"] = false
		add_child(g["wurzel"])
		_anim(g, "ruhe")
		if g["ap"] != null:
			(g["ap"] as AnimationPlayer).seek(rng.randf() * 2.0)
		gegner.append(g)
	anz_gegner = n

func _zufallsort() -> Vector3:
	return Vector3(rng.randf_range(20.0, 76.0), 0, rng.randf_range(12.0, 54.0))

func _gegner_bewegen(dt: float) -> void:
	for g in gegner:
		var w: Node3D = g["wurzel"]
		if g["laeuft"]:
			var d: Vector3 = g["ziel"] - w.position
			d.y = 0
			var l := d.length()
			if l < 0.2:
				g["laeuft"] = false
				g["pause"] = rng.randf_range(0.5, 3.5)
				_anim(g, "ruhe")
			else:
				var r := d / l
				w.position += r * minf(float(g["tempo"]) * dt, l)
				w.rotation.y = lerp_angle(w.rotation.y, atan2(r.x, r.z), minf(1.0, dt * 8.0))
		else:
			g["pause"] -= dt
			if g["pause"] <= 0.0:
				var ziel := w.position + Vector3(rng.randf_range(-9, 9), 0, rng.randf_range(-9, 9))
				ziel.x = clampf(ziel.x, 18.0, 78.0)
				ziel.z = clampf(ziel.z, 10.0, 56.0)
				g["ziel"] = ziel
				g["laeuft"] = true
				_anim(g, "laufen")

func _held_bewegen(dt: float) -> void:
	var w: Node3D = held["wurzel"]
	if held["hat_ziel"]:
		var d: Vector3 = held["ziel"] - w.position
		d.y = 0
		var l := d.length()
		if l < 0.15:
			held["hat_ziel"] = false
			marker.visible = false
			_anim(held, "ruhe")
		else:
			var r := d / l
			w.position += r * minf(float(held["tempo"]) * dt, l)
			w.rotation.y = lerp_angle(w.rotation.y, atan2(r.x, r.z), minf(1.0, dt * 12.0))
			_anim(held, "laufen")

# ───────────────────────── Kamera und Eingabe ─────────────────────────
func _kamera_bauen() -> void:
	rig = Node3D.new()
	add_child(rig)
	kamera = Camera3D.new()
	kamera.fov = 45.0
	kamera.near = 0.5
	kamera.far = 220.0
	rig.add_child(kamera)
	_kamera_setzen()

func _kamera_setzen() -> void:
	pitch = clampf(pitch, 22.0, 82.0)
	dist = clampf(dist, 5.0, 48.0)
	rig.position = (held["wurzel"] as Node3D).position + Vector3(0, 1.0, 0)
	rig.rotation = Vector3(-deg_to_rad(pitch), yaw, 0)
	kamera.position = Vector3(0, 0, dist)

func _ziel_setzen(pos: Vector2) -> void:
	var o := kamera.project_ray_origin(pos)
	var n := kamera.project_ray_normal(pos)
	if absf(n.y) < 0.0001:
		return
	var t := -o.y / n.y
	if t < 0.0:
		return
	var p := o + n * t
	p.x = clampf(p.x, 1.0, float(welt["b"]) - 1.0)
	p.z = clampf(p.z, 1.0, float(welt["h"]) - 1.0)
	held["ziel"] = p
	held["hat_ziel"] = true
	marker.position = Vector3(p.x, 0.03, p.z)
	marker.visible = true

func _unhandled_input(ev: InputEvent) -> void:
	var jetzt := Time.get_ticks_msec() / 1000.0
	if ev is InputEventScreenTouch:
		if ev.pressed:
			touches[ev.index] = ev.position
			if touches.size() >= 2:
				pinch_bis = jetzt + 9999.0
				var p: Array = touches.values()
				pinch_abstand = (p[0] - p[1]).length()
		else:
			touches.erase(ev.index)
			if touches.size() < 2:
				pinch_bis = jetzt + 0.35
	elif ev is InputEventScreenDrag:
		touches[ev.index] = ev.position
		if touches.size() >= 2:
			var p: Array = touches.values()
			var a: float = (p[0] - p[1]).length()
			if pinch_abstand > 1.0 and a > 1.0:
				dist *= pinch_abstand / a
			pinch_abstand = a
	elif ev is InputEventMouseButton:
		if ev.button_index == MOUSE_BUTTON_LEFT:
			if ev.pressed:
				press_pos = ev.position
				press_down = true
				moved = false
			else:
				if press_down and not moved and jetzt > pinch_bis and touches.size() < 2:
					_ziel_setzen(ev.position)
				press_down = false
		elif ev.button_index == MOUSE_BUTTON_WHEEL_UP and ev.pressed:
			dist *= 0.9
		elif ev.button_index == MOUSE_BUTTON_WHEEL_DOWN and ev.pressed:
			dist *= 1.1
	elif ev is InputEventMouseMotion:
		var drehen: bool = (ev.button_mask & MOUSE_BUTTON_MASK_RIGHT) != 0
		if press_down and (ev.button_mask & MOUSE_BUTTON_MASK_LEFT) != 0:
			if not moved and (ev.position - press_pos).length() > 14.0:
				moved = true
			drehen = moved
		if drehen and touches.size() < 2 and jetzt > pinch_bis:
			yaw -= ev.relative.x * 0.006
			pitch += ev.relative.y * 0.25

# ───────────────────────── Anzeige ─────────────────────────
func _oberflaeche_bauen() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	var vb := VBoxContainer.new()
	vb.position = Vector2(12, 8)
	cl.add_child(vb)
	info = Label.new()
	info.add_theme_font_size_override("font_size", 26)
	info.add_theme_color_override("font_color", Color("ffffff"))
	info.add_theme_color_override("font_outline_color", Color("000000"))
	info.add_theme_constant_override("outline_size", 8)
	vb.add_child(info)
	var hb := HBoxContainer.new()
	vb.add_child(hb)
	for n in [50, 100, 200]:
		var bt := Button.new()
		bt.text = str(n)
		bt.custom_minimum_size = Vector2(96, 64)
		bt.add_theme_font_size_override("font_size", 28)
		bt.pressed.connect(_gegner_setzen.bind(n))
		hb.add_child(bt)
	var bs := Button.new()
	bs.text = "Schatten: aus"
	bs.custom_minimum_size = Vector2(190, 64)
	bs.add_theme_font_size_override("font_size", 24)
	bs.pressed.connect(func():
		schatten_an = not schatten_an
		licht.shadow_enabled = schatten_an
		bs.text = "Schatten: " + ("an" if schatten_an else "aus"))
	hb.add_child(bs)
	var bv := Button.new()
	bv.text = "VSync: an"
	bv.custom_minimum_size = Vector2(160, 64)
	bv.add_theme_font_size_override("font_size", 24)
	bv.pressed.connect(func():
		vsync_an = not vsync_an
		DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_ENABLED if vsync_an else DisplayServer.VSYNC_DISABLED)
		bv.text = "VSync: " + ("an" if vsync_an else "aus"))
	hb.add_child(bv)

func _process(dt: float) -> void:
	_held_bewegen(dt)
	_gegner_bewegen(dt)
	_kamera_setzen()
	t_info -= dt
	if t_info <= 0.0:
		t_info = 0.25
		var dc := RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME)
		var tri := RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)
		info.text = "%d FPS  (%.1f ms)\nDraw Calls: %d   Dreiecke: %dk\nFiguren: %d  (Gegner %d + Held)" % [
			Engine.get_frames_per_second(), 1000.0 / maxf(1.0, Engine.get_frames_per_second()), dc, tri / 1000, anz_gegner + 1, anz_gegner]
