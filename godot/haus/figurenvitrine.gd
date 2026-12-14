extends Node3D
## Vitrine für Figuren: godot --path . res://haus/figurenvitrine.tscn -- fig=npc.agnes,npc.bauer,held4mann clip=gehen
## Stellt die Modelle aus res://modelle/figuren/<name>.glb nebeneinander, spielt den Clip ab und schreibt Clipnamen, Längen, Höhe und Werkstoffzahl ins Log (Zeilen „FIG …“).
func _ready() -> void:
	var namen: PackedStringArray = ["held4mann", "held4frau"]
	var clip := "ruhe"
	for a in OS.get_cmdline_user_args():
		if a.begins_with("fig="): namen = a.substr(4).split(",")
		if a.begins_with("clip="): clip = a.substr(5)
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color("9fc1dc")
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("b4b9c6")
	env.ambient_light_energy = 0.9
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.tonemap_exposure = 0.8
	var we := WorldEnvironment.new(); we.environment = env; add_child(we)
	var l := DirectionalLight3D.new()
	l.light_color = Color("ffd9a3"); l.light_energy = 1.9; l.shadow_enabled = true
	l.basis = Basis.looking_at(Vector3(20, -45, -30).normalized()); add_child(l)
	var boden := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = Vector2(40, 12); boden.mesh = pm
	var bm := StandardMaterial3D.new(); bm.albedo_color = Color("4f7a34"); bm.roughness = 1.0; boden.material_override = bm; add_child(boden)
	var n := namen.size()
	for i in n:
		var pfad := "res://modelle/figuren/%s.glb" % namen[i]
		var ps = load(pfad)
		if not (ps is PackedScene):
			print("FIG ", namen[i], ": NICHT LADBAR")
			continue
		var m: Node3D = (ps as PackedScene).instantiate()
		m.position = Vector3((i - (n - 1) * 0.5) * 1.3, 0, 0)
		add_child(m)
		var ap: AnimationPlayer = _finde_ap(m)
		var clips: Array = []
		if ap != null:
			for c in ap.get_animation_list():
				var an := ap.get_animation(c)
				clips.append("%s %.2fs%s" % [c, an.length, " (Schleife)" if an.loop_mode != Animation.LOOP_NONE else ""])
			var wahl := ""
			for c in [clip, clip + "_1h", "ruhe", "idle"]:
				if ap.has_animation(c): wahl = c; break
			if wahl != "":
				var an2 := ap.get_animation(wahl); an2.loop_mode = Animation.LOOP_LINEAR
				ap.play(wahl)
		var hoehe := 0.0; var mats := {}
		for mi in _alle(m, MeshInstance3D):
			var bb: AABB = (mi as MeshInstance3D).global_transform * (mi as MeshInstance3D).get_aabb()
			hoehe = maxf(hoehe, bb.end.y)
			for s in (mi as MeshInstance3D).mesh.get_surface_count():
				var mat = (mi as MeshInstance3D).get_active_material(s)
				if mat != null: mats[mat] = true
		print("FIG ", namen[i], ": Höhe ", snappedf(hoehe, 0.01), " m, Werkstoffe ", mats.size(), ", Clips: ", ", ".join(clips))
	var k := Camera3D.new(); k.fov = 35.0; add_child(k)
	k.position = Vector3(0, 1.1, 2.4 + n * 0.9)
	k.look_at(Vector3(0, 0.9, 0))

func _finde_ap(w: Node) -> AnimationPlayer:
	for c in _alle(w, AnimationPlayer): return c
	return null

func _alle(w: Node, t) -> Array:
	var r: Array = []
	for c in w.get_children():
		if is_instance_of(c, t): r.append(c)
		r.append_array(_alle(c, t))
	return r
