extends Node3D
## Riftmere – Godot-Probe. Alles in einem Skript, damit die Probe leicht zu lesen ist.
## Maße: 1 Rechenfeld der Weltdaten = 1 Meter. x nach Osten, y (Welt) = z (Godot) nach Süden.

# Figuren wie im Live-Client (welt3d/held3d.ts, kampf3d.ts): Held 2,0 m; Gegner 2,0 m x MONSTER.hoehe / 96 (shared/config.ts);
# Maßstab = Zielhöhe / 1,8 (Grundgröße der Modelle). sicht: nur diese Teile (Waffen/Schilde, Frisuren) zeigen, alle anderen der Gruppe aus.
const FIG := {
	"held": {"pfad": "res://modelle/figuren/held4mann.glb", "h": 2.0, "tempo": 5.0, "ruhe": "ruhe", "lauf": "laufen",
		"aus": ["kopf.haar.", "kopf.bart."], "sicht": ["kopf.haar.undercut"], "haar": Color8(72, 46, 28), "haar_gebaut": Color8(182, 182, 182),
		"teile": ["waffe.schwert.ritter", "schild.rund"]},
	"bandit_spaeher": {"pfad": "res://modelle/figuren/bandit_baukasten3d.glb", "h": 2.0, "tempo": 1.6, "ruhe": "ruhe_bogen", "lauf": "gehen_bogen", "aus": ["waffe.", "schild."], "sicht": ["waffe.bogen"]},
	"bandit_dolch": {"pfad": "res://modelle/figuren/bandit_baukasten3d.glb", "h": 2.0, "tempo": 1.5, "ruhe": "ruhe", "lauf": "gehen", "aus": ["waffe.", "schild."], "sicht": ["waffe.dolch"]},
	"wildschwein": {"pfad": "res://modelle/figuren/wildschwein3d.glb", "h": 2.0 * 70.0 / 96.0, "tempo": 1.7, "ruhe": "ruhe", "lauf": "gehen"},
	"mooshocker": {"pfad": "res://modelle/figuren/mooshocker3d.glb", "h": 2.0, "tempo": 0.8, "ruhe": "ruhe", "lauf": "gehen"},
	"waldgolem": {"pfad": "res://modelle/figuren/waldgolem3d.glb", "h": 2.0 * 134.0 / 96.0, "tempo": 0.8, "ruhe": "ruhe", "lauf": "gehen"},
	"fuchs": {"pfad": "res://modelle/figuren/fuchs3d.glb", "h": 2.0 * 50.0 / 96.0, "tempo": 2.0, "ruhe": "ruhe", "lauf": "gehen"},
	"wegelagerer_knueppel": {"pfad": "res://modelle/figuren/wegelagerer_knueppel3d.glb", "h": 2.0, "tempo": 1.5, "ruhe": "ruhe", "lauf": "gehen"},
	"npc_nia": {"pfad": "res://modelle/figuren/npc_nia.glb", "h": 2.0, "tempo": 2.0, "ruhe": "ruhe", "lauf": "gehen"},
	"npc_buergermeister_waldmark": {"pfad": "res://modelle/figuren/npc_buergermeister_waldmark.glb", "h": 2.0, "tempo": 2.0, "ruhe": "ruhe", "lauf": "gehen"},
	"npc_marktfrau": {"pfad": "res://modelle/figuren/npc_marktfrau.glb", "h": 2.0, "tempo": 2.0, "ruhe": "ruhe", "lauf": "gehen"},
	"npc_alter_bauer": {"pfad": "res://modelle/figuren/npc_alter_bauer.glb", "h": 2.0, "tempo": 2.0, "ruhe": "ruhe", "lauf": "gehen"},
	"npc_junger_knecht": {"pfad": "res://modelle/figuren/npc_junger_knecht.glb", "h": 2.0, "tempo": 2.0, "ruhe": "ruhe", "lauf": "gehen"},
	"npc_fischer": {"pfad": "res://modelle/figuren/npc_fischer.glb", "h": 2.0, "tempo": 2.0, "ruhe": "ruhe", "lauf": "gehen"},
	"stadtwache3d": {"pfad": "res://modelle/figuren/stadtwache3d.glb", "h": 2.0, "tempo": 2.0, "ruhe": "ruhe", "lauf": "gehen"},
	"wegelagerer_schleuder": {"pfad": "res://modelle/figuren/wegelagerer_schleuder3d.glb", "h": 2.0, "tempo": 1.5, "ruhe": "ruhe", "lauf": "gehen"},
}
# Mischung wie die Gegnerplätze rund um die Waldmark (realtime/welt/gegnerplaetze.json): Späher 11, Dolch 9, Wildschwein 7, Mooshocker 7, Golem 6, Fuchs 4, Wegelagerer 2
const GEGNER_MIX := ["bandit_spaeher", "bandit_dolch", "wildschwein", "mooshocker", "waldgolem", "bandit_spaeher", "fuchs", "bandit_dolch", "wildschwein", "mooshocker",
	"bandit_spaeher", "waldgolem", "bandit_dolch", "wegelagerer_knueppel", "wildschwein", "bandit_spaeher", "mooshocker", "fuchs", "bandit_dolch", "waldgolem", "wegelagerer_schleuder"]

var welt: Dictionary
var licht: DirectionalLight3D
var rig: Node3D
var kamera: Camera3D
var yaw := 0.0
var pitch := 54.4
var dist := 24.0

var held: Dictionary          # {wurzel, ap, anim, ziel, hat_ziel}
var gegner: Array = []
var szenen := {}              # Name -> PackedScene
var rng := RandomNumberGenerator.new()
var marker: MeshInstance3D

# Eingabe
var press_pos := Vector2.ZERO
var press_down := false
var moved := false
var touches := {}
var pinch_bis := 0.0
var pinch_abstand := 0.0

# Oberfläche
var info: Label
var t_info := 0.0
var schatten_an := false
var vsync_an := true
var anz_gegner := 0

# Stil
var umgebung: Dictionary
var we: WorldEnvironment
var env_live: Environment
var szene_obj
var modern_obj
var stil_modern := true
# Licht je Stil (Verhältnis Sonne : Umgebung wie live 2,9 : 1,1, damit Wände Licht- und Schattenseiten haben)
var L := {"live": {"sonne": 4.6, "umg": 1.75, "sat": 0.82}, "modern": {"sonne": 1.9, "umg": 0.7, "sat": 1.0}}
var gelaende_obj
var ladezeit_ms := 0
var szene_mb := 0.0
var daecher_aus := false      # Einstellung „Dächer“ (user://einstellungen.cfg)
var daecher_knopf: Button
var alle_daecher: Array = []
var neue_haeuser: Array = []

# ───────────────────────── Bewohner (NPCs) wie im Live-Client ─────────────────────────
var npc_sprites: Array = []
var npc_geher: Array = []
var npc_zeit := 0.0

func _npcs_bauen() -> void:
	var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://daten/npcs.json"))
	# Bildfiguren: Streifen aus Einzelbildern, Blickrichtung zur Kamera, ruhig vor und zurück durch die Bilder (wie welt3d.ts figuren())
	var i := 0
	for f in d["sprites"]:
		var tex: Texture2D = load("res://modelle/figuren/npc/%s.webp" % f["figur"])
		if tex == null:
			continue
		var sp := Sprite3D.new()
		var n := maxi(1, int(round(float(tex.get_width()) / float(tex.get_height()))))
		sp.texture = tex
		sp.hframes = n
		sp.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		sp.pixel_size = 2.25 / float(tex.get_height())
		sp.offset = Vector2(0, float(tex.get_height()) * (0.5 - 0.06))
		sp.flip_h = bool(f["links"])
		sp.shaded = false
		sp.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
		sp.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
		sp.alpha_scissor_threshold = 0.35
		var x := float(f["x"])
		var z := float(f["y"])
		sp.position = Vector3(x, _h(x, z) + 0.08, z)
		add_child(sp)
		npc_sprites.append({"node": sp, "n": n, "takt": float(i) * 0.7})
		i += 1
	# Stadtwache als 3D-Figur am Osttor
	var w := _figur_bauen("stadtwache3d")
	var wx := float(d["wache"]["x"])
	var wz := float(d["wache"]["y"])
	w["wurzel"].position = Vector3(wx, _h(wx, wz), wz)
	w["wurzel"].rotation.y = -PI / 2.0 if bool(d["wache"]["links"]) else 0.0
	add_child(w["wurzel"])
	_anim(w, "ruhe")
	# Bewohner, die umhergehen (Wegsuche über das Gehraster: Wände und Möbel sind gesperrt)
	for sp_ in d["wanderer"]:
		var g := _figur_bauen(sp_["datei"])
		g["rect_drinnen"] = sp_["drinnen"]
		g["rect_draussen"] = sp_["draussen"]
		g["draussen"] = false
		g["weg"] = []
		g["pause"] = rng.randf_range(0.5, 4.0)
		var start := _zufallsfeld(sp_["drinnen"])
		g["wurzel"].position = Vector3(start.x, _h(start.x, start.z), start.z)
		add_child(g["wurzel"])
		_anim(g, "ruhe")
		if g["ap"] != null:
			(g["ap"] as AnimationPlayer).seek(rng.randf() * 2.0)
		npc_geher.append(g)

func _zufallsfeld(r: Array) -> Vector3:
	var x0 := int(r[0])
	var z0 := int(r[1])
	var x1 := int(r[2])
	var z1 := int(r[3])
	for k in 30:
		var cx := rng.randi_range(x0, x1)
		var cz := rng.randi_range(z0, z1)
		if _frei(cx + 0.5, cz + 0.5):
			return Vector3(cx + 0.5, 0, cz + 0.5)
	return Vector3(x0 + 0.5, 0, z0 + 0.5)

func _npcs_bewegen(dt: float) -> void:
	npc_zeit += dt
	for sp in npc_sprites:
		var n: int = sp["n"]
		(sp["node"] as Sprite3D).frame = clampi(int(floor(pingpong(npc_zeit * 3.0 + float(sp["takt"]) * 3.0, float(n) - 0.01))), 0, n - 1)
	for g in npc_geher:
		var w: Node3D = g["wurzel"]
		var weg: Array = g["weg"]
		if weg.is_empty():
			g["pause"] -= dt
			if g["pause"] <= 0.0:
				var rect: Array = g["rect_drinnen"]
				if g["rect_draussen"] != null and not g["draussen"] and rng.randf() < 0.5:
					rect = g["rect_draussen"]
					g["draussen"] = true
				else:
					g["draussen"] = false
				var ziel := _zufallsfeld(rect)
				g["weg"] = _weg_suchen(w.position, ziel)
				if (g["weg"] as Array).is_empty():
					g["pause"] = 1.0
		else:
			var ziel2: Vector3 = weg[0]
			var dd := ziel2 - w.position
			dd.y = 0.0
			var l := dd.length()
			if l < 0.08:
				weg.pop_front()
				g["weg"] = weg
				if weg.is_empty():
					g["pause"] = rng.randf_range(3.0, 10.0)
					_anim(g, "ruhe")
			else:
				var r := dd / l
				w.position += r * minf(float(g["tempo"]) * dt, l)
				w.position.y = _h(w.position.x, w.position.z)
				w.rotation.y = lerp_angle(w.rotation.y, atan2(r.x, r.z), minf(1.0, dt * 8.0))
				_anim(g, "gehen")
var raeume: Array = []      # begehbare Räume: {dach, rect(x0,x1,z0,z1 in Welt), drin}

# ───────────────────────── Kollision und Wegfindung (Gehraster der Welt) ─────────────────────────
var gitter: AStarGrid2D
var geh: Array = []
func _gitter_bauen() -> void:
	# Das Gehraster der Live-Welt (geh je Chunk: '.' begehbar, alles andere gesperrt: Wände, Zaun, Möbel, Wasser, Bäume)
	geh = umgebung["geh"]
	var b := int(umgebung["b"])
	var h := int(umgebung["h"])
	gitter = AStarGrid2D.new()
	gitter.region = Rect2i(0, 0, b, h)
	gitter.cell_size = Vector2.ONE
	gitter.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	gitter.default_compute_heuristic = AStarGrid2D.HEURISTIC_OCTILE
	gitter.default_estimate_heuristic = AStarGrid2D.HEURISTIC_OCTILE
	gitter.update()
	for z in h:
		var zeile: String = geh[z]
		for x in b:
			if zeile[x] != ".":
				gitter.set_point_solid(Vector2i(x, z), true)

func _zelle(x: float, z: float) -> Vector2i:
	return Vector2i(int(floor(x - float(umgebung["x0"]))), int(floor(z - float(umgebung["z0"]))))

func _frei(x: float, z: float) -> bool:
	var c := _zelle(x, z)
	if c.x < 0 or c.y < 0 or c.x >= int(umgebung["b"]) or c.y >= int(umgebung["h"]):
		return false
	return not gitter.is_point_solid(c)

func _naechste_freie(c: Vector2i) -> Vector2i:
	# nächstes begehbares Feld (Spirale), z. B. wenn man in eine Wand tippt
	var b := int(umgebung["b"])
	var h := int(umgebung["h"])
	for r in range(0, 9):
		for dz in range(-r, r + 1):
			for dx in range(-r, r + 1):
				if maxi(absi(dx), absi(dz)) != r:
					continue
				var q := Vector2i(c.x + dx, c.y + dz)
				if q.x >= 0 and q.y >= 0 and q.x < b and q.y < h and not gitter.is_point_solid(q):
					return q
	return c

func _weg_suchen(von: Vector3, nach: Vector3) -> Array:
	var a := _naechste_freie(_zelle(von.x, von.z))
	var z := _naechste_freie(_zelle(nach.x, nach.z))
	var ids: Array[Vector2i] = gitter.get_id_path(a, z)
	var weg: Array = []
	var x0 := float(umgebung["x0"])
	var z0 := float(umgebung["z0"])
	for i in range(1, ids.size()):
		weg.append(Vector3(ids[i].x + x0 + 0.5, 0, ids[i].y + z0 + 0.5))
	return weg
var klar_mat: ShaderMaterial

func _klar_material() -> ShaderMaterial:
	if klar_mat == null:
		klar_mat = ShaderMaterial.new()
		klar_mat.shader = load("res://skripte/klar.gdshader")
		for n in ["holz", "stein", "putz", "dach", "stroh"]:
			klar_mat.set_shader_parameter(n, load("res://daten/korn_%s.png" % n))
	return klar_mat

## Teile eines Gebäude-Modells einsammeln: Mesh und Lage; das Teil „dach“ getrennt von der Hülle
func _bau_teile(n: Node, t: Transform3D, aus: Dictionary) -> void:
	for c in n.get_children():
		var ct := t
		if c is Node3D:
			ct = t * (c as Node3D).transform
		if c is MeshInstance3D and (c as MeshInstance3D).mesh != null:
			var art := "dach" if _unter_dach(c) else "huelle"
			aus[art].append([(c as MeshInstance3D).mesh, ct])
		_bau_teile(c, ct, aus)

func _unter_dach(n: Node) -> bool:
	while n != null:
		if n.name == "dach":
			return true
		n = n.get_parent()
	return false

func _bau_multimesh(teile: Array, xfs: Array) -> void:
	if xfs.is_empty():
		return
	for t in teile:
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.mesh = t[0]
		mm.instance_count = xfs.size()
		for i in xfs.size():
			mm.set_instance_transform(i, (xfs[i] as Transform3D) * (t[1] as Transform3D))
		var mmi := MultiMeshInstance3D.new()
		mmi.multimesh = mm
		mmi.material_override = _klar_material()
		mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		add_child(mmi)

func _klar_anwenden(n: Node) -> void:
	if n is GeometryInstance3D:
		(n as GeometryInstance3D).material_override = _klar_material()
	for c in n.get_children():
		_klar_anwenden(c)
var schatten_knopf: Button

func _ready() -> void:
	rng.seed = 4711
	welt = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt.json"))
	var t_start := Time.get_ticks_msec()
	umgebung = JSON.parse_string(FileAccess.get_file_as_string("res://daten/umgebung.json"))
	gelaende_obj = load("res://skripte/gelaende.gd").new()
	gelaende_obj.daten(umgebung)
	_umgebung_bauen()
	szene_obj = load("res://skripte/szene.gd").new()
	szene_obj.laden(self, Vector3(-6400, 0, -6400))
	gelaende_obj.bauen(self, umgebung)
	modern_obj = load("res://skripte/modern.gd").new()
	modern_obj.bauen(self, umgebung, _h, gelaende_obj)
	_einstellungen_laden()
	if "dachaus" in OS.get_cmdline_user_args():
		daecher_aus = true
	# Alle Gebäude der Waldmark im Stil „Klar“ (haus/bauten_klar.py), an den Plätzen der Live-Welt; Höhe wie welt3d: hoehe(x, y - 0.5)
	var plaetze: Array = JSON.parse_string(FileAccess.get_file_as_string("res://haus/bauten/bauten.json"))
	# Jedes Gebäude (Bauplan) liegt nur einmal als Modell vor; die Plätze (Position, Drehung, Größe) stehen in bauten.json.
	# Hülle und Dach werden je Bauplan als MultiMesh gezeichnet; nur betretbare Häuser bekommen ein eigenes Dach-Teil, das sich ausblenden lässt.
	var vorlagen := {}
	var huellen := {}
	var daecher := {}
	for pl in plaetze:
		var id: String = pl["id"]
		if not vorlagen.has(id):
			var inst: Node = load("res://haus/bauten/%s.glb" % id).instantiate()
			var teile := {"huelle": [], "dach": []}
			_bau_teile(inst, Transform3D.IDENTITY, teile)
			vorlagen[id] = teile
			inst.free()
			huellen[id] = {}
			daecher[id] = {}
		var sc := float(pl["s"])
		var xf := Transform3D(Basis(Vector3.UP, -deg_to_rad(float(pl["dreh"]))).scaled(Vector3.ONE * sc), Vector3(float(pl["x"]), _h(float(pl["x"]), float(pl["y"]) - 0.5), float(pl["y"])))
		var gk := Vector2i(int(floor(float(pl["x"]) / 32.0)), int(floor(float(pl["y"]) / 32.0)))   # je Chunk ein MultiMesh: der Sichtkegel lässt Fernes weg
		if not huellen[id].has(gk):
			huellen[id][gk] = []
			daecher[id][gk] = []
		huellen[id][gk].append(xf)
		var betretbar: bool = not (pl.get("raeume", []) as Array).is_empty()
		var dn: Node3D = null
		if betretbar:
			dn = Node3D.new()
			dn.transform = xf
			for t in vorlagen[id]["dach"]:
				var mi := MeshInstance3D.new()
				mi.mesh = t[0]
				mi.transform = t[1]
				mi.material_override = _klar_material()
				dn.add_child(mi)
			add_child(dn)
			alle_daecher.append(dn)
		else:
			daecher[id][gk].append(xf)
		for r in pl.get("raeume", []):
			raeume.append({"dach": dn, "rect": Rect2(float(pl["x"]) + float(r[0]) * sc, float(pl["y"]) + float(r[2]) * sc, (float(r[1]) - float(r[0])) * sc, (float(r[3]) - float(r[2])) * sc)})
	for id in vorlagen:
		for gk in huellen[id]:
			_bau_multimesh(vorlagen[id]["huelle"], huellen[id][gk])
			_bau_multimesh(vorlagen[id]["dach"], daecher[id][gk])
	# Kleinteile im Stil „Klar“ (haus/kleinteile_klar.py): je Art ein MultiMesh
	var kt: Array = JSON.parse_string(FileAccess.get_file_as_string("res://haus/kleinteile/kleinteile.json"))
	var kt_arten := {}
	for p in kt:
		if not kt_arten.has(p["id"]):
			kt_arten[p["id"]] = []
		kt_arten[p["id"]].append(p)
	for id in kt_arten:
		var sz: Node = load("res://haus/kleinteile/%s.glb" % id).instantiate()
		var mesh: Mesh = null
		var st: Array = [sz]
		while st.size() > 0 and mesh == null:
			var n: Node = st.pop_back()
			if n is MeshInstance3D: mesh = (n as MeshInstance3D).mesh
			for c in n.get_children(): st.append(c)
		sz.free()
		var liste: Array = kt_arten[id]
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.mesh = mesh
		mm.instance_count = liste.size()
		for i in liste.size():
			var q: Dictionary = liste[i]
			var x := float(q["x"]); var z := float(q["y"])
			mm.set_instance_transform(i, Transform3D(Basis(Vector3.UP, float(q["ry"])).scaled(Vector3.ONE * float(q["s"])), Vector3(x, _h(x, z), z)))
		var mmi := MultiMeshInstance3D.new()
		mmi.multimesh = mm
		mmi.material_override = _klar_material()
		add_child(mmi)
		neue_haeuser.append(mmi)
	# echte glb-Objekte (Kessel, Herd …) wieder setzen: Unterkante auf den Boden wie welt3d/weltglb.ts
	for q in JSON.parse_string(FileAccess.get_file_as_string("res://haus/kleinteile/glbteile.json")):
		var pfad := "res://modelle/" + String(q["glb"])
		if not ResourceLoader.exists(pfad): continue
		var o: Node3D = load(pfad).instantiate()
		var tl: Array = []
		_meshes_sammeln(o, Transform3D.IDENTITY, tl)
		var bb := _aabb_von(tl)
		var x := float(q["x"]); var z := float(q["y"]); var sk := float(q["s"])
		o.scale = Vector3.ONE * sk
		o.rotation.y = float(q["ry"])
		o.position = Vector3(x, _h(x, z) - bb.position.y * sk, z)
		add_child(o)
		neue_haeuser.append(o)
	# Brunnen und Marktstände im Stil „Klar“ (Fuß wie welt3d: Höhe am Fuß, keine Drehung)
	for teil in [["brunnen_01", 48.0, 32.85], ["marktstand_01", 39.5, 39.0], ["marktstand_03", 56.0, 40.0], ["marktstand_02", 43.5, 42.0], ["marktstand_02", 34.5, 40.5]]:
		var o: Node3D = load("res://haus/%s_klar.glb" % teil[0]).instantiate()
		o.position = Vector3(teil[1], _h(teil[1], teil[2]), teil[2])
		_klar_anwenden(o)
		add_child(o)
		neue_haeuser.append(o)
	_gitter_bauen()
	_npcs_bauen()
	_held_bauen()
	_kamera_bauen()
	_oberflaeche_bauen()
	var n0 := 50
	for a in OS.get_cmdline_user_args():
		if a.begins_with("dist="): dist = float(a.substr(5))
		if a.begins_with("n="): n0 = int(a.substr(2))
		if a.begins_with("pitch="): pitch = float(a.substr(6))
	_stil_setzen(stil_modern)
	ladezeit_ms = Time.get_ticks_msec() - t_start
	szene_mb = 0.0
	for f in ["szene.bin", "szene.json", "hoehe.bild", "splat.bild", "umgebung.json", "detail.png"]:
		var fa := FileAccess.open("res://daten/" + f, FileAccess.READ)
		if fa != null:
			szene_mb += float(fa.get_length()) / 1048576.0
	for a in OS.get_cmdline_user_args():
		if a.begins_with("dist="): dist = float(a.substr(5))
		if a.begins_with("pitch="): pitch = float(a.substr(6))
		if a.begins_with("yaw="): yaw = deg_to_rad(float(a.substr(4)))
		if a.begins_with("held="): held["wurzel"].position = Vector3(float(a.substr(5).split(",")[0]), 0, float(a.substr(5).split(",")[1])); held["wurzel"].position.y = _h(held["wurzel"].position.x, held["wurzel"].position.z)
		if a == "schatten": schatten_an = true; licht.shadow_enabled = true
		if a == "ohneschatten": schatten_an = false; licht.shadow_enabled = false
		if a.begins_with("sd="): licht.directional_shadow_max_distance = float(a.substr(3))
	_gegner_setzen(n0)
	if "wegtest" in OS.get_cmdline_user_args():
		# Selbsttest: Weg ins Rathaus, in einen Zaun und über den Platz
		var von := Vector3(48.0, 0, 38.0)
		for ziel in [Vector3(38.5, 0, 23.5), Vector3(14.5, 0, 30.0), Vector3(88.0, 0, 11.0), Vector3(48.0, 0, 60.0), Vector3(64.0, 0, 26.0)]:
			var weg := _weg_suchen(von, ziel)
			var durch_wand := 0
			for q in weg:
				if not _frei(q.x, q.z):
					durch_wand += 1
			print("WEGTEST von ", von, " nach ", ziel, ": ", weg.size(), " Felder, durch Wand: ", durch_wand, ", Endfeld frei: ", (_frei(weg[-1].x, weg[-1].z) if weg.size() > 0 else "kein Weg"))
		print("WEGTEST Start frei: ", _frei(48.0, 37.5), " Palisade (87.5, 20) frei: ", _frei(87.5, 20.0), " Haus-Wand (35.5, 22.5) frei: ", _frei(35.5, 22.5), " Tür (38.5, 26.5) frei: ", _frei(38.5, 26.5))
	if "galerie" in OS.get_cmdline_user_args():
		# zum Prüfen: je eine Gegnerart in einer Reihe vor dem Helden, stehend
		var arten: Array = []
		var i := 0
		for g in gegner:
			if g["art"] in arten: continue
			arten.append(g["art"])
			var hp: Vector3 = held["wurzel"].position
			var p := hp + Vector3(-7.0 + i * 2.0, 0, -2.5)
			p.y = _h(p.x, p.z)
			g["wurzel"].position = p
			g["wurzel"].rotation.y = 0.0
			g["pause"] = 9999.0
			i += 1

# ───────────────────────── Licht und Umgebung ─────────────────────────
func _umgebung_bauen() -> void:
	# Live (welt3d.ts): Sonne #ffdcae 2.9, Himmel #c6dcff / Boden #5a4a30 1.1, ACES 1.12, Nebel #b9cfe0 60..150, Kamera 42 Grad
	# Helligkeit per Pixelvergleich mit dem Live-Bild abgeglichen (Boden, Pflaster, Weg)
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color("b9cfe0")
	var sky := Sky.new()
	var sm := ProceduralSkyMaterial.new()
	var mitte := Color("c6dcff").lerp(Color("5a4a30"), 0.5)
	sm.sky_top_color = Color("c6dcff")
	sm.sky_horizon_color = mitte
	sm.ground_horizon_color = mitte
	sm.ground_bottom_color = Color("5a4a30")
	sky.sky_material = sm
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("c6dcff").lerp(Color("5a4a30"), 0.1)
	env.ambient_light_energy = 1.75
	env.adjustment_enabled = true   # Godots Tonemapper sättigt stärker als three.js: zurücknehmen
	env.adjustment_saturation = 0.82
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC   # Godots ACES sättigt dunkle Töne stärker als three.js
	env.tonemap_exposure = 1.0
	for a in OS.get_cmdline_user_args():
		if a.begins_with("tm="): env.tonemap_mode = int(a.substr(3))
		if a.begins_with("ex="): env.tonemap_exposure = float(a.substr(3))
	env.fog_enabled = true
	env.fog_mode = Environment.FOG_MODE_DEPTH
	env.fog_light_color = Color("b9cfe0")
	env.fog_depth_begin = 60.0
	env.fog_depth_end = 150.0
	env.fog_depth_curve = 1.0
	env.fog_density = 1.0
	env_live = env
	we = WorldEnvironment.new()
	we.environment = env
	add_child(we)
	licht = DirectionalLight3D.new()
	licht.light_color = Color("ffdcae")
	licht.light_energy = 2.7
	licht.shadow_enabled = false
	licht.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	licht.directional_shadow_max_distance = 76.0
	licht.shadow_bias = 0.05
	licht.basis = Basis.looking_at(Vector3(30, -55, -22).normalized())   # Live: Licht bei Ziel + (-30, 55, 22)
	for a in OS.get_cmdline_user_args():
		for st in ["live", "modern"]:
			for k in ["sonne", "umg", "sat"]:
				if a.begins_with(st + "." + k + "="):
					L[st][k] = float(a.split("=")[1])
	add_child(licht)

func _h(x: float, z: float) -> float:
	# Geländehöhe (wie welt3d.ts: zwei Dreiecke je Feld) über das ganze geladene Umfeld
	var b := int(umgebung["b"])
	var nb := b + 1
	var lx := x - float(umgebung["x0"])
	var lz := z - float(umgebung["z0"])
	var xi := clampi(int(floor(lx)), 0, b - 1)
	var zi := clampi(int(floor(lz)), 0, int(umgebung["h"]) - 1)
	var fx := clampf(lx - xi, 0.0, 1.0)
	var fz := clampf(lz - zi, 0.0, 1.0)
	var hh: Array = umgebung["hoehe"]
	var a: float = hh[zi * nb + xi]
	var bb: float = hh[zi * nb + xi + 1]
	var c: float = hh[(zi + 1) * nb + xi]
	var e: float = hh[(zi + 1) * nb + xi + 1]
	if fx + fz < 1.0:
		return a + (bb - a) * fx + (c - a) * fz
	return e + (c - e) * (1.0 - fx) + (bb - e) * (1.0 - fz)

# ───────────────────────── Stil: Live / Modern ─────────────────────────
func _stil_setzen(_modern: bool) -> void:
	# Es gibt nur noch den neuen Stil („Modern“); der alte Live-Stil entfiel mit den Altdaten der Szene (Größe).
	stil_modern = true
	we.environment = modern_obj.env
	var l: Dictionary = L["modern"]
	we.environment.ambient_light_energy = l["umg"]
	we.environment.adjustment_saturation = l["sat"]
	if RenderingServer.get_current_rendering_method() == "mobile":
		# Der Mobile-Renderer (iPhone/Android) rechnet linear in HDR und wirkt ohne Zugabe blasser als der Compatibility-Renderer
		we.environment.adjustment_saturation = l["sat"] + 0.3
		we.environment.adjustment_contrast = 1.12
		we.environment.tonemap_exposure = 0.52
	modern_obj.gras_knoten.visible = true
	szene_obj.muster(true)
	for h in neue_haeuser:
		h.visible = true
	if modern_obj.vignette != null:
		modern_obj.vignette.visible = true
	licht.light_color = Color("ffdca8")   # goldene Sonne; die Schatten bleiben kühl
	licht.light_energy = l["sonne"]
	licht.basis = Basis.looking_at(Vector3(30, -40, -24).normalized())
	licht.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	licht.directional_shadow_max_distance = 35.0
	licht.shadow_blur = 1.6
	licht.shadow_opacity = 0.55
	pitch = 48.0
	dist = 12.0
	kamera.fov = 45.0
	schatten_an = true
	licht.shadow_enabled = schatten_an
	if schatten_knopf != null:
		schatten_knopf.text = "Schatten: " + ("an" if schatten_an else "aus")

# ───────────────────────── Modelle aus glb: als MultiMesh ─────────────────────────
func _meshes_sammeln(wurzel: Node, t: Transform3D, aus: Array) -> void:
	for c in wurzel.get_children():
		var ct := t
		if c is Node3D:
			ct = t * (c as Node3D).transform
		if c is MeshInstance3D and (c as MeshInstance3D).mesh != null:
			aus.append([(c as MeshInstance3D).mesh, ct])
		_meshes_sammeln(c, ct, aus)

func _aabb_von(teile: Array) -> AABB:
	var erst := true
	var r := AABB()
	for p in teile:
		var bb: AABB = p[1] * (p[0] as Mesh).get_aabb()
		if erst:
			r = bb
			erst = false
		else:
			r = r.merge(bb)
	return r

# ───────────────────────── Figuren ─────────────────────────
func _ap_finden(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n
	for c in n.get_children():
		var r := _ap_finden(c)
		if r != null:
			return r
	return null

func _skelett_finden(n: Node) -> Skeleton3D:
	if n is Skeleton3D:
		return n
	for c in n.get_children():
		var r := _skelett_finden(c)
		if r != null:
			return r
	return null

func _teil_anhaengen(skel: Skeleton3D, pfad: String) -> void:
	# Teil (Waffe, Schild, Rüstung) aus held4mann.teile: an Knochen gehängte Teile kommen als BoneAttachment3D,
	# gehäutete Teile als MeshInstance3D mit eigener Haut -> an das Skelett des Helden binden (wie welt3d/teilanhaengen.ts)
	var ps: PackedScene = load(pfad)
	if ps == null:
		return
	var t := ps.instantiate()
	var stapel: Array = [t]
	while stapel.size() > 0:
		var n: Node = stapel.pop_back()
		if n is BoneAttachment3D:
			var ba := BoneAttachment3D.new()
			ba.bone_name = (n as BoneAttachment3D).bone_name
			skel.add_child(ba)
			for c in n.get_children():
				if c is Node3D:
					var k := (c as Node3D).duplicate()
					ba.add_child(k)
			continue
		if n is Node3D and not (n is MeshInstance3D) and skel.find_bone(String(n.name)) >= 0:
			# starres Teil unter einem Knoten mit Knochennamen (wie three.js: Lage relativ zu diesem Knochen)
			var ba2 := BoneAttachment3D.new()
			ba2.bone_name = String(n.name)
			skel.add_child(ba2)
			for c in n.get_children():
				if c is Node3D:
					ba2.add_child((c as Node3D).duplicate())
			continue
		if n is MeshInstance3D and (n as MeshInstance3D).skin != null:
			var mi := (n as MeshInstance3D).duplicate() as MeshInstance3D
			mi.skin = (n as MeshInstance3D).skin
			skel.add_child(mi)
			mi.skeleton = NodePath("..")
			mi.transform = Transform3D.IDENTITY
			continue
		for c in n.get_children():
			stapel.append(c)
	t.queue_free()

func _figur_bauen(art: String) -> Dictionary:
	var f: Dictionary = FIG[art]
	if not szenen.has(art):
		szenen[art] = load(f["pfad"])
	var inst: Node3D = (szenen[art] as PackedScene).instantiate()
	var wurzel := Node3D.new()
	wurzel.add_child(inst)
	inst.scale = Vector3.ONE * float(f["h"]) / 1.8
	# Teile ein-/ausblenden (Godot schreibt Punkte in Knotennamen als „_“)
	var aus: Array = f.get("aus", [])
	var sicht: Array = f.get("sicht", [])
	if aus.size() > 0:
		var stapel: Array = [inst]
		while stapel.size() > 0:
			var n: Node = stapel.pop_back()
			for c in n.get_children():
				stapel.append(c)
			if n is MeshInstance3D:
				var name := String(n.name)
				for a in aus:
					if name.begins_with(String(a).replace(".", "_")):
						n.visible = false
						for v in sicht:
							if name.begins_with(String(v).replace(".", "_")):
								n.visible = true
								if f.has("haar") and String(v).begins_with("kopf.haar"):
									var hc: Color = f["haar"]
									var gb: Color = f["haar_gebaut"]
									var mi := n as MeshInstance3D
									for si in mi.mesh.get_surface_count():
										var m := mi.get_active_material(si)
										if m is StandardMaterial3D:
											var m2 := (m as StandardMaterial3D).duplicate() as StandardMaterial3D
											m2.albedo_color = Color(hc.srgb_to_linear().r / maxf(gb.srgb_to_linear().r, 0.01), hc.srgb_to_linear().g / maxf(gb.srgb_to_linear().g, 0.01), hc.srgb_to_linear().b / maxf(gb.srgb_to_linear().b, 0.01)).linear_to_srgb()
											mi.set_surface_override_material(si, m2)
	var skel := _skelett_finden(inst)
	if skel != null:
		for t in f.get("teile", []):
			_teil_anhaengen(skel, "res://modelle/figuren/held4mann_teile/%s.glb" % t)
	var ap := _ap_finden(inst)
	if ap != null:
		for n in [f["ruhe"], f["lauf"]]:
			if ap.has_animation(n):
				ap.get_animation(n).loop_mode = Animation.LOOP_LINEAR
	return {"wurzel": wurzel, "ap": ap, "anim": "", "tempo": f["tempo"], "ziel": Vector3.ZERO, "pause": 0.0, "art": art,
		"ruhe": f["ruhe"], "lauf": f["lauf"], "bb": Vector3.ONE * float(f["h"])}

func _anim(fg: Dictionary, name: String) -> void:
	if fg["ap"] == null or fg["anim"] == name:
		return
	fg["anim"] = name
	var ap: AnimationPlayer = fg["ap"]
	if ap.has_animation(name):
		ap.play(name, 0.15)

func _held_bauen() -> void:
	held = _figur_bauen("held")
	var st: Array = welt["start"]
	held["wurzel"].position = Vector3(st[0], _h(st[0], st[1]), st[1])
	held["hat_ziel"] = false
	add_child(held["wurzel"])
	_anim(held, held["ruhe"])
	var cm := CylinderMesh.new()
	cm.top_radius = 0.45
	cm.bottom_radius = 0.45
	cm.height = 0.03
	var mm := StandardMaterial3D.new()
	mm.albedo_color = Color("ffd35a")
	mm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	cm.material = mm
	marker = MeshInstance3D.new()
	marker.mesh = cm
	marker.visible = false
	add_child(marker)

func _gegner_setzen(n: int) -> void:
	while gegner.size() > n:
		var g: Dictionary = gegner.pop_back()
		(g["wurzel"] as Node3D).queue_free()
	while gegner.size() < n:
		var art: String = GEGNER_MIX[gegner.size() % GEGNER_MIX.size()]
		var g := _figur_bauen(art)
		var p := _zufallsort()
		p.y = _h(p.x, p.z)
		g["wurzel"].position = p
		g["wurzel"].rotation.y = rng.randf() * TAU
		g["pause"] = rng.randf() * 3.0
		g["laeuft"] = false
		add_child(g["wurzel"])
		_anim(g, g["ruhe"])
		if g["ap"] != null:
			(g["ap"] as AnimationPlayer).seek(rng.randf() * 2.0)
		gegner.append(g)
	anz_gegner = n

func _zufallsort() -> Vector3:
	for i in 40:
		var p := Vector3(rng.randf_range(20.0, 76.0), 0, rng.randf_range(12.0, 54.0))
		if _frei(p.x, p.z):
			return p
	return Vector3(48.0, 0, 38.0)

func _gegner_bewegen(dt: float) -> void:
	for g in gegner:
		var w: Node3D = g["wurzel"]
		if g["laeuft"]:
			var d: Vector3 = g["ziel"] - w.position
			d.y = 0
			var l := d.length()
			if l < 0.2:
				g["laeuft"] = false
				g["pause"] = rng.randf_range(0.5, 3.5)
				_anim(g, g["ruhe"])
			else:
				var r := d / l
				var schritt := r * minf(float(g["tempo"]) * dt, l)
				if not _frei(w.position.x + schritt.x + r.x * 0.3, w.position.z + schritt.z + r.z * 0.3):
					g["laeuft"] = false
					g["pause"] = rng.randf_range(0.3, 1.5)
					_anim(g, g["ruhe"])
					continue
				w.position += schritt
				w.position.y = _h(w.position.x, w.position.z)
				w.rotation.y = lerp_angle(w.rotation.y, atan2(r.x, r.z), minf(1.0, dt * 8.0))
		else:
			g["pause"] -= dt
			if g["pause"] <= 0.0:
				var ziel := w.position + Vector3(rng.randf_range(-9, 9), 0, rng.randf_range(-9, 9))
				ziel.x = clampf(ziel.x, 18.0, 78.0)
				ziel.z = clampf(ziel.z, 12.0, 54.0)
				if _frei(ziel.x, ziel.z):
					g["ziel"] = ziel
					g["laeuft"] = true
					_anim(g, g["lauf"])
				else:
					g["pause"] = 0.3

func _held_bewegen(dt: float) -> void:
	var w: Node3D = held["wurzel"]
	if held["hat_ziel"]:
		var d: Vector3 = held["ziel"] - w.position
		d.y = 0
		var l := d.length()
		if l < 0.12:
			var weg: Array = held.get("weg", [])
			if weg.size() > 1:
				weg.pop_front()
				held["weg"] = weg
				held["ziel"] = weg[0]
			else:
				held["hat_ziel"] = false
				held["weg"] = []
				marker.visible = false
				_anim(held, held["ruhe"])
		else:
			var r := d / l
			w.position += r * minf(float(held["tempo"]) * dt, l)
			w.position.y = _h(w.position.x, w.position.z)
			w.rotation.y = lerp_angle(w.rotation.y, atan2(r.x, r.z), minf(1.0, dt * 12.0))
			_anim(held, held["lauf"])

# ───────────────────────── Kamera und Eingabe ─────────────────────────
func _kamera_bauen() -> void:
	rig = Node3D.new()
	add_child(rig)
	kamera = Camera3D.new()
	kamera.fov = 42.0
	kamera.near = 0.5
	kamera.far = 600.0
	rig.add_child(kamera)
	_kamera_setzen()

func _kamera_setzen() -> void:
	pitch = clampf(pitch, 22.0, 82.0)
	dist = clampf(dist, 5.0, 48.0)
	rig.position = (held["wurzel"] as Node3D).position + Vector3(0, 1.0, 0)
	rig.rotation = Vector3(-deg_to_rad(pitch), yaw, 0)
	kamera.position = Vector3(0, 0, dist)

func _ziel_setzen(pos: Vector2) -> void:
	var o := kamera.project_ray_origin(pos)
	var n := kamera.project_ray_normal(pos)
	if absf(n.y) < 0.0001:
		return
	var t := -o.y / n.y
	if t < 0.0:
		return
	var p := o + n * t
	for i in 3:
		var t2 := (_h(p.x, p.z) - o.y) / n.y
		p = o + n * t2
	p.x = clampf(p.x, float(umgebung["x0"]) + 1.0, float(umgebung["x0"]) + float(umgebung["b"]) - 1.0)
	p.z = clampf(p.z, float(umgebung["z0"]) + 1.0, float(umgebung["z0"]) + float(umgebung["h"]) - 1.0)
	var weg := _weg_suchen(held["wurzel"].position, p)
	if weg.is_empty():
		return
	held["weg"] = weg
	held["ziel"] = weg[0]
	held["hat_ziel"] = true
	var e: Vector3 = weg[weg.size() - 1]
	marker.position = Vector3(e.x, _h(e.x, e.z) + 0.05, e.z)
	marker.visible = true

func _unhandled_input(ev: InputEvent) -> void:
	var jetzt := Time.get_ticks_msec() / 1000.0
	if ev is InputEventScreenTouch:
		if ev.pressed:
			touches[ev.index] = ev.position
			if touches.size() >= 2:
				pinch_bis = jetzt + 9999.0
				var p: Array = touches.values()
				pinch_abstand = (p[0] - p[1]).length()
		else:
			touches.erase(ev.index)
			if touches.size() < 2:
				pinch_bis = jetzt + 0.35
	elif ev is InputEventScreenDrag:
		touches[ev.index] = ev.position
		if touches.size() >= 2:
			var p: Array = touches.values()
			var a: float = (p[0] - p[1]).length()
			if pinch_abstand > 1.0 and a > 1.0:
				dist *= pinch_abstand / a
			pinch_abstand = a
	elif ev is InputEventMouseButton:
		if ev.button_index == MOUSE_BUTTON_LEFT:
			if ev.pressed:
				press_pos = ev.position
				press_down = true
				moved = false
			else:
				if press_down and not moved and jetzt > pinch_bis and touches.size() < 2:
					_ziel_setzen(ev.position)
				press_down = false
		elif ev.button_index == MOUSE_BUTTON_WHEEL_UP and ev.pressed:
			dist *= 0.9
		elif ev.button_index == MOUSE_BUTTON_WHEEL_DOWN and ev.pressed:
			dist *= 1.1
	elif ev is InputEventMouseMotion:
		var drehen: bool = (ev.button_mask & MOUSE_BUTTON_MASK_RIGHT) != 0
		if press_down and (ev.button_mask & MOUSE_BUTTON_MASK_LEFT) != 0:
			if not moved and (ev.position - press_pos).length() > 14.0:
				moved = true
			drehen = moved
		if drehen and touches.size() < 2 and jetzt > pinch_bis:
			yaw -= ev.relative.x * 0.006
			pitch += ev.relative.y * 0.25

# ───────────────────────── Anzeige ─────────────────────────
func _thema() -> Theme:
	# Riftmere-Look: dunkles Holz, Goldrand, Cinzel
	var t := Theme.new()
	var cinzel := FontFile.new()
	cinzel.load_dynamic_font("res://schrift/cinzel-latin-600-normal.woff2")
	var inter := FontFile.new()
	inter.load_dynamic_font("res://schrift/inter-latin-600-normal.woff2")
	var knopf := func(bg: Color, rand: Color) -> StyleBoxFlat:
		var sb := StyleBoxFlat.new()
		sb.bg_color = bg
		sb.border_color = rand
		sb.set_border_width_all(2)
		sb.set_corner_radius_all(10)
		sb.content_margin_left = 14
		sb.content_margin_right = 14
		sb.content_margin_top = 8
		sb.content_margin_bottom = 8
		sb.shadow_color = Color(0, 0, 0, 0.35)
		sb.shadow_size = 4
		return sb
	t.set_stylebox("normal", "Button", knopf.call(Color(0.16, 0.10, 0.06, 0.88), Color("b8893c")))
	t.set_stylebox("hover", "Button", knopf.call(Color(0.24, 0.15, 0.08, 0.92), Color("f3d895")))
	t.set_stylebox("pressed", "Button", knopf.call(Color(0.32, 0.20, 0.09, 0.95), Color("f3d895")))
	t.set_stylebox("focus", "Button", StyleBoxEmpty.new())
	t.set_font("font", "Button", cinzel)
	t.set_font_size("font_size", "Button", 22)
	t.set_color("font_color", "Button", Color("efe5cf"))
	t.set_color("font_hover_color", "Button", Color("f3d895"))
	t.set_color("font_pressed_color", "Button", Color("f3d895"))
	var tafel: StyleBoxFlat = knopf.call(Color(0.12, 0.08, 0.05, 0.80), Color("8a6a32"))
	tafel.content_margin_left = 16
	tafel.content_margin_right = 16
	tafel.content_margin_top = 10
	tafel.content_margin_bottom = 12
	t.set_stylebox("panel", "PanelContainer", tafel)
	t.set_font("font", "Label", inter)
	t.set_font_size("font_size", "Label", 19)
	t.set_color("font_color", "Label", Color("efe5cf"))
	t.set_type_variation("Titel", "Label")
	t.set_font("font", "Titel", cinzel)
	t.set_font_size("font_size", "Titel", 24)
	t.set_color("font_color", "Titel", Color("f3d895"))
	return t

func _oberflaeche_bauen() -> void:
	var unten := CanvasLayer.new()
	unten.layer = 0
	add_child(unten)
	if modern_obj.vignette != null:
		unten.add_child(modern_obj.vignette)
	var cl := CanvasLayer.new()
	cl.layer = 1
	add_child(cl)
	var wurzel := Control.new()
	wurzel.set_anchors_preset(Control.PRESET_FULL_RECT)
	wurzel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	wurzel.theme = _thema()
	cl.add_child(wurzel)
	var tafel := PanelContainer.new()
	tafel.position = Vector2(14, 12)
	wurzel.add_child(tafel)
	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 6)
	tafel.add_child(vb)
	var titel := Label.new()
	titel.theme_type_variation = "Titel"
	titel.text = "Waldmark"
	vb.add_child(titel)
	info = Label.new()
	vb.add_child(info)
	var hb := HBoxContainer.new()
	hb.add_theme_constant_override("separation", 8)
	vb.add_child(hb)
	for n in [50, 100, 200]:
		var bt := Button.new()
		bt.text = str(n)
		bt.custom_minimum_size = Vector2(70, 56)
		bt.pressed.connect(_gegner_setzen.bind(n))
		hb.add_child(bt)
	var hb2 := HBoxContainer.new()
	hb2.add_theme_constant_override("separation", 8)
	vb.add_child(hb2)
	schatten_knopf = Button.new()
	schatten_knopf.custom_minimum_size = Vector2(0, 56)
	schatten_knopf.pressed.connect(func():
		schatten_an = not schatten_an
		licht.shadow_enabled = schatten_an
		schatten_knopf.text = "Schatten: " + ("an" if schatten_an else "aus"))
	hb2.add_child(schatten_knopf)
	var bv := Button.new()
	bv.text = "VSync: an"
	bv.custom_minimum_size = Vector2(0, 56)
	bv.pressed.connect(func():
		vsync_an = not vsync_an
		DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_ENABLED if vsync_an else DisplayServer.VSYNC_DISABLED)
		bv.text = "VSync: " + ("an" if vsync_an else "aus"))
	hb2.add_child(bv)
	schatten_knopf.text = "Schatten: " + ("an" if schatten_an else "aus")
	var hb3 := HBoxContainer.new()
	hb3.add_theme_constant_override("separation", 8)
	vb.add_child(hb3)
	daecher_knopf = Button.new()
	daecher_knopf.custom_minimum_size = Vector2(0, 56)
	daecher_knopf.text = "Dächer: " + ("Immer aus" if daecher_aus else "Automatisch")
	daecher_knopf.pressed.connect(func():
		daecher_aus = not daecher_aus
		_einstellungen_speichern()
		daecher_knopf.text = "Dächer: " + ("Immer aus" if daecher_aus else "Automatisch"))
	hb3.add_child(daecher_knopf)
	var br := Button.new()
	br.text = "Auflösung: %d%%" % int(get_viewport().scaling_3d_scale * 100.0)
	br.custom_minimum_size = Vector2(0, 56)
	br.pressed.connect(func():
		var stufen := [1.0, 0.75, 0.6, 0.5]
		var i: int = (stufen.find(get_viewport().scaling_3d_scale) + 1) % stufen.size()
		get_viewport().scaling_3d_scale = stufen[i]
		br.text = "Auflösung: %d%%" % int(stufen[i] * 100.0))
	hb3.add_child(br)

var _mess := 0
func _daecher_pruefen() -> void:
	# Automatisch: Dach ausblenden, solange der Held im Raum steht (Obergeschosse gibt es nicht); „Immer aus“: alle Dächer dauerhaft weg
	if daecher_aus:
		for dn in alle_daecher:
			if is_instance_valid(dn):
				(dn as Node3D).visible = false
		return
	var hp: Vector3 = held["wurzel"].position
	var p2 := Vector2(hp.x, hp.z)
	var drin := {}
	for r in raeume:
		if (r["rect"] as Rect2).grow(0.15).has_point(p2):
			drin[r["dach"]] = true
	for dn in alle_daecher:
		if is_instance_valid(dn):
			(dn as Node3D).visible = not drin.has(dn)

func _einstellungen_laden() -> void:
	var cf := ConfigFile.new()
	if cf.load("user://einstellungen.cfg") == OK:
		daecher_aus = bool(cf.get_value("anzeige", "daecher_aus", false))

func _einstellungen_speichern() -> void:
	var cf := ConfigFile.new()
	cf.load("user://einstellungen.cfg")
	cf.set_value("anzeige", "daecher_aus", daecher_aus)
	cf.save("user://einstellungen.cfg")

func _process(dt: float) -> void:
	_mess += 1
	if _mess == 40 and "messen" in OS.get_cmdline_user_args():
		print("MESSUNG dc=", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " tri=", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
	_held_bewegen(dt)
	_npcs_bewegen(dt)
	_daecher_pruefen()
	_gegner_bewegen(dt)
	_kamera_setzen()
	t_info -= dt
	if t_info <= 0.0:
		t_info = 0.25
		var dc := RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME)
		var tri := RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)
		info.text = "Renderer: " + RenderingServer.get_current_rendering_method() + " · " + RenderingServer.get_video_adapter_name() + "\nSzene %.1f MB · Laden %.1f s\n" % [szene_mb, ladezeit_ms / 1000.0] + szene_obj.status + "\n%d FPS  ·  %.1f ms\n%d Draw Calls  ·  %dk Dreiecke\n%d Figuren  (%d Gegner + Held)" % [
			Engine.get_frames_per_second(), 1000.0 / maxf(1.0, Engine.get_frames_per_second()), dc, tri / 1000, anz_gegner + 1, anz_gegner]
