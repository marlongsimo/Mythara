extends Node
## Türen begehbarer Häuser schwingen auf (Auftrag des Nutzers 15.12.): kommt der eigene Held oder eine andere Figur bis _nah Meter an eine Tür, dreht sich der
## Flügel in _dauer Sekunden weich auf und schließt wieder, wenn niemand mehr da ist. Nur Darstellung: kein Server, keine Sperre, der Durchgang bleibt frei.
## Daten: haus/bauten/bauten.json „tueren“ (haus/bauten_klar.py tueren_daten): angel [x, 0, z] in Hauskoordinaten, breite, hoehe, richtung (+1/-1), auf (Grad).
## welt.gd legt die Flügel beim Chunk-Aufbau an (sie hängen am Chunk und verschwinden mit ihm). Sparsam: geprüft wird nur alle _pruef Sekunden und nur
## Türen im Umkreis _sicht um den Helden; gedreht werden nur Flügel, die sich gerade bewegen. Besitzer: Godot-Spiel.
var _nah := clampf(Werte.zahl("weltbild.tueren_nah", 2.5), 1, 6)
var _dauer := clampf(Werte.zahl("weltbild.tueren_dauer", 0.4), 0.1, 2)
var _pruef := clampf(Werte.zahl("weltbild.tueren_pruef", 0.15), 0.05, 0.5)
var _sicht := clampf(Werte.zahl("weltbild.tueren_sicht", 40.0), 15, 75)
const HOLZ := Color("6e4a2a")
const LEISTE := Color("4a3a2c")

var haupt: Node
var liste: Array = []          ## {p: Node3D (Drehpunkt), auf: Grad, a: 0..1 (offen), ziel: 0/1, pos: Vector3 (Türmitte, Welt)}
var _zeit := 0.0
var _mat_holz: StandardMaterial3D
var _mat_leiste: StandardMaterial3D
var _meshes := {}

func _ready() -> void:
	_mat_holz = StandardMaterial3D.new()
	_mat_holz.albedo_color = HOLZ
	_mat_holz.roughness = 0.9
	_mat_leiste = StandardMaterial3D.new()
	_mat_leiste.albedo_color = LEISTE
	_mat_leiste.roughness = 0.9

## Flügel eines Hauses anlegen: xf = Lage des Hauses (wie die Hülle), daten = pl["tueren"].
## Zwei Formen: aus dem Hausplan (breite, hoehe, richtung: Flügel wird hier gebaut) oder Hülle mit Türblatt (modell, dreh, zu; Welt #535).
func anlegen(wurzel: Node3D, xf: Transform3D, daten: Array) -> void:
	for t in daten:
		var a: Array = t.get("angel", [0, 0, 0])
		var p := Node3D.new()
		p.transform = xf * Transform3D(Basis(Vector3.UP, deg_to_rad(float(t.get("dreh", 0.0)))), Vector3(float(a[0]), float(a[1]), float(a[2])))
		var mitte_lokal := Vector3.ZERO
		if t.has("modell"):
			var blatt: Node3D = haupt.inst_sicher("res://modelle/" + String(t["modell"])) if haupt != null and haupt.has_method("inst_sicher") else null
			if blatt == null:
				continue
			p.add_child(blatt)
			mitte_lokal = Vector3(0.48, 0.0, 0.0)   # Blatt 0,97 m entlang +x
		else:
			var br := float(t.get("breite", 1.0))
			var ho := float(t.get("hoehe", 2.0))
			var ri := float(t.get("richtung", 1))
			var fl := MeshInstance3D.new()
			fl.mesh = _mesh(br, ho, 0.05)
			fl.material_override = _mat_holz
			fl.position = Vector3(ri * br * 0.5, ho * 0.5, 0.0)
			p.add_child(fl)
			for yy in [0.22, 0.72]:   # zwei Querleisten wie die Türen in bauten_klar.py
				var l := MeshInstance3D.new()
				l.mesh = _mesh(br - 0.08, 0.09, 0.03)
				l.material_override = _mat_leiste
				l.position = Vector3(ri * br * 0.5, ho * yy, 0.035)
				p.add_child(l)
			mitte_lokal = Vector3(ri * br * 0.5, 0.0, 0.0)
		wurzel.add_child(p)
		if bool(t.get("zu", false)):
			continue   # Haus nicht begehbar: Tür bleibt geschlossen
		dazu(p, float(t.get("auf", 95.0)), _nah, p.transform * mitte_lokal)

## Einen drehbaren Flügel anmelden (Haustür oder Tor): p = Drehpunkt (dreht um seine senkrechte Achse), auf = Grad, nah = Abstand (m), mitte = Bezugspunkt (Welt)
func dazu(p: Node3D, auf: float, nah: float, mitte: Vector3) -> void:
	liste.append({"p": p, "auf": auf, "a": 0.0, "ziel": 0.0, "pos": mitte, "nah": nah})

func _mesh(b: float, h: float, d: float) -> BoxMesh:
	var k := "%.2f_%.2f_%.2f" % [b, h, d]
	if not _meshes.has(k):
		var m := BoxMesh.new()
		m.size = Vector3(b, h, d)
		_meshes[k] = m
	return _meshes[k]

## Fußpunkte aller Figuren, die Türen öffnen (eigener Held, Mitspieler, NPCs, Gegner)
func _figuren() -> Array:
	var aus: Array = []
	if haupt == null:
		return aus
	var h = haupt.get("held")
	if h is Dictionary and h.get("wurzel") is Node3D and is_instance_valid(h["wurzel"]):
		aus.append((h["wurzel"] as Node3D).global_position)
	var fv = haupt.get("figuren_verwalter")
	if fv != null:
		var kn = fv.get("knoten")
		if kn is Dictionary:
			for n in kn:
				var fg = (kn[n] as Dictionary).get("fg")
				if fg is Dictionary and fg.get("wurzel") is Node3D and is_instance_valid(fg["wurzel"]):
					aus.append((fg["wurzel"] as Node3D).global_position)
	return aus

func _process(dt: float) -> void:
	if liste.is_empty():
		return
	_zeit += dt
	if _zeit >= _pruef:
		_zeit = 0.0
		liste = liste.filter(func(t): return is_instance_valid(t["p"]))
		var figs := _figuren()
		var mitte: Vector3 = figs[0] if not figs.is_empty() else Vector3(INF, 0, INF)
		for t in liste:
			var tp: Vector3 = t["pos"]
			if Vector2(tp.x - mitte.x, tp.z - mitte.z).length() > _sicht:
				t["ziel"] = 0.0
				continue
			var nah := false
			for f in figs:
				if Vector2(tp.x - (f as Vector3).x, tp.z - (f as Vector3).z).length() <= float(t["nah"]):
					nah = true
					break
			t["ziel"] = 1.0 if nah else 0.0
	var schritt := dt / _dauer
	for t in liste:
		var a: float = t["a"]
		var z: float = t["ziel"]
		if is_equal_approx(a, z):
			continue
		a = move_toward(a, z, schritt)
		t["a"] = a
		if is_instance_valid(t["p"]):
			var w := a * a * (3.0 - 2.0 * a)   # weich an- und auslaufen
			_drehen(t, w)

## Drehung um die senkrechte Achse am Drehpunkt; die Grundlage (Lage des Hauses) bleibt
func _drehen(t: Dictionary, w: float) -> void:
	var p: Node3D = t["p"]
	if not p.has_meta("grund"):
		p.set_meta("grund", p.transform.basis)
	var b0: Basis = p.get_meta("grund")
	p.transform.basis = b0 * Basis(Vector3.UP, deg_to_rad(float(t["auf"]) * w))
