extends SceneTree
## Test mit ECHTEM Server (nur lokal): meldet das Testkonto aus RIFTMERE_FILM_USER / RIFTMERE_FILM_PASS an und fotografiert Willkommen und Spiel.
## Aufruf: godot --path probe/godot -s res://hud/test/echt.gd -- <ausgabe-ordner> [warte_sekunden]. Werte der Umgebungsvariablen werden nie ausgegeben.
func _initialize() -> void:
	call_deferred("_los")

func _foto(ordner: String, name: String) -> void:
	var b := root.get_texture().get_image()
	b.save_png("%s/%s.png" % [ordner, name])
	print("foto ", name, " ", b.get_size())

func _los() -> void:
	await process_frame
	var a := OS.get_cmdline_user_args()
	var ordner: String = a[0]
	var warte := float(a[1]) if a.size() > 1 else 25.0
	root.size = Vector2i(1560, 720)
	root.content_scale_size = Vector2i(1560, 720)
	root.content_scale_mode = Window.CONTENT_SCALE_MODE_CANVAS_ITEMS
	var start = load("res://start.tscn").instantiate()
	root.add_child(start)
	await create_timer(1.5).timeout
	_foto(ordner, "e1_anmeldung")
	var ok = await root.get_node("Konto").anmelden(OS.get_environment("RIFTMERE_FILM_USER"), OS.get_environment("RIFTMERE_FILM_PASS"))
	print("anmelden: ", ok, " verbindung=", root.get_node("Spielzustand").verbindung, " helden=", root.get_node("Spielzustand").helden.size())
	await create_timer(2.0).timeout
	_foto(ordner, "e2_nach_anmeldung")
	var sz = root.get_node("Spielzustand")
	if sz.helden.size() > 0:
		root.get_node("Netz").held_waehlen(sz.helden[0].get("id"))
		root.get_node("Netz").beitreten()
	var t := 0.0
	while t < warte and sz.verbindung != "im_spiel":
		await create_timer(1.0).timeout
		t += 1.0
	print("verbindung=", sz.verbindung, " nach ", t, " s")
	if is_instance_valid(start):
		start.queue_free()   # im Test gibt es keinen change_scene: Start-Szene (Willkommen) selbst entfernen
	await create_timer(warte * 0.4).timeout
	_foto(ordner, "e3_spiel")
	var hud = null
	for n in root.find_children("*", "Control", true, false):
		if n.has_method("fenster_oeffnen"):
			hud = n
			break
	if hud != null:
		for w in [["inventar", "rucksack"], ["skills", "skills"], ["quests", "quests"], ["ausruestung", "ausruestung"], ["einstellungen", "einstellungen"], ["spieler", "spieler"]]:
			hud.fenster_oeffnen(w[0], w[1])
			await create_timer(1.2).timeout
			_foto(ordner, "e4_" + w[1])
	print("held: ", str(sz.held).substr(0, 160).replace(OS.get_environment("RIFTMERE_FILM_USER"), "<name>"))
	quit()
