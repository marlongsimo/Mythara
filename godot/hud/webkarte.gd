class_name WebKarte
extends Node
## Minikarte für die WebView-Fassung (Teil D, Darsteller-Schnittstelle `karte(rechteck, felder)`, godot/webansicht/darsteller.ts).
## Das Original (motor.ts karteZeichnen) rendert die Welt von oben, ohne Dächer und ohne Figuren, mit der Kamera gedreht
## („oben ist die Blickrichtung der Kamera“, up = (−sin g, 0, −cos g)); Marken (Läden, Todesorte, Quest) malt die Seite selbst darüber.
## Hier: ein SubViewport mit Orthokamera 200 m über dem Helden, kreisrund in das Rechteck gezeichnet, das die Seite meldet.
##
## Nachricht der Seite: {t:"karte", r:[x,y,b,h] | null, felder}
##   r      = Rechteck in CSS-Pixeln der Seite (= UIKit-Punkte); null = Karte aus
##   felder = Breite dieses Rechtecks in Weltfeldern (1 Feld = 1 m)
## Aufruf: karte_nachricht(m, seiten_breite_pkt) – seiten_breite_pkt = web.groesse_punkte().x (für die Umrechnung CSS → Bild)
## Hinweis: Das Original zeichnet die Leinwand 150 % groß (links/oben −25 %); Meldet die Seite das Rechteck des Rahmens (Kreis),
## ist felder = Breite des Kreises in Feldern, also das 1,5-fache weniger als die Leinwand (Seite rechnet: felder_rahmen = felder_leinwand / 1,5).

const EBENE_FIGUR := 2      ## Ebene (1-basiert), nur auf der Hauptkamera sichtbar: Figuren und Dächer, die die Karte nicht zeigt
const MAX_PIXEL := 384
const BILD_MS := 50         ## Kartenbild höchstens alle 50 ms (20 Bilder/s) – die Welt wird dafür ein zweites Mal gezeichnet

var _vp: SubViewport
var _cam: Camera3D
var _anzeige: TextureRect
var _rect := Rect2()
var _felder := 60.0
var _an := false
var _zeit := 0.0
var _scan := 0.0
var _gesehen := {}          ## Node-ID → true (schon auf die Figuren-Ebene gesetzt)
var _env: Environment
var _main: Node
var nur_textur := false      ## true: kein eigener Bildschirmteil, Aufrufer zeichnet tex() selbst (Minikarte im Godot-HUD)
var _hat_bild := false
var _ok := true              ## false, wenn das Kartenbild leer/schwarz ist (z. B. auf einem Gerät, das die Zweitansicht nicht liefert) → Minikarte zeigt das gebackene Kartenbild
var _pruef := 0.0

func _ready() -> void:
	_vp = SubViewport.new()
	_vp.size = Vector2i(256, 256)
	_vp.render_target_update_mode = SubViewport.UPDATE_DISABLED
	_vp.own_world_3d = false
	if get_viewport().world_3d != null:
		_vp.world_3d = get_viewport().world_3d
	_vp.transparent_bg = false
	add_child(_vp)
	_cam = Camera3D.new()
	_cam.projection = Camera3D.PROJECTION_ORTHOGONAL
	_cam.near = 1.0
	_cam.far = 600.0
	_cam.cull_mask = 1 << 0                       # nur Ebene 1: ohne Figuren und Dächer
	_vp.add_child(_cam)
	if nur_textur:
		return
	_anzeige = TextureRect.new()
	var cl := CanvasLayer.new()
	cl.layer = 5                                  # unter der durchsichtigen WebView, über der Welt
	add_child(cl)
	_anzeige.texture = _vp.get_texture()
	_anzeige.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_anzeige.stretch_mode = TextureRect.STRETCH_SCALE
	_anzeige.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var m := ShaderMaterial.new()
	m.shader = load("res://hud/webkarte.gdshader")
	_anzeige.material = m
	_anzeige.visible = false
	cl.add_child(_anzeige)

## Nachricht der Seite verarbeiten (nur t == "karte"); true = gehört dazu
func karte_nachricht(m: Dictionary, seiten_breite_pkt: float) -> bool:
	if nur_textur or str(m.get("t", "")) != "karte":
		return false
	var r = m.get("r")
	if r == null or not (r is Array) or r.size() < 4:
		_an = false
		_anzeige.visible = false
		_vp.render_target_update_mode = SubViewport.UPDATE_DISABLED
		return true
	_felder = maxf(4.0, float(m.get("felder", 60.0)))
	# CSS-Pixel der Seite → Bildkoordinaten (Fenster, dann Inhaltsskalierung)
	var fenster := Vector2(get_window().size)
	var k := fenster.x / maxf(1.0, seiten_breite_pkt)
	var inv := get_viewport().get_final_transform().affine_inverse()
	var a: Vector2 = inv * (Vector2(float(r[0]), float(r[1])) * k)
	var b: Vector2 = inv * (Vector2(float(r[0]) + float(r[2]), float(r[1]) + float(r[3])) * k)
	_rect = Rect2(a, b - a)
	_anzeige.position = _rect.position
	_anzeige.size = _rect.size
	var px := clampi(int(minf(_rect.size.x, _rect.size.y) * k * 0.9), 64, MAX_PIXEL)
	if _vp.size.x != px:
		_vp.size = Vector2i(px, px)
	_cam.size = _felder
	_an = true
	_anzeige.visible = true
	return true

var bild_held := Vector2.ZERO   ## Heldenlage (Weltfelder x/z) beim letzten Kartenbild
var bild_vor := Vector2(0, -1)   ## Blickrichtung (x/z) beim letzten Kartenbild

func _process(dt: float) -> void:
	if not _an:
		return
	_scan += dt
	if _scan > 0.8:
		_scan = 0.0
		_ebenen_setzen()
	if nur_textur and _hat_bild:
		_pruef -= dt
		if _pruef <= 0.0:
			_pruef = 5.0
			_inhalt_pruefen()
	_zeit += dt * 1000.0
	if _zeit < BILD_MS:
		return
	_zeit = 0.0
	var hk := get_viewport().get_camera_3d()
	if hk == null or hk == _cam:
		return
	var held = _held_pos(hk)
	var vor := -hk.global_transform.basis.z
	vor.y = 0.0
	if vor.length() < 0.001:
		vor = Vector3.FORWARD
	vor = vor.normalized()
	_cam.global_transform = Transform3D(Basis.looking_at(Vector3.DOWN, vor), held + Vector3(0, 200.0, 0))
	bild_held = Vector2(held.x, held.z)   # Lage des Schnappschusses: Symbole der Minikarte richten sich danach (sonst wandern sie gegen das Bild)
	bild_vor = Vector2(vor.x, vor.z)
	_cam.environment = _umgebung()
	_vp.render_target_update_mode = SubViewport.UPDATE_ONCE
	_hat_bild = true

func _hauptszene() -> Node:
	if _main != null and is_instance_valid(_main):
		return _main
	for c in [get_tree().current_scene] + get_tree().root.get_children():
		if c == null:
			continue
		if c.get("welt_mgr") != null and c.get("held") != null:
			_main = c
			return c
		for cc in c.get_children():
			if cc.get("welt_mgr") != null and cc.get("held") != null:
				_main = cc
				return cc
	return null

func _held_pos(hk: Camera3D) -> Vector3:
	var m := _hauptszene()
	if m != null:
		var h = m.get("held")
		if h is Dictionary and h.get("wurzel") is Node3D:
			return (h["wurzel"] as Node3D).global_position
	# Ersatz: Schnittpunkt der Blickachse der Kamera mit dem Boden
	var f := -hk.global_transform.basis.z
	var p := hk.global_position
	if absf(f.y) > 0.01:
		p += f * (-p.y / f.y)
	return p

## Umgebung heller und ohne Nebel (Original: Belichtung ×1,35, Himmelslicht stärker, Nebel weg – von oben sonst zu dunkel)
func _umgebung() -> Environment:
	if _env != null:
		return _env
	var we := get_viewport().world_3d.environment if get_viewport().world_3d else null
	_env = we.duplicate() if we != null else Environment.new()
	_env.fog_enabled = false
	_env.tonemap_exposure = _env.tonemap_exposure * 1.35
	_env.ambient_light_energy = maxf(_env.ambient_light_energy, 1.0) * 1.8
	return _env

## Figuren und Dächer auf die Ebene 2 legen: sie bleiben im Spiel sichtbar, die Karte zeigt sie nicht
func _ebenen_setzen() -> void:
	var m := _hauptszene()
	if m == null:
		return
	var h = m.get("held")
	if h is Dictionary and h.get("wurzel") is Node:
		_auf_ebene(h["wurzel"])
	var fv = m.get("figuren_verwalter")
	if fv != null and fv.get("knoten") is Dictionary:
		for k in fv.knoten:
			var e = fv.knoten[k]
			if e is Dictionary and e.get("fg") is Dictionary and is_instance_valid(e["fg"].get("wurzel")):
				_auf_ebene(e["fg"]["wurzel"])
	var wm = m.get("welt_mgr")
	if wm != null and wm.get("alle_daecher") is Array:
		for d in wm.alle_daecher:
			if is_instance_valid(d):
				_auf_ebene(d)

func _auf_ebene(n: Node) -> void:
	var id := n.get_instance_id()
	if _gesehen.has(id):
		return
	_gesehen[id] = true
	_ebene_rekursiv(n)

func _ebene_rekursiv(n: Node) -> void:
	if n is VisualInstance3D:
		(n as VisualInstance3D).layers = 1 << (EBENE_FIGUR - 1)
	for c in n.get_children():
		_ebene_rekursiv(c)

## Für das Godot-HUD (nur_textur): Karte an/aus, Breite in Feldern, Bildgröße in Pixeln
func aktiv_setzen(an: bool, felder: float, px: int) -> void:
	_an = an
	_felder = maxf(4.0, felder)
	_cam.size = _felder
	px = clampi(px, 64, MAX_PIXEL)
	if _vp.size.x != px:
		_vp.size = Vector2i(px, px)
	if not an:
		_vp.render_target_update_mode = SubViewport.UPDATE_DISABLED

## Prüft in 8×8 Stichproben, ob das Kartenbild Inhalt hat; sonst fällt die Minikarte auf das gebackene Bild zurück
func _inhalt_pruefen() -> void:
	var t := _vp.get_texture()
	var img: Image = t.get_image() if t != null else null
	if img == null or img.is_empty():
		_ok = false
		return
	img.resize(8, 8, Image.INTERPOLATE_NEAREST)
	var summe := 0.0
	for y in 8:
		for x in 8:
			var c := img.get_pixel(x, y)
			summe += c.a * (c.r + c.g + c.b)
	_ok = summe > 0.5

func hat_bild() -> bool:
	return _hat_bild and _an and _ok

func tex() -> Texture2D:
	return _vp.get_texture()
