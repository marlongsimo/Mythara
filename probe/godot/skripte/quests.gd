extends Node3D
## Quests in der 3D-Welt (wie welt3d/quest3d.ts): „!“ / „?“ über Questgebern, Namen der Questfiguren, Questobjekte (Leuchtring, Zaun, Ruten) zum Antippen.
## Daten: daten/welt/quests.json (export/quests_dump.mjs aus shared/quests.ts + questbau.ts: Marker je Stand = Bits der erledigten Schritte).
## Stand: Spielzustand.quests_roh bzw. Netz._quest_roh (Roh-Stand je Quest: "", "angeboten", "auftrag_N…", "abholbereit", "fertig"); verfolgt: Netz._verfolgt.

const RADIUS := 45.0
var haupt: Node
var gel
var fig: Node
var quests: Array = []
var _zeit := 0.0
var marker := {}      # npc-id -> Label3D
var namen := {}       # npc-id -> Label3D
var objekte: Array = []   # {q, o (Dictionary), w (Node3D)}

func starten(h: Node, f: Node) -> void:
	haupt = h
	gel = h.gelaende_obj
	fig = f
	name = "Quests"
	var pfad := "res://daten/welt/quests.json"
	if FileAccess.file_exists(pfad):
		quests = JSON.parse_string(FileAccess.get_file_as_string(pfad))

func _roh() -> Dictionary:
	var r = Spielzustand.get("quests_roh")
	if r is Dictionary and not (r as Dictionary).is_empty():
		return r
	if "_quest_roh" in Netz and Netz._quest_roh is Dictionary:
		return Netz._quest_roh
	return {}

func _verfolgt() -> String:
	return String(Netz._verfolgt) if "_verfolgt" in Netz else ""

static func _bits(stand: String) -> int:
	if stand.begins_with("auftrag_"):
		var r := stand.substr(8)
		var u := r.find("_")
		return int(r if u < 0 else r.substr(0, u))
	return -1

## Zeichen über der Figur npc: „?“ vor „!“; nur Quests, die verfolgt werden oder (Einführung) noch neu sind
func zeichen_fuer(npc: String) -> String:
	var roh := _roh()
	var verf := _verfolgt()
	var aus := ""
	for q in quests:
		var figur_da := false
		for f in q["figuren"]:
			if f["id"] == npc:
				figur_da = true
				break
		if not figur_da:
			continue
		var stand := String(roh.get(q["id"], ""))
		var z := ""
		if stand == "fertig" or stand == "abholbereit":
			z = ""
		elif stand == "" or stand == "angeboten":
			if bool(q["einfuehrung"]) and (q["neu"] as Dictionary).has(npc):
				z = String(q["neu"][npc])
		else:
			var b := _bits(stand)
			if b < 0:
				continue
			if verf == String(q["id"]) or (bool(q["einsteiger"]) and verf == ""):
				var m: String = String((q["marker"] as Dictionary).get(npc, ""))
				if b < m.length() and m[b] != " ":
					z = m[b]
		if z == "?":
			return "?"
		if z != "":
			aus = z
	return aus

func _label(text: String, hoehe: float, farbe: Color, groesse: int) -> Label3D:
	var l := Label3D.new()
	l.text = text
	l.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	l.no_depth_test = true
	l.pixel_size = 0.006
	l.font_size = groesse
	l.outline_size = 14
	l.modulate = farbe
	l.position.y = hoehe
	return l

func aktualisieren(pos: Vector3, dt: float) -> void:
	_zeit += dt
	if _zeit < 0.5 or quests.is_empty():
		return
	_zeit = 0.0
	var qf := {}
	for q in quests:
		for f in q["figuren"]:
			qf[f["id"]] = f["name"]
	for id in Spielzustand.npcs:
		var sid := String(id)
		if not qf.has(sid):
			continue
		var k: Dictionary = fig.knoten.get("Npc_%s" % sid, {})
		if k.is_empty():
			if marker.has(sid):
				marker.erase(sid)
				namen.erase(sid)
			continue
		var w: Node3D = k["fg"]["wurzel"]
		var h: float = float((k["fg"]["bb"] as Vector3).y)
		if not namen.has(sid) or not is_instance_valid(namen[sid]):
			var nl := _label(String(qf[sid]).replace("Wachtmann ", "").replace("Wachtfrau ", ""), h * 1.0 + 0.2, Color("ffe7b0"), 40)
			w.add_child(nl)
			namen[sid] = nl
		var z := zeichen_fuer(sid)
		if not marker.has(sid) or not is_instance_valid(marker[sid]):
			var ml := _label("!", h * 1.0 + 0.7, Color("ffd23a"), 96)
			ml.outline_size = 20
			w.add_child(ml)
			marker[sid] = ml
		var m2: Label3D = marker[sid]
		m2.visible = z != ""
		m2.text = z
		m2.modulate = Color("ffd23a") if z == "!" else Color("9ad7ff")
		m2.position.y = h * 1.0 + 0.7 + 0.08 * sin(Time.get_ticks_msec() / 250.0)
	_objekte_sync(pos)

# ── Questobjekte: Leuchtring (Stelle), Zaun (Bruchstelle/geflickt), Ruten (Bündel zum Aufheben) ──
func _mat(c: Color) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.roughness = 0.95
	return m

func _kiste(b: float, h: float, t: float, m: Material) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(b, h, t)
	mi.mesh = bm
	mi.material_override = m
	return mi

func _objekt_bauen(o: Dictionary, nr: int) -> Dictionary:
	var w := Node3D.new()
	add_child(w)
	var x: float = float(o["x"]) - 6400.0
	var z: float = float(o["y"]) - 6400.0
	w.position = Vector3(x, gel.steh_hoehe(x, z), z)
	var holz := _mat(Color("7a5a3a"))
	var kaputt := Node3D.new()
	var heil := Node3D.new()
	w.add_child(kaputt)
	w.add_child(heil)
	var art := String(o["modell"])
	if art == "zaun":
		var p1 := _kiste(0.14, 1.1, 0.14, holz)
		p1.position = Vector3(-0.7, 0.55, 0)
		kaputt.add_child(p1)
		var p2 := _kiste(0.14, 1.1, 0.14, holz)
		p2.position = Vector3(0.6, 0.35, 0.15)
		p2.rotation.z = -0.95
		kaputt.add_child(p2)
		var l1 := _kiste(1.5, 0.08, 0.06, holz)
		l1.position = Vector3(-0.05, 0.45, 0)
		l1.rotation.z = -0.35
		kaputt.add_child(l1)
		for px in [-0.7, 0.7]:
			var p := _kiste(0.14, 1.1, 0.14, holz)
			p.position = Vector3(px, 0.55, 0)
			heil.add_child(p)
		for py in [0.4, 0.8]:
			var l := _kiste(1.5, 0.08, 0.06, holz)
			l.position = Vector3(0, py, 0)
			heil.add_child(l)
		w.rotation.y = nr * 0.9
	elif art == "ruten":
		var rute := _mat(Color("9a8a4a"))
		for i in 9:
			var c := MeshInstance3D.new()
			var cm := CylinderMesh.new()
			cm.top_radius = 0.018
			cm.bottom_radius = 0.022
			cm.height = 1.3
			c.mesh = cm
			c.rotation.z = PI / 2.0
			c.position = Vector3(0, 0.05 + float(i % 3) * 0.035, float(i - 4) * 0.025)
			c.material_override = rute
			kaputt.add_child(c)
		w.rotation.y = nr * 1.3 + 0.4
	# Leuchtring
	var ring := MeshInstance3D.new()
	var tm := TorusMesh.new()
	tm.inner_radius = 0.55
	tm.outer_radius = 0.72
	ring.mesh = tm
	ring.scale = Vector3(1, 0.04, 1)
	var rm := StandardMaterial3D.new()
	rm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	rm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	rm.albedo_color = Color(1.0, 0.82, 0.23, 0.5)
	ring.material_override = rm
	ring.position.y = 0.04
	ring.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	w.add_child(ring)
	return {"w": w, "kaputt": kaputt, "heil": heil, "ring": ring, "ring_mat": rm}

func _objekte_sync(pos: Vector3) -> void:
	if objekte.is_empty():
		var nr := 0
		for q in quests:
			for o in q["objekte"]:
				if String(o["modell"]) in ["zaun", "ruten", "stelle"]:
					var d: Dictionary = _objekt_bauen(o, nr)
					d["q"] = q
					d["o"] = o
					(d["w"] as Node3D).visible = false
					objekte.append(d)
					nr += 1
	var roh := _roh()
	for d in objekte:
		var o: Dictionary = d["o"]
		var ox: float = float(o["x"]) - 6400.0
		var oz: float = float(o["y"]) - 6400.0
		var w: Node3D = d["w"]
		var nah := Vector2(ox - pos.x, oz - pos.z).length() < RADIUS
		if not nah:
			w.visible = false
			continue
		var stand := String(roh.get(d["q"]["id"], ""))
		var b := _bits(stand)
		var code := 0
		if stand == "fertig" or stand == "abholbereit":
			code = 1
		elif b >= 0:
			var ls: String = String(o["lage"])
			if b < ls.length():
				code = int(ls[b])
		var weg: bool = (code & 1) != 0
		var heil: bool = (code & 2) != 0
		var leuchtet: bool = (code & 4) != 0
		w.visible = not weg and (String(o["modell"]) != "stelle" or leuchtet)
		w.position.y = gel.steh_hoehe(ox, oz)
		(d["kaputt"] as Node3D).visible = not heil
		(d["heil"] as Node3D).visible = heil
		(d["ring"] as Node3D).visible = leuchtet
		((d["ring_mat"]) as StandardMaterial3D).albedo_color.a = 0.35 + 0.25 * sin(Time.get_ticks_msec() / 260.0)

## Antippen eines Questobjekts (Bodenpunkt p): hingehen und den Server fragen („untersuchen“/„aufheben“)
func antippen(p: Vector3, held_pos: Vector3) -> bool:
	if not Netz.has_method("quest_ding"):
		return false
	var best = null
	var bd := 1.2
	for d in objekte:
		if not (d["w"] as Node3D).visible:
			continue
		var o: Dictionary = d["o"]
		var dist := Vector2(float(o["x"]) - 6400.0 - p.x, float(o["y"]) - 6400.0 - p.z).length()
		if dist < bd:
			bd = dist
			best = o
	if best == null:
		return false
	var ort := Vector2(float(best["x"]) - 6400.0, float(best["y"]) - 6400.0)
	var stand := Vector2.INF
	var bs := 1e9
	for dx in range(-2, 3):
		for dz in range(-2, 3):
			var c := Vector2(floor(ort.x) + 0.5 + dx, floor(ort.y) + 0.5 + dz)
			if c.distance_to(ort) > 1.6 or gel.gesperrt(int(floor(c.x - gel.x0)), int(floor(c.y - gel.z0))):
				continue
			var dd := c.distance_to(Vector2(held_pos.x, held_pos.z))
			if dd < bs:
				bs = dd
				stand = c
	Netz.quest_ding(String(best["id"]), stand)
	return true
