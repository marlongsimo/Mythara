extends Node3D
## Test mit Bildausgabe (xvfb-run godot --path godot --rendering-driver opengl3 res://ci/amulett_test.tscn; headless fehlen die Netzdaten):
## #234 Amulett sichtbar am Helden – auf Hemd UND auf Rüstung, am Brustknochen, Kette oben abgeschnitten, zweites Mal aus dem Zwischenspeicher
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	var m = load("res://skripte/main.gd").new()
	var Au = load("res://figuren/aussehen.gd")
	var faelle := [
		[{"g": "mann", "haut": "mittel"}, {"hals": "amulett_der_wacht"}, "Mann, Hemd, Amulett der Wacht"],
		[{"g": "mann", "haut": "hell"}, {"hals": "hafenanhaenger", "brust": "magierrobe"}, "Mann, Magierrobe, Hafenanhänger"],
		[{"g": "frau", "haut": "braun"}, {"hals": "federamulett"}, "Frau, Hemd, Federamulett"],
		[{"g": "frau", "haut": "hell"}, {"hals": "trollzahn_amulett", "brust": "jaegerwams_episch"}, "Frau, Jägerwams, Trollzahn"],
	]
	var x := -1.8
	for f in faelle:
		var key: String = Au.art_fuer(m.FIG, f[0], "schwert", f[1])
		_pruef(String(m.FIG[key].get("amulett", "")).begins_with("res://modelle/schmuck/"), f[2] + ": Amulett im Figureneintrag")
		var fg: Dictionary = m._figur_bauen(key)
		var w: Node3D = fg["wurzel"]
		w.position = Vector3(x, 0, 0); add_child(w); x += 1.2
		var am: Node3D = w.find_child("Amulett", true, false)
		_pruef(am != null and am.get_parent() is BoneAttachment3D and String((am.get_parent() as BoneAttachment3D).bone_name) in ["UpperChest", "spine_03"], f[2] + ": am Brustknochen")
		_pruef(am != null and bool(am.get_meta("getroffen", false)), f[2] + ": liegt auf der Oberfläche (Höhenkarte getroffen)")
		var t0 := Time.get_ticks_usec()
		var fg2: Dictionary = m._figur_bauen(key)
		var w2: Node3D = fg2["wurzel"]
		var dt := (Time.get_ticks_usec() - t0) / 1000.0
		_pruef(w2.find_child("Amulett", true, false) != null, f[2] + ": zweite Figur auch mit Amulett (%.0f ms)" % dt)
		w2.queue_free()
	var ohne: String = Au.art_fuer(m.FIG, {"g": "mann"}, "schwert", {"brust": "magierrobe"})
	_pruef(String(m.FIG[ohne].get("amulett", "")) == "", "ohne Amulett: nichts angehängt")
	var c := Camera3D.new(); c.position = Vector3(0.0, 1.55, 1.9); add_child(c); c.look_at(Vector3(0.0, 1.45, 0))
	var l := DirectionalLight3D.new(); l.rotation_degrees = Vector3(-35, 20, 0); add_child(l)
	await get_tree().create_timer(0.5).timeout
	var aus := OS.get_environment("AMULETT_BILD")
	if aus != "":
		get_viewport().get_texture().get_image().save_png(aus)
	print("AMULETT: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
