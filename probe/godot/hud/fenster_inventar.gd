extends Control
## Rucksack im Leder-Look (Live-Spiel): 4 × 6 Felder (24 Plätze). Antippen = benutzen/anlegen, langes Drücken = ablegen.
## Liest Spielzustand.inventar, ruft Netz.inventar_nutzen / inventar_ablegen. Gegenstandsnamen/-bilder folgen aus der Gegenstandsliste. Besitzer: HUD.
signal zaehler(text: String)
static func titel() -> String: return "Rucksack"
static func groesse() -> Vector2: return Vector2(340, 680)
const SPALTEN := 4
const PLAETZE := 24
var _raster: GridContainer
var _tipp := 0.0
var _tipp_platz := -1

func _ready() -> void:
	Spielzustand.inventar_geaendert.connect(_zeichnen)
	_raster = GridContainer.new()
	_raster.columns = SPALTEN
	_raster.add_theme_constant_override("h_separation", 6)
	_raster.add_theme_constant_override("v_separation", 6)
	add_child(_raster)
	_zeichnen()

static func lesbar(id: String) -> String:
	return id.replace("_", " ").replace(".", " ").capitalize()

func _zeichnen() -> void:
	for k in _raster.get_children():
		k.queue_free()
	var belegt := {}
	for p in Spielzustand.inventar.get("plaetze", []):
		belegt[int(p.get("platz", 0))] = p
	var aus: Dictionary = Spielzustand.inventar.get("ausgeruestet", {})
	zaehler.emit("%d / %d" % [belegt.size(), PLAETZE])
	for i in PLAETZE:
		var b := Button.new()
		b.focus_mode = Control.FOCUS_NONE
		b.custom_minimum_size = Vector2(68, 68)
		b.clip_text = true
		b.add_theme_font_override("font", SStil.schrift_fett())
		b.add_theme_font_size_override("font_size", 13)
		b.add_theme_color_override("font_color", Color("f6e2b0"))
		var voll := belegt.has(i)
		var angelegt := false
		if voll:
			angelegt = aus.values().has(belegt[i].get("id"))
		var st := LederFenster.feld_box(angelegt)
		for n in ["normal", "hover", "pressed", "focus", "disabled"]:
			b.add_theme_stylebox_override(n, st)
		if voll:
			var p: Dictionary = belegt[i]
			b.text = lesbar(String(p.get("id", "")))
			if int(p.get("anzahl", 1)) > 1:
				var m := Label.new()
				m.text = str(int(p.get("anzahl", 1)))
				m.add_theme_font_size_override("font_size", 13)
				m.add_theme_color_override("font_color", Color("ffe9a8"))
				m.position = Vector2(5, 2)
				m.mouse_filter = Control.MOUSE_FILTER_IGNORE
				b.add_child(m)
			b.button_down.connect(func(): _tipp_platz = i; _tipp = 0.0)
			b.button_up.connect(func():
				if _tipp_platz == i and _tipp < 0.5:
					Netz.inventar_nutzen(i)
				_tipp_platz = -1)
		_raster.add_child(b)

func _process(dt: float) -> void:
	if _tipp_platz >= 0:
		_tipp += dt
		if _tipp >= 0.5:
			Netz.inventar_ablegen(_tipp_platz)
			_tipp_platz = -1
