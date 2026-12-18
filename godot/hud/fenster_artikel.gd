extends Control
## Neuigkeit im Vollbild (willkommen.html #artikel): dunkler Verlauf, oben Bild, Titel und Datum, darunter eine goldene Zierlinie und die Absätze.
## Alles scrollt (Ziehen), das ✕ oben rechts bleibt stehen. ✕, Esc oder Zurück schließt. Maße in ungezoomten CSS-Punkten (852×393), Schriften im Theme „Ar…“.
## Aufruf aus willkommen.gd: var a := Artikel.neu(n) (n = Eintrag aus hud/daten/neuigkeiten.json) → add_child(a). Besitzer: HUD.
class_name Artikel
signal schliessen

const P := 3.0
var daten: Dictionary = {}
var _hoehe := 0.0

static func neu(n: Dictionary) -> Artikel:
	var a := Artikel.new()
	a.daten = n
	return a

func _ready() -> void:
	theme = Riftmere.theme()
	var host := get_parent() as Control
	position = Vector2.ZERO
	size = host.size
	mouse_filter = Control.MOUSE_FILTER_STOP
	var k := size.y / 393.0                       # Entwurfseinheiten je Punkt (Skala: 923 Einheiten = 393 Punkte)
	var wpt := size.x / k
	# Grund: radial-gradient(ellipse at 50% 0%, #241a2e, #0d0a07 70%)
	var gv := Gradient.new()
	gv.set_color(0, Color("241a2e"))
	gv.set_color(1, Color("0d0a07"))
	var gt := GradientTexture2D.new()
	gt.gradient = gv
	gt.fill = GradientTexture2D.FILL_RADIAL
	gt.fill_from = Vector2(0.5, 0.0)
	gt.fill_to = Vector2(1.28, 0.0)
	gt.width = 256
	gt.height = 256
	var bg := TextureRect.new()
	bg.texture = gt
	bg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	bg.stretch_mode = TextureRect.STRETCH_SCALE
	bg.size = size
	bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(bg)
	var sc := ScrollContainer.new()
	sc.size = size
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	sc.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	add_child(sc)
	var fl := Control.new()                       # Inhalt in Punkten × P (Bildpunkte), Wurzel skaliert auf Entwurfseinheiten
	fl.scale = Vector2(Riftmere.PX, Riftmere.PX)
	fl.mouse_filter = Control.MOUSE_FILTER_PASS
	var halter := Control.new()
	halter.mouse_filter = Control.MOUSE_FILTER_PASS
	halter.add_child(fl)
	sc.add_child(halter)
	var aw := minf(760.0, wpt)
	var ax := (wpt - aw) * 0.5
	var x0 := ax + 22.0
	var br := aw - 44.0
	# Kopf: Bild links, Titel und Datum rechts (Bild 120×100, Titel beginnt 18 daneben, rechts 48 frei für das ✕)
	var bild := TextureRect.new()
	bild.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	bild.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	bild.position = Vector2(x0, 14.0) * P
	bild.size = Vector2(120.0, 100.0) * P
	bild.clip_contents = true
	bild.mouse_filter = Control.MOUSE_FILTER_IGNORE
	fl.add_child(bild)
	load("res://hud/neuigkeiten.gd").bild_setzen(bild, String(daten.get("bild", "kristall")))   # eingebaut oder von riftmere.de (zwischengespeichert)
	var rahmen := Panel.new()
	rahmen.theme_type_variation = "ArBild"
	rahmen.position = bild.position
	rahmen.size = bild.size
	rahmen.mouse_filter = Control.MOUSE_FILTER_IGNORE
	fl.add_child(rahmen)
	var tx := x0 + 138.0
	var tb := br - 138.0 - 48.0
	var titel := _label("ArTitel", String(daten.get("titel", "")), Vector2(tx, 14.0), tb, 100.0)
	fl.add_child(titel)
	var th := _zeilen_hoehe(titel, "ArTitel")
	var versatz := maxf(0.0, (100.0 - (th + 6.0 + 18.0)) * 0.5)
	titel.position.y = (14.0 + versatz) * P
	titel.size.y = th * P
	var dat := _label("ArDatum", _datum(String(daten.get("datum", ""))), Vector2(tx, 14.0 + versatz + th + 6.0), tb, 18.0)
	fl.add_child(dat)
	# Zierlinie: Gold → durchsichtig
	var lv := Gradient.new()
	lv.set_color(0, Color("d9b25f"))
	lv.set_color(1, Color(0.85, 0.7, 0.37, 0.0))
	var lt := GradientTexture2D.new()
	lt.gradient = lv
	lt.fill_from = Vector2(0, 0)
	lt.fill_to = Vector2(1, 0)
	lt.width = 256
	lt.height = 2
	var zl := TextureRect.new()
	zl.texture = lt
	zl.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	zl.stretch_mode = TextureRect.STRETCH_SCALE
	zl.position = Vector2(x0, 128.0) * P
	zl.size = Vector2(br, 1.0) * P
	zl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	fl.add_child(zl)
	# Absätze
	var y := 145.0
	var abs_liste = daten.get("artikel", [])
	if not (abs_liste is Array) or (abs_liste as Array).is_empty():
		abs_liste = [String(daten.get("text", daten.get("aufhaenger", "")))]
	for a in abs_liste:
		var p := _label("ArText", String(a), Vector2(x0, y), br, 40.0)
		fl.add_child(p)
		var ph := _zeilen_hoehe(p, "ArText")
		p.size.y = ph * P
		y += ph + 14.0
	_hoehe = y - 14.0 + 48.0
	halter.custom_minimum_size = Vector2(wpt, _hoehe) * P * Riftmere.PX
	# ✕ oben rechts (fest)
	var z := Button.new()
	z.theme_type_variation = "ArZu"
	z.text = "✕"
	z.focus_mode = Control.FOCUS_NONE
	z.size = Vector2(42.0, 42.0) * P * Riftmere.PX
	z.position = Vector2(wpt - 12.0 - 42.0, 12.0) * P * Riftmere.PX
	z.pressed.connect(_zu)
	add_child(z)
	z.scale = Vector2(1, 1)

func _label(variante: String, text: String, pos: Vector2, breite: float, hoehe: float) -> Label:
	var l := Label.new()
	l.theme_type_variation = variante
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART    # vor Text und Größe setzen
	l.text = text
	l.position = pos * P
	l.size = Vector2(breite, hoehe) * P
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

func _zeilen_hoehe(l: Label, variante: String) -> float:
	var n := maxi(1, l.get_line_count())
	var f: Font = theme.get_font("font", variante)
	var fs := theme.get_font_size("font_size", variante)
	return n * (f.get_height(fs) + theme.get_constant("line_spacing", variante)) / P

func _datum(iso: String) -> String:
	var t := iso.split("-")
	if t.size() < 3:
		return iso
	var mon_de := ["", "Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."]
	var mon_en := ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
	var m := int(t[1])
	return ("%d %s" % [int(t[2]), mon_en[m]]) if Einstellungen.sprache == "en" else ("%d. %s" % [int(t[2]), mon_de[m]])

func _zu() -> void:
	schliessen.emit()
	queue_free()

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE:
		get_viewport().set_input_as_handled()
		_zu()
