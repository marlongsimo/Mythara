extends SceneTree
## Selbsttest der Minikarte: HUD wie in main.gd in einer CanvasLayer (Ebene 2), für mehrere Bildschirmgrößen und Sicherheitsränder.
## Gibt je Fall die Zeile „MINIKARTE erzeugt=… Grund=…“ des HUD aus. Aufruf: godot --path probe/godot -s res://hud/test/karte_pruefung.gd [-- ordner]
func _initialize() -> void:
	call_deferred("_los")

func _los() -> void:
	await process_frame
	var ordner := ""
	var a := OS.get_cmdline_user_args()
	if a.size() > 0:
		ordner = a[0]
	var faelle := [
		["iPhone 2532x1170", Vector2i(2532, 1170), Rect2(177, 0, 177, 63)],
		["iPhone klein 1560x720", Vector2i(1560, 720), Rect2(108, 0, 108, 39)],
		["iPhone Max 2796x1290", Vector2i(2796, 1290), Rect2(177, 0, 177, 63)],
		["iPad 2388x1668", Vector2i(2388, 1668), Rect2(0, 48, 0, 40)],
		["ohne Rand 1560x720", Vector2i(1560, 720), Rect2()],
		["Retina: Fenster 2532x1170, Inhalt 1560x720", Vector2i(2532, 1170), Rect2(177, 0, 177, 63), Vector2i(1560, 720)]]
	for f in faelle:
		root.size = f[1]
		root.content_scale_size = f[3] if f.size() > 3 else f[1]
		root.content_scale_mode = Window.CONTENT_SCALE_MODE_CANVAS_ITEMS
		Skala.test_sicher = f[2]
		var cl := CanvasLayer.new()
		cl.layer = 2
		root.add_child(cl)
		var hud: Control = load("res://hud/hud.tscn").instantiate()
		cl.add_child(hud)
		print("FALL ", f[0])
		await create_timer(2.2).timeout
		if ordner != "":
			root.get_texture().get_image().save_png("%s/karte_%s%s.png" % [ordner, str(f[1].x), "_retina" if f.size() > 3 else ""])
		cl.queue_free()
		await process_frame
	quit()
