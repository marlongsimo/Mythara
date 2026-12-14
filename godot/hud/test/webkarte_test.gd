extends SceneTree
## Test WebKarte: Welt offline laden, Karte in ein Rechteck rechts oben legen, Bildschirmfoto. godot -s res://hud/test/webkarte_test.gd -- <aus.png> [yaw_grad]
func _initialize() -> void:
	call_deferred("_los")
func _los() -> void:
	await process_frame
	var a := OS.get_cmdline_user_args()
	root.size = Vector2i(1560, 720)
	var welt = load("res://main.tscn").instantiate()
	root.add_child(welt)
	if a.size() > 1:
		welt.yaw = deg_to_rad(float(a[1]))
	for i in 240:
		await process_frame
	var wk = load("res://hud/webkarte.gd").new()
	root.add_child(wk)
	wk.karte_nachricht({"t": "karte", "r": [1240, 40, 260, 260], "felder": 70}, 1560.0)
	for i in 60:
		await process_frame
	root.get_texture().get_image().save_png(a[0])
	print("gespeichert ", a[0])
	quit()
