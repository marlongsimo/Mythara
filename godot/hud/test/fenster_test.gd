extends Skala
## Testszene: Rucksack-Fenster wie im Live-Spiel (Referenz g_rucksack.png).
func _ready() -> void:
	entwurf_hoehe = 923.0
	super._ready()
	var bg := ColorRect.new()
	bg.color = Color("2c5a22")
	bg.size = size
	add_child(bg)
	var f := LederFenster.new("Rucksack", Vector2(340, 680))
	f.position = Vector2(1522 - 8, 238 - 8) + Vector2(size.x - 2000.0, 0)
	f.zaehler = "0 / 24"
	add_child(f)
	await get_tree().process_frame
	var raster := GridContainer.new()
	raster.columns = 4
	raster.add_theme_constant_override("h_separation", 6)
	raster.add_theme_constant_override("v_separation", 6)
	f.inhalt.add_child(raster)
	for i in 24:
		var p := Panel.new()
		p.custom_minimum_size = Vector2(68, 68)
		p.add_theme_stylebox_override("panel", LederFenster.feld_box())
		raster.add_child(p)
