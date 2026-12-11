extends Control
## Lebensbalken und Trefferzahlen über Figuren. Liest Spielzustand (gegner, spieler, kampf_ereignis); die Figuren-Knoten
## ("Gegner_<id>", "Spieler_<id>", "Held") werden nur gelesen (Position). Erwartetes Ereignis: {ziel_id, art: "schaden"|"heilung"|"verfehlt"|"kritisch", wert}.
## Besitzer: HUD.

const HOEHE := 2.3          ## Meter über dem Fußpunkt
const MAX_ENTFERNUNG := 40.0
## Name + Stufe nur beim Ziel (Aktionsklick/Angriff = kampf.ziel_id) oder bei Langklick/Aktionsmenü: markieren(id) – bleibt ~5 s.
var _markiert := ""
var _markiert_bis := 0
func markieren(id, sek := 5.0) -> void:
	_markiert = str(id)
	_markiert_bis = Time.get_ticks_msec() + int(sek * 1000.0)
var _zahlen: Array = []     ## {ziel, text, farbe, alter, versatz}
var _knoten: Dictionary = {}

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_anchors_preset(Control.PRESET_FULL_RECT)
	add_to_group("dauer")
	Spielzustand.kampf_ereignis.connect(_ereignis)

func _ereignis(e: Dictionary) -> void:
	var art := String(e.get("art", "schaden"))
	var farbe := Color("ffd36a")
	var text := str(int(e.get("wert", 0)))
	if art == "heilung":
		farbe = Stil.GRUEN
		text = "+" + text
	elif art == "verfehlt":
		farbe = Stil.TEXT_GEDAEMPFT
		text = "–"
	elif art == "kritisch":
		farbe = Color("ff8a3a")
		text += "!"
	elif str(e.get("ziel_id", "")) == str(Spielzustand.held.get("id", "#")):
		farbe = Stil.LEBEN
	_zahlen.append({"ziel": e.get("ziel_id", ""), "text": text, "farbe": farbe, "alter": 0.0, "versatz": randf_range(-14.0, 14.0)})
	if _zahlen.size() > 40:
		_zahlen.pop_front()

func _figur(id) -> Node3D:
	var k = _knoten.get(id)
	if k and is_instance_valid(k):
		return k
	for n in ["Gegner_%s" % id, "Spieler_%s" % id, "Npc_%s" % id]:
		var f = get_tree().root.find_child(n, true, false)
		if f is Node3D:
			_knoten[id] = f
			return f
	if str(id) == str(Spielzustand.held.get("id", "#")):
		var h = get_tree().root.find_child("Held", true, false)
		if h is Node3D:
			_knoten[id] = h
			return h
	return null

func _punkt(figur: Node3D, kam: Camera3D) -> Variant:
	var p := figur.global_position + Vector3(0, HOEHE, 0)
	if kam.is_position_behind(p) or kam.global_position.distance_to(p) > MAX_ENTFERNUNG:
		return null
	return get_global_transform().affine_inverse() * kam.unproject_position(p)   # Viewport-Punkt → Koordinaten des (skalierten) HUD

func _process(dt: float) -> void:
	for z in _zahlen:
		z["alter"] += dt
	_zahlen = _zahlen.filter(func(z): return z["alter"] < 1.1)
	queue_redraw()

func _draw() -> void:
	var kam := get_viewport().get_camera_3d()
	if kam == null:
		return
	var feind_ziel := str(Spielzustand.kampf.get("ziel_id", ""))
	for id in Spielzustand.gegner:
		var g: Dictionary = Spielzustand.gegner[id]
		var lp := float(g.get("lp", 0)); var mx := float(g.get("lp_max", 0))
		if g.get("tot", false) or (mx > 0.0 and lp <= 0.0):
			continue
		var f := _figur(id)
		if f == null:
			continue
		var p = _punkt(f, kam)
		if p == null:
			continue
		var gezeigt: bool = str(id) == feind_ziel or (str(id) == _markiert and Time.get_ticks_msec() < _markiert_bis)
		if mx > 0.0 and (lp < mx or gezeigt):   # Leiste nur bei Schaden oder beim Ziel
			_balken(p, lp / mx, Stil.LEBEN, 54.0)
		if not gezeigt:
			continue
		var art := str(g.get("art", ""))
		var info := Gefahr.lv(art, g)
		# Name · Lv N (Lv in Gefahrenfarbe: grün leicht · gelb machbar · orange gefährlich · rot tödlich)
		var nm := Gefahr.anzeigename(art, g)
		var fn := Stil.schrift_fett()
		var lvt := ""
		if int(info["stufe"]) > 0:
			lvt = "Lv %d" % int(info["stufe"])
		var w1: float = fn.get_string_size(nm + (" · " if lvt != "" else ""), HORIZONTAL_ALIGNMENT_LEFT, -1, 15).x
		var w2: float = fn.get_string_size(lvt, HORIZONTAL_ALIGNMENT_LEFT, -1, 15).x
		var y_text := -26.0 if (mx > 0.0 and lp < mx) else -14.0
		var x0: float = p.x - (w1 + w2) * 0.5
		draw_string_outline(fn, Vector2(x0, p.y + y_text), nm + (" · " if lvt != "" else ""), HORIZONTAL_ALIGNMENT_LEFT, -1, 15, 4, Color(0, 0, 0, 0.9))
		draw_string(fn, Vector2(x0, p.y + y_text), nm + (" · " if lvt != "" else ""), HORIZONTAL_ALIGNMENT_LEFT, -1, 15, Stil.TEXT)
		if lvt != "":
			draw_string_outline(fn, Vector2(x0 + w1, p.y + y_text), lvt, HORIZONTAL_ALIGNMENT_LEFT, -1, 15, 4, Color(0, 0, 0, 0.9))
			draw_string(fn, Vector2(x0 + w1, p.y + y_text), lvt, HORIZONTAL_ALIGNMENT_LEFT, -1, 15, info["farbe"])
	for id in Spielzustand.spieler:
		var s: Dictionary = Spielzustand.spieler[id]
		var f := _figur(id)
		if f == null:
			continue
		var p = _punkt(f, kam)
		if p != null:
			var nm := String(s.get("name", ""))
			draw_string(Stil.schrift_fett(), p + Vector2(-60, -18), nm, HORIZONTAL_ALIGNMENT_CENTER, 120, 14, Stil.TEXT)
	for z in _zahlen:
		var f := _figur(z["ziel"])
		if f == null:
			continue
		var p = _punkt(f, kam)
		if p == null:
			continue
		var t: float = z["alter"]
		var pos: Vector2 = p + Vector2(z["versatz"], -10.0 - t * 46.0)
		var c: Color = z["farbe"]
		c.a = clampf(1.4 - t, 0.0, 1.0)
		var f_g := 26 if String(z["text"]).ends_with("!") else 20
		draw_string_outline(Stil.schrift_fett(), pos - Vector2(30, 0), z["text"], HORIZONTAL_ALIGNMENT_CENTER, 60, f_g, 4, Color(0, 0, 0, c.a))
		draw_string(Stil.schrift_fett(), pos - Vector2(30, 0), z["text"], HORIZONTAL_ALIGNMENT_CENTER, 60, f_g, c)

func _balken(p: Vector2, anteil: float, farbe: Color, breite: float) -> void:
	var r := Rect2(p - Vector2(breite * 0.5, 12), Vector2(breite, 7))
	draw_rect(r.grow(1.5), Color("120c08"))
	draw_rect(Rect2(r.position, Vector2(r.size.x * clampf(anteil, 0, 1), r.size.y)), farbe)
