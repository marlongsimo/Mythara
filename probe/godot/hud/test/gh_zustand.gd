extends SceneTree
## Bildschirmfoto eines HUD-Fensters in einem besonderen Zustand (Rolle Godot-HUD: Skills/Ausrüstung/Kampfstil/Einstellungen).
## godot --path probe/godot -s res://hud/test/gh_zustand.gd -- <ausgabe.png> <breite> <hoehe> <de|en> <fenster> <zustand>
## Zustände: skills:wahl (Skill angetippt, XP-Leiste unten) · ausruestung:wahl (belegtes Feld gewählt) · stil:fern · stil:aus · einstellungen:loeschen

func _initialize() -> void:
	call_deferred("_los")

func _los() -> void:
	await process_frame
	var a := OS.get_cmdline_user_args()
	root.size = Vector2i(int(a[1]), int(a[2]))
	root.content_scale_size = root.size
	root.content_scale_mode = Window.CONTENT_SCALE_MODE_CANVAS_ITEMS
	root.get_node("/root/Einstellungen").sprache = a[3]
	var t = load("res://hud/test/testdaten.gd")
	t.fuellen(root, "hud")
	var fenster: String = a[4]
	var zustand: String = a[5]
	var sz = root.get_node("/root/Spielzustand")
	if fenster == "skills":
		sz.held["skills"] = {"geschick": 9000, "staerke": 700, "lp": 3000, "magie": 148, "fernkampf": 20000, "defense": 0}
		sz.held["berufe"] = {"fischen": 400, "kochen": 100000}
	if fenster == "ausruestung":
		sz.inventar_setzen({"plaetze": [], "ausgeruestet": {"waffe": "ritterschwert", "kopf": "lederhelm", "brust": "lederwams"}})
	if fenster == "stil" and zustand == "fern":
		sz.inventar_setzen({"plaetze": [], "ausgeruestet": {"waffe": "jagdbogen"}})
	if fenster == "stil" and zustand == "aus":
		var f := FileAccess.open("user://hud_kampf.cfg", FileAccess.WRITE)
		f.store_string("[kampf]\nauto=false\n")
		f.close()
	var s = load("res://hud/hud.tscn").instantiate()
	root.add_child(s)
	await process_frame
	await process_frame
	s._menue(fenster)
	await process_frame
	await process_frame
	await process_frame
	var w = s._fenster.inhalt.get_child(0)
	if fenster == "skills" and zustand == "wahl":
		w._wahl = "geschick"
		w._fuss_bauen(w._gesamt)
	if fenster == "ausruestung" and zustand == "wahl":
		w._wahl = "waffe"
		w._zeichnen()
	if fenster == "einstellungen" and zustand == "loeschen":
		w._loeschen = true
		w._bauen()
	await create_timer(0.6).timeout
	await process_frame
	root.get_texture().get_image().save_png(a[0])
	if fenster == "stil" and zustand == "aus":
		DirAccess.remove_absolute(ProjectSettings.globalize_path("user://hud_kampf.cfg"))
	print("gespeichert ", a[0])
	quit()
