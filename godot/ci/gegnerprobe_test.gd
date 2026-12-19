extends SceneTree

func _initialize() -> void:
	if not ProjectSettings.load_resource_pack(OS.get_cmdline_user_args()[0], true):
		quit(1)
		return
	var daten = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/gegner.json"))
	var fx = JSON.parse_string(FileAccess.get_file_as_string("res://netz/effekte.json"))
	assert(fx.ereignis.aufstehen.teile[0].name == ["Rise"])
	for art in ["bandit_dolch", "frostwolf", "moorleiche"]:
		var typ = daten.typen[art]
		var figur = load(typ.pfad).instantiate()
		var ap = figur.find_children("*", "AnimationPlayer", true, false)[0]
		for clip in ["ruhe", "gehen", "angriff", "treffer", "tod"]:
			assert(ap.has_animation(clip))
		assert(abs(ap.get_animation("angriff").length - typ.angriff_dauer) < 0.01)
		assert(typ.kontakt > 0 and typ.kontakt < typ.angriff_dauer)
		if art == "moorleiche":
			assert(abs(ap.get_animation("Rise").length - 2.67) < 0.01)
		var texturiert := false
		for teil in figur.find_children("*", "MeshInstance3D", true, false):
			for i in teil.mesh.get_surface_count():
				var material = teil.get_active_material(i)
				if material is BaseMaterial3D and material.albedo_texture != null:
					texturiert = true
		assert(texturiert)
		print(art, " ", ap.get_animation_list())
		figur.free()
	print("GEGNERPROBE OK")
	quit()
