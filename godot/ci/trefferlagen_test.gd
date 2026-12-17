extends Node
## Test (godot --headless --path godot res://ci/trefferlagen_test.tscn): Trefferzahlen räumlich getrennt (Nutzer 17.12.) – Zahlen verschiedener Figuren,
## die im Bild übereinander lägen, werden seitlich auseinandergeschoben; Zahlen derselben Figur bleiben (die stapeln über den Slot).
func _ready() -> void:
	var U = load("res://hud/ueberkopf.gd")
	var fehler := 0
	var lagen := [{"z": {}, "k": 1.0, "p": Vector2(500, 300), "wer": "held"}, {"z": {}, "k": 1.0, "p": Vector2(505, 302), "wer": "7"}]
	U.trefferlagen(lagen)
	var d: float = (lagen[1]["p"] as Vector2).distance_to(lagen[0]["p"])
	if d < Werte.zahl("ueberkopf.abstand", 34.0) - 0.5:
		print("  FEHLER  Held/Gegner noch zu nah: %.1f" % d); fehler += 1
	else:
		print("  ok  Held und Gegner auseinander: %.1f px" % d)
	if not ((lagen[0]["p"] as Vector2).x < (lagen[1]["p"] as Vector2).x):
		print("  FEHLER  Reihenfolge links/rechts vertauscht"); fehler += 1
	else:
		print("  ok  Reihenfolge links/rechts bleibt")
	var gleich := [{"z": {}, "k": 1.0, "p": Vector2(500, 300), "wer": "7"}, {"z": {}, "k": 1.0, "p": Vector2(500, 274), "wer": "7"}]
	U.trefferlagen(gleich)
	if (gleich[0]["p"] as Vector2) != Vector2(500, 300) or (gleich[1]["p"] as Vector2) != Vector2(500, 274):
		print("  FEHLER  Zahlen derselben Figur verschoben"); fehler += 1
	else:
		print("  ok  Zahlen derselben Figur bleiben gestapelt")
	print("TREFFERLAGEN: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
