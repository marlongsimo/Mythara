extends VBoxContainer
## Rucksack: Raster 4×7, antippen = wählen, Knöpfe Benutzen/Ablegen. Liest Spielzustand.inventar, ruft Netz.inventar_*.
## Gegenstandsnamen kommen später aus der Gegenstandsliste; bis dahin wird die Kennung lesbar gemacht. Besitzer: HUD.

const SPALTEN := 4
const ZEILEN := 7
var _gewaehlt := -1
var _raster: GridContainer
var _info: Label
var _benutzen: Button
var _ablegen: Button

func _ready() -> void:
	add_theme_constant_override("separation", 8)
	Spielzustand.inventar_geaendert.connect(_zeichnen)
	_raster = GridContainer.new()
	_raster.columns = SPALTEN
	_raster.add_theme_constant_override("h_separation", 6)
	_raster.add_theme_constant_override("v_separation", 6)
	_raster.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_raster.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	add_child(_raster)
	_info = Label.new()
	_info.custom_minimum_size.y = 30
	_info.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	add_child(_info)
	var z := HBoxContainer.new()
	z.add_theme_constant_override("separation", 8)
	add_child(z)
	_benutzen = Stil.knopf(Tx.t("Benutzen"), 56)
	_benutzen.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_benutzen.pressed.connect(func(): if _gewaehlt >= 0: Netz.inventar_nutzen(_gewaehlt))
	z.add_child(_benutzen)
	_ablegen = Stil.knopf(Tx.t("Ablegen"), 56)
	_ablegen.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_ablegen.pressed.connect(func(): if _gewaehlt >= 0: Netz.inventar_ablegen(_gewaehlt); _gewaehlt = -1)
	z.add_child(_ablegen)
	_zeichnen()

static func lesbar(id: String) -> String:
	return id.replace("_", " ").capitalize()

func _zeichnen() -> void:
	for k in _raster.get_children():
		k.queue_free()
	var belegt := {}
	for p in Spielzustand.inventar.get("plaetze", []):
		belegt[int(p.get("platz", 0))] = p
	var aus: Dictionary = Spielzustand.inventar.get("ausgeruestet", {})
	for i in SPALTEN * ZEILEN:
		var b := Button.new()
		b.focus_mode = Control.FOCUS_NONE
		b.custom_minimum_size = Vector2(0, 54)
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.size_flags_vertical = Control.SIZE_EXPAND_FILL
		b.clip_text = true
		b.add_theme_font_size_override("font_size", 12)
		var rahmen := Stil.GOLD if i == _gewaehlt else Stil.RAHMEN
		var st := Stil.box(Stil.GRUND_HELL if belegt.has(i) else Stil.GRUND, rahmen, 4, 2 if i == _gewaehlt else 1)
		st.content_margin_left = 3
		st.content_margin_right = 3
		for n in ["normal", "hover", "pressed", "focus"]:
			b.add_theme_stylebox_override(n, st)
		if belegt.has(i):
			var p: Dictionary = belegt[i]
			b.text = lesbar(String(p.get("id", "")))
			if int(p.get("anzahl", 1)) > 1:
				var m := Label.new()
				m.text = str(int(p.get("anzahl", 1)))
				m.add_theme_font_size_override("font_size", 13)
				m.add_theme_color_override("font_color", Stil.GOLD)
				m.position = Vector2(4, 1)
				m.mouse_filter = Control.MOUSE_FILTER_IGNORE
				b.add_child(m)
			if aus.values().has(p.get("id")):
				b.add_theme_color_override("font_color", Stil.GRUEN)
		b.pressed.connect(func(): _gewaehlt = i if belegt.has(i) else -1; _zeichnen())
		_raster.add_child(b)
	var p2 = belegt.get(_gewaehlt)
	_info.text = lesbar(String(p2.get("id", ""))) if p2 else Tx.t("Tippe einen Gegenstand an.")
	_benutzen.disabled = p2 == null
	_ablegen.disabled = p2 == null
