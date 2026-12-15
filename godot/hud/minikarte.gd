extends Control
## Minikarte oben rechts: kreisrunder Ausschnitt der Gegend-Karte um den Helden (Nord oben), Orts-Symbole als Goldmedaillons,
## Gegner/NPC/Spieler als Punkte, Held in der Mitte. Maske per Shader (minikarte.gdshader), Zoom-Knöpfe wie live.

const X0 := 5952.0
const Y0 := 5950.0
const BILD_PX := 1.2                       ## Bildpunkte je Feld im Kartenbild
const ZOOM := [1.6, 2.4, 3.6, 5.0]         ## Bildschirmpunkte je Feld
const GOLD := Color("d9ad55")

static var _daten: Dictionary = {}
static var _tex: Texture2D
static var _sym: Dictionary = {}
var _z := 2   # feste Zoomstufe (Live: nicht zoombar)
var _label: Label
var _angezeigt := Vector2.ZERO
var _hat := false
var _maske_gemeldet := false
var _wk: Node
var rot := 0.0   ## Drehung der Karte: oben = Blickrichtung der Kamera (wie im Live-Spiel, karteDrehen)

func _ready() -> void:
	if _daten.is_empty():
		var f := FileAccess.open("res://hud/daten/karte.json", FileAccess.READ)
		if f == null:
			print("MINIKARTE Grund: res://hud/daten/karte.json fehlt im Paket (Export-Filter *.json?)")
		if f:
			var j = JSON.parse_string(f.get_as_text())
			if j is Dictionary:
				_daten = j
		_tex = load("res://hud/bilder/karte_gegend.webp")
		if _tex == null:
			print("MINIKARTE Grund: res://hud/bilder/karte_gegend.webp fehlt im Paket")
	var m := ShaderMaterial.new()
	m.shader = load("res://hud/minikarte.gdshader")
	if m.shader == null:
		print("MINIKARTE Grund: minikarte.gdshader lässt sich nicht laden")
	material = m
	# Wie das Original (motor.ts karteZeichnen): die Welt von oben, ohne Dächer und Figuren – live aus der 3D-Welt; ohne Welt das gebackene Kartenbild
	_wk = load("res://hud/webkarte.gd").new()
	_wk.nur_textur = true
	add_child(_wk)

## Klick/Tipp auf die Karte: Weltpunkt unter dem Finger (Drehung und Zoom zurückgerechnet) → dorthin laufen (wie im Web: karteKlick)
func _gui_input(ev: InputEvent) -> void:
	var p := Vector2.INF
	if ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
		p = ev.position
	if p == Vector2.INF:
		return
	var w := karte_zu_welt(p)
	if w != Vector2.INF:
		accept_event()
		Netz.gehe_zu(w)

## Bildpunkt in der Karte (lokal) → Godot-Welt (Felder, wie Spielzustand.held.pos); INF = außerhalb des Kreises
func karte_zu_welt(p: Vector2) -> Vector2:
	var m := size * 0.5
	if p.distance_to(m) > size.x * 0.5:
		return Vector2.INF
	var mitte := _angezeigt if _hat else _held_welt()
	var r := rot
	if _wk != null and _wk.hat_bild():
		mitte = _wk.bild_held + Vector2(5952, 4960)
		r = -PI * 0.5 - atan2(_wk.bild_vor.y, _wk.bild_vor.x)
	var welt := mitte + (p - m).rotated(-r) / float(ZOOM[_z])
	return welt - Vector2(5952, 4960)

func _knopf(p: Control, t: String, pos: Vector2, d: int) -> void:
	var b := Button.new()
	b.text = t
	b.focus_mode = Control.FOCUS_NONE
	b.size = Vector2(24, 24)
	b.position = pos
	b.theme_type_variation = "KarteKnopf"
	b.pressed.connect(func():
		_z = clampi(_z + d, 0, ZOOM.size() - 1)
		queue_redraw())
	p.add_child(b)

func _process(dt: float) -> void:
	# Maske einheitenfrei in logischen Viewport-Koordinaten (Anteil des Bildschirms + Radius), folgt Skalierung/Position der Oberfläche.
	# Unplausible Lage (Mitte außerhalb des Bildes, Radius ~0): keine Maske statt alles auszublenden.
	var xf := get_screen_transform()
	var sm := material as ShaderMaterial
	var vr := get_viewport().get_visible_rect().size
	var g := get_global_transform_with_canvas()
	var mitte: Vector2 = g * (size * 0.5)
	var rad: float = size.x * 0.5 * g.get_scale().x
	var plausibel := vr.x > 1.0 and vr.y > 1.0 and Rect2(Vector2.ZERO, vr).has_point(mitte) and rad > 4.0
	if not plausibel and not _maske_gemeldet:
		_maske_gemeldet = true
		print("MINIKARTE Grund: Maske unplausibel (Mitte=%s Radius=%s Bild=%s) – ohne Maske" % [mitte, rad, vr])
	sm.set_shader_parameter("mitte_uv", mitte / vr if vr.x > 1.0 and vr.y > 1.0 else Vector2(0.5, 0.5))
	sm.set_shader_parameter("ansicht", vr)
	sm.set_shader_parameter("radius_l", rad if plausibel else 100000.0)
	# Held-Position jedes Bild sanft nachführen
	var ziel := _held_welt()
	if not _hat:
		_angezeigt = ziel
		_hat = true
	else:
		var d := ziel - _angezeigt
		_angezeigt = ziel if d.length() > 80.0 else _angezeigt + d * minf(1.0, dt * 12.0)
	# Kamera-Blickrichtung auf der Bodenebene → Karte so drehen, dass „oben“ = Blickrichtung (Nord wandert mit)
	var kam := get_viewport().get_camera_3d()
	if kam != null:
		var f := -kam.global_transform.basis.z
		var ziel_rot := -PI * 0.5 - atan2(f.z, f.x)
		rot = lerp_angle(rot, ziel_rot, minf(1.0, dt * 14.0))
	if _wk != null and is_instance_valid(_wk) and _wk.get("_cam") != null:
		var px := int(size.x * xf.get_scale().x)
		_wk.aktiv_setzen(get_viewport().get_camera_3d() != null, size.x / ZOOM[_z], px)
	queue_redraw()

## Ziele der verfolgten Quest, höchstens einmal je Sekunde neu gerechnet (Netz.verfolgt_ziele)
var _ziele: Array = []
var _ziele_ms := -100000
func _quest_ziele() -> Array:
	if Time.get_ticks_msec() - _ziele_ms > 1000:
		_ziele_ms = Time.get_ticks_msec()
		_ziele = Netz.verfolgt_ziele() if Netz.has_method("verfolgt_ziele") else []
	return _ziele

func _held_welt() -> Vector2:
	var ich := Vector2(6448, 6437.5)
	if _daten.has("ich"):
		ich = Vector2(_daten.ich[0], _daten.ich[1])
	var hp = Spielzustand.held.get("pos", null)
	if hp is Vector2:
		var w: Vector2 = hp + Vector2(5952, 4960)
		if Rect2(5952, 4960, 2400, 3168).has_point(w) and w.y > 5900:
			return w
	return ich

func _symbol(s: String) -> Texture2D:
	if not _sym.has(s):
		var p := "res://hud/bilder/karte/%s.webp" % s
		_sym[s] = load(p) if ResourceLoader.exists(p) else null
	return _sym[s]

func _draw() -> void:
	var m := size * 0.5
	var rad := size.x * 0.5
	draw_rect(Rect2(Vector2.ZERO, size), Color("1d3a18"))
	if _tex == null or _daten.is_empty():
		return
	var z: float = ZOOM[_z]
	var mitte := _angezeigt if _hat else _held_welt()
	var k := z / 1.0
	var rz := rot
	if _wk != null and _wk.hat_bild():
		# Das Kartenbild ist ein Schnappschuss (Lage und Blickrichtung des Augenblicks): Symbole mit genau dieser Lage zeichnen, sonst wandern sie gegen das Bild
		mitte = _wk.bild_held + Vector2(5952, 4960)
		rz = -PI * 0.5 - atan2(_wk.bild_vor.y, _wk.bild_vor.x)
		draw_texture_rect(_wk.tex(), Rect2(Vector2.ZERO, size), false)   # schon mit der Kamera gedreht (oben = Blickrichtung)
	else:
		draw_set_transform(m, rz, Vector2.ONE)
		draw_texture_rect(_tex, Rect2((Vector2(X0, Y0) - mitte) * k, Vector2(1500, 1000) * k), false)
		draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
	# Symbole: nur im Ausschnitt, Doppelte dicht beieinander zusammenfassen
	var gesehen: Array = []
	var d := 21.0
	for q in _daten.symbole:
		var p: Vector2 = m + ((Vector2(q.x, q.y) - mitte) * k).rotated(rz)
		if p.distance_to(m) > rad + d:
			continue
		var doppelt := false
		for g in gesehen:
			if g.distance_to(p) < d:
				doppelt = true
				break
		if doppelt:
			continue
		gesehen.append(p)
		draw_circle(p, d * 0.5 + 2.0, Color(0, 0, 0, 0.5))
		draw_circle(p, d * 0.5 + 1.0, GOLD)
		draw_circle(p, d * 0.5, Color("3a2a14"))
		var t := _symbol(String(q.s))
		if t != null:
			draw_texture_rect(t, Rect2(p - Vector2(8, 8), Vector2(16, 16)), false)
	# Gegner zuletzt und größer (rot wie im Web: 7 px mit schwarzem Ring und Leuchten), damit sie nicht unter Spielern/Symbolen verschwinden (B6).
	# Keine NPC-Punkte (Händler, Bewohner …) mehr – Wunsch des Nutzers für Build 2.0; Kartensymbole (Bank, Stationen, Skilling) bleiben.
	for gruppe in [[Spielzustand.spieler, Stil.EP, 2.5], [Spielzustand.gegner, Color("e04a3a"), 3.6]]:
		for e in gruppe[0].values():
			if bool(e.get("tot", false)):
				continue
			var q: Vector2 = m + (((e.get("pos", Vector2.ZERO) as Vector2) + Vector2(5952, 4960) - mitte) * k).rotated(rz)
			if q.distance_to(m) < rad - 4.0:
				var rr: float = gruppe[2]
				draw_circle(q, rr + 3.0, Color(gruppe[1].r, gruppe[1].g, gruppe[1].b, 0.25))
				draw_circle(q, rr + 1.4, Color(0, 0, 0, 0.8))
				draw_circle(q, rr, gruppe[1])
	# Verfolgte Quest: goldenes „!“ am Ziel, über allen Symbolen; außerhalb der Karte am Rand in Zielrichtung (Wunsch des Nutzers 15.12.)
	for zp in _quest_ziele():
		var q2: Vector2 = m + (((zp as Vector2) + Vector2(5952, 4960) - mitte) * k).rotated(rz)
		var rand := rad - 11.0
		if q2.distance_to(m) > rand:
			q2 = m + (q2 - m).normalized() * rand
		draw_circle(q2, 10.0, Color(0, 0, 0, 0.55))
		draw_circle(q2, 8.6, Color("ffd35a"))
		draw_circle(q2, 7.2, Color("3a2a14"))
		var fn := Stil.schrift_fett()
		var ts := fn.get_string_size("!", HORIZONTAL_ALIGNMENT_LEFT, -1, 15)
		var tp := q2 + Vector2(-ts.x * 0.5, 5.5)
		draw_string_outline(fn, tp, "!", HORIZONTAL_ALIGNMENT_LEFT, -1, 15, 3, Color(0, 0, 0, 0.9))
		draw_string(fn, tp, "!", HORIZONTAL_ALIGNMENT_LEFT, -1, 15, Color("ffd35a"))
	# Held: goldener Punkt mit blauem Ring
	draw_circle(m, 8.0, Color(1, 1, 1, 0.22))   # Leuchten (box-shadow 0 0 8px #fff)
	draw_arc(m, 7.3, 0, TAU, 28, Color("1a6cff"), 2.2)
	draw_circle(m, 6.2, Color.WHITE)
