extends Node3D
## Chunk-Manager der ganzen Oberwelt: nur Chunks (32 x 32 Felder) um den Helden sind geladen.
## Je Chunk: Geländenetz (aus Höhenbild + Splatmap), Gras, Gebäude (ein Modell je Bauplan, MultiMesh), Kleinteile.
## Alles kommt aus den Weltdaten (daten/welt/*, haus/bauten/bauten.json, haus/kleinteile/kleinteile.json) – nichts von Hand gebaut.

const C := 32
var haupt: Node3D
var gel
var mod
var radius_laden := 4
var ordner := "res://daten/welt"   # Karte dieses Managers (Oberwelt: daten/welt, Untergrund: daten/untergrund)
var nur_objekte := false           # Untergrund: nur Gelände und Objekte (keine Gebäude-/Kleinteil-/Gegnerlisten der Waldlande)
var vorhanden := {}                # Untergrund: Chunks, für die es Daten gibt (sonst bleibt die Lücke leer)
var radius_halten := 5
var chunks := {}             # Vector2i -> Node3D
var warteschlange: Array = []
var bau_ms_gesamt := 0.0
var bau_anzahl := 0
var letzter_held := Vector2i(-9999, -9999)

var gebaeude_je_chunk := {}  # Vector2i -> Array von Plätzen (Dictionary)
var klein_je_chunk := {}     # Vector2i -> Array
var innen_je_chunk := {}     # Vector2i -> Array von Rect2 (Innenräume begehbarer Häuser: kein Gras)
var vorlagen := {}           # Bauplan -> {"huelle": [...], "dach": [...]}
var klein_meshes := {}       # Kleinteil-Art -> Mesh
var alle_daecher: Array = [] # Dach-Teile betretbarer Häuser (nur geladene)
var raeume: Array = []       # {"dach": Node3D, "rect": Rect2} (nur geladene)
var obj_je_chunk := {}       # Vector2i -> Array von Plätzen (Bäume, Felsen, Bauteile …)
var obj_typen: Array = []
var obj_glb := {}
var obj_masst := {}
var obj_fluegel := {}         # Objektart -> {"fluegel": [{knoten, angel, auf}], "weit"} (Tore, Welt #533)
var _fluegel_pfad := {}       # glb-Pfad -> Flügel-Liste (die Knoten fehlen dann im MultiMesh und drehen sich einzeln)
var obj_raum := {}           # Objektart -> {dach: [Knoten], innen: [Knoten], raum: [{x0,x1,y0,y1}], fern} (begehbare Modell-Gebäude, Kontore #576)
var _raum_pfad := {}         # glb-Pfad -> obj_raum-Eintrag
## Ab dieser Entfernung zeigen Modell-Gebäude ihr Fernmodell (glbFern) statt des vollen Modells
var _fern_ab := clampf(Werte.zahl("weltbild.welt_fern_ab", 48.0), 20, 80)
var glb_teile := {}          # glb-Pfad -> {"teile": [[Mesh, Transform3D]], "unten": float}
var szene                    # szene.gd (Bibliothek)
var gegner_je_chunk := {}    # Vector2i -> Array von Gegnerplätzen
var gegner_von := {}         # Vector2i -> Array von Gegner-Dictionaries (nur geladene Chunks)
var wasser_mat: Material
var moor_mat: Material

func starten(h: Node3D, g, m, sz, wo := "res://daten/welt", nur_obj := false) -> void:
	ordner = wo
	nur_objekte = nur_obj
	Spielzustand.verbindung_geaendert.connect(func(_n): alles_neu())
	haupt = h
	gel = g
	mod = m
	szene = sz
	for i in (sz.j["materials"] as Array).size():
		var w := String(sz.j["materials"][i].get("water", ""))
		if w == "wasser":
			wasser_mat = sz.mats[i]
		elif w == "moor":
			moor_mat = sz.mats[i]
	for p in ([] if nur_objekte else haupt.gegner_plaetze):
		var k := _chunk_von(float(p[0]), float(p[1]))
		if not gegner_je_chunk.has(k):
			gegner_je_chunk[k] = []
		gegner_je_chunk[k].append(p)
	var ob: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(ordner + "/objekte.json"))
	obj_typen = ob["typen"]
	obj_glb = ob["glb"]
	obj_masst = ob["massstab"]
	obj_fluegel = ob.get("fluegel", {})
	for typ in obj_fluegel:
		if String(obj_glb.get(typ, "")) != "":
			_fluegel_pfad[String(obj_glb[typ]).replace("img/objekte3d/", "")] = obj_fluegel[typ]["fluegel"]
	obj_raum = ob.get("raum", {})
	for typ in obj_raum:
		if String(obj_glb.get(typ, "")) != "":
			_raum_pfad[String(obj_glb[typ]).replace("img/objekte3d/", "")] = obj_raum[typ]
	for p in ob["plaetze"]:
		var k := _chunk_von(float(p[1]), float(p[2]))
		if not obj_je_chunk.has(k):
			obj_je_chunk[k] = []
		obj_je_chunk[k].append(p)
	# Modell-Gebäude (Kontore): in ihren Räumen wächst kein Gras
	for p in ob["plaetze"]:
		var rt: Dictionary = obj_raum.get(String(obj_typen[int(p[0])]), {})
		if rt.is_empty():
			continue
		for rr in raum_rechtecke(rt.get("raum", []), Vector2(float(p[1]), float(p[2])), -deg_to_rad(float(p[4])), float(p[3])):
			for kk in [_chunk_von(rr.position.x, rr.position.y), _chunk_von(rr.end.x, rr.position.y), _chunk_von(rr.position.x, rr.end.y), _chunk_von(rr.end.x, rr.end.y)]:
				if not innen_je_chunk.has(kk):
					innen_je_chunk[kk] = []
				if not (innen_je_chunk[kk] as Array).has(rr.grow(0.3)):
					innen_je_chunk[kk].append(rr.grow(0.3))
	if nur_objekte:
		for c in JSON.parse_string(FileAccess.get_file_as_string(ordner + "/welt.json"))["chunks"]:
			vorhanden[Vector2i(int(c[0]), int(c[1]))] = true
		return
	for pl in JSON.parse_string(FileAccess.get_file_as_string("res://haus/bauten/bauten.json")):
		var k := _chunk_von(float(pl["x"]), float(pl["y"]))
		if not gebaeude_je_chunk.has(k):
			gebaeude_je_chunk[k] = []
		gebaeude_je_chunk[k].append(pl)
		var sc := float(pl["s"])
		for r in pl.get("raeume", []):
			var rr := Rect2(float(pl["x"]) + float(r[0]) * sc, float(pl["y"]) + float(r[2]) * sc, (float(r[1]) - float(r[0])) * sc, (float(r[3]) - float(r[2])) * sc)
			if not innen_je_chunk.has(k):
				innen_je_chunk[k] = []
			innen_je_chunk[k].append(rr.grow(0.3))
	for q in JSON.parse_string(FileAccess.get_file_as_string("res://haus/kleinteile/kleinteile.json")):
		var k := _chunk_von(float(q["x"]), float(q["y"]))
		if not klein_je_chunk.has(k):
			klein_je_chunk[k] = []
		klein_je_chunk[k].append(q)

func _chunk_von(x: float, z: float) -> Vector2i:
	return Vector2i(int(floor((x - gel.x0) / float(C))), int(floor((z - gel.z0) / float(C))))

func _vorlage(id: String) -> Dictionary:
	if not vorlagen.has(id):
		var inst: Node = haupt.inst_sicher("res://haus/bauten/%s.glb" % id)
		var teile := {"huelle": [], "dach": []}
		if inst != null:
			haupt._bau_teile(inst, Transform3D.IDENTITY, teile)
			inst.free()
		vorlagen[id] = teile
	return vorlagen[id]

func _klein_mesh(id: String) -> Mesh:
	if not klein_meshes.has(id):
		var sz: Node = haupt.inst_sicher("res://haus/kleinteile/%s.glb" % id)
		if sz == null:
			klein_meshes[id] = null
			return null
		var mesh: Mesh = null
		var st: Array = [sz]
		while st.size() > 0 and mesh == null:
			var n: Node = st.pop_back()
			if n is MeshInstance3D:
				mesh = (n as MeshInstance3D).mesh
			for c in n.get_children():
				st.append(c)
		sz.free()
		klein_meshes[id] = mesh
	return klein_meshes[id]

func _mm(eltern: Node3D, mesh: Mesh, xfs: Array, mat: Material, schatten := true, sicht := 0.0, sicht_ab := 0.0) -> void:
	if xfs.is_empty():
		return
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = mesh
	mm.instance_count = xfs.size()
	for i in xfs.size():
		mm.set_instance_transform(i, xfs[i])
	var mmi := MultiMeshInstance3D.new()
	mmi.multimesh = mm
	mmi.material_override = mat
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if schatten else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	if sicht > 0.0:
		mmi.visibility_range_end = sicht                          # Sichtweite (Nebel endet bei ca. 115): Fernes wird nicht gezeichnet
		mmi.visibility_range_end_margin = 12.0
		mmi.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
	if sicht_ab > 0.0:
		mmi.visibility_range_begin = sicht_ab
		mmi.visibility_range_begin_margin = 6.0
	eltern.add_child(mmi)

func _bauen(k: Vector2i) -> void:
	var t0 := Time.get_ticks_usec()
	var wurzel := Node3D.new()
	wurzel.name = "chunk_%d_%d" % [k.x, k.y]
	wurzel.set_meta("daecher", [])
	wurzel.add_child(gel.chunk_netz(k.x, k.y))
	var wm = gel.wasser_chunk(k.x, k.y, wasser_mat, moor_mat)
	if wm != null:
		wurzel.add_child(wm)
	var h := Callable(haupt, "_h")
	wurzel.add_child(mod.gras_chunk(k.x, k.y, gel, h, innen_je_chunk.get(k, [])))
	var klar: Material = haupt._klar_material()
	# Gebäude: je Bauplan ein MultiMesh für Hülle und Dach; betretbare Häuser bekommen ein eigenes Dach-Teil
	var huellen := {}
	var daecher := {}
	for pl in gebaeude_je_chunk.get(k, []):
		var id: String = pl["id"]
		var sc := float(pl["s"])
		var xf := Transform3D(Basis(Vector3.UP, -deg_to_rad(float(pl["dreh"]))).scaled(Vector3.ONE * sc), Vector3(float(pl["x"]), haupt._h(float(pl["x"]), float(pl["y"]) - 0.5), float(pl["y"])))
		var v := _vorlage(id)
		if not huellen.has(id):
			huellen[id] = []
			daecher[id] = []
		huellen[id].append(xf)
		if not (pl.get("raeume", []) as Array).is_empty():
			var dn := Node3D.new()
			dn.transform = xf
			for t in v["dach"]:
				var mi := MeshInstance3D.new()
				mi.mesh = t[0]
				mi.transform = t[1]
				mi.material_override = klar
				dn.add_child(mi)
			wurzel.add_child(dn)
			alle_daecher.append(dn)
			(wurzel.get_meta("daecher") as Array).append(dn)
			if not (pl.get("tueren", []) as Array).is_empty():
				tueren().anlegen(wurzel, xf, pl["tueren"])   # Türflügel, die bei Annäherung aufschwingen (skripte/tueren.gd)
			for r in pl["raeume"]:
				raeume.append({"dach": dn, "rect": Rect2(float(pl["x"]) + float(r[0]) * sc, float(pl["y"]) + float(r[2]) * sc, (float(r[1]) - float(r[0])) * sc, (float(r[3]) - float(r[2])) * sc)})
		else:
			daecher[id].append(xf)
	for id in huellen:
		var v := _vorlage(id)
		for t in v["huelle"]:
			_mm(wurzel, t[0], _mit_lage(huellen[id], t[1]), klar)
		for t in v["dach"]:
			_mm(wurzel, t[0], _mit_lage(daecher[id], t[1]), klar)
	# Kleinteile (Palisaden, Hecken, Fässer …)
	var arten := {}
	for q in klein_je_chunk.get(k, []):
		if not arten.has(q["id"]):
			arten[q["id"]] = []
		var x := float(q["x"])
		var z := float(q["y"])
		arten[q["id"]].append(Transform3D(Basis(Vector3.UP, float(q["ry"])).scaled(Vector3.ONE * float(q["s"])), Vector3(x, haupt._h(x, z), z)))
	for id in arten:
		_mm(wurzel, _klein_mesh(id), arten[id], klar, false)
	_objekte_bauen(k, wurzel)
	_gegner_bauen(k)
	haupt.add_child(wurzel)
	chunks[k] = wurzel
	bau_ms_gesamt += float(Time.get_ticks_usec() - t0) / 1000.0
	bau_anzahl += 1

var _tueren: Node
func tueren() -> Node:
	if _tueren == null or not is_instance_valid(_tueren):
		_tueren = Node.new()
		_tueren.name = "Tueren"
		_tueren.set_script(load("res://skripte/tueren.gd"))
		_tueren.set("haupt", haupt)
		haupt.add_child(_tueren)
	return _tueren

func _mit_lage(xfs: Array, lokal: Transform3D) -> Array:
	var r: Array = []
	for x in xfs:
		r.append((x as Transform3D) * lokal)
	return r

func _entladen(k: Vector2i) -> void:
	var w: Node3D = chunks[k]
	for g in gegner_von.get(k, []):
		haupt.gegner_entfernen(g)
	gegner_von.erase(k)
	for dn in w.get_meta("daecher"):
		alle_daecher.erase(dn)
		raeume = raeume.filter(func(r): return r["dach"] != dn)
	w.queue_free()
	chunks.erase(k)

## Chunks um den Helden laden (höchstens einen je Aufruf, damit es nicht ruckelt) und ferne entladen
func aktualisieren(held: Vector3, sofort := false) -> void:
	var hk := _chunk_von(held.x, held.z)
	if hk != letzter_held:
		letzter_held = hk
		warteschlange.clear()
		for r in range(0, radius_laden + 1):
			for dz in range(-r, r + 1):
				for dx in range(-r, r + 1):
					if maxi(absi(dx), absi(dz)) != r:
						continue
					var k := Vector2i(hk.x + dx, hk.y + dz)
					if k.x < 0 or k.y < 0 or k.x >= int(gel.b / C) or k.y >= int(gel.h / C) or chunks.has(k) or (nur_objekte and not vorhanden.has(k)):
						continue
					warteschlange.append(k)
		for k in chunks.keys():
			if maxi(absi(k.x - hk.x), absi(k.y - hk.y)) > radius_halten:
				_entladen(k)
	var n := 1000 if sofort else 1
	while n > 0 and not warteschlange.is_empty():
		var k: Vector2i = warteschlange.pop_front()
		if not chunks.has(k):
			_bauen(k)
		n -= 1

func _zuf(x: float, y: float) -> float:
	var v := sin(x * 12.9898 + y * 78.233) * 43758.5453
	return v - floor(v)

func _glb_vorlage(pfad: String) -> Dictionary:
	if not glb_teile.has(pfad):
		var r := {"teile": [], "unten": 0.0}
		var res := "res://modelle/" + pfad
		if ResourceLoader.exists(res):
			var o: Node3D = haupt.inst_sicher(res)
			if o == null:
				return r
			absichern(o)
			var tl: Array = []
			var fl: Array = _fluegel_pfad.get(pfad, [])
			var rd: Dictionary = _raum_pfad.get(pfad, {})
			if not rd.is_empty():   # Modell-Gebäude: Dach und Innen getrennt, Kollisionsknoten (*_kol*) nicht zeichnen
				var ft: Array = []
				for i in fl.size():
					ft.append([])
				var teile := {"teile": tl, "dach": [], "innen": []}
				_sammeln_raum(o, Transform3D.IDENTITY, teile, rd, fl, ft, -1, "")
				r["fluegel"] = ft
				r["dach"] = teile["dach"]
				r["innen"] = teile["innen"]
				r["raum"] = rd
			elif fl.is_empty():
				haupt._meshes_sammeln(o, Transform3D.IDENTITY, tl)
			else:
				var ft: Array = []
				for i in fl.size():
					ft.append([])
				_sammeln_ohne(o, Transform3D.IDENTITY, tl, fl, ft, -1)
				r["fluegel"] = ft   # je Flügel [[Mesh, Lage im Modell]]
			r["teile"] = tl
			r["unten"] = haupt._aabb_von(tl).position.y
			o.free()
		glb_teile[pfad] = r
	return glb_teile[pfad]

## Absicherung für nachgeladene Modelle (Wahrzeichen, 16.12.): netz/einstellungen.json
##  modelle.knoten_aus: Knotennamen wie im glb („Leuchtfeuer.licht_erwacht“), die nicht gezeichnet werden (Zustände, die erst eine Quest zeigt)
##  modelle.material_deckend: Materialnamen („Props_Glas“), die deckend statt durchsichtig gezeichnet werden (falls Durchsicht falsch aussieht)
const KNOTEN_AUS := ["Leuchtfeuer.licht_erwacht"]
static func absichern(o: Node) -> void:
	var aus := {}
	for k in Werte.liste("modelle.knoten_aus", KNOTEN_AUS):
		aus[_knotenname(String(k))] = true
	var deckend := {}
	for m in Werte.liste("modelle.material_deckend", []):
		deckend[String(m).to_lower()] = true
	var weg: Array = []
	var stapel: Array = [o]
	while stapel.size() > 0:
		var n: Node = stapel.pop_back()
		if n != o and aus.has(_knotenname(String(n.name))):
			weg.append(n)
			continue
		for c in n.get_children():
			stapel.append(c)
		if not deckend.is_empty() and n is MeshInstance3D and (n as MeshInstance3D).mesh != null:
			var mi := n as MeshInstance3D
			var neu: Mesh = null
			for si in mi.mesh.get_surface_count():
				var mat := mi.mesh.surface_get_material(si)
				if mat is BaseMaterial3D and deckend.has(String(mat.resource_name).to_lower()):
					if neu == null:
						neu = mi.mesh.duplicate()
					var m2 := (mat as BaseMaterial3D).duplicate() as BaseMaterial3D
					m2.transparency = BaseMaterial3D.TRANSPARENCY_DISABLED
					var c := m2.albedo_color
					c.a = 1.0
					m2.albedo_color = c
					neu.surface_set_material(si, m2)
			if neu != null:
				mi.mesh = neu
	for n in weg:
		n.get_parent().remove_child(n)
		n.free()

## Wie main._meshes_sammeln, aber Teile unter einem Flügelknoten (Name wie im glb, Godot ersetzt „.“ u. a. durch „_“) kommen in ft[i] statt in tl
static func _knotenname(n: String) -> String:
	return n.validate_node_name().replace(".", "_").to_lower()

func _sammeln_ohne(wurzel: Node, t: Transform3D, tl: Array, fl: Array, ft: Array, im: int) -> void:
	for c in wurzel.get_children():
		var ct := t
		if c is Node3D:
			ct = t * (c as Node3D).transform
		var i := im
		if i < 0:
			for j in fl.size():
				var kn := _knotenname(String(fl[j].get("knoten", "")))
				var cn := String(c.name).to_lower()
				if cn == kn or cn == String(fl[j].get("knoten", "")).to_lower():
					i = j
					break
		if c is MeshInstance3D and (c as MeshInstance3D).mesh != null:
			(ft[i] if i >= 0 else tl).append([(c as MeshInstance3D).mesh, ct])
		_sammeln_ohne(c, ct, tl, fl, ft, i)

## Wie _sammeln_ohne, dazu: Knoten aus rd.dach/rd.innen (samt Kindern) kommen nach teile.dach/innen, Knoten mit „_kol“ im Namen (nur Kollision) fallen weg
func _sammeln_raum(wurzel: Node, t: Transform3D, teile: Dictionary, rd: Dictionary, fl: Array, ft: Array, im: int, art: String) -> void:
	for c in wurzel.get_children():
		var cn := String(c.name).to_lower()
		if cn.contains("_kol"):
			continue
		var ct := t
		if c is Node3D:
			ct = t * (c as Node3D).transform
		var i := im
		if i < 0:
			for j in fl.size():
				var kn := String(fl[j].get("knoten", ""))
				if cn == _knotenname(kn) or cn == kn.to_lower():
					i = j
					break
		var a := art
		if a == "":
			for n in rd.get("dach", []):
				if cn == _knotenname(String(n)) or cn == String(n).to_lower():
					a = "dach"
			for n in rd.get("innen", []):
				if cn == _knotenname(String(n)) or cn == String(n).to_lower():
					a = "innen"
		if c is MeshInstance3D and (c as MeshInstance3D).mesh != null:
			var e := [(c as MeshInstance3D).mesh, ct]
			if i >= 0:
				ft[i].append(e)
			elif a != "":
				teile[a].append(e)
			else:
				teile["teile"].append(e)
		_sammeln_raum(c, ct, teile, rd, fl, ft, i, a)

## Modell-Gebäude einer Platzierung: Dach (ausgeblendet, solange der Held in einem Raum steht) und Innenteile (nur dann sichtbar) als eigene Knoten;
## Räume (Felder in Objekt-Koordinaten) gedreht und skaliert wie die Platzierung (sk, ry) als Rechteck in die Raumliste
func _raum_anlegen(wurzel: Node3D, v: Dictionary, xf: Transform3D, pos: Vector2, ry: float, sk: float) -> void:
	var dn := Node3D.new()
	dn.transform = xf
	for t in v["dach"]:
		var mi := MeshInstance3D.new()
		mi.mesh = t[0]
		mi.transform = t[1]
		mi.visibility_range_end = _fern_ab + 6.0
		dn.add_child(mi)
	var inn := Node3D.new()
	inn.transform = xf
	inn.visible = false
	for t in v["innen"]:
		var mi := MeshInstance3D.new()
		mi.mesh = t[0]
		mi.transform = t[1]
		inn.add_child(mi)
	wurzel.add_child(dn)
	wurzel.add_child(inn)
	dn.set_meta("innen", inn)
	alle_daecher.append(dn)
	(wurzel.get_meta("daecher") as Array).append(dn)
	for rr in raum_rechtecke((v["raum"] as Dictionary).get("raum", []), pos, ry, sk):
		raeume.append({"dach": dn, "rect": rr})

## Räume eines Modell-Gebäudes ({x0,x1,y0,y1} in Feldern, Objekt-Koordinaten) als Weltrechtecke: gedreht (ry wie die Platzierung) und skaliert (sk)
static func raum_rechtecke(raum: Array, pos: Vector2, ry: float, sk: float) -> Array:
	var aus: Array = []
	var b := Basis(Vector3.UP, ry)
	for r in raum:
		var lo := Vector2(INF, INF)
		var hi := Vector2(-INF, -INF)
		for e in [[r.x0, r.y0], [r.x1, r.y0], [r.x0, r.y1], [r.x1, r.y1]]:
			var w := b * (Vector3(float(e[0]), 0, float(e[1])) * sk)
			lo = Vector2(minf(lo.x, w.x), minf(lo.y, w.z))
			hi = Vector2(maxf(hi.x, w.x), maxf(hi.y, w.z))
		aus.append(Rect2(pos + lo, hi - lo))
	return aus

## Tor-Flügel einer Platzierung: Drehpunkt an „angel“ (Modellkoordinaten), die Flügel-Teile darunter; tueren.gd dreht ihn bei Annäherung
func _fluegel_anlegen(wurzel: Node3D, typ: String, v: Dictionary, xf: Transform3D) -> void:
	var d: Dictionary = obj_fluegel.get(typ, {})
	var fl: Array = d.get("fluegel", [])
	var ft: Array = v.get("fluegel", [])
	for i in mini(fl.size(), ft.size()):
		var a: Array = fl[i].get("angel", [0, 0, 0])
		var angel := Vector3(float(a[0]), float(a[1]), float(a[2]))
		var p := Node3D.new()
		p.transform = xf * Transform3D(Basis.IDENTITY, angel)
		for t in ft[i]:
			var mi := MeshInstance3D.new()
			mi.mesh = t[0]
			mi.transform = Transform3D(Basis.IDENTITY, -angel) * (t[1] as Transform3D)
			p.add_child(mi)
		wurzel.add_child(p)
		tueren().dazu(p, float(fl[i].get("auf", 100.0)), float(d.get("weit", 3.5)), xf.origin)

## Bäume, Felsen, Bauteile, Kleinteile, Sonderorte eines Chunks: je Objektart ein MultiMesh (Bibliothek) bzw. je glb-Teil eines
func _objekte_bauen(k: Vector2i, wurzel: Node3D) -> void:
	var liste: Array = obj_je_chunk.get(k, [])
	if liste.is_empty():
		return
	var gruppen := {}
	var zaeune: Array = []
	for p in liste:
		if String(obj_typen[int(p[0])]).begins_with("dorf_zaun"):
			zaeune.append(p)
	var voll: bool = Spielzustand.verbindung == "im_spiel" or Einstellungen.dichte_voll   # mit Server: ALLE Bäume (der Server sperrt alle Baumfelder); offline nur 30 %
	for p in liste:
		if int(p[7]) == 1 and not voll:
			continue
		var typ: String = obj_typen[int(p[0])]
		var x := float(p[1])
		var z := float(p[2])
		var sk := float(p[3])
		var dr := float(p[4])
		var baum := (typ.begins_with("stil_") or typ.begins_with("wald_baum") or typ.begins_with("holz_")) and not typ.contains("stamm") and not typ.contains("busch") and not typ.contains("schilf")
		var ry := 0.0
		if baum:
			ry = _zuf(x, z) * TAU
			sk *= 0.9 + _zuf(z, x) * 0.2
		elif typ.begins_with("dorf_zaun"):
			var waag := 99.0
			var senk := 99.0
			for q in zaeune:
				var ax := absf(float(q[1]) - x)
				var ay := absf(float(q[2]) - z)
				if ax + ay < 0.1:
					continue
				if ay < 0.3 and ax < 2.6:
					waag = minf(waag, ax)
				if ax < 0.3 and ay < 2.6:
					senk = minf(senk, ay)
			if senk < waag:
				ry = PI / 2.0
		ry -= deg_to_rad(dr)
		# Feinwerte je Objektart aus netz/einstellungen.json (Nutzer 16.12.: ohne Build nachjustieren): hoehe (Felder), skala, dreh (Grad)
		var fw: Dictionary = Werte.tabelle("modelle." + typ, {})
		var fh := float(fw.get("hoehe", 0.0))
		if not fw.is_empty():
			sk *= float(fw.get("skala", 1.0))
			ry -= deg_to_rad(float(fw.get("dreh", 0.0)))
		var mesh: Mesh = szene.bib_mesh(typ)
		if mesh != null:
			var hy: float = (float(p[6]) if p[6] != null else haupt._h(x, z)) - (0.1 if baum else 0.0) + fh
			if not gruppen.has(typ):
				gruppen[typ] = []
			gruppen[typ].append(Transform3D(Basis(Vector3.UP, ry).scaled(Vector3.ONE * sk), Vector3(x, hy, z)))
		elif String(obj_glb[typ]) != "" and int(p[5]) == 0:
			var pfad := String(obj_glb[typ]).replace("img/objekte3d/", "")
			var v := _glb_vorlage(pfad)
			if (v["teile"] as Array).is_empty():
				continue
			var s2 := sk * float(obj_masst[typ])
			var gk := "glb:" + pfad
			if not gruppen.has(gk):
				gruppen[gk] = []
			var gxf := Transform3D(Basis(Vector3.UP, ry).scaled(Vector3.ONE * s2), Vector3(x, (float(p[6]) if p[6] != null else haupt._h(x, z)) - float(v["unten"]) * s2 + fh, z))
			gruppen[gk].append(gxf)
			if v.has("fluegel"):
				_fluegel_anlegen(wurzel, typ, v, gxf)
			if v.has("raum"):
				_raum_anlegen(wurzel, v, gxf, Vector2(x, z), ry, sk)
				var fp := String((v["raum"] as Dictionary).get("fern", "")).replace("img/objekte3d/", "")
				if fp != "" and ResourceLoader.exists("res://modelle/" + fp):
					var fk := "fern:" + fp + "|" + pfad
					if not gruppen.has(fk):
						gruppen[fk] = []
					var fv := _glb_vorlage(fp)
					gruppen[fk].append(Transform3D(gxf.basis, Vector3(x, gxf.origin.y + (float(v["unten"]) - float(fv["unten"])) * s2, z)))
	for gk in gruppen:
		if String(gk).begins_with("fern:"):   # Fernmodell eines Modell-Gebäudes: erst ab _fern_ab
			for t in _glb_vorlage(String(gk).substr(5).get_slice("|", 0))["teile"]:
				_mm(wurzel, t[0], _mit_lage(gruppen[gk], t[1]), null, true, 95.0, _fern_ab)
		elif String(gk).begins_with("glb:"):
			var gv := _glb_vorlage(String(gk).substr(4))
			var nah := 95.0
			if gv.has("raum") and String((gv["raum"] as Dictionary).get("fern", "")) != "" and ResourceLoader.exists("res://modelle/" + String(gv["raum"]["fern"]).replace("img/objekte3d/", "")):
				nah = _fern_ab + 6.0   # volles Modell nur in der Nähe, weiter weg das Fernmodell
			for t in gv["teile"]:
				_mm(wurzel, t[0], _mit_lage(gruppen[gk], t[1]), null, true, nah)
		else:
			_mm(wurzel, szene.bib_mesh(gk), gruppen[gk], null, true, 95.0 if (String(gk).begins_with("stil_") or String(gk).begins_with("wald_baum") or String(gk).begins_with("holz_")) else 0.0)

## Gegner an den Gegnerplätzen des Chunks (gegner_je_platz je Platz, Art gewürfelt aus der Liste des Platzes, fest je Platz)
func _gegner_bauen(k: Vector2i) -> void:
	if haupt.online:
		return   # mit Server kommen Gegner nur vom Server
	var liste: Array = gegner_je_chunk.get(k, [])
	if liste.is_empty():
		return
	var neu: Array = []
	for pl in liste:
		var r := RandomNumberGenerator.new()
		r.seed = int(float(pl[0]) * 73.0) * 7919 + int(float(pl[1]) * 31.0)
		for i in haupt.gegner_je_platz:
			var art: String = pl[2][r.randi() % (pl[2] as Array).size()]
			if not haupt.FIG.has(art):
				continue
			var p := Vector3(float(pl[0]) + r.randf_range(-4.0, 4.0), 0, float(pl[1]) + r.randf_range(-4.0, 4.0))
			if not haupt._frei(p.x, p.z):
				p = Vector3(float(pl[0]), 0, float(pl[1]))
				if not haupt._frei(p.x, p.z):
					continue
			neu.append(haupt.gegner_spawnen(art, p, Vector3(float(pl[0]), 0, float(pl[1]))))
	gegner_von[k] = neu

func gegner_neu() -> void:
	for k in gegner_von.keys():
		for g in gegner_von[k]:
			haupt.gegner_entfernen(g)
	gegner_von.clear()
	for k in chunks.keys():
		_gegner_bauen(k)

## Betriebsart gewechselt (offline <-> mit Server): alle Chunks neu bauen (Baumdichte, Gehraster)
func alles_neu() -> void:
	for k in chunks.keys():
		_entladen(k)
	letzter_held = Vector2i(-9999, -9999)
