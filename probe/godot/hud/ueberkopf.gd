extends Control
## Lebensbalken und Trefferzahlen über Figuren. Liest Spielzustand (gegner, spieler, kampf_ereignis); die Figuren-Knoten
## ("Gegner_<id>", "Spieler_<id>", "Held") werden nur gelesen (Position). Erwartetes Ereignis: {ziel_id, art: "schaden"|"heilung"|"verfehlt"|"kritisch", wert}.
## Besitzer: HUD.

const HOEHE := 2.3          ## Meter über dem Fußpunkt
const MAX_ENTFERNUNG := 40.0
## Gegnername/Stufe stehen NICHT über der Figur (wie live): Stufe in Gefahrenfarbe kommt in die Tat-Pille oben (hud.gegner_aktion) bzw. ins Untersuchen.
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

## Hitsplat wie live (kampf3d.ts splat, index.html .ez-splat): Zackenfleck 34 px, ROT (#b0121a) mit dem Schaden, BLAU (#2f5fc4) mit 0
## (verfehlt/geblockt), schwarzer Rand, weiße Zahl (Inter 800, 15 px, schwarzer Schatten). Bleibt ~1,1 s an der Figur (über der Lebensleiste, Wunsch des Nutzers; live: Höhe 0,62),
## kein Aufsteigen; die letzten 25 % blenden aus; mehrere zugleich leicht versetzt ([0,−0,35,0,35] m seitlich, [0,0,3,0,3] m hoch).
const SPLAT_PUNKTE := [[32,3],[38,15],[50,8],[47,22],[61,24],[50,33],[60,44],[46,44],[48,58],[36,50],[28,61],[25,48],[11,55],[16,41],[3,36],[15,29],[6,17],[20,18],[19,5]]
const SPLAT_DAUER := 1.1
func _ereignis(e: Dictionary) -> void:
	var art := String(e.get("art", "schaden"))
	if art == "heilung":
		return   # live gibt es keinen Heil-Fleck
	var n := 0 if art == "verfehlt" else int(e.get("wert", 0))
	var id = e.get("ziel_id", "")
	var gleich := 0
	for z in _zahlen:
		if str(z["ziel"]) == str(id) and z["alter"] < 1.0:
			gleich += 1
	_zahlen.append({"ziel": id, "n": n, "alter": 0.0, "slot": gleich % 3})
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
	_zahlen = _zahlen.filter(func(z): return z["alter"] < SPLAT_DAUER)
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
		var sl: int = z["slot"]
		var dx: float = [0.0, -0.35, 0.35][sl]
		var dy: float = [0.0, 0.3, 0.3][sl]
		var w := f.global_position + Vector3(dx, HOEHE + 0.75 + dy, 0)   # Wunsch des Nutzers: über der Lebensleiste (live: 0,62 der Figurhöhe)
		if kam.is_position_behind(w) or kam.global_position.distance_to(w) > MAX_ENTFERNUNG:
			continue
		var p: Vector2 = get_global_transform().affine_inverse() * kam.unproject_position(w)
		var a: float = float(z["alter"]) / SPLAT_DAUER
		var alpha := 1.0 if a < 0.75 else 1.0 - (a - 0.75) / 0.25
		var n: int = z["n"]
		var fuell := Color("b0121a") if n > 0 else Color("2f5fc4")
		var pts := PackedVector2Array()
		for q in SPLAT_PUNKTE:
			pts.append(p + (Vector2(q[0], q[1]) - Vector2(32, 32)) * (34.0 / 64.0))
		fuell.a = alpha
		draw_colored_polygon(pts, fuell)
		var rand := pts.duplicate()
		rand.append(pts[0])
		draw_polyline(rand, Color(0, 0, 0, alpha), 1.6, true)
		var fn := Stil.schrift_fett()
		var txt := str(n)
		var ts := fn.get_string_size(txt, HORIZONTAL_ALIGNMENT_LEFT, -1, 15)
		var tp := p + Vector2(-ts.x * 0.5, 5.0 + 1.0)
		draw_string_outline(fn, tp, txt, HORIZONTAL_ALIGNMENT_LEFT, -1, 15, 3, Color(0, 0, 0, alpha))
		draw_string(fn, tp, txt, HORIZONTAL_ALIGNMENT_LEFT, -1, 15, Color(1, 1, 1, alpha))

func _balken(p: Vector2, anteil: float, farbe: Color, breite: float) -> void:
	var r := Rect2(p - Vector2(breite * 0.5, 12), Vector2(breite, 7))
	draw_rect(r.grow(1.5), Color("120c08"))
	draw_rect(Rect2(r.position, Vector2(r.size.x * clampf(anteil, 0, 1), r.size.y)), farbe)
