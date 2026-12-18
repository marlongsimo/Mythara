extends RefCounted
## Gemeinsamer Werkstatt-Stil (Wunsch des Nutzers 18.12.: schöner, moderner, übersichtlicher): EINE Stelle für Farben, Abstände und Steuerelemente.
## Neue Reiter bauen mit Stil.karte(...) und den Theme-Varianten und passen automatisch. Akzentfarben nur für: geändert (orange), Fehler (rot),
## Veröffentlichen/Hauptaktion (grün). Sonst ruhige Grautöne. Hell und dunkel: Stil.theme(dunkel).
##
## Benutzung:   const Stil := preload("res://werkstatt/stil.gd")
##              ebene.theme = Stil.theme(true)
##              var k := Stil.karte("Tippflächen", "Wie groß die Tippflächen sind"); parent.add_child(k.karte); k.inhalt.add_child(...)

const RADIUS := 10
const LUFT := 16                  ## Abstand zwischen Karten
const INNEN := 16                 ## Innenrand einer Karte
const SCHRIFT := 15
const SCHRIFT_TITEL := 20
const SCHRIFT_KARTE := 16
const SCHRIFT_KLEIN := 12

static var dunkel := true         ## aktueller Modus (für Farben außerhalb des Themes)

static func farben(d := true) -> Dictionary:
	if d:
		return {
			"hintergrund": Color("14161a"), "flaeche": Color("1b1e24"), "flaeche2": Color("252932"), "flaeche3": Color("2e333e"), "feld": Color("101216"),
			"rand": Color("2d323c"), "text": Color("e7e9ee"), "leise": Color("8d95a4"), "sehr_leise": Color("5f6674"),
			"geaendert": Color("f2b24a"), "fehler": Color("f0685c"), "gut": Color("4fc08d"), "haupt": Color("2f9e75"), "haupt_hell": Color("3bb487"),
			"fokus": Color("6f86b5"), "auswahl": Color("2a3345"),
		}
	return {
		"hintergrund": Color("f2f3f6"), "flaeche": Color("ffffff"), "flaeche2": Color("eceef3"), "flaeche3": Color("dfe2ea"), "feld": Color("f7f8fb"),
		"rand": Color("d5d9e2"), "text": Color("1f232b"), "leise": Color("626b7b"), "sehr_leise": Color("98a0ae"),
		"geaendert": Color("c77d0a"), "fehler": Color("c9372c"), "gut": Color("1f8a5c"), "haupt": Color("23865f"), "haupt_hell": Color("2c9a70"),
		"fokus": Color("4a67a6"), "auswahl": Color("dde5f5"),
	}

static func farbe(name: String) -> Color:
	return farben(dunkel)[name]

static func _box(bg: Color, rand: Color, radius := RADIUS, rand_b := 1, rl := 12, ro := 7) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = bg
	s.border_color = rand
	s.set_border_width_all(rand_b)
	s.set_corner_radius_all(radius)
	s.content_margin_left = rl
	s.content_margin_right = rl
	s.content_margin_top = ro
	s.content_margin_bottom = ro
	return s

## Das Theme für die ganze Werkstatt
static func theme(d := true) -> Theme:
	dunkel = d
	var c := farben(d)
	var t := Theme.new()
	t.default_font_size = SCHRIFT
	# Beschriftungen
	t.set_color("font_color", "Label", c["text"])
	t.set_font_size("font_size", "Label", SCHRIFT)
	t.set_type_variation("Leise", "Label")
	t.set_color("font_color", "Leise", c["leise"])
	t.set_font_size("font_size", "Leise", SCHRIFT_KLEIN + 1)
	t.set_type_variation("Titel", "Label")
	t.set_color("font_color", "Titel", c["text"])
	t.set_font_size("font_size", "Titel", SCHRIFT_TITEL)
	t.set_type_variation("Kartentitel", "Label")
	t.set_color("font_color", "Kartentitel", c["text"])
	t.set_font_size("font_size", "Kartentitel", SCHRIFT_KARTE)
	t.set_type_variation("Klein", "Label")
	t.set_color("font_color", "Klein", c["sehr_leise"])
	t.set_font_size("font_size", "Klein", SCHRIFT_KLEIN)
	t.set_type_variation("Geaendert", "Label")
	t.set_color("font_color", "Geaendert", c["geaendert"])
	t.set_type_variation("Fehler", "Label")
	t.set_color("font_color", "Fehler", c["fehler"])
	# Knöpfe
	t.set_stylebox("normal", "Button", _box(c["flaeche2"], c["rand"], 8, 1, 14, 7))
	t.set_stylebox("hover", "Button", _box(c["flaeche3"], c["rand"], 8, 1, 14, 7))
	t.set_stylebox("pressed", "Button", _box(c["auswahl"], c["fokus"], 8, 1, 14, 7))
	t.set_stylebox("hover_pressed", "Button", _box(c["auswahl"], c["fokus"], 8, 1, 14, 7))
	t.set_stylebox("disabled", "Button", _box(c["flaeche"], c["rand"], 8, 1, 14, 7))
	t.set_stylebox("focus", "Button", _box(Color(0, 0, 0, 0), c["fokus"], 8, 1, 14, 7))
	t.set_color("font_color", "Button", c["text"])
	t.set_color("font_hover_color", "Button", c["text"])
	t.set_color("font_pressed_color", "Button", c["text"])
	t.set_color("font_disabled_color", "Button", c["sehr_leise"])
	t.set_font_size("font_size", "Button", SCHRIFT)
	# Hauptaktion (Veröffentlichen, Speichern)
	t.set_type_variation("Haupt", "Button")
	t.set_stylebox("normal", "Haupt", _box(c["haupt"], c["haupt"], 8, 1, 16, 8))
	t.set_stylebox("hover", "Haupt", _box(c["haupt_hell"], c["haupt_hell"], 8, 1, 16, 8))
	t.set_stylebox("pressed", "Haupt", _box(c["haupt"], c["gut"], 8, 1, 16, 8))
	t.set_stylebox("disabled", "Haupt", _box(c["flaeche2"], c["rand"], 8, 1, 16, 8))
	t.set_color("font_color", "Haupt", Color.WHITE)
	t.set_color("font_hover_color", "Haupt", Color.WHITE)
	t.set_color("font_pressed_color", "Haupt", Color.WHITE)
	# Löschen und andere Gefahr-Aktionen
	t.set_type_variation("Gefahr", "Button")
	t.set_stylebox("normal", "Gefahr", _box(Color(0, 0, 0, 0), c["fehler"], 8, 1, 14, 7))
	t.set_stylebox("hover", "Gefahr", _box(Color(c["fehler"].r, c["fehler"].g, c["fehler"].b, 0.18), c["fehler"], 8, 1, 14, 7))
	t.set_stylebox("pressed", "Gefahr", _box(Color(c["fehler"].r, c["fehler"].g, c["fehler"].b, 0.3), c["fehler"], 8, 1, 14, 7))
	t.set_color("font_color", "Gefahr", c["fehler"])
	t.set_color("font_hover_color", "Gefahr", c["fehler"])
	# flache Knöpfe (Seitenleiste, Listen)
	t.set_type_variation("Flach", "Button")
	t.set_stylebox("normal", "Flach", _box(Color(0, 0, 0, 0), Color(0, 0, 0, 0), 8, 0, 10, 8))
	t.set_stylebox("hover", "Flach", _box(c["flaeche2"], Color(0, 0, 0, 0), 8, 0, 10, 8))
	t.set_stylebox("pressed", "Flach", _box(c["auswahl"], Color(0, 0, 0, 0), 8, 0, 10, 8))
	t.set_stylebox("hover_pressed", "Flach", _box(c["auswahl"], Color(0, 0, 0, 0), 8, 0, 10, 8))
	t.set_color("font_color", "Flach", c["leise"])
	t.set_color("font_hover_color", "Flach", c["text"])
	t.set_color("font_pressed_color", "Flach", c["text"])
	# Eingabefelder
	var feld := _box(c["feld"], c["rand"], 8, 1, 10, 6)
	t.set_stylebox("normal", "LineEdit", feld)
	t.set_stylebox("focus", "LineEdit", _box(c["feld"], c["fokus"], 8, 1, 10, 6))
	t.set_stylebox("read_only", "LineEdit", _box(c["flaeche"], c["rand"], 8, 1, 10, 6))
	t.set_color("font_color", "LineEdit", c["text"])
	t.set_color("font_placeholder_color", "LineEdit", c["sehr_leise"])
	t.set_color("caret_color", "LineEdit", c["text"])
	t.set_stylebox("normal", "TextEdit", _box(c["feld"], c["rand"], 8, 1, 10, 8))
	t.set_stylebox("focus", "TextEdit", _box(c["feld"], c["fokus"], 8, 1, 10, 8))
	t.set_color("font_color", "TextEdit", c["text"])
	t.set_color("font_placeholder_color", "TextEdit", c["sehr_leise"])
	t.set_color("caret_color", "TextEdit", c["text"])
	t.set_color("background_color", "TextEdit", c["feld"])
	# Listen
	t.set_stylebox("panel", "ItemList", _box(c["flaeche"], c["rand"], RADIUS, 1, 6, 6))
	t.set_stylebox("selected", "ItemList", _box(c["auswahl"], c["fokus"], 7, 1, 8, 6))
	t.set_stylebox("selected_focus", "ItemList", _box(c["auswahl"], c["fokus"], 7, 1, 8, 6))
	t.set_stylebox("hovered", "ItemList", _box(c["flaeche2"], Color(0, 0, 0, 0), 7, 0, 8, 6))
	t.set_stylebox("focus", "ItemList", _box(Color(0, 0, 0, 0), Color(0, 0, 0, 0), 7, 0, 8, 6))
	t.set_color("font_color", "ItemList", c["leise"])
	t.set_color("font_hovered_color", "ItemList", c["text"])
	t.set_color("font_selected_color", "ItemList", c["text"])
	t.set_color("guide_color", "ItemList", Color(0, 0, 0, 0))
	t.set_constant("v_separation", "ItemList", 4)
	t.set_constant("h_separation", "ItemList", 6)
	# Karten und Leisten
	t.set_stylebox("panel", "PanelContainer", _box(c["flaeche"], c["rand"], RADIUS, 1, INNEN, INNEN))
	t.set_type_variation("Karte", "PanelContainer")
	t.set_stylebox("panel", "Karte", _box(c["flaeche"], c["rand"], RADIUS, 1, INNEN, INNEN))
	t.set_type_variation("Leiste", "PanelContainer")
	t.set_stylebox("panel", "Leiste", _box(c["flaeche"], c["rand"], 0, 0, 14, 9))
	t.set_type_variation("Seite", "PanelContainer")
	t.set_stylebox("panel", "Seite", _box(c["hintergrund"], c["rand"], 0, 0, 20, 16))
	t.set_type_variation("Seitenleiste", "PanelContainer")
	t.set_stylebox("panel", "Seitenleiste", _box(c["flaeche"], c["rand"], 0, 0, 8, 10))
	t.set_type_variation("Eingebettet", "PanelContainer")
	t.set_stylebox("panel", "Eingebettet", _box(c["flaeche2"], Color(0, 0, 0, 0), 8, 0, 10, 8))
	# Trennlinie, Scrollbalken, Tooltip
	var linie := StyleBoxLine.new()
	linie.color = c["rand"]
	linie.thickness = 1
	t.set_stylebox("separator", "HSeparator", linie)
	t.set_constant("separation", "HSeparator", 10)
	t.set_stylebox("scroll", "VScrollBar", _box(Color(0, 0, 0, 0), Color(0, 0, 0, 0), 4, 0, 3, 3))
	t.set_stylebox("grabber", "VScrollBar", _box(c["flaeche3"], Color(0, 0, 0, 0), 4, 0, 3, 3))
	t.set_stylebox("grabber_highlight", "VScrollBar", _box(c["sehr_leise"], Color(0, 0, 0, 0), 4, 0, 3, 3))
	t.set_stylebox("grabber_pressed", "VScrollBar", _box(c["leise"], Color(0, 0, 0, 0), 4, 0, 3, 3))
	t.set_stylebox("panel", "TooltipPanel", _box(c["flaeche3"], c["rand"], 6, 1, 10, 6))
	t.set_color("font_color", "TooltipLabel", c["text"])
	# Dialoge
	t.set_stylebox("panel", "AcceptDialog", _box(c["flaeche"], c["rand"], RADIUS, 1, 14, 12))
	return t

## Karte mit Überschrift: liefert {"karte": PanelContainer, "inhalt": VBoxContainer}
static func karte(titel: String, untertitel := "") -> Dictionary:
	var k := PanelContainer.new()
	k.theme_type_variation = "Karte"
	k.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 10)
	k.add_child(v)
	if titel != "":
		var l := Label.new()
		l.text = titel
		l.theme_type_variation = "Kartentitel"
		v.add_child(l)
	if untertitel != "":
		var u := Label.new()
		u.text = untertitel
		u.theme_type_variation = "Leise"
		u.autowrap_mode = TextServer.AUTOWRAP_WORD
		v.add_child(u)
	return {"karte": k, "inhalt": v}

## Seitenkopf: großer Titel links, Platz, rechts Knöpfe (Rückgabe: HBox, in die man weitere Knöpfe hängt)
static func kopf(titel: String, untertitel := "") -> HBoxContainer:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 10)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 2)
	var l := Label.new()
	l.text = titel
	l.theme_type_variation = "Titel"
	v.add_child(l)
	if untertitel != "":
		var u := Label.new()
		u.text = untertitel
		u.theme_type_variation = "Leise"
		u.clip_text = true
		v.add_child(u)
	v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	v.custom_minimum_size.x = 120
	h.add_child(v)
	return h

static func knopf(text: String, f: Callable, variante := "", tipp := "") -> Button:
	var b := Button.new()
	b.text = text
	b.tooltip_text = tipp
	b.focus_mode = Control.FOCUS_NONE
	if variante != "":
		b.theme_type_variation = variante
	b.pressed.connect(f)
	return b

static func leise(text: String, umbrechen := true) -> Label:
	var l := Label.new()
	l.text = text
	l.theme_type_variation = "Leise"
	if umbrechen:
		l.autowrap_mode = TextServer.AUTOWRAP_WORD
	return l
