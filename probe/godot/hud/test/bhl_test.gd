extends Control
## Testszene der Händler-Fenster: echtes HUD auf grünem Grund, dann hud.fenster_oeffnen(…) mit Testdaten. `szene`: bank | laden | handel | handel2 | herstellen
@export var szene := "bank"
func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	var bg := ColorRect.new()
	bg.color = Color("2c5a22")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	var hud: Control = load("res://hud/hud.tscn").instantiate()
	add_child(hud)
	for i in 4:
		await get_tree().process_frame
	var T = load("res://hud/test/bhl_testdaten.gd")
	var pl: Array = []
	var rk: Array = T.rucksack()
	for i in rk.size():
		if rk[i] != null:
			pl.append({"platz": i, "id": rk[i][0], "anzahl": rk[i][1]})
	Spielzustand.inventar["plaetze"] = pl   # Rucksack-Fenster neben Bank/Laden zeigt dieselben Testdaten
	match szene:
		"bank": hud.fenster_oeffnen("bank", "bank", T.bank())
		"laden": hud.fenster_oeffnen("laden", "laden", T.laden())
		"handel": hud.fenster_oeffnen("handel", "handel", T.handel(false))
		"handel2": hud.fenster_oeffnen("handel", "handel", T.handel(true))
		"herstellen": hud.fenster_oeffnen("herstellen", "herstellen", T.herstellen())
