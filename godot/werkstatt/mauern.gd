extends Node3D
## Mauern, Palisaden und Zäune lückenlos (Wunsch des Nutzers 15.12.): Teil-Enden rasten beim Setzen und Verschieben an freien Enden
## anderer Teile ein (auch Ecken, Tore, Türme, Pfosten), die Drehung wird übernommen. Offene Enden zeigt ein roter Punkt.
## Gilt für alle Baukasten-Teile der Gruppe „Mauern & Zäune“ (Bibliothek raster.laenge: Länge entlang x, Ursprung Mitte).
## Ein gerades Teil hat zwei Enden (±laenge/2 auf x), Ecke, Turm und Pfosten haben vier (auch ±laenge/2 auf z).

const FANG := 1.3        ## so nah (m) muss das Teil an einem freien Ende sein, damit es einrastet
const BERUEHRT := 0.2    ## Enden näher als das gelten als verbunden

var w
var _punkte: MultiMeshInstance3D
var _an := true

func _init(werkstatt) -> void:
	w = werkstatt

func _ready() -> void:
	_punkte = MultiMeshInstance3D.new()
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	var sm := SphereMesh.new()
	sm.radius = 0.22
	sm.height = 0.44
	mm.mesh = sm
	_punkte.multimesh = mm
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.albedo_color = Color(1.0, 0.15, 0.1)
	m.no_depth_test = true
	_punkte.material_override = m
	_punkte.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_punkte)

## Ist das ein Teil, das einrastet?
func ist_reihe(typ: String) -> bool:
	var b: Dictionary = w.bib.get(typ, {})
	return String(b.get("gruppe", "")) == "Mauern & Zäune" and float((b.get("raster", {}) as Dictionary).get("laenge", 0.0)) > 0.0

static func _vier_seiten(typ: String) -> bool:
	return "ecke" in typ or "turm" in typ or "pfosten" in typ

## Enden eines Teils in lokalen Koordinaten: [[Punkt, Richtungswinkel in Grad]]
func _enden_lokal(typ: String) -> Array:
	var l := float(w.bib[typ]["raster"]["laenge"]) * 0.5
	var aus := [[Vector2(l, 0), 0.0], [Vector2(-l, 0), 180.0]]
	if _vier_seiten(typ):
		aus.append([Vector2(0, l), 90.0])
		aus.append([Vector2(0, -l), 270.0])
	return aus

## Lokal -> Region (x nach Osten, y nach Süden wie die Einträge); dreh in Grad wie modelle.platzieren (rotation.y = -dreh)
static func _drehen(v: Vector2, dreh: float) -> Vector2:
	var r := deg_to_rad(dreh)
	return Vector2(v.x * cos(r) - v.y * sin(r), v.x * sin(r) + v.y * cos(r))

## Enden eines Eintrags in Regionskoordinaten: [[Punkt, Richtung (Einheitsvektor)]]
func enden(e: Dictionary) -> Array:
	var typ := String(e["objekt"])
	var s := float(e.get("s", 1.0))
	var d := float(e.get("dreh", 0.0))
	var mitte := Vector2(float(e["x"]), float(e["y"]))
	var aus := []
	for en in _enden_lokal(typ):
		aus.append([mitte + _drehen(en[0] * s, d), Vector2.from_angle(deg_to_rad(float(en[1]) + d))])
	return aus

## Alle Enden der übrigen Teile (ohne die Einträge in ohne), die frei sind
func _freie_enden(ohne: Array) -> Array:
	var alle := []
	for o in w.objekte:
		if o in ohne or not ist_reihe(String(o.get("objekt", ""))):
			continue
		for en in enden(o):
			alle.append(en)
	var frei := []
	for i in alle.size():
		var p: Vector2 = alle[i][0]
		var zu := false
		for j in alle.size():
			if i != j and p.distance_to(alle[j][0]) < BERUEHRT:
				zu = true
				break
		if not zu:
			frei.append(alle[i])
	return frei

## Das Teil e (roh: Lage unter der Maus, gewünschte Drehung) an das nächste freie Ende setzen. Gibt den neuen Eintrag zurück
## (Kopie) oder e unverändert, wenn kein Ende nah genug ist. ohne = Einträge, die nicht zählen (das Teil selbst beim Ziehen).
func einrasten(e: Dictionary, ohne: Array = []) -> Dictionary:
	var typ := String(e.get("objekt", ""))
	if not ist_reihe(typ):
		return e
	var roh := Vector2(float(e["x"]), float(e["y"]))
	var s := float(e.get("s", 1.0))
	var best := {}
	var best_ab := FANG
	for q in _freie_enden(ohne):
		var qp: Vector2 = q[0]
		if qp.distance_to(roh) > FANG + float(w.bib[typ]["raster"]["laenge"]) * s:
			continue
		var ziel_winkel := rad_to_deg((q[1] as Vector2).angle()) + 180.0   # das Ende des neuen Teils zeigt zurück
		for en in _enden_lokal(typ):
			var d := fposmod(ziel_winkel - float(en[1]), 360.0)
			d = snappedf(d, 0.01)
			var mitte: Vector2 = qp - _drehen(en[0] * s, d)
			# beim Einrasten zählt, wie nah das passende Ende des Teils schon war (nicht die Mitte): so greift es auch bei langen Toren
			var ab := (roh + _drehen(en[0] * s, float(e.get("dreh", 0.0)))).distance_to(qp)
			ab = minf(ab, mitte.distance_to(roh))
			if ab < best_ab:
				best_ab = ab
				best = {"x": snappedf(mitte.x, 0.01), "y": snappedf(mitte.y, 0.01), "dreh": d}
	if best.is_empty():
		return e
	var k := e.duplicate(true)
	k["x"] = best["x"]
	k["y"] = best["y"]
	if is_zero_approx(fposmod(float(best["dreh"]), 360.0)):
		k.erase("dreh")
	else:
		k["dreh"] = best["dreh"]
	return k

## Offene Enden für die Anzeige: bei geraden Teilen jedes freie Ende; Ecke, Turm und Pfosten gelten als offen,
## wenn weniger als zwei ihrer Seiten verbunden sind (zwei freie Seiten einer Ecke sind normal)
func offene_enden() -> Array:
	var teile := []
	var alle := []
	for o in w.objekte:
		if not ist_reihe(String(o.get("objekt", ""))):
			continue
		var en := enden(o)
		teile.append([o, en])
		for e in en:
			alle.append(e[0])
	var aus := []
	for t in teile:
		var frei := []
		for e in t[1]:
			var n := 0
			for p in alle:
				if (p as Vector2).distance_to(e[0]) < BERUEHRT:
					n += 1
			if n <= 1:   # nur das eigene Ende
				frei.append(e)
		if _vier_seiten(String(t[0]["objekt"])):
			if t[1].size() - frei.size() < 2:
				aus.append([Vector2(float(t[0]["x"]), float(t[0]["y"])), Vector2.ZERO])
		else:
			aus.append_array(frei)
	return aus

## Offene Enden als rote Punkte (nach jeder Änderung und beim Laden einer Region)
func zeigen() -> void:
	if _punkte == null:
		return
	var frei := offene_enden() if _an else []
	var mm := _punkte.multimesh
	mm.instance_count = frei.size()
	for i in frei.size():
		var p: Vector2 = frei[i][0]
		var x: float = w.ox + p.x
		var z: float = w.oz + p.y
		mm.set_instance_transform(i, Transform3D(Basis(), Vector3(x, w.haupt._h(x, z) + 0.6, z)))

func sichtbar(an: bool) -> void:
	_an = an
	zeigen()
