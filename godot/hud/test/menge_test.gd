extends Control
## Testszene: Mengenfenster mit drei Ergebnissen (eines gesperrt). Umgebungsvariable BILD=1 zeigt Gegenstandsbilder.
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
	var bild := OS.get_environment("BILD") == "1"
	hud.fenster_oeffnen("menge", "menge", {"ergebnisse": [
		{"id": "bogen" if bild else "x", "name": "Kurzbogen (u)", "zeile": "45 XP · 6 Ticks", "hoechstens": 12},
		{"id": "langbogen" if bild else "y", "name": "Langbogen (u)", "zeile": "60 XP · 8 Ticks", "hoechstens": 7},
		{"id": "armbrustschaft" if bild else "z", "name": "Armbrustschaft", "zu": "Handwerk 4", "hoechstens": 1}], "los": func(id, n): print("los ", id, " ", n)})
