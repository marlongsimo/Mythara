extends Control
## Testszene: Freunde, Gruppe und Teleport. Umgebungsvariable FENSTER = freunde | gruppe | teleport, ART = leer (leere Listen).
func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	var bg := ColorRect.new()
	bg.color = Color("3f6a1c")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	var hud: Control = load("res://hud/hud.tscn").instantiate()
	add_child(hud)
	for i in 4:
		await get_tree().process_frame
	var art := OS.get_environment("ART")
	match OS.get_environment("FENSTER"):
		"gruppe":
			hud.fenster_oeffnen("gruppe", "gruppe", load("res://hud/fenster_gruppe.gd").testdaten(art))
		"teleport":
			hud.fenster_oeffnen("teleport", "teleport")
		_:
			var s = Spielzustand
			var f: Array = [] if art == "leer" else [{"n": "Brann", "online": true, "ort": "waldweg", "kampf": false}, {"n": "Tilda", "online": true, "ort": "waldmark", "kampf": true}, {"n": "Jori", "online": false, "zuletzt": "2026-12-12T08:00:00Z"}, {"n": "Aska", "online": false, "zuletzt": null}]
			s.freunde = f
			s.freunde_geladen = true
			s.freunde_anfragen = [] if art == "leer" else ["Mira"]
			s.freunde_gesendet = [] if art == "leer" else ["Hanno"]
			hud.fenster_oeffnen("spieler", "spieler")
