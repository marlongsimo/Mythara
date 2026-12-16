extends Node3D
## Etappe 2, Lichtergrotte als Raum in der Spielwelt (Web: client/src/welt3d/grotteimraum.ts). Der Server rechnet alles (server/src/grotte.ts);
## hier nur die beweglichen Dinge eines Durchgangs: Seelenlichter, Irrwische, der leuchtende Bindestein und der Schein der Laternen.
## Felsen, Becken, Steine und Laternen stehen als Weltobjekte im Raum (Welt-Rolle, lichtergrotte.py).
## Stellen kommen als Feldwerte: Godot-Feld = Feld + karte.ox/oy − Netz.URSPRUNG. Antippen eines Irrwischs → {t:grotte, tat:tippe, i}.

## Farben der Lichtarten wie im Web (grotteimraum.ts FARBE)
const FARBE := {"irrlicht": Color("c9ffe0"), "nebellicht": Color("6fe0c8"), "mondlicht": Color("cfe3ff"), "sternlicht": Color("ffe9a8")}
const LATERNE := Color("ffb347")
const STEIN := Color("7fe0a8")
const WISCH := Color("6a6a50")
## Tippweite für Irrwische (Bildpunkte)
const WISCH_TIPP := 60.0

var haupt: Node
var _karte: Dictionary = {}
var _stand: Dictionary = {}
var _lichter := {}        # id -> Node3D
var _laternen: Array = [] # [{schein: MeshInstance3D, aus: MeshInstance3D}]
var _stein: Node3D
var _vorlauf: Node3D
var _wische: Array = []   # Node3D je Irrwisch
var _zeit := 0.0
static var _schein_tex: Texture2D

func starten(h: Node) -> void:
	haupt = h
	Spielzustand.grotte_geaendert.connect(_neu)

func _neu() -> void:
	var g: Dictionary = Spielzustand.grotte
	var an: bool = bool(g.get("laeuft", false)) and bool(g.get("welt", false))
	if not an:
		_abbauen()
		return
	var k: Dictionary = g.get("karte", {})
	if k != _karte:
		_abbauen()
		_karte = k
		_aufbauen()
	_stand = g.get("stand", {}) if g.get("stand") is Dictionary else {}
	_setzen()

## Godot-Stelle eines Feldes (x, y) der Grotte
func welt(x: float, y: float) -> Vector3:
	var gx := x + float(_karte.get("ox", 0)) - Netz.URSPRUNG
	var gz := y + float(_karte.get("oy", 0)) - Netz.URSPRUNG
	return Vector3(gx, _hoehe(gx, gz), gz)

func _hoehe(x: float, z: float) -> float:
	if haupt != null and "gelaende_obj" in haupt and haupt.gelaende_obj != null and haupt.gelaende_obj.has_method("hoehe_bei"):
		return haupt.gelaende_obj.hoehe_bei(x, z)
	return 0.0

func _aufbauen() -> void:
	_laternen = []
	for l in _karte.get("laternen", []):
		var p := welt(float(l[0]), float(l[1]))
		var sch := _schein(LATERNE, 2.4)
		sch.position = p + Vector3(0, 0.8, 0)
		add_child(sch)
		var aus := _kugel(Color("3a3a3a"), 0.16, false)
		aus.position = p + Vector3(0, 0.9, 0)
		aus.visible = false
		add_child(aus)
		_laternen.append({"schein": sch, "aus": aus})
	_stein = Node3D.new()
	var ring := _ring(STEIN, 0.75)
	_stein.add_child(ring)
	var ss := _schein(STEIN, 2.6)
	ss.position.y = 0.6
	_stein.add_child(ss)
	_stein.visible = false
	add_child(_stein)
	_vorlauf = _ring(STEIN, 0.6)
	_vorlauf.visible = false
	add_child(_vorlauf)

func _abbauen() -> void:
	for c in get_children():
		c.queue_free()
	_lichter.clear()
	_laternen = []
	_wische = []
	_stein = null
	_vorlauf = null
	_karte = {}
	_stand = {}

func _setzen() -> void:
	if _stand.is_empty() or _stein == null:
		return
	var L: Array = _stand.get("laternen", [])
	for i in mini(L.size(), _laternen.size()):
		var l: Dictionary = L[i]
		var f := clampf(float(l.get("h", 0)) / 100.0, 0.0, 1.0)
		var aus: bool = bool(l.get("aus", false))
		var e: Dictionary = _laternen[i]
		e["schein"].visible = not aus
		e["aus"].visible = aus
		e["schein"].scale = Vector3.ONE * (0.5 + 0.9 * f)
		e["schein"].material_override.albedo_color.a = 0.25 + 0.5 * f
	var st: Array = _karte.get("steine", [])
	var si := int(_stand.get("stein", -1))
	_stein.visible = si >= 0 and si < st.size()
	if _stein.visible:
		_stein.position = welt(float(st[si][0]), float(st[si][1])) + Vector3(0, 0.05, 0)
	var vi := int(_stand.get("vorlauf", -1))
	_vorlauf.visible = vi >= 0 and vi < st.size()
	if _vorlauf.visible:
		_vorlauf.position = welt(float(st[vi][0]), float(st[vi][1])) + Vector3(0, 0.05, 0)
	var da := {}
	for l in _stand.get("lichter", []):
		var i := int(l.get("i", 0))
		da[i] = true
		var n: Node3D = _lichter.get(i)
		if n == null:
			n = _licht(String(l.get("a", "")), bool(l.get("g", false)))
			add_child(n)
			_lichter[i] = n
		n.set_meta("p", welt(float(l.get("x", 0)), float(l.get("y", 0))) + Vector3(0, 0.7, 0))
		n.set_meta("i", i)
		n.scale = Vector3.ONE * clampf(float(l.get("r", 8)) / 8.0, 0.3, 1.0)
	for i in _lichter.keys():
		if not da.has(i):
			_lichter[i].queue_free()
			_lichter.erase(i)
	var W: Array = _stand.get("wische", [])
	while _wische.size() < W.size():
		var w := _wisch()
		add_child(w)
		_wische.append(w)
	for i in _wische.size():
		var w: Node3D = _wische[i]
		w.visible = i < W.size()
		if w.visible:
			var li := int(W[i].get("l", 0))
			var lt: Array = _karte.get("laternen", [])
			if li >= 0 and li < lt.size():
				w.set_meta("p", welt(float(lt[li][0]), float(lt[li][1]) + 1.4) + Vector3(0, 0.6, 0))
	_bewegen()

func _process(dt: float) -> void:
	if _karte.is_empty():
		return
	_zeit += dt
	_bewegen()

## Lichter schweben, Irrwische kreisen um ihre Laterne, der Vorlauf-Stein pulsiert
func _bewegen() -> void:
	for i in _lichter:
		var n: Node3D = _lichter[i]
		if n.has_meta("p"):
			n.position = n.get_meta("p") + Vector3(0, sin(_zeit * 3.0 + float(i)) * 0.15, 0)
	for w in _wische:
		if w.visible and w.has_meta("p"):
			w.position = w.get_meta("p") + Vector3(sin(_zeit * 2.0) * 0.5, sin(_zeit * 5.0) * 0.08, cos(_zeit * 2.4) * 0.3)
	if _vorlauf != null and _vorlauf.visible:
		var m: StandardMaterial3D = _vorlauf.material_override
		m.albedo_color.a = 0.35 + 0.25 * sin(_zeit * 6.0)

## Tipp auf einen Irrwisch → verscheuchen. true = verarbeitet
func antippen(bild: Vector2, kamera: Camera3D) -> bool:
	if _wische.is_empty() or kamera == null:
		return false
	var best := -1
	var bd := Werte.zahl("tipp.irrwisch", WISCH_TIPP)
	for i in _wische.size():
		var w: Node3D = _wische[i]
		if not w.visible or kamera.is_position_behind(w.global_position):
			continue
		var d := kamera.unproject_position(w.global_position).distance_to(bild)
		if d < bd:
			bd = d
			best = i
	if best < 0:
		return false
	Netz.grotte_senden({"tat": "tippe", "i": best})
	return true

## Anzahl sichtbarer Dinge (für Tests)
func zaehlen() -> Dictionary:
	var w := 0
	for x in _wische:
		if x.visible:
			w += 1
	var aus := 0
	for l in _laternen:
		if l["aus"].visible:
			aus += 1
	return {"lichter": _lichter.size(), "wische": w, "laternen": _laternen.size(), "aus": aus, "stein": _stein != null and _stein.visible, "vorlauf": _vorlauf != null and _vorlauf.visible}

# ───── Bausteine ─────
func _mat(farbe: Color, schein := true) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.albedo_color = farbe
	if schein:
		m.emission_enabled = true
		m.emission = farbe
	return m

func _kugel(farbe: Color, r: float, schein := true) -> MeshInstance3D:
	var m := MeshInstance3D.new()
	var k := SphereMesh.new()
	k.radius = r
	k.height = r * 2.0
	k.radial_segments = 12
	k.rings = 6
	m.mesh = k
	m.material_override = _mat(farbe, schein)
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return m

## Weicher Lichtschein als Billboard (keine neue Lichtquelle, wie im Web)
func _schein(farbe: Color, groesse: float) -> MeshInstance3D:
	if _schein_tex == null:
		var gr := Gradient.new()
		gr.set_color(0, Color(1, 1, 1, 1))
		gr.set_color(1, Color(1, 1, 1, 0))
		gr.add_point(0.35, Color(1, 1, 1, 0.45))
		var t := GradientTexture2D.new()
		t.gradient = gr
		t.fill = GradientTexture2D.FILL_RADIAL
		t.fill_from = Vector2(0.5, 0.5)
		t.fill_to = Vector2(1.0, 0.5)
		t.width = 64
		t.height = 64
		_schein_tex = t
	var m := MeshInstance3D.new()
	var q := QuadMesh.new()
	q.size = Vector2(groesse, groesse)
	m.mesh = q
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	mat.no_depth_test = true
	mat.albedo_texture = _schein_tex
	mat.albedo_color = Color(farbe, 0.6)
	m.material_override = mat
	m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return m

func _ring(farbe: Color, r: float) -> MeshInstance3D:
	var m := MeshInstance3D.new()
	var t := TorusMesh.new()
	t.inner_radius = r - 0.1
	t.outer_radius = r
	m.mesh = t
	var mat := _mat(farbe)
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.material_override = mat
	return m

func _licht(art: String, gesperrt: bool) -> Node3D:
	var n := Node3D.new()
	var f: Color = FARBE.get(art, Color.WHITE)
	n.add_child(_schein(f, 1.1))
	n.add_child(_kugel(f, 0.11 if gesperrt else 0.15))
	if gesperrt:   # zu hohe Stufe: mit Rahmen, wie im Web
		var r := _ring(Color.WHITE, 0.2)
		r.rotation.x = PI / 2
		n.add_child(r)
	return n

func _wisch() -> Node3D:
	var n := Node3D.new()
	n.add_child(_schein(Color("8a8a50"), 1.4))
	var k := _kugel(WISCH, 0.3, false)
	k.scale = Vector3(1.3, 1.0, 1.0)
	n.add_child(k)
	for s in [-1, 1]:
		var a := _kugel(Color("222222"), 0.06, false)
		a.position = Vector3(0.13 * s, 0.05, 0.26)
		n.add_child(a)
	return n
