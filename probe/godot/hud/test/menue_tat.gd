extends SceneTree
## Nachbau-Bild Aktionsmenü / Tätigkeitsanzeige: Welt + HUD, danach Menü bzw. Pille. godot -s res://hud/test/menue_tat.gd -- <menue|tat> <aus.png>
func _initialize() -> void:
	call_deferred("_los")
func _los() -> void:
	await process_frame
	var a := OS.get_cmdline_user_args()
	root.size = Vector2i(2532, 1170)
	root.content_scale_size = Vector2i(2532, 1170)
	root.content_scale_mode = Window.CONTENT_SCALE_MODE_CANVAS_ITEMS
	var sv := OS.get_environment("SICHER")
	if sv != "":
		var t := sv.split(",")
		Skala.test_sicher = Rect2(float(t[0]), float(t[1]), float(t[2]), float(t[3]))
	var welt = load("res://main.tscn").instantiate()
	root.add_child(welt)
	for i in 200:
		await process_frame
	load("res://hud/test/testdaten.gd").fuellen(root, "hud")
	var hud = load("res://hud/hud.tscn").instantiate()
	root.add_child(hud)
	for i in 60:
		await process_frame
	var leer := Callable()
	if a[0] == "menue":
		hud.fenster_oeffnen("aktionsmenue", "aktionsmenue", {"x": 533.0, "y": 200.0, "gruppen": [
			{"kopf": "Gerold", "farbe": Color("ffd86a"), "aktionen": [{"text": "Sprechen", "sym": "💬", "tat": leer}, {"text": "Laden ansehen", "sym": "🛒", "tat": leer}]},
			{"kopf": "", "aktionen": [{"text": "Hierhin gehen", "sym": "👣", "tat": leer}]}]})
	elif a[0].begins_with("dlg_"):
		hud.fenster_oeffnen("dialog", "dialog", load("res://hud/fenster_dialog.gd").testdaten(a[0].substr(4)))
	elif a[0] == "buch":
		var k := "holzfaellerei"
		hud.fenster_oeffnen("skillbuch", "skillbuch", {"name": "Holzfällerei", "zeichen": load("res://hud/gh_bau.gd").zeichen(k), "level": 8, "im": 120, "bis": 400, "anteil": 30.0,
			"reiter": load("res://hud/skillbuch_daten.gd").reiter(k), "text": load("res://hud/skillbuch_daten.gd").info(k)})
	else:
		hud.tat_zeigen("Mit Gerold sprechen")
	for i in (40 if a[0] == "menue" else 14):
		await process_frame
	root.get_texture().get_image().save_png(a[1])
	print("gespeichert ", a[1])
	quit()
