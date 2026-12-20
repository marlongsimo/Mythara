extends SceneTree

func _initialize() -> void:
	assert(OS.get_cmdline_user_args().size() == 4)
	for paket in OS.get_cmdline_user_args():
		assert(ProjectSettings.load_resource_pack(paket, true))
	var daten = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/gegner.json"))
	var fx = JSON.parse_string(FileAccess.get_file_as_string("res://netz/effekte.json"))
	assert(fx.ereignis.aufstehen.teile[0].name == ["Rise"])
	for objekt in ["wurfstein", "glutkugel"]:
		var pfad = fx.ereignis[objekt + "_einschlag"].teile[0].szene
		var szene = load(pfad).instantiate()
		assert(szene.find_children("*", "MeshInstance3D", true, false).size() > 0)
		szene.free()
	for effekt in ["morvath_probe", "schutzmagie", "schutzfernkampf", "schutznahkampf"]:
		var szene = load(fx.ereignis[effekt].teile[-1].szene).instantiate()
		var meshes = szene.find_children("*", "MeshInstance3D", true, false)
		if effekt == "morvath_probe":
			var spieler = szene.find_children("*", "AnimationPlayer", true, false)
			assert(spieler.size() == 2)
			for ap in spieler:
				assert(ap.has_animation("ruhe") and ap.has_animation("angriff"))
		else:
			assert(meshes.size() == 3)
			for mesh in meshes:
				assert(String(mesh.name).to_lower().begins_with(effekt.trim_prefix("schutz")))
		szene.free()
	var info = JSON.parse_string(FileAccess.get_file_as_string("res://netz/gegner_info.json"))
	var stufen = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/gegnerstufen.json"))
	for art in ["federmutter", "federmutter_bogen", "federmutter_speer"]:
		assert(daten.typen[art + "_wechsel"] == daten.typen[art])
		assert(info[art].name == info.federmutter.name and stufen[art] == stufen.federmutter)
		var figur = load(daten.typen[art].pfad).instantiate()
		var ap = figur.find_children("*", "AnimationPlayer", true, false)[0]
		for clip in ["ruhe", "gehen", "laufen", "treffer", "tod", "zauber", "ruf", "wechsel_bogen", "wechsel_speer", "wechsel_stab"]:
			assert(ap.has_animation(clip))
		assert(abs(ap.get_animation(daten.typen[art].angriff).length - daten.typen[art].angriff_dauer) < 0.01)
		figur.free()
	var kreaturen := 0
	var modelle := {}
	var einschlaege := 0
	for key in fx.ereignis:
		if not key.begins_with("neu_"): continue
		var szene = load(fx.ereignis[key].teile[0].szene).instantiate()
		assert(szene.find_children("*", "MeshInstance3D", true, false).size() > 0)
		einschlaege += 1
		szene.free()
	assert(einschlaege == 10)
	for ziel in ["kornsack", "zielscheibe", "puppe_nah", "puppe_magie", "puppe_fern"]:
		assert(not daten.typen[ziel].pfad.contains("126_"))
	assert(daten.typen.junges_sichelmaul.h < daten.typen.sichelmaul.h)
	var anzahl := 0
	var neu := 0
	for art in daten.typen:
		if art.ends_with("_wechsel"): continue
		var typ = daten.typen[art]
		var boss = typ.get("pfad", "").begins_with("res://modelle/figuren/boss126_")
		var ersatz = typ.pfad.begins_with("res://modelle/figuren/neu126_") or art == "knochenschleuderer"
		if ersatz:
			kreaturen += 1
			modelle[typ.pfad] = true
			assert(stufen.has(art) and info[art].name != "")
		elif boss:
			neu += 1
		elif not typ.get("pfad", "").begins_with("res://modelle/figuren/probe126_"):
			continue
		anzahl += 1
		assert(ersatz or typ.pfad == "res://modelle/figuren/" + ("boss126_" if boss else "probe126_") + art + ".glb")
		assert(typ.basis > 0 and typ.angriff != "")
		var figur = load(typ.pfad).instantiate()
		var ap = figur.find_children("*", "AnimationPlayer", true, false)[0]
		for clip in [typ.get("ruhe", "ruhe"), typ.get("lauf", "gehen"), typ.angriff, "treffer", "tod"]:
			assert(ap.has_animation(clip))
		assert(abs(ap.get_animation(typ.angriff).length - typ.angriff_dauer) < 0.01)
		assert(typ.kontakt > 0 and typ.kontakt < typ.angriff_dauer)
		if art == "kuh":
			assert(ap.has_animation("gehen") and ap.has_animation("ruhe"))
		if art == "federmutter":
			for name in ["wechsel_stab", "wechsel_bogen", "wechsel_speer"]:
				assert(ap.has_animation(fx.ereignis[name].teile[-1].name[0]))
		if art in ["moorleiche", "wiedergaenger"]:
			assert(ap.has_animation("Rise") and ap.get_animation("Rise").length > 0)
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
	assert(anzahl == 78 and neu == 16 and kreaturen == 13 and modelle.size() == 12)
	print("GEGNERPROBE OK")
	quit()
