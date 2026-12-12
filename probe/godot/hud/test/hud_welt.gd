extends SceneTree
## Nachbau-Bild: Welt (main.tscn offline) mit dem Godot-HUD darüber, Bildschirmfoto in iPhone-quer-Größe.
## godot --path probe/godot -s res://hud/test/hud_welt.gd -- <aus.png> [yaw_grad] [breite hoehe]   (SICHER="l,o,r,u" setzt den Sicherheitsrand in Entwurfseinheiten)
func _initialize() -> void:
	call_deferred("_los")
func _los() -> void:
	await process_frame
	var a := OS.get_cmdline_user_args()
	var b := int(a[2]) if a.size() > 2 else 2532
	var h := int(a[3]) if a.size() > 3 else 1170
	root.size = Vector2i(b, h)
	root.content_scale_size = Vector2i(b, h)
	root.content_scale_mode = Window.CONTENT_SCALE_MODE_CANVAS_ITEMS
	var sv := OS.get_environment("SICHER")
	if sv != "":
		var t := sv.split(",")
		Skala.test_sicher = Rect2(float(t[0]), float(t[1]), float(t[2]), float(t[3]))
	var welt = load("res://main.tscn").instantiate()
	root.add_child(welt)
	if a.size() > 1:
		welt.yaw = deg_to_rad(float(a[1]))
	for i in 200:
		await process_frame
	var tdat = load("res://hud/test/testdaten.gd")
	tdat.fuellen(root, "hud")
	var hud = load("res://hud/hud.tscn").instantiate()
	root.add_child(hud)
	for i in 90:
		await process_frame
	var mk = root.find_child("*", true, false)
	for n in root.find_children("*", "Control", true, false):
		if n.get_script() != null and str(n.get_script().resource_path).ends_with("minikarte.gd"):
			print("DBG wk=", n._wk, " an=", n._wk._an if n._wk else "-", " bild=", n._wk._hat_bild if n._wk else "-", " cam=", get_root().get_camera_3d() if false else root.get_camera_3d())
	root.get_texture().get_image().save_png(a[0])
	print("gespeichert ", a[0])
	quit()
