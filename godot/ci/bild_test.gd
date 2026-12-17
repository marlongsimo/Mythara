extends Node
## Test (godot --headless --path godot res://ci/bild_test.tscn): Farbwirkung nachladbar (bild.*), Standard unverändert
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _env() -> Environment:
	var e := Environment.new()
	e.adjustment_enabled = true
	e.adjustment_saturation = 0.92
	e.adjustment_contrast = 1.07
	return e

func _ready() -> void:
	var B = load("res://skripte/bild.gd")
	var e := _env()
	B.anwenden(e)
	_pruef(is_equal_approx(e.adjustment_saturation, 0.92 * 1.2) and is_equal_approx(e.adjustment_contrast, 1.07 * 1.05) and e.adjustment_color_correction == null, "Standard (Datei, Wahl des Nutzers 17.12.): Sättigung 1,2, Kontrast 1,05")
	Werte.setzen({"bild": {"saettigung": 1.0, "kontrast": 1.0, "helligkeit": 1.0, "waerme": 0.0}})
	var e0 := _env()
	B.anwenden(e0)
	_pruef(is_equal_approx(e0.adjustment_saturation, 0.92) and is_equal_approx(e0.adjustment_contrast, 1.07), "alle 1.0: nichts geändert")
	Werte.setzen({"bild": {"saettigung": 1.2, "kontrast": 1.1, "helligkeit": 1.05, "waerme": 0.5}})
	var e2 := _env()
	B.anwenden(e2)
	_pruef(is_equal_approx(e2.adjustment_saturation, 0.92 * 1.2), "Sättigung 1,2: %.3f" % e2.adjustment_saturation)
	_pruef(is_equal_approx(e2.adjustment_contrast, 1.07 * 1.1) and is_equal_approx(e2.adjustment_brightness, 1.05), "Kontrast und Helligkeit")
	B.anwenden(e2)
	_pruef(is_equal_approx(e2.adjustment_saturation, 0.92 * 1.2), "zweimal anwenden: nicht aufmultipliziert")
	_pruef(e2.adjustment_color_correction is GradientTexture1D, "Wärme: Farbkurve gesetzt")
	var g: Gradient = (e2.adjustment_color_correction as GradientTexture1D).gradient
	_pruef(g.get_color(1).r > g.get_color(1).b, "Wärme > 0: mehr Rot als Blau")
	Werte.setzen(null)
	print("BILD: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
