extends Node
## Startszene der WebView-Fassung (Ansicht „web“): die Welt im Darsteller-Betrieb, darüber die Original-App (Anmeldung, HUD) in der WebView.
## Fehlt die WebAnsicht (Desktop/Cloud), läuft die Welt offline mit dem Selbsttest.
func _ready() -> void:
	Engine.set_meta("darsteller", true)
	add_child(load("res://main.tscn").instantiate())
