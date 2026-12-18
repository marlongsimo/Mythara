extends SceneTree
## Prüfung F9: Werkzeugkennung des Servers -> Datei unter modelle/utensilien (Namen wie im Web: holz3d.ts BEIL_MODELL, berg3d.ts HACKEN_MODELL).
## Aufruf: godot --headless --path . -s pruefe_werkzeug.gd [Ordner mit den utensilien-glb]   (Exit-Code 1 bei Fehlern)
func _initialize() -> void:
	var Fig = load("res://figuren/figuren.gd")   # erst zur Laufzeit laden: figuren.gd nennt Autoloads (Spielzustand), die beim Übersetzen im -s-Lauf noch fehlen
	var soll := {
		["holz", "holzbeil_training"]: "holzbeil.training.glb", ["holz", "holzbeil_einfach"]: "holzbeil.gewoehnlich.glb", ["holz", "holzbeil_selten"]: "holzbeil.glb",
		["holz", "holzbeil_episch"]: "holzbeil.episch.glb", ["holz", "holzbeil_legendaer"]: "holzbeil.legendaer.glb", ["holz", "holzbeil_mythisch"]: "holzbeil.mythisch.glb",
		["holz", ""]: "holzbeil.training.glb", ["berg", ""]: "spitzhacke.training.glb", ["berg", "spitzhacke_selten"]: "spitzhacke.glb", ["berg", "spitzhacke_mythisch"]: "spitzhacke.mythisch.glb",
		["fisch", "angelrute"]: "angelrute.glb", ["kraut", ""]: "", ["pflanze", ""]: "", ["wurm", ""]: "", ["licht", ""]: ""}
	var fehler := 0
	var ordner := OS.get_cmdline_user_args()[0] if OS.get_cmdline_user_args().size() > 0 else "res://modelle/utensilien"
	for k in soll:
		var d: String = Fig.werkzeug_datei(k[0], k[1])
		var ok := d == String(soll[k])
		if ok and d != "" and DirAccess.dir_exists_absolute(ordner) and not FileAccess.file_exists(ordner + "/" + d):
			ok = false
			print("FEHLT Datei ", d)
		if not ok:
			fehler += 1
			print("WERKZEUG FEHLER ", k, " ist '", d, "' soll '", soll[k], "'")
	# Waffenteil des Werkzeugs (wie im Web werkzeugTeil): modelle/figuren/held4<g>_teile/waffe.<name>.glb muss im Paket liegen
	for g in ["mann", "frau"]:
		var td := "res://modelle/figuren/held5%s_teile" % g
		if not DirAccess.dir_exists_absolute(td) and not DirAccess.dir_exists_absolute(ProjectSettings.globalize_path(td)):
			continue   # Paket nicht gebaut (reiner Namenstest)
		for k in soll:
			var d2: String = Fig.werkzeug_datei(k[0], k[1])
			if d2 == "":
				continue
			var tf := td + "/waffe." + d2.trim_suffix(".glb") + ".glb"
			if not ResourceLoader.exists(tf) and not FileAccess.file_exists(ProjectSettings.globalize_path(tf)):
				fehler += 1
				print("TEIL FEHLT ", tf)
	print("WERKZEUG geprüft: ", soll.size(), " Fälle, Fehler: ", fehler)
	quit(1 if fehler > 0 else 0)
