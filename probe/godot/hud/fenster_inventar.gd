extends Control
## Rucksack im Leder-Look (Live-Spiel): 4 × 6 Felder (24 Plätze) mit Gegenstandsbildern, Seltenheitsrahmen und Menge oben links.
## Antippen = benutzen/anlegen, langes Drücken oder Rechtsklick = ablegen. Liest Spielzustand.inventar, ruft Netz.inventar_nutzen / inventar_ablegen.
## Bilder/Namen/Seltenheit aus der Gegenstandsliste (Bhl, Netz.gegenstand). Besitzer: HUD.
signal zaehler(text: String)
static func titel() -> String: return "Rucksack"
static func groesse() -> Vector2: return LederFenster.STANDARD
const PLAETZE := 24
const RASTER_VERSATZ := Vector2(7.4, -10.5)   # Inhalt des LederFensters → Raster (Live: 1545.4/297.5 bei Fenster 1516/230)
var _raster: Control

func _ready() -> void:
	Spielzustand.inventar_geaendert.connect(_zeichnen)
	_raster = Control.new()
	_raster.position = RASTER_VERSATZ
	add_child(_raster)
	_zeichnen()

func _zeichnen() -> void:
	for k in _raster.get_children():
		k.queue_free()
	var belegt := {}
	for p in Spielzustand.inventar.get("plaetze", []):
		belegt[int(p.get("platz", 0))] = p
	var aus: Dictionary = Spielzustand.inventar.get("ausgeruestet", {})
	zaehler.emit("%d / %d" % [belegt.size(), PLAETZE])
	for i in PLAETZE:
		var fe := Control.new()
		fe.position = Vector2((i % 4) * 74.1, (i / 4) * 74.1)
		fe.size = Vector2(68.6, 68.6)
		fe.mouse_filter = Control.MOUSE_FILTER_STOP
		_raster.add_child(fe)
		var voll := belegt.has(i)
		var id := ""
		var rand_farbe := Color("2f1c0e")
		var rand_breite := 2
		if voll:
			id = String(belegt[i].get("id", ""))
			var selt := Bhl.seltenheit(id)
			if selt != "gewoehnlich":
				rand_farbe = Bhl.feld_rand(selt)
			if aus.values().has(id):
				rand_farbe = Color("c9a24a")
		var sb := LederFenster.feld_box(false)
		sb.border_color = rand_farbe
		sb.set_border_width_all(rand_breite)
		fe.draw.connect(func(): fe.draw_style_box(sb, Rect2(Vector2.ZERO, fe.size)))
		if not voll:
			continue
		var im := TextureRect.new()
		im.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		im.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		im.texture = Bhl.ding_tex(id)
		im.position = Vector2(4.8, 4.8)
		im.size = Vector2(59.0, 59.0)
		im.mouse_filter = Control.MOUSE_FILTER_IGNORE
		fe.add_child(im)
		var n := int(belegt[i].get("anzahl", 1))
		if n > 1:
			Bhl.text(fe, Bhl.zahl(n), Vector2(5.5, 1.0), Bhl.inter6(), Bhl.fs(11.5), Color("ffe066"))
		var down := [false, 0.0]
		fe.tooltip_text = Bhl.name_von(id)
		fe.gui_input.connect(func(e):
			if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT:
				if e.pressed:
					down[0] = true
					down[1] = Time.get_ticks_msec()
				elif down[0]:
					down[0] = false
					if Time.get_ticks_msec() - down[1] >= 500:
						Netz.inventar_ablegen(i)
					else:
						Netz.inventar_nutzen(i)
			elif e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_RIGHT and e.pressed:
				Netz.inventar_ablegen(i))
