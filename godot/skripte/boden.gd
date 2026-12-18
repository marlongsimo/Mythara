extends Node3D
## Gegenstände am Boden (fallen gelassen, Beute, Todeshaufen): Spielzustand.boden = {id: {g, n, pos: Vector2 (Godot-Felder), haufen}}.
## Gezeigt als schwebendes Bild des Gegenstands; Antippen = hingehen und aufheben (Netz.aufheben).

var haupt: Node
var gel
var da := {}          # id -> Node3D
var _zeit := 0.0

func starten(h: Node) -> void:
	haupt = h
	gel = h.gelaende_obj
	name = "Boden"

func _bild(g: String) -> Texture2D:
	var pfad := "res://hud/bilder/ding/ding_%s.webp" % g
	if ResourceLoader.exists(pfad):
		return load(pfad)
	return null

func aktualisieren(dt: float) -> void:
	_zeit += dt
	var liste = Spielzustand.get("boden")
	if not (liste is Dictionary):
		return
	if _zeit < 0.25:
		return
	_zeit = 0.0
	for id in da.keys():
		if not (liste as Dictionary).has(id):
			(da[id] as Node).queue_free()
			da.erase(id)
	for id in liste:
		if da.has(id):
			continue
		var e: Dictionary = liste[id]
		var p: Vector2 = e.get("pos", Vector2.ZERO)
		var w := Node3D.new()
		w.position = Vector3(p.x, gel.steh_hoehe(p.x, p.y) + 0.45, p.y)
		add_child(w)
		var sp := Sprite3D.new()
		var tex := _bild(String(e.get("g", "")))
		if tex != null:
			sp.texture = tex
			sp.pixel_size = 0.7 / float(maxi(tex.get_width(), 1))
		else:
			var kugel := SphereMesh.new()
			kugel.radius = 0.18
			kugel.height = 0.36
			var mi := MeshInstance3D.new()
			mi.mesh = kugel
			var m := StandardMaterial3D.new()
			m.albedo_color = Color(1.0, 0.85, 0.3)
			m.emission_enabled = true
			m.emission = Color(1.0, 0.7, 0.2)
			mi.material_override = m
			w.add_child(mi)
		sp.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		sp.shaded = false
		sp.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
		sp.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
		if tex != null:
			w.add_child(sp)
		var n := int(e.get("n", 1))
		if n > 1:
			var l := Label3D.new()
			l.text = str(n)
			l.billboard = BaseMaterial3D.BILLBOARD_ENABLED
			l.pixel_size = 0.006
			l.font_size = 48
			l.outline_size = 12
			l.position = Vector3(0.3, -0.25, 0)
			l.no_depth_test = true
			w.add_child(l)
		da[id] = w
	# Leichen: Beute unter einem gerade besiegten Gegner erst zeigen (und antippbar machen), wenn die Leiche weg ist (wie leichen.ts)
	var leichen: Array = []
	for gid in Spielzustand.gegner:
		var g: Dictionary = Spielzustand.gegner[gid]
		if g.get("tot", false) and g.has("pos"):
			leichen.append(g["pos"])
	for id in da:
		var e2: Dictionary = (liste as Dictionary).get(id, {})
		var q: Vector2 = e2.get("pos", Vector2(-1e6, -1e6))
		var unter := false
		for lp in leichen:
			if (lp as Vector2).distance_to(q) < 1.3:
				unter = true
				break
		(da[id] as Node3D).visible = not unter
	# leichtes Schweben
	var t := Time.get_ticks_msec() / 1000.0
	for id in da:
		var w2: Node3D = da[id]
		var base: float = gel.steh_hoehe(w2.position.x, w2.position.z) + 0.45
		w2.position.y = base + sin(t * 2.0 + float(int(id) % 7)) * 0.05

## Antippen: nächster Gegenstand im Bild (höchstens 60 Bildpunkte): alle Stücke auf dem Feld aufheben
func antippen(bild: Vector2, kamera: Camera3D) -> bool:
	var t := _treffer(bild, kamera)
	if t.is_empty():
		return false
	_aufheben(t)
	return true

## Gegenstand am Boden unter dem Bildpunkt: {ids (alle auf dem Feld), p (Position), name}; {} = keiner
func _treffer(bild: Vector2, kamera: Camera3D) -> Dictionary:
	if not Netz.has_method("aufheben"):
		return {}
	var liste = Spielzustand.get("boden")
	if not (liste is Dictionary):
		return {}
	var best = null
	var bd := Werte.zahl("tipp.bodending", 60.0)
	for id in da:
		if not (da[id] as Node3D).visible:
			continue
		var sp := kamera.unproject_position((da[id] as Node3D).position)
		if sp.distance_to(bild) < bd:
			bd = sp.distance_to(bild)
			best = id
	if best == null or not (liste as Dictionary).has(best):
		return {}
	var p: Vector2 = (liste as Dictionary)[best].get("pos", Vector2.ZERO)
	var ids: Array = []
	for id in liste:
		var q: Vector2 = (liste as Dictionary)[id].get("pos", Vector2.INF)
		if floor(q.x) == floor(p.x) and floor(q.y) == floor(p.y):
			ids.append(id)
	var gn: String = String(Netz.gegenstand(String((liste as Dictionary)[best].get("g", ""))).get("name", ""))
	return {"ids": ids, "p": p, "name": gn}

func _aufheben(t: Dictionary) -> void:
	var gn: String = t["name"]
	var p: Vector2 = t["p"]
	Spielzustand.tat_zeigen("%s aufheben" % gn if gn != "" else "Aufheben")
	Netz.aufheben(t["ids"], Vector2(floor(p.x) + 0.5, floor(p.y) + 0.5))

## Langdruck-Menü: Gegenstand am Boden (Aufheben; bei mehreren auf dem Feld „Alles aufheben“ in einem Eintrag)
func ziel_bei(bild: Vector2, kamera: Camera3D) -> Dictionary:
	var t := _treffer(bild, kamera)
	if t.is_empty():
		return {}
	var gn: String = t["name"] if String(t["name"]) != "" else "Gegenstand"
	return {"art": "boden", "name": gn, "farbe": "ding", "server_ziel": {"art": "objekt", "typ": "boden", "id": str((t["ids"] as Array)[0]) if (t["ids"] as Array).size() > 0 else ""}, "aktionen": [{"text": "%s aufheben" % gn if (t["ids"] as Array).size() == 1 else "Alles aufheben", "sym": "✋", "haupt": true, "tat": func(): _aufheben(t)}]}
