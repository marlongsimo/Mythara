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
		# Umbruch (Build 117, Jagdfenster): ohne Umbruch ist die Mindestbreite die ganze Textzeile – die Breite oben wird darauf gestreckt, und ein
		# danach gesetztes autowrap_mode greift nicht mehr (Text lief aus dem Fenster). Darum die Breite beim Einhängen noch einmal setzen.
		var b := breite * P
		l.ready.connect(func():
			if l.autowrap_mode != TextServer.AUTOWRAP_OFF and l.size.x > b:
				l.size.x = b, CONNECT_ONE_SHOT)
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
## Abgedunkelter Hintergrund: ein Tipp AUSSERHALB des Fensters schließt. Geschlossen wird erst beim Loslassen, nur ohne Ziehen und nur,
## wenn Drücken und Loslassen neben allen Fensterteilen lagen – vorher schloss Wischen in einer Liste (Admin-Menü) das Fenster, weil das
## Drücken über die Liste (PASS) beim Hintergrund ankam.
static func abdunkeln(host: Control, farbe: Color, zu: Callable) -> void:
	host.mouse_filter = Control.MOUSE_FILTER_STOP
	var druck := [Vector2.INF]
	host.gui_input.connect(func(e: InputEvent):
		if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT:
			FZier.verbraucht()
			if e.pressed:
				druck[0] = e.global_position if not ueber_fenster(host, e.global_position) else Vector2.INF
			else:
				var war: Vector2 = druck[0]
				druck[0] = Vector2.INF
				if war != Vector2.INF and war.distance_to(e.global_position) < 14.0 and not ueber_fenster(host, e.global_position):
					zu.call())
	var d := ColorRect.new()
	d.color = farbe
	d.size = host.size
	d.mouse_filter = Control.MOUSE_FILTER_IGNORE
	d.set_meta("abdunkler", true)
	host.add_child(d)

## Liegt der Punkt (global) über einem sichtbaren Fensterteil (Kind des Hosts außer der Abdunklung)?
static func ueber_fenster(host: Control, p: Vector2) -> bool:
	for c in host.get_children():
		if c is Control and (c as Control).visible and not c.has_meta("abdunkler") and (c as Control).get_global_rect().has_point(p):
			return true
	return false

## Start-Bildschirme: kein eigenes Logo (Nutzerwunsch 12.12.), kein reservierter Platz darüber
const LOGO_H := 0.0

## Hintergrund der Start-Bildschirme. Läuft der 3D-Vorspann dahinter (Engine-Meta „vorspann_hinten“, setzt start.gd/main.gd), bleibt der Grund
## durchsichtig; sonst das Standbild. k = Entwurfseinheiten je Punkt, o = sicherer Rand oben/links in Punkten.
static func start_grund(host: Control, _k: float, _wpt: float, _o: Vector2) -> void:
	if not Engine.has_meta("vorspann_hinten"):
		SStil.hintergrund(host, "res://hud/bilder/start_hintergrund.webp")


## Tippen, Halten und Rechtsklick in Scrollbereichen. Knöpfe (MOUSE_FILTER_STOP) im Scrollbereich schlucken das Wischen mit dem Finger –
## deshalb sind Zeilen und Felder dort nicht anfassbar (ohne_faenger), und die Fläche `fl` (PASS) erkennt die Eingabe selbst.
## finde(pos) → Schlüssel der Zeile/des Felds unter pos (lokale Koordinaten von fl) oder null; tippen(schluessel); halten(schluessel) bei ≥ halten_ms
## oder Rechtsklick. Wurde zwischen Drücken und Loslassen verschoben (Wischen), passiert nichts.
static func tippen(fl: Control, finde: Callable, tippen: Callable, halten := Callable(), schwelle := 24.0, halten_ms := 500) -> void:
	var st := [Vector2.ZERO, 0, null, false]
	fl.gui_input.connect(func(e: InputEvent):
		if not (e is InputEventMouseButton):
			return
		if e.button_index == MOUSE_BUTTON_RIGHT and e.pressed:
			var rk = finde.call(e.position)
			if rk != null and halten.is_valid():
				halten.call(rk)
			return
		if e.button_index != MOUSE_BUTTON_LEFT:
			return
		if e.pressed:
			st[0] = e.position
			st[1] = Time.get_ticks_msec()
			st[2] = finde.call(e.position)
			st[3] = true
		elif st[3]:
			st[3] = false
			var k = st[2]
			if k != null and (e.position - (st[0] as Vector2)).length() < schwelle:
				if Time.get_ticks_msec() - int(st[1]) >= halten_ms and halten.is_valid():
					halten.call(k)
				elif tippen.is_valid():
					tippen.call(k))

## alles unter c (auch Knöpfe) fängt keine Eingabe mehr ab
static func ohne_faenger(c: Node) -> void:
	for k in c.find_children("*", "Control", true, false):
		(k as Control).mouse_filter = Control.MOUSE_FILTER_IGNORE
