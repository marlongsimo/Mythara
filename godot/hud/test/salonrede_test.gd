extends Control
## Testszene: Gespräch mit Nia (Salonrede.sprechen). Umgebungsvariable ANTWORT = ja → gleich der Spiegel (was nach der Antwort „ja“ geschieht, ohne Gruß).
var _hud: Control

func _ready() -> void:
	Einstellungen.debug_hud = false
	set_anchors_preset(Control.PRESET_FULL_RECT)
	var bg := ColorRect.new()
	bg.color = Color("3f6a1c")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	_hud = load("res://hud/hud.tscn").instantiate()
	add_child(_hud)
	await get_tree().create_timer(0.5).timeout   # HUD fertig aufbauen lassen (sonst öffnet es das „offene“ Fenster ein zweites Mal)
	Spielzustand.verbindung = "im_spiel"
	Spielzustand.held = {"aussehen": {"g": "frau", "frisur": "bob", "bart": "ohne", "haar": "hellbraun", "haut": "hell"}}
	if OS.get_environment("ANTWORT") == "ja":
		Salonrede.spiegel(_hud)   # was nach „Zeig mir den Spiegel.“ passiert: Salon-Fenster ohne Gruß
	else:
		Salonrede.sprechen(_hud)
