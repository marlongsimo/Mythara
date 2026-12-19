extends Node3D
## Skilling-Objekte der Welt (Bäume, Erzadern, Kräuter, Pflanzen, Seelenlichter, Fangstellen, Wurmacker):
## Liste aus daten/welt/skilling.json (bauen_skilling.py, Quelle: dieselben Listen wie im Web-Spiel).
## Nur die Objekte um den Helden stehen als Knoten da; Antippen/Sammeln folgt mit dem Spielzustand vom Server.

var _radius := clampf(Werte.zahl("weltbild.skilling_radius", 70.0), 35, 120)
var _halten := maxf(_radius + 1.0, clampf(Werte.zahl("weltbild.skilling_halten", 85.0), 40, 150))

var haupt: Node
var gel
var modelle: Array = []        # PackedScene je Modell (beim ersten Gebrauch geladen)
var namen: Array = []
var objekte: Array = []        # [Art, Modell, x, z, Maß, Schwebehöhe, Farbe]
var da := {}                   # Index -> Knoten
var _zeit := 0.0
const BERUF := {"holz": "holz", "erz": "berg", "kraut": "kraut", "pflanze": "pflanze", "licht": "licht", "fang": "fisch", "wurm": "wurm"}
var _ring_mat: StandardMaterial3D
var _wellen_mat: ShaderMaterial        # Wellenkreise der Fangstellen (Vorlage; je Stelle ein Duplikat, damit „schaum“ einzeln gesetzt werden kann)
const WELLEN_SHADER := """
shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled;
uniform vec4 farbe : source_color = vec4(0.85, 0.95, 1.0, 1.0);
uniform float schaum = 0.0;      // 1 = Strömung: schneller, weißer, unruhiger (Moment „Strömung lesen!“)
void fragment() {
	vec2 q = UV * 2.0 - 1.0;
	float r = length(q);
	float ph = fract(sin(dot(NODE_POSITION_WORLD.xz, vec2(12.9898, 78.233))) * 43758.5453);   // Phase je Stelle: nicht im Gleichtakt
	float t = TIME * (0.38 + 0.9 * schaum) + ph * 3.0;
	float a = 0.0;
	for (int i = 0; i < 3; i++) {
		float k = fract(t + float(i) / 3.0);               // Alter des Rings 0..1
		float rr = 0.12 + k * 0.85;
		float breite = 0.055 + 0.03 * k;
		a += smoothstep(breite, 0.0, abs(r - rr)) * (1.0 - k) * (1.0 - k);
	}
	a *= 1.15 * step(r, 1.0);
	float flimmer = schaum * (0.5 + 0.5 * sin(TIME * 22.0 + r * 40.0 + ph * 6.0)) * smoothstep(1.0, 0.2, r);
	ALBEDO = mix(farbe.rgb, vec3(1.0), schaum);
	ALPHA = clamp(a + flimmer * 0.45, 0.0, 1.0);
}
"""
var _erde_mat: StandardMaterial3D

func starten(h: Node) -> void:
	haupt = h
	gel = h.gelaende_obj
	name = "Skilling"
	var pfad := "res://daten/welt/skilling.json"
	if not FileAccess.file_exists(pfad):
		return
	var j: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(pfad))
	namen = j["modelle"]
	objekte = j["objekte"]
	modelle.resize(namen.size())
	_ring_mat = StandardMaterial3D.new()
	_ring_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_ring_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_ring_mat.albedo_color = Color(0.85, 0.95, 1.0, 0.55)
	var wsh := Shader.new()
	wsh.code = WELLEN_SHADER
	_wellen_mat = ShaderMaterial.new()
	_wellen_mat.shader = wsh
	Spielzustand.sammel_ereignis.connect(_fisch_ereignis)
	_erde_mat = StandardMaterial3D.new()
	_erde_mat.albedo_color = Color(0.35, 0.24, 0.15)
	_erde_mat.roughness = 1.0
	Spielzustand.sammel_leer_geaendert.connect(func(_b): _zustaende())

var werk_da := {}   # Index in Netz.handwerk()["werkstaetten"] -> Knoten

func _werk_sync(pos: Vector3) -> void:
	var liste: Array = Netz.handwerk().get("werkstaetten", [])
	if not _stationen_gesperrt:
		_stationen_sperren(liste)
	for i in liste.size():
		var w: Dictionary = liste[i]
		var st := String(w["station"])
		if not (st in ["esse", "amboss", "werkbank", "schneidertisch", "bindestein", "herd", "kessel", "backofen", "raeucherhuette", "feuer"]):
			continue   # an JEDER Station (Wunsch des Nutzers 15.12.) das neue Modell; die alten gebackenen Weltobjekte sind ausgeblendet (bauen_welt.py)
		var d := Vector2(float(w["x"]) - pos.x, float(w["y"]) - pos.z).length()
		if d < _radius and not werk_da.has(i):
			werk_da[i] = _werk_bauen(st, float(w["x"]), float(w["y"])) if st in ["esse", "amboss"] else _werk_neu(st, float(w["x"]), float(w["y"]))
		elif d > _halten and werk_da.has(i):
			(werk_da[i] as Node).queue_free()
			werk_da.erase(i)

var _stationen_gesperrt := false
## Stationsmodelle (Werkstatt, PR #473): Kollisionskästen/Stehplätze je Art, Maßstab = Meter, Ursprung am Boden (Fundament 0,1 m darunter)
var _smod: Dictionary = {}
func stationsdaten(art: String) -> Dictionary:
	if _smod.is_empty():
		var f := FileAccess.open("res://daten/welt/stationen_modelle.json", FileAccess.READ)
		if f != null:
			var j = JSON.parse_string(f.get_as_text())
			if j is Dictionary:
				_smod = j.get("modelle", {})
		if _smod.is_empty():
			_smod = {"-": {}}
	return _smod.get(("lagerfeuer" if art == "feuer" else art), {})

## Felder unter einer Station sperren: Kollisionskästen aus der JSON (nur die bodennahen), sonst 1 Feld
## Der Stehplatz (Punkt nutzer bzw. kunde) bleibt frei wie im Server (#527): bei krummer Lage fiel er sonst mit in die Sperre (7 Stationen).
func station_sperren(art: String, x: float, z: float) -> void:
	var sd := stationsdaten(art)
	var pk: Dictionary = sd.get("punkte", {}) if sd.get("punkte") is Dictionary else {}
	var steh = pk.get("nutzer", pk.get("kunde", null))
	var fi := -1
	var alt := [0, 0]
	if steh is Array and gel.b > 0:
		var fx := int(floor(x + float(steh[0]) - gel.x0))
		var fz := int(floor(z + float(steh[2]) - gel.z0))
		if fx >= 0 and fz >= 0 and fx < gel.b and fz < gel.h:
			fi = fz * gel.b + fx
			alt = [gel.geh_b[fi], gel.geh_server_b[fi]]
	var n := 0
	for k in sd.get("kollision", []):
		if float(k[1]) > 0.6:
			continue
		gel.sperren(x + (float(k[0]) + float(k[3])) * 0.5, z + (float(k[2]) + float(k[5])) * 0.5, float(k[3]) - float(k[0]), float(k[5]) - float(k[2]))
		n += 1
	if n == 0:
		gel.sperren(x, z, 0.9, 0.9)
	if fi >= 0:
		gel.geh_b[fi] = alt[0]
		gel.geh_server_b[fi] = alt[1]

## Felder unter allen Stationen sperren (einmal)
func _stationen_sperren(liste: Array) -> void:
	_stationen_gesperrt = true
	for w in liste:
		station_sperren(String(w["station"]), float(w["x"]), float(w["y"]))

## Modell (glb) an Ort und Stelle stellen. ziel > 0: auf diese größte waagerechte Ausdehnung skaliert, Unterkante am Boden;
## ziel <= 0: Originalmaßstab (Meter), Ursprung am Boden (Stationsmodelle). null, wenn es sich nicht laden lässt
func modell_an(pfad: String, ziel: float, x: float, z: float) -> Node3D:
	var ps = load(pfad)
	if not (ps is PackedScene):
		return null
	var w := Node3D.new()
	add_child(w)
	w.position = Vector3(x, gel.steh_hoehe(x, z), z)
	var m: Node3D = (ps as PackedScene).instantiate()
	w.add_child(m)
	if ziel > 0.0:
		var kasten := _aabb(m)
		m.scale = Vector3.ONE * (ziel / maxf(maxf(kasten.size.x, kasten.size.z), 0.001))
		m.position.y = -_aabb(m).position.y
	return w

## Neu gesetzte Stationen (ws_…): Werkbank, Schneidertisch, Herd, Kessel, Backofen, Räucherhütte als Modell (Größe wie darsteller.gd WERKSTATT_MODELLE), Lagerfeuer und Bindestein als einfache Körper
func _werk_neu(art: String, x: float, z: float) -> Node3D:
	var w := Node3D.new()
	add_child(w)
	w.position = Vector3(x, gel.steh_hoehe(x, z), z)
	var modelle_: Dictionary = (load("res://skripte/darsteller.gd") as GDScript).get_script_constant_map()["WERKSTATT_MODELLE"]
	if modelle_.has(art):
		var ps = load(String(modelle_[art][0]))
		if ps is PackedScene:
			var m: Node3D = (ps as PackedScene).instantiate()
			w.add_child(m)   # Originalmaßstab, Ursprung am Boden (Werkstatt)
			return w
	var stein := StandardMaterial3D.new()
	stein.albedo_color = Color(0.30, 0.29, 0.30)
	stein.roughness = 1.0
	if art == "feuer":   # Lagerfeuer: Steinring und Glut (ohne Flammen)
		for i in 7:
			var rs := MeshInstance3D.new()
			var sb := BoxMesh.new()
			sb.size = Vector3(0.28, 0.2, 0.22)
			rs.mesh = sb
			rs.material_override = stein
			var wi := TAU * float(i) / 7.0
			rs.position = Vector3(cos(wi) * 0.5, 0.1, sin(wi) * 0.5)
			rs.rotation.y = -wi
			w.add_child(rs)
		var gl := MeshInstance3D.new()
		var gb := BoxMesh.new()
		gb.size = Vector3(0.5, 0.1, 0.5)
		gl.mesh = gb
		var gm := StandardMaterial3D.new()
		gm.albedo_color = Color(0.9, 0.3, 0.06)
		gm.emission_enabled = true
		gm.emission = Color(1.0, 0.32, 0.04)
		gl.material_override = gm
		gl.position.y = 0.12
		w.add_child(gl)
		return w
	var st := MeshInstance3D.new()
	var b := BoxMesh.new()
	b.size = Vector3(0.9, 2.2, 0.5)
	st.mesh = b
	st.material_override = stein
	st.position.y = 1.1
	w.add_child(st)
	var rune := MeshInstance3D.new()
	var rb := BoxMesh.new()
	rb.size = Vector3(0.35, 0.7, 0.06)
	rune.mesh = rb
	var rm := StandardMaterial3D.new()
	rm.albedo_color = Color(0.4, 0.75, 1.0)
	rm.emission_enabled = true
	rm.emission = Color(0.3, 0.6, 1.0)
	rm.emission_energy_multiplier = 2.0
	rune.material_override = rm
	rune.position = Vector3(0, 1.3, 0.28)
	w.add_child(rune)
	return w

## Esse (Steinblock mit Glut) und Amboss (Eisenblock mit Horn) als einfache Körper – im Web entstehen sie in werkstatt.ts im Gebäude
func _werk_bauen(art: String, x: float, z: float) -> Node3D:
	var w := Node3D.new()
	add_child(w)
	w.position = Vector3(x, gel.steh_hoehe(x, z), z)
	var stein := StandardMaterial3D.new()
	stein.albedo_color = Color(0.36, 0.33, 0.31)
	stein.roughness = 1.0
	var eisen := StandardMaterial3D.new()
	eisen.albedo_color = Color(0.17, 0.17, 0.19)
	eisen.roughness = 0.6
	eisen.metallic = 0.0
	if art == "esse":
		var sockel := MeshInstance3D.new()
		var b := BoxMesh.new()
		b.size = Vector3(1.0, 0.85, 0.9)
		sockel.mesh = b
		sockel.material_override = stein
		sockel.position.y = 0.425
		w.add_child(sockel)
		var glut := MeshInstance3D.new()
		var gb := BoxMesh.new()
		gb.size = Vector3(0.7, 0.08, 0.6)
		glut.mesh = gb
		var gm := StandardMaterial3D.new()
		gm.albedo_color = Color(0.9, 0.3, 0.06)
		gm.emission_enabled = true
		gm.emission = Color(1.0, 0.32, 0.04)
		gm.emission_energy_multiplier = 1.2
		glut.material_override = gm
		glut.position.y = 0.88
		w.add_child(glut)
		var esse_k := MeshInstance3D.new()
		var kb := BoxMesh.new()
		kb.size = Vector3(0.5, 1.2, 0.5)
		esse_k.mesh = kb
		esse_k.material_override = stein
		esse_k.position = Vector3(0, 1.45, -0.2)
		w.add_child(esse_k)
	else:
		var fuss := MeshInstance3D.new()
		var fb := BoxMesh.new()
		fb.size = Vector3(0.5, 0.45, 0.35)
		fuss.mesh = fb
		var holz := StandardMaterial3D.new()
		holz.albedo_color = Color(0.36, 0.24, 0.14)
		holz.roughness = 1.0
		fuss.material_override = holz
		fuss.position.y = 0.225
		w.add_child(fuss)
		var platte := MeshInstance3D.new()
		var pb := BoxMesh.new()
		pb.size = Vector3(0.9, 0.18, 0.4)
		platte.mesh = pb
		platte.material_override = eisen
		platte.position.y = 0.54
		w.add_child(platte)
		var horn := MeshInstance3D.new()
		var hb := BoxMesh.new()
		hb.size = Vector3(0.35, 0.1, 0.22)
		horn.mesh = hb
		horn.material_override = eisen
		horn.position = Vector3(0.6, 0.52, 0)
		w.add_child(horn)
	return w

## Darsteller-Betrieb: die Stellen kommen als Nachrichten von der Seite; hier nur Vorlagen bereithalten
var nur_vorlagen := false

## Stelle zur Art-Kennung („eiche“, „kupfer“ …) bauen: nimmt die erste feste Stelle mit dieser Id-Vorlage als Muster
func stelle_bauen(art_id: String, x: float, z: float, id: String) -> Node3D:
	for o in objekte:
		if String(o[7]).begins_with(art_id + "_") or String(o[7]) == art_id:
			var k: Array = (o as Array).duplicate()
			k[2] = x
			k[3] = z
			k[7] = id
			return _bauen(k)
	return null

var _amboss_zeit := 0.0
## Statische Welt im Darsteller-Betrieb: Werkstatt-Dinge, die KEINE Logik-Stellen der Seite sind (Amboss, Herd, Kessel, Lagerfeuer, Räucherhütte, Bindestein, Backofen),
## setzt Godot aus den eigenen Daten (Netz.handwerk(), Kochstellen). Esse steckt im Hausbau (Zubehör), Brunnen in der Welt, Werkbank/Schneidertisch schickt die Seite.
const STATISCH := ["amboss", "herd", "kessel", "feuer", "raeucherhuette", "bindestein", "backofen"]
func _werkstatt_nur_amboss(pos: Vector3, dt: float) -> void:
	_amboss_zeit += dt
	if _amboss_zeit < 0.5 or haupt.darsteller_obj == null:
		return
	_amboss_zeit = 0.0
	var liste: Array = Netz.handwerk().get("werkstaetten", [])
	for i in liste.size():
		var w: Dictionary = liste[i]
		var st := String(w["station"])
		if not STATISCH.has(st):
			continue
		var d := Vector2(float(w["x"]) - pos.x, float(w["y"]) - pos.z).length()
		if d < _radius and not werk_da.has(i):
			var n: Node3D = haupt.darsteller_obj._werkstatt_bauen(st, float(w["x"]), float(w["y"]))
			if n != null:
				werk_da[i] = n
		elif d > _halten and werk_da.has(i):
			(werk_da[i] as Node).queue_free()
			werk_da.erase(i)

func aktualisieren(pos: Vector3, dt: float) -> void:
	if nur_vorlagen:
		_werkstatt_nur_amboss(pos, dt)   # Werkstätten, die nicht im Hausbau stecken (Amboss), bleiben statische Welt
		return
	_angeln_sync(dt)
	_zeit += dt
	if _zeit < 0.5 or objekte.is_empty():
		return
	_zeit = 0.0
	_zustaende()
	_werk_sync(pos)
	for i in objekte.size():
		var o: Array = objekte[i]
		var d := Vector2(o[2] - pos.x, o[3] - pos.z).length()
		if d < _radius and not da.has(i):
			da[i] = _bauen(o)
		elif d > _halten and da.has(i):
			(da[i] as Node).queue_free()
			da.erase(i)

func _aabb(n: Node3D) -> AABB:
	var r := AABB()
	var erst := true
	var stapel: Array = [n]
	while stapel.size() > 0:
		var k: Node = stapel.pop_back()
		for c in k.get_children():
			stapel.append(c)
		if k is MeshInstance3D:
			var m := k as MeshInstance3D
			var a: AABB = (n.global_transform.affine_inverse() * m.global_transform) * m.get_aabb() if n.is_inside_tree() else m.get_aabb()
			if erst:
				r = a
				erst = false
			else:
				r = r.merge(a)
	return r

func _bauen(o: Array) -> Node3D:
	var art: String = o[0]
	var x: float = o[2]
	var z: float = o[3]
	var w := Node3D.new()
	add_child(w)
	var y: float = gel.steh_hoehe(x, z)
	if art == "fang":
		var wy: float = gel.wasser_punkt(int(floor(x - gel.x0)), int(floor(z - gel.z0)))
		w.position = Vector3(x, wy + 0.04, z)
		var q := QuadMesh.new()
		q.size = Vector2(3.2, 3.2)
		var wm := MeshInstance3D.new()
		wm.mesh = q
		wm.rotation.x = -PI / 2.0
		var mat: ShaderMaterial = _wellen_mat.duplicate() as ShaderMaterial
		wm.material_override = mat
		wm.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		w.add_child(wm)
		w.set_meta("wellen", mat)
		_zustand_setzen(w, o)
		return w
	if art == "wurm":
		w.position = Vector3(x, y, z)
		var s := SphereMesh.new()
		s.radius = 0.3
		s.height = 0.3
		var mi := MeshInstance3D.new()
		mi.mesh = s
		mi.material_override = _erde_mat
		mi.scale = Vector3(1, 0.5, 1)
		w.add_child(mi)
		_zustand_setzen(w, o)
		return w
	var mi_idx: int = o[1]
	if mi_idx < 0:
		_zustand_setzen(w, o)
		return w
	if modelle[mi_idx] == null:
		modelle[mi_idx] = load("res://modelle/skilling/%s" % namen[mi_idx])
	if modelle[mi_idx] == null:
		return w
	if not (modelle[mi_idx] is PackedScene):
		return w
	var inst: Node3D = (modelle[mi_idx] as PackedScene).instantiate()
	w.add_child(inst)
	w.position = Vector3(x, y + float(o[5]), z)
	# Größe wie im Web: Bäume/Kräuter/Pflanzen = Höhe, Erz = längste Seite, Seelenlicht = Maß
	var a := _aabb(inst)
	var soll: float = float(o[4])
	var ist: float = a.size.y if art in ["holz", "kraut", "pflanze"] else maxf(a.size.x, maxf(a.size.y, a.size.z))
	if ist > 0.001 and soll > 0.0:
		inst.scale = Vector3.ONE * (soll / ist)
		inst.position.y = -a.position.y * inst.scale.y   # Fuß auf den Boden
	_matt(inst)
	w.set_meta("normal", inst)
	var li: int = o[8]
	if li >= 0:
		if modelle[li] == null:
			modelle[li] = load("res://modelle/skilling/%s" % namen[li])
		if modelle[li] is PackedScene:
			var leer: Node3D = (modelle[li] as PackedScene).instantiate()
			w.add_child(leer)
			var al := _aabb(leer)
			# Wie im Web (sammeln3d.ts): Leer-Modell (Stumpf, leere Ader) bekommt den MASSSTAB DES VOLLEN Modells – nicht die Sollgröße des Baums
			# (sonst war der Stumpf so hoch wie der Baum).
			leer.scale = inst.scale
			leer.position.y = -al.position.y * leer.scale.y
			_matt(leer)
			leer.visible = false
			w.set_meta("leer", leer)
	if art == "licht":
		var f: int = int(o[6])
		var mat := StandardMaterial3D.new()
		var c := Color.from_rgba8((f >> 16) & 255, (f >> 8) & 255, f & 255) if f != 0 else Color(0.8, 0.9, 1.0)
		mat.albedo_color = c
		mat.emission_enabled = true
		mat.emission = c
		mat.emission_energy_multiplier = 1.6
		mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		var st: Array = [inst]
		while st.size() > 0:
			var k: Node = st.pop_back()
			for cc in k.get_children():
				st.append(cc)
			if k is MeshInstance3D:
				(k as MeshInstance3D).material_override = mat
				(k as MeshInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_zustand_setzen(w, o)
	return w

## Gelesene Materialien: nicht metallisch (ohne Umgebungsspiegelung wären metallische Flächen schwarz)
func _matt(n: Node) -> void:
	var st: Array = [n]
	while st.size() > 0:
		var k: Node = st.pop_back()
		for c in k.get_children():
			st.append(c)
		if k is MeshInstance3D:
			var mi := k as MeshInstance3D
			for i in mi.mesh.get_surface_count():
				var m := mi.get_active_material(i)
				if m is BaseMaterial3D and (m as BaseMaterial3D).metallic > 0.0:
					var d := m.duplicate() as BaseMaterial3D
					d.metallic = 0.0
					d.roughness = 0.9
					mi.set_surface_override_material(i, d)

## Ist die Stelle leer/gefällt/abgebaut? (Server: Spielzustand.sammel_leer[beruf][id] = bis (ms); 0 = ruht/zieht weiter)
func ist_leer(o: Array) -> bool:
	var b: String = BERUF.get(o[0], "")
	var m: Dictionary = Spielzustand.sammel_leer.get(b, {})
	if not m.has(o[7]):
		return false
	var bis = m[o[7]]
	return float(bis) == 0.0 or float(bis) > float(Time.get_ticks_msec())

func _zustand_setzen(w: Node3D, o: Array) -> void:
	var leer := ist_leer(o)
	if w.has_meta("leer"):
		(w.get_meta("normal") as Node3D).visible = not leer
		(w.get_meta("leer") as Node3D).visible = leer
	else:
		w.visible = not leer   # Licht, Fangstelle, Wurmacker: leer = unsichtbar

# ───── Angeln: Schnur, Pose, Strömung (Schaum), Platsch beim Fang ─────
var _pose: MeshInstance3D
var _schnur: MeshInstance3D
var _schaum_id := ""      # Stelle, an der gerade geschäumt wird
var _angel_zeit := 0.0

func _angel_knoten() -> void:
	if _pose != null:
		return
	var sm := SphereMesh.new()
	sm.radius = 0.07
	sm.height = 0.14
	_pose = MeshInstance3D.new()
	_pose.mesh = sm
	var pm := StandardMaterial3D.new()
	pm.albedo_color = Color(0.95, 0.25, 0.2)
	pm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_pose.material_override = pm
	_pose.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_pose.visible = false
	add_child(_pose)
	var cm := CylinderMesh.new()
	cm.top_radius = 0.012
	cm.bottom_radius = 0.012
	cm.height = 1.0
	_schnur = MeshInstance3D.new()
	_schnur.mesh = cm
	var lm := StandardMaterial3D.new()
	lm.albedo_color = Color(0.9, 0.9, 0.85, 0.8)
	lm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	lm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_schnur.material_override = lm
	_schnur.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_schnur.visible = false
	add_child(_schnur)

## Jedes Bild: Schnur und Pose, solange der Held angelt; Schaum an der Stelle im Strömungsmoment
func _angeln_sync(dt: float) -> void:
	var s: Dictionary = Spielzustand.sammeln
	var angelt: bool = bool(s.get("aktiv", false)) and String(s.get("beruf", "")) == "fisch"
	var z: Dictionary = Spielzustand.sammel_ziel
	var ziel_pos = z.get("pos", null)
	var jetzt := float(Time.get_ticks_msec())
	# Schaum: Moment läuft an der angelten Stelle
	var schaum_id := ""
	if angelt and float(s.get("moment_bis", 0)) > jetzt:
		schaum_id = String(s.get("id", ""))
	if schaum_id != _schaum_id:
		for i in da:
			var o: Array = objekte[i]
			if o[0] == "fang" and (String(o[7]) == _schaum_id or String(o[7]) == schaum_id):
				var m = (da[i] as Node3D).get_meta("wellen", null)
				if m != null:
					(m as ShaderMaterial).set_shader_parameter("schaum", 1.0 if String(o[7]) == schaum_id and schaum_id != "" else 0.0)
		_schaum_id = schaum_id
	if not angelt or not (ziel_pos is Vector2) or haupt.held.is_empty():
		if _pose != null and _pose.visible:
			_pose.visible = false
			_schnur.visible = false
		return
	_angel_knoten()
	_angel_zeit += dt
	var zp: Vector2 = ziel_pos
	var wy: float = gel.wasser_punkt(int(floor(zp.x - gel.x0)), int(floor(zp.y - gel.z0)))
	var ende := Vector3(zp.x, wy + 0.03 + 0.025 * sin(_angel_zeit * 3.0), zp.y)
	var hw: Node3D = haupt.held["wurzel"]
	var vorn := hw.global_transform.basis.z.normalized()
	var start := hw.position + Vector3(0, 1.35, 0) + vorn * 0.7           # etwa die Spitze der Rute
	_pose.position = ende
	_pose.visible = true
	var d := ende - start
	var l := maxf(d.length(), 0.01)
	var mitte := (start + ende) * 0.5 - Vector3(0, minf(0.35, l * 0.04), 0)   # leichter Durchhang
	_schnur.visible = true
	var ba := Basis(Quaternion(Vector3.UP, d / l))
	_schnur.global_transform = Transform3D(ba.scaled_local(Vector3(1, l, 1)), mitte)

## Platsch: Wasserspritzer und ein Ring an der Stelle (Fang)
func _platsch(zp: Vector2) -> void:
	var wy: float = gel.wasser_punkt(int(floor(zp.x - gel.x0)), int(floor(zp.y - gel.z0)))
	var c := CPUParticles3D.new()
	c.one_shot = true
	c.emitting = true
	c.amount = 14 if OS.has_feature("mobile") else 28
	c.lifetime = 0.7
	c.explosiveness = 0.95
	c.direction = Vector3.UP
	c.spread = 35.0
	c.initial_velocity_min = 1.6
	c.initial_velocity_max = 3.2
	c.gravity = Vector3(0, -9.0, 0)
	var q := SphereMesh.new()
	q.radius = 0.035
	q.height = 0.07
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(0.85, 0.95, 1.0, 0.85)
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	q.material = m
	c.mesh = q
	add_child(c)
	c.global_position = Vector3(zp.x, wy + 0.05, zp.y)
	get_tree().create_timer(1.2).timeout.connect(func():
		if is_instance_valid(c):
			c.queue_free())

func _fisch_ereignis(e: Dictionary) -> void:
	if String(e.get("beruf", "")) != "fisch":
		return
	var z: Dictionary = Spielzustand.sammel_ziel
	var zp = z.get("pos", null)
	if zp is Vector2 and String(e.get("tat", "")) == "fang":
		_platsch(zp)

func _zustaende() -> void:
	for i in da:
		_zustand_setzen(da[i], objekte[i])

## Antippen: nächste Stelle im Bild (höchstens 60 Bildpunkte). true = verarbeitet
func antippen(bild: Vector2, kamera: Camera3D, held_pos: Vector3) -> bool:
	var best := _stelle_finden(bild, kamera)
	if best < 0:
		return false
	_stelle_tun(best, held_pos)
	return true

## Index der Sammelstelle unter dem Bildpunkt (−1 = keine)
func _stelle_finden(bild: Vector2, kamera: Camera3D) -> int:
	var best := -1
	var bd := Werte.zahl("tipp.sammelstelle", 60.0)
	for i in da:
		var o: Array = objekte[i]
		if (da[i] as Node3D).visible == false:
			continue
		var h := minf(float(o[4]), 3.0) * 0.5 if o[0] in ["holz", "kraut", "pflanze"] else 0.4
		var sp := kamera.unproject_position(Vector3(o[2], gel.steh_hoehe(o[2], o[3]) + float(o[5]) + h, o[3]))
		var d := sp.distance_to(bild)
		if d < bd:
			bd = d
			best = i
	if best < 0:
		# auch leere Stellen sind antippbar (Netz meldet „leer“), aber nur wenn eindeutig nah
		for i in da:
			var o2: Array = objekte[i]
			var sp2 := kamera.unproject_position(Vector3(o2[2], gel.steh_hoehe(o2[2], o2[3]) + 0.4, o2[3]))
			if sp2.distance_to(bild) < bd:
				bd = sp2.distance_to(bild)
				best = i
	return best

## Tätigkeit an der Stelle: hinlaufen und sammeln (Netz.sammeln läuft selbst hin)
func _stelle_tun(best: int, held_pos: Vector3) -> void:
	var o: Array = objekte[best]
	var beruf: String = BERUF[o[0]]
	var s: Dictionary = Spielzustand.sammeln
	if String(s.get("id", "")) == String(o[7]) and float(s.get("moment_bis", 0)) > float(Time.get_ticks_msec()):
		Netz.sammeln_moment()
		return
	Netz.sammeln(beruf, String(o[7]), _stand(o, Vector2(held_pos.x, held_pos.z)))
	Spielzustand.tat_zeigen(_tun_text(o))
	Spielzustand.sammel_ziel = {"text": _tun_text(o), "id": String(o[7]), "beruf": beruf, "name": String(o[9]) if o.size() > 9 else "", "pos": Vector2(o[2], o[3])}

## Langdruck-Menü: die Sammelstelle unter dem Finger als Eintrag mit der Tätigkeit („Eiche fällen“ …)
func ziel_stelle(bild: Vector2, kamera: Camera3D, held_pos: Vector3) -> Dictionary:
	var best := _stelle_finden(bild, kamera)
	if best < 0:
		return {}
	var o: Array = objekte[best]
	var n: String = String(o[9]) if o.size() > 9 and String(o[9]) != "" else String(o[0])
	return {"art": "stelle", "name": n, "farbe": "objekt", "server_ziel": {"art": "objekt", "typ": "sammel", "id": String(o[7]) if o.size() > 7 else ""},
		"aktionen": [{"text": _tun_text(o), "sym": "⛏", "haupt": true, "tat": func(): _stelle_tun(best, held_pos)}]}

## Text der Tätigkeit wie live (sammeln3d.ts texte.tun / leerKnopf): „Eiche fällen“, „Eisenader abbauen“ …
func _tun_text(o: Array) -> String:
	var n: String = String(o[9]) if o.size() > 9 and String(o[9]) != "" else ""
	var leer := ist_leer(o)
	match String(o[0]):
		"holz": return "Stumpf ansehen" if leer else "%s fällen" % n
		"erz": return "Leere Ader ansehen" if leer else "%s abbauen" % n
		"kraut": return "Gepflückt" if leer else "%s pflücken" % n
		"pflanze": return "Abgeerntet" if leer else "%s pflücken" % n
		"licht": return "Verloschen" if leer else "%s einfangen" % n
		"fang": return "Hier ist nur Wasser" if leer else "%s angeln" % n
		"wurm": return "Nach Würmern graben"
	return n

func _frei(x: float, z: float) -> bool:
	return not gel.gesperrt(int(floor(x - gel.x0)), int(floor(z - gel.z0)))

## Standplatz wie sammeln3d.ts: Holz/Erz = Nachbarfeld N/O/S/W, sonst ≤ 1,8 Felder; Fische am nächsten begehbaren Ufer-Feld
func _stand(o: Array, held: Vector2) -> Vector2:
	var ox: float = o[2]
	var oz: float = o[3]
	var kandidaten: Array = []
	if o[0] in ["holz", "erz"]:
		for v in [Vector2(1, 0), Vector2(-1, 0), Vector2(0, 1), Vector2(0, -1)]:
			kandidaten.append(Vector2(ox, oz) + v)
		var b := Vector2.INF
		for c in kandidaten:
			if _frei(c.x, c.y) and (b == Vector2.INF or c.distance_to(held) < b.distance_to(held)):
				b = c
		return b
	var r := 5.0 if o[0] == "fang" else 1.8
	var ri := int(ceil(r))
	for dx in range(-ri, ri + 1):
		for dz in range(-ri, ri + 1):
			var c := Vector2(floor(ox) + 0.5 + dx, floor(oz) + 0.5 + dz)
			if c.distance_to(Vector2(ox, oz)) <= r and _frei(c.x, c.y):
				kandidaten.append(c)
	if kandidaten.is_empty():
		return Vector2.INF
	var ziel: Vector2 = held if o[0] != "fang" else Vector2(ox, oz)
	var b2: Vector2 = kandidaten[0]
	for c in kandidaten:
		if c.distance_to(ziel) < b2.distance_to(ziel):
			b2 = c
	return b2

## Tipp auf eine Werkstatt (Netz.handwerk()["werkstaetten"], Godot-Felder): Rezeptfenster öffnen. true = verarbeitet
func werkstatt_antippen(bild: Vector2, kamera: Camera3D, held_pos: Vector3) -> bool:
	var best := _werkstatt_finden(bild, kamera, held_pos)
	if best.is_empty():
		return false
	_werkstatt_tun(best, held_pos)
	return true

func _werkstatt_finden(bild: Vector2, kamera: Camera3D, held_pos: Vector3) -> Dictionary:
	var best: Dictionary = {}
	var bd := Werte.zahl("tipp.werkstatt", 70.0)
	for w in Netz.handwerk().get("werkstaetten", []):
		var wx: float = w["x"]
		var wz: float = w["y"]
		if Vector2(wx - held_pos.x, wz - held_pos.z).length() > _radius:
			continue
		var sp := kamera.unproject_position(Vector3(wx, gel.steh_hoehe(wx, wz) + 0.7, wz))
		if sp.distance_to(bild) < bd:
			bd = sp.distance_to(bild)
			best = w
	return best

func _werkstatt_tun(best: Dictionary, held_pos: Vector3) -> void:
	var stand := _werk_stand(Vector2(best["x"], best["y"]), Vector2(held_pos.x, held_pos.z))
	if stand == Vector2.INF:
		Spielzustand.melden("Hier kommst du nicht an die Werkstatt heran. | You cannot reach the workstation here.", "info")
		return
	Spielzustand.tat_zeigen("%s benutzen" % String(best.get("name", best["station"])))
	Spielzustand.werkstatt_gewaehlt.emit(String(best["station"]), String(best.get("name", best["station"])), stand)

func ziel_werkstatt(bild: Vector2, kamera: Camera3D, held_pos: Vector3) -> Dictionary:
	var best := _werkstatt_finden(bild, kamera, held_pos)
	if best.is_empty():
		return {}
	var n := String(best.get("name", best["station"]))
	return {"art": "station", "name": n, "farbe": "objekt", "server_ziel": {"art": "objekt", "typ": "station", "id": String(best.get("id", best.get("station", "")))},
		"aktionen": [{"text": "%s benutzen" % n, "sym": "🔨", "haupt": true, "tat": func(): _werkstatt_tun(best, held_pos)}]}

## Wegsteine in der Welt (Interaktionen „…wegstein…“ aus daten/welt/interaktionen.json): Tipp darauf öffnet das Wegstein-Menü (Wunsch des Nutzers 14.12.;
## im Web kommt das Menü sonst aus dem Rucksack). Meldet wie eine Werkstatt: werkstatt_gewaehlt("wegstein", name, stand); main.gd öffnet das Teleport-Menü.
var _wegsteine: Array = []
var _wegsteine_geladen := false
func _wegsteine_laden() -> void:
	_wegsteine_geladen = true
	if not FileAccess.file_exists("res://daten/welt/interaktionen.json"):
		return
	var ia = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/interaktionen.json"))
	if ia is Array:
		for e in ia:
			if str(e[0]).contains("wegstein"):
				_wegsteine.append({"id": str(e[0]), "x": float(e[2]), "z": float(e[3])})

func wegstein_antippen(bild: Vector2, kamera: Camera3D, held_pos: Vector3) -> bool:
	var best := _wegstein_finden(bild, kamera, held_pos)
	if best.is_empty():
		return false
	_wegstein_tun(best, held_pos)
	return true

func _wegstein_finden(bild: Vector2, kamera: Camera3D, held_pos: Vector3) -> Dictionary:
	if not _wegsteine_geladen:
		_wegsteine_laden()
	var best: Dictionary = {}
	var bd := Werte.zahl("tipp.wegstein", 70.0)
	for w in _wegsteine:
		if Vector2(w["x"] - held_pos.x, w["z"] - held_pos.z).length() > _radius:
			continue
		var sp := kamera.unproject_position(Vector3(w["x"], gel.steh_hoehe(w["x"], w["z"]) + 0.8, w["z"]))
		if sp.distance_to(bild) < bd:
			bd = sp.distance_to(bild)
			best = w
	return best

func _wegstein_tun(best: Dictionary, held_pos: Vector3) -> void:
	var stand := _werk_stand(Vector2(best["x"], best["z"]), Vector2(held_pos.x, held_pos.z))
	if stand == Vector2.INF:
		stand = Vector2(held_pos.x, held_pos.z)   # nicht erreichbar: Menü trotzdem öffnen (der Server prüft Ziel, Ladung, Kampf)
	Spielzustand.tat_zeigen("Wegstein benutzen")
	Spielzustand.werkstatt_gewaehlt.emit("wegstein", "Wegstein", stand)

func ziel_wegstein(bild: Vector2, kamera: Camera3D, held_pos: Vector3) -> Dictionary:
	var best := _wegstein_finden(bild, kamera, held_pos)
	if best.is_empty():
		return {}
	return {"art": "station", "name": "Wegstein", "farbe": "objekt", "server_ziel": {"art": "objekt", "typ": "wegstein", "id": String(best.get("id", ""))},
		"aktionen": [{"text": "Wegstein benutzen", "sym": "🧭", "haupt": true, "tat": func(): _wegstein_tun(best, held_pos)}]}

## Standplatz höchstens 2,6 Felder an der Werkstatt, begehbar, dem Helden am nächsten (nicht durch eine Wand: freie Linie zur Werkstatt UND
## vom Server aus erreichbar, gel.erreichbar = werkstattErreichbar). Steht die Werkstatt in einem Haus, liegt der Platz drinnen; die Wegsuche des Servers führt durch die Tür.
func _werk_stand(ort: Vector2, held: Vector2) -> Vector2:
	var best := Vector2.INF
	var ri := 3
	for dx in range(-ri, ri + 1):
		for dz in range(-ri, ri + 1):
			var c := Vector2(floor(ort.x) + 0.5 + dx, floor(ort.y) + 0.5 + dz)
			if c.distance_to(ort) > 2.6 or not _frei(c.x, c.y):
				continue
			if not _linie_frei(c, ort) or not gel.erreichbar(c, ort):   # gleiche Regel wie der Server (werkstattErreichbar)
				continue
			if best == Vector2.INF or c.distance_to(held) < best.distance_to(held):
				best = c
	if best != Vector2.INF:
		return best
	# kein Feld mit freier Linie (Esse/Amboss stehen oft an der Wand): nächstes begehbares Feld bis 3,5 Felder, dem Werkstück am nächsten
	for dx in range(-4, 5):
		for dz in range(-4, 5):
			var c2 := Vector2(floor(ort.x) + 0.5 + dx, floor(ort.y) + 0.5 + dz)
			if c2.distance_to(ort) > 3.5 or not _frei(c2.x, c2.y) or not gel.erreichbar(c2, ort):   # nie draußen hinter der Wand
				continue
			if best == Vector2.INF or c2.distance_to(ort) < best.distance_to(ort):
				best = c2
	return best

func _linie_frei(a: Vector2, b: Vector2) -> bool:
	var n := int(ceil(a.distance_to(b) * 4.0))
	for j in n:   # das Feld der Werkstatt selbst (letzter Schritt) ist oft gesperrt
		var p := a.lerp(b, float(j) / float(maxi(n, 1)))
		if not _frei(p.x, p.y):
			return false
	return true
