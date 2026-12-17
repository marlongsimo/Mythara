extends Node
## Test (godot --headless --path godot res://ci/startbild_test.tscn): nahtloser Start (Build 2.1) – kein Grau, Logo wie Bootsplash und iOS-Startbildschirm
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	_pruef(ProjectSettings.get_setting("rendering/environment/defaults/default_clear_color") == Color(0, 0, 0, 1), "Grundfarbe schwarz (kein grauer Blitz)")
	_pruef(ProjectSettings.get_setting("application/boot_splash/bg_color") == Color(0, 0, 0, 1), "Bootsplash auf Schwarz")
	_pruef(int(ProjectSettings.get_setting("application/boot_splash/stretch_mode", 1)) == 0, "Bootsplash: Logo 1:1 (wie iOS „Same as Logo“)")
	var ep := ConfigFile.new()
	ep.load("res://export_presets.cfg")
	var ios := ""
	for s in ep.get_sections():
		if String(ep.get_value(s, "platform", "")) == "iOS":
			ios = s + ".options"
	_pruef(ios != "" and String(ep.get_value(ios, "storyboard/custom_image@3x", "")) == String(ProjectSettings.get_setting("application/boot_splash/image")), "iOS-Startbildschirm: dasselbe Logo")
	_pruef(ios != "" and ep.get_value(ios, "storyboard/custom_bg_color", Color.WHITE) == Color(0, 0, 0, 1), "iOS-Startbildschirm: Schwarz")
	var S = load("res://start.gd")
	# iPhone quer 2532 × 1170 Pixel, Fenster 1280 × 591 Einheiten → Maßstab 1,978: Logo 2172 × 724 px = 1098 × 366 Einheiten, mittig
	var r: Rect2 = S.startbild_rechteck(Vector2(2172, 724), Vector2(1280, 591.5), 2532.0 / 1280.0)
	_pruef(absf(r.size.x * 2532.0 / 1280.0 - 2172.0) < 1.0, "Logo in Pixeln 1:1 wie der Bootsplash (%.0f px)" % (r.size.x * 2532.0 / 1280.0))
	_pruef(absf(r.get_center().x - 640.0) < 0.5 and absf(r.get_center().y - 295.75) < 0.5, "Logo mittig")
	var k: Rect2 = S.startbild_rechteck(Vector2(2172, 724), Vector2(1000, 500), 1.0)
	_pruef(k.size.x <= 1000.01 and absf(k.size.x / k.size.y - 2172.0 / 724.0) < 0.01, "zu groß: eingepasst, Seitenverhältnis bleibt")
	print("STARTBILD: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
