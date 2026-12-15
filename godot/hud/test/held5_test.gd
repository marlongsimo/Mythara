extends Control
## Testszene: Heldeneditor mit Held v5 (3D-Vorschau). Umgebungsvariablen: H5 = "g,frisur,bart,haar,haut[,oberteil]", RICHTUNG = 0–7.
func _ready() -> void:
	Engine.set_meta("vorspann_hinten", true)   # wie im Spiel: kein altes 2D-Hintergrundbild
	Spielzustand.helden = []
	var s: Node = load("res://hud/figurenwahl.tscn").instantiate()
	var h5 := OS.get_environment("H5")
	if h5 != "":
		var t := h5.split(",")
		s._a = {"g": t[0], "frisur": t[1], "bart": t[2], "haar": t[3], "haut": t[4], "oberteil": (t[5] if t.size() > 5 else "leinen")}
	if OS.get_environment("RICHTUNG") != "":
		s._richtung = int(OS.get_environment("RICHTUNG"))
	add_child(s)
