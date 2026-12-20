extends Node3D
## Geschosse der Kampfwelt (Pfeil, Bolzen, Zauber-, Feuerkugel): Spielzustand.geschosse = {id: {art, pos: Vector2 (Godot-Felder)}}.
## Der Server rechnet sie; hier wird nur gezeichnet: gleitet weich zur Stelle, zeigt in Flugrichtung, Kugeln pulsieren
## (wie welt3d/geschosse3d.ts, vereinfacht). Verschwindet ein Geschoss beim Server, verlischt es nach kurzer Zeit.

const Flug := preload("res://skripte/flugbahnen.gd")
const MAX_FLUEGE := 64
var regeln := Flug.laden()
var fluege: Array[Dictionary] = []
var _pruefer: Node
var _modelle := {}

const HOEHE := 1.05
var haupt: Node
var gel
var da := {}      # id -> {"w": Node3D, "pos": Vector2, "weg": float}

func starten(h: Node) -> void:
	haupt = h
	gel = h.gelaende_obj
	name = "Geschosse"
	_pruefer = preload("res://figuren/effekte.gd").new()
	_pruefer.set_process(false)
	add_child(_pruefer)
	Spielzustand.kampf_ereignis.connect(_hieb)

func _ziel(id: int) -> Dictionary:
	if Spielzustand.held.get("id") == id:
		return Spielzustand.held
	return Spielzustand.spieler.get(id, Spielzustand.gegner.get(id, {}))

func _hieb(e: Dictionary) -> void:
	# Helden und Mitspieler haben bereits echte Geschosse in z.g.
	if e.get("art") != "hieb" or fluege.size() >= MAX_FLUEGE:
		return
	var ziel = e.get("ziel")
	if not (ziel is int or ziel is float) or ziel < 0 or int(ziel) != ziel:
		return
	var quelle: Dictionary = Spielzustand.gegner.get(int(e.get("ziel_id", -1)), {})
	var r: Dictionary = regeln.gegner.get(quelle.get("art", ""), {})
	var von = quelle.get("pos")
	var bis = _ziel(int(ziel)).get("pos")
	if r.is_empty() or not von is Vector2 or not bis is Vector2 or not von.is_finite() or not bis.is_finite():
		return
	var distanz: float = von.distance_to(bis)
	if distanz < 0.01 or distanz > 100.0:
		return
	# Lokaler Abwurfpunkt (+Z nach vorne). Bei Nahdistanz nicht über das Ziel springen.
	var vor := minf(float(r.get("vorne", 0.0)), distanz * 0.6)
	var dauer := clampf((distanz - vor) / float(r.get("tempo", 14.0)), 0.05, float(r.get("lebenszeit", 1.5)))
	var seitlich := Vector3(von.y - bis.y, 0, bis.x - von.x).normalized()
	var start := _ort(von, float(r.get("hoehe", HOEHE)))
	start += Vector3(seitlich.z, 0, -seitlich.x) * vor - seitlich * float(r.get("seite", 0.0))
	var versatz := Vector3.UP * float(r.get("bogen", 0.0)) + seitlich * float(r.get("drift", 0.0))
	# Positionen beim Hieb merken, auch wenn das Ziel danach aus der Sicht verschwindet.
	fluege.append({"zeit": -float(r.get("bei", 0.0)), "dauer": dauer, "regel": r, "w": null,
		"von": start, "bis": _ort(bis, float(r.get("zielhoehe", HOEHE))),
		"versatz": versatz, "karte": gel})

func _ort(p: Vector2, hoehe: float) -> Vector3:
	return Vector3(p.x, gel.steh_hoehe(p.x, p.y) + hoehe, p.y)

func _szene(pfad: String) -> PackedScene:
	if _modelle.has(pfad):
		return _modelle[pfad]
	_modelle[pfad] = null
	if not ResourceLoader.exists(pfad):
		return null
	# Beim Start ohne Modellpaket können die Wrapper bereits vorhanden sein.
	for dep in ResourceLoader.get_dependencies(pfad):
		var teile := dep.split("::")
		var datei := teile[teile.size() - 1]
		if datei.ends_with(".glb") and not ResourceLoader.exists(datei):
			return null
	if _pruefer.szene_erlaubt(pfad):
		_modelle[pfad] = load(pfad) as PackedScene
	return _modelle[pfad]

func _bild(r: Dictionary, ersatz: String) -> Node3D:
	var pfad := String(r.get("szene", ""))
	if not pfad.is_empty():
		var szene := _szene(pfad)
		if szene:
			var modell := szene.instantiate()
			if modell is Node3D:
				modell.scale = Vector3.ONE * float(r.get("groesse", 1.7))
				return modell
			if modell: modell.free()
	var w := _modell(ersatz)
	w.scale = Vector3.ONE * float(r.get("groesse", 1.7))
	return w

func _fliegen(dt: float) -> void:
	for i in range(fluege.size() - 1, -1, -1):
		var d := fluege[i]
		d.zeit += dt
		var w: Node3D = d.w
		if d.zeit >= d.dauer or d.karte != gel:
			if w: w.queue_free()
			fluege.remove_at(i)
			continue
		if d.zeit < 0.0:
			continue
		var r: Dictionary = d.regel
		if not w:
			w = _bild(r, String(r.get("ersatz", "blitz")))
			add_child(w)
			d.w = w
		var t: float = d.zeit / d.dauer
		w.position = Flug.punkt(d.von, d.bis, d.versatz, t)
		var tangente: Vector3 = d.bis - d.von + d.versatz * (4.0 - 8.0 * t)
		Flug.ausrichten(w, tangente, String(r.get("ausrichtung", "+z")) if not w.has_node("dreh") else "+x")


func _mat(farbe: Color, leuchtet := false) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = farbe
	if leuchtet:
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.emission_enabled = true
		m.emission = farbe
	else:
		m.roughness = 0.7
	return m

func _stab(r: float, l: float, farbe: Color, x: float) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var c := CylinderMesh.new()
	c.top_radius = r
	c.bottom_radius = r
	c.height = l
	mi.mesh = c
	mi.rotation.z = -PI / 2.0
	mi.position.x = x
	mi.material_override = _mat(farbe)
	return mi

func _spitze(r: float, l: float, farbe: Color, x: float) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var c := CylinderMesh.new()
	c.top_radius = 0.0
	c.bottom_radius = r
	c.height = l
	mi.mesh = c
	mi.rotation.z = -PI / 2.0
	mi.position.x = x
	mi.material_override = _mat(farbe)
	return mi

## entlang +x gebaut, Größe wie im Web (MASS 1,7)
func _modell(art: String) -> Node3D:
	var w := Node3D.new()
	var dreh := Node3D.new()
	dreh.name = "dreh"
	w.add_child(dreh)
	if art == "pfeil":
		dreh.add_child(_stab(0.009, 0.62, Color("8a5a2b"), -0.02))
		dreh.add_child(_spitze(0.024, 0.09, Color("d4dbe3"), 0.33))
		dreh.add_child(_stab(0.03, 0.03, Color("b8372b"), -0.3))
	elif art == "bolzen":
		dreh.add_child(_stab(0.014, 0.3, Color("4a3322"), -0.02))
		dreh.add_child(_spitze(0.032, 0.08, Color("9aa3ad"), 0.17))
	else:
		var feuer := art == "feuer"
		var kern := MeshInstance3D.new()
		var s := SphereMesh.new()
		s.radius = 0.06 if not feuer else 0.075
		s.height = s.radius * 2.0
		kern.mesh = s
		kern.material_override = _mat(Color(1, 1, 1), true)
		dreh.add_child(kern)
		var hof := MeshInstance3D.new()
		var s2 := SphereMesh.new()
		s2.radius = 0.16
		s2.height = 0.32
		hof.mesh = s2
		var hm := _mat(Color(1.0, 0.55, 0.15, 0.45) if feuer else Color(0.45, 0.7, 1.0, 0.45), true)
		hm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		hof.material_override = hm
		hof.name = "hof"
		w.add_child(hof)
	w.scale = Vector3.ONE * 1.7
	return w

func aktualisieren(dt: float) -> void:
	gel = haupt.gelaende_obj
	_fliegen(dt)
	var liste = Spielzustand.get("geschosse")
	var t := Time.get_ticks_msec() / 1000.0
	if liste is Dictionary:
		for id in liste:
			var e: Dictionary = liste[id]
			var p: Vector2 = e.get("pos", Vector2.ZERO)
			if not da.has(id):
				var art := String(e.get("art", "pfeil"))
				var regel: Dictionary = regeln.server.get(art, {})
				var w := _bild(regel, art)
				add_child(w)
				var hoehe := float(regel.get("hoehe", HOEHE))
				w.position = _ort(p, hoehe)
				da[id] = {"w": w, "pos": p, "weg": -1.0, "hoehe": hoehe,
					"achse": "+x" if w.has_node("dreh") else regel.get("ausrichtung", "+z")}
			da[id]["pos"] = p
			da[id]["weg"] = -1.0
	for id in da.keys():
		var d: Dictionary = da[id]
		var w2: Node3D = d["w"]
		if not (liste is Dictionary and (liste as Dictionary).has(id)):
			if float(d["weg"]) < 0.0:
				d["weg"] = 0.0
			d["weg"] = float(d["weg"]) + dt
			if float(d["weg"]) > 0.25:
				w2.queue_free()
				da.erase(id)
				continue
		var ziel: Vector2 = d["pos"]
		var aktuell := Vector2(w2.position.x, w2.position.z)
		var neu := aktuell.lerp(ziel, clampf(dt * 14.0, 0.0, 1.0))
		var r := neu - aktuell
		if r.length() > 0.001:
			Flug.ausrichten(w2, Vector3(r.x, 0, r.y), d.achse)
		w2.position = _ort(neu, d.hoehe)
		var dr := w2.get_node_or_null("dreh")
		if dr != null:
			(dr as Node3D).rotation.x += dt * 12.0
		var hof := w2.get_node_or_null("hof")
		if hof != null:
			(hof as Node3D).scale = Vector3.ONE * (1.0 + 0.2 * sin(t * 12.0))
