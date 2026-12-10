extends Node3D
## Vitrine für ein einzelnes Gebäude: godot --path . res://haus/vorschau.tscn -- winkel=35
func _ready() -> void:
	var w := 35.0
	var hoch := 28.0
	var ab := 11.0
	var modell := "res://haus/haus_holz_01_osrs.glb"
	var ziel := Vector3(0, 1.8, -2.0)
	for a in OS.get_cmdline_user_args():
		if a.begins_with("winkel="): w = float(a.substr(7))
		if a.begins_with("hoch="): hoch = float(a.substr(5))
		if a.begins_with("ab="): ab = float(a.substr(3))
		if a.begins_with("modell="): modell = "res://haus/" + a.substr(7)
		if a.begins_with("ziel="): var t := a.substr(5).split(","); ziel = Vector3(float(t[0]), float(t[1]), float(t[2]))
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color("9fc1dc")
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("b4b9c6")
	env.ambient_light_energy = 0.72
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.tonemap_exposure = 0.72
	var we := WorldEnvironment.new(); we.environment = env; add_child(we)
	var l := DirectionalLight3D.new()
	l.light_color = Color("ffd9a3"); l.light_energy = 1.95; l.shadow_enabled = true; l.shadow_blur = 1.5
	l.basis = Basis.looking_at(Vector3(30, -40, -24).normalized()); add_child(l)
	var boden := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = Vector2(30, 30); boden.mesh = pm
	var bm := StandardMaterial3D.new(); bm.albedo_color = Color("4f7a34"); bm.roughness = 1.0; boden.material_override = bm; add_child(boden)
	var haus: Node3D = load(modell).instantiate(); add_child(haus)
	var k := Camera3D.new(); k.fov = 40.0; add_child(k)
	var r := deg_to_rad(w); var e := deg_to_rad(hoch)
	k.position = ziel + Vector3(sin(r) * cos(e), sin(e), cos(r) * cos(e)) * ab
	k.look_at(ziel)
