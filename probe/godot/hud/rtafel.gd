class_name RTafel
## Gemeinsame Bausteine der Tafel-Fenster im Theme-Look (Einstellungen, Skillbuch, Sammelbuch, Fehler melden …).
## Alle Maße in CSS-Punkten des Handys (852×393); die Wurzel skaliert mit Riftmere.PX, P = Bildpunkte je Punkt.
const P := 3.0
const DUNKEL := Color(5.0 / 255.0, 4.0 / 255.0, 9.0 / 255.0, 0.75)

static func label(variante: String, text: String, pos: Vector2, breite := 0.0, ausr := HORIZONTAL_ALIGNMENT_LEFT) -> Label:
	var l := Label.new()
	l.theme_type_variation = variante
	l.text = text
	l.position = pos * P
	if breite > 0.0:
		l.size.x = breite * P
	l.horizontal_alignment = ausr
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

## Knopf aus dem Theme: r = Element in Punkten, das Bild hat `pad` Punkte Rand rundherum.
static func knopf(variante: String, r: Rect2, pad := 3.0) -> Button:
	var b := Button.new()
	b.theme_type_variation = variante
	b.focus_mode = Control.FOCUS_NONE
	b.position = (r.position - Vector2(pad, pad)) * P
	b.size = (r.size + Vector2(pad, pad) * 2.0) * P
	return b

static func panel(variante: String, r: Rect2, pad := 3.0) -> Panel:
	var p := Panel.new()
	p.theme_type_variation = variante
	p.position = (r.position - Vector2(pad, pad)) * P
	p.size = (r.size + Vector2(pad, pad) * 2.0) * P
	p.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return p

## Goldlinie mit Raute (wie unter dem Kopf aller Tafeln)
static func zierlinie(inh: Control, x: float, y: float, breite: float) -> void:
	var zl := Panel.new()
	zl.theme_type_variation = "Zierlinie"
	zl.position = Vector2(x, y) * P - Vector2(0, 2.0)
	zl.size = Vector2(breite * P, 4.0)
	zl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inh.add_child(zl)
	var ra := Control.new()
	ra.position = Vector2(x + breite * 0.5, y) * P - Vector2(9, 9)
	ra.size = Vector2(18, 18)
	ra.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ra.draw.connect(func():
		ra.draw_colored_polygon(PackedVector2Array([Vector2(9, 0), Vector2(18, 9), Vector2(9, 18), Vector2(0, 9)]), Color("e0b860"))
		ra.draw_colored_polygon(PackedVector2Array([Vector2(9, 3), Vector2(15, 9), Vector2(9, 15), Vector2(3, 9)]), Color("1c150d")))
	inh.add_child(ra)

## Wurzel mit Rahmen mitten im Fenster: gibt den Inhalts-Ursprung (linke obere Ecke der Tafel) zurück.
## tafel = Größe der Tafel in Punkten, rand = Rand des gebackenen Rahmens in Punkten.
static func tafel(host: Control, rahmen_variante: String, tafel_pt: Vector2, rand: float, pos_pt := Vector2(-1, -1)) -> Control:
	var w := Control.new()
	w.scale = Vector2(Riftmere.PX, Riftmere.PX)
	w.mouse_filter = Control.MOUSE_FILTER_IGNORE
	host.add_child(w)
	var rahmen := Panel.new()
	rahmen.theme_type_variation = rahmen_variante
	rahmen.size = (tafel_pt + Vector2(rand, rand) * 2.0) * P
	rahmen.mouse_filter = Control.MOUSE_FILTER_STOP
	w.add_child(rahmen)
	var gesamt := (tafel_pt + Vector2(rand, rand) * 2.0) * P * Riftmere.PX
	if pos_pt.x < 0.0:
		w.position = ((host.size - gesamt) * 0.5).round()
	else:
		w.position = (pos_pt - Vector2(rand, rand)) * P * Riftmere.PX
	var inh := Control.new()
	inh.position = Vector2(rand, rand) * P
	inh.size = tafel_pt * P
	inh.mouse_filter = Control.MOUSE_FILTER_IGNORE
	w.add_child(inh)
	return inh

## Abdunklung hinter einer Tafel: Tippen daneben schließt (Rückruf), Tippen auf die Tafel nicht.
static func abdunkeln(host: Control, farbe: Color, zu: Callable) -> void:
	host.mouse_filter = Control.MOUSE_FILTER_STOP
	host.gui_input.connect(func(e: InputEvent):
		if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			zu.call())
	var d := ColorRect.new()
	d.color = farbe
	d.size = host.size
	d.mouse_filter = Control.MOUSE_FILTER_IGNORE
	host.add_child(d)

## Start-Bildschirme: kein eigenes Logo (Nutzerwunsch 12.12.), kein reservierter Platz darüber
const LOGO_H := 0.0

## Hintergrund der Start-Bildschirme. Läuft der 3D-Vorspann dahinter (Engine-Meta „vorspann_hinten“, setzt start.gd/main.gd), bleibt der Grund
## durchsichtig; sonst das Standbild. k = Entwurfseinheiten je Punkt, o = sicherer Rand oben/links in Punkten.
static func start_grund(host: Control, _k: float, _wpt: float, _o: Vector2) -> void:
	if not Engine.has_meta("vorspann_hinten"):
		SStil.hintergrund(host, "res://hud/bilder/start_hintergrund.webp")
