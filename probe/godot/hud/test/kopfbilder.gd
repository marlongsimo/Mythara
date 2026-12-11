extends SceneTree
## Werkzeug (Besitzer HUD): Kopfbilder für das Gesprächsfenster nach hud/bilder/kopf/<art>.png, 160×160 mit durchsichtigem Grund.
## Kamera, Ausschnitt und Licht wie realtime/client/src/welt3d/kopfbild.ts (kopfbild(): von vorn auf Kopfhöhe).
## Eingabe: entpackte GLB-Dateien (siehe bauen_daten.py: gltf-transform dequantize), je Art <art mit _ statt .>.glb
## godot --path probe/godot -s res://hud/test/kopfbilder.gd -- <ordner_mit_glb> <ausgabeordner> <ordner_mit_den_json (img/figuren-echt3d)>   (xvfb-run, gl_compatibility)
const G := 160

func _initialize() -> void:
	call_deferred("_los")

func _meshes(n: Node, aus: Array) -> void:
	if n is MeshInstance3D and n.visible:
		aus.append(n)
	for k in n.get_children():
		_meshes(k, aus)

func _box(n: Node3D) -> AABB:
	var l: Array = []
	_meshes(n, l)
	var b := AABB()
	var erst := true
	for m in l:
		var a: AABB = (m as MeshInstance3D).global_transform * (m as MeshInstance3D).mesh.get_aabb()
		b = a if erst else b.merge(a)
		erst = false
	return b

func _los() -> void:
	await process_frame
	var a := OS.get_cmdline_user_args()
	var ein: String = a[0]
	var aus: String = a[1]
	var json_ordner: String = a[2] if a.size() > 2 else ""
	DirAccess.make_dir_recursive_absolute(aus)
	var vp := SubViewport.new()
	vp.size = Vector2i(G, G)
	vp.transparent_bg = true
	vp.msaa_3d = Viewport.MSAA_4X
	vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	root.add_child(vp)
	var env := Environment.new()
	env.background_mode = Environment.BG_CLEAR_COLOR
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("e8d6bd")
	env.ambient_light_energy = 0.75
	var we := WorldEnvironment.new()
	we.environment = env
	vp.add_child(we)
	var sonne := DirectionalLight3D.new()
	sonne.light_color = Color("ffe2b8")
	sonne.light_energy = 1.1
	vp.add_child(sonne)
	sonne.look_at_from_position(Vector3(-1.5, 3, 4), Vector3.ZERO)
	var kam := Camera3D.new()
	kam.fov = 22.0
	kam.near = 0.05
	kam.far = 50.0
	vp.add_child(kam)
	kam.current = true
	var re := RegEx.new()
	re.compile("(?i)^kopf[._]?(haar|bart)")
	for datei in DirAccess.get_files_at(ein):
		if not datei.ends_with(".glb"):
			continue
		var doc := GLTFDocument.new()
		var st := GLTFState.new()
		if doc.append_from_file(ein.path_join(datei), st) != OK:
			print("FEHLER ", datei)
			continue
		var fig: Node3D = doc.generate_scene(st)
		vp.add_child(fig)
		if datei.begins_with("held4"):
			for k in fig.find_children("*", "Node3D", true, false):
				if re.search(k.name) != null:
					k.visible = false
		var ap: AnimationPlayer = fig.find_child("AnimationPlayer", true, false)
		if ap and ap.has_animation("ruhe"):
			ap.play("ruhe")
			ap.seek(0.01, true)
		await process_frame
		var b := _box(fig)
		# Skinned-Netze liefern in Godot keine brauchbare Höhe: Höhe aus <art>.json (hoehe), Füße bei y = 0; Breite/Tiefe aus dem Netz
		var art := datei.trim_suffix(".glb")
		var hoehe := 1.7
		for ordner in [json_ordner]:
			for name in [art.replace("_", "."), art]:
				var jp := String(ordner).path_join(name + ".json")
				if FileAccess.file_exists(jp):
					var jd = JSON.parse_string(FileAccess.get_file_as_string(jp))
					if jd is Dictionary and jd.has("hoehe"):
						hoehe = float(jd["hoehe"])
						break
		b.position.y = 0.0
		b.size.y = hoehe
		var h := b.size.y
		var kopf := b.end.y - h * 0.11
		var mitte := b.position.x + b.size.x * 0.5
		kam.position = Vector3(mitte + h * 0.05, kopf + h * 0.02, b.end.z + h * 0.72)
		kam.look_at(Vector3(mitte, kopf - h * 0.01, b.position.z + b.size.z * 0.5), Vector3.UP)
		await process_frame
		await process_frame
		await process_frame
		var bild := vp.get_texture().get_image()
		bild.save_png(aus.path_join(datei.trim_suffix(".glb") + ".png"))
		vp.remove_child(fig)
		fig.queue_free()
	print("fertig")
	quit()
