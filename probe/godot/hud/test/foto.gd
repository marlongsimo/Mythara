extends SceneTree
## Bildschirmfoto einer HUD-Szene (Testwerkzeug, Besitzer HUD).
## godot --path probe/godot -s res://hud/test/foto.gd -- <szene> <ausgabe.png> <breite> <hoehe> [de|en] [vorbereitung]
## Beispiel-Vorbereitung: "hud" füllt Spielzustand mit Testdaten.

func _initialize() -> void:
	call_deferred("_los")

func _los() -> void:
	await process_frame
	var a := OS.get_cmdline_user_args()
	var szene: String = a[0]
	var aus: String = a[1]
	var b := int(a[2])
	var h := int(a[3])
	var sprache: String = a[4] if a.size() > 4 else "de"
	var vorb: String = a[5] if a.size() > 5 else ""
	root.size = Vector2i(b, h)
	root.content_scale_size = Vector2i(b, h)
	root.content_scale_mode = Window.CONTENT_SCALE_MODE_CANVAS_ITEMS
	var ez := root.get_node("/root/Einstellungen")
	ez.sprache = sprache
	if vorb != "":
		var t = load("res://hud/test/testdaten.gd")
		t.fuellen(root, vorb.split(":")[0])
		if vorb.split(":")[0] == "leer":
			t.leeren(root)
	var sv := OS.get_environment("SICHER")
	if sv != "":
		var t := sv.split(",")
		Skala.test_sicher = Rect2(float(t[0]), float(t[1]), float(t[2]), float(t[3]))
	var s = load(szene).instantiate()
	root.add_child(s)
	if ":" in vorb:
		await process_frame
		await process_frame
		s._menue(vorb.split(":")[1])
		if vorb.ends_with("loeschen"):
			s._fenster_inhalt.get_child(0)._loeschen_schritt = true
			s._fenster_inhalt.get_child(0)._bauen()
	await create_timer(float(OS.get_environment("WARTE") if OS.get_environment("WARTE") != "" else "0.8")).timeout
	await process_frame
	await process_frame
	var bild := root.get_texture().get_image()
	bild.save_png(aus)
	print("gespeichert ", aus, " ", bild.get_size())
	quit()
