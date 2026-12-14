extends Control
## Testszene: Handwerksfenster der Werkbank mit Testbestand. Umgebungsvariable WAHL = Rezept-Id (wählt ein Rezept), STATION = Werkstatt.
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
	Spielzustand.inventar["plaetze"] = [{"platz": 0, "id": "flachs", "anzahl": 6}, {"platz": 1, "id": "stamm_eiche", "anzahl": 14}, {"platz": 2, "id": "messer", "anzahl": 1}]
	var st := OS.get_environment("STATION") if OS.get_environment("STATION") != "" else "werkbank"
	hud.fenster_oeffnen("herstellen", "herstellen", {"station": st, "name": st.capitalize()})
	for i in 3:
		await get_tree().process_frame
	var w := OS.get_environment("WAHL")
	if w != "":
		var f: Control = hud._fenster_rf
		f._wahl = w
		f._neu()
