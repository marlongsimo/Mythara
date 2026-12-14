extends SceneTree
## Test: 14 Nachrichten im Chat, der Chat muss bei der letzten stehen. godot -s res://hud/test/chat_viele.gd -- <aus.png>
func _initialize() -> void:
	call_deferred("_los")
func _los() -> void:
	await process_frame
	var a := OS.get_cmdline_user_args()
	root.size = Vector2i(2532, 1170)
	root.content_scale_size = Vector2i(2532, 1170)
	root.content_scale_mode = Window.CONTENT_SCALE_MODE_CANVAS_ITEMS
	Skala.test_sicher = Rect2(99, 0, 99, 19)
	load("res://hud/test/testdaten.gd").fuellen(root, "hud")
	var sz = root.get_node("/root/Spielzustand")
	for i in 14:
		sz.chat.append({"kanal": "oeffentlich", "von": "Mira", "text": "Nachricht Nummer %d" % (i + 1), "zeit": 1700000000000 + i * 60000})
	var hud = load("res://hud/hud.tscn").instantiate()
	root.add_child(hud)
	await process_frame
	hud._chatbox.offen = true
	hud._chatbox._bauen()
	for i in 20:
		await process_frame
	root.get_texture().get_image().save_png(a[0])
	print("gespeichert ", a[0])
	quit()
