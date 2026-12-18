extends Node3D
## Riftmere – Godot-Probe. Alles in einem Skript, damit die Probe leicht zu lesen ist.
## Maße: 1 Rechenfeld der Weltdaten = 1 Meter. x nach Osten, y (Welt) = z (Godot) nach Süden.

# Figuren wie im Live-Client (welt3d/held3d.ts, kampf3d.ts): Held 2,0 m; Gegner 2,0 m x MONSTER.hoehe / 96 (shared/config.ts);
# Maßstab = Zielhöhe / 1,8 (Grundgröße der Modelle). sicht: nur diese Teile (Waffen/Schilde, Frisuren) zeigen, alle anderen der Gruppe aus.
var FIG := {
	"held": {"pfad": "res://modelle/figuren/held5mann.glb", "h": 2.0, "tempo": 5.0, "ruhe": "ruhe", "lauf": "laufen",
		"aus": ["kopf.haar.", "kopf.bart."], "sicht": ["kopf.haar.slickback"], "haar": Color8(72, 46, 28), "haar_gebaut": Color8(143, 144, 141),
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
var press_t := 0.0        # Zeitpunkt des Drückens (Sekunden) – Langdruck ab 0,45 s öffnet das Figuren-Menü
var lang_fired := false
var lang_geprueft := false
var touches := {}
var pinch_bis := 0.0
var pinch_abstand := 0.0

# Oberfläche
var info: Label
var t_info := 0.0
var schatten_an := false
var vsync_an := true
var anz_gegner := 0
var gegner_plaetze: Array = []   # [x, z, [Arten], Stufe] aus realtime/welt/gegnerplaetze.json
var gegner_je_platz := 2

# Stil
var umgebung: Dictionary
var we: WorldEnvironment
var env_live: Environment
var szene_obj
var modern_obj
const VERSION := "v32"   # Probe-Version (nicht die Build-Nummer von TestFlight)
var stil_modern := true
# Licht je Stil (Verhältnis Sonne : Umgebung wie live 2,9 : 1,1, damit Wände Licht- und Schattenseiten haben)
var L := {"live": {"sonne": 4.6, "umg": 1.75, "sat": 0.82}, "modern": {"sonne": 1.9, "umg": 0.7, "sat": 1.0}}
var gelaende_obj             # AKTIVE Karte (Oberwelt oder Untergrund): alle Aufrufe gehen hierhin
var gelaende_welt            # Oberwelt (Waldlande)
var gelaende_unter           # Untergrund: Höhlen, Stollen, Gruften, Türme, Innenräume (daten/untergrund)
var unter_mgr: Node3D        # Chunk-Manager des Untergrunds (welt.gd, nur Gelände und Objekte)
var unter_aktiv := false
var env_unter: Environment
var env_vor: Environment
var licht_vor := 2.7
var fackel: OmniLight3D
var ladezeit_ms := 0
var szene_mb := 0.0
var daecher_aus := false      # Einstellung „Dächer“ (user://einstellungen.cfg)
var daecher_knopf: Button
var skilling_obj: Node3D
var tiere_obj: Node3D
var boden_obj: Node3D
var orte_obj: Node3D
var grotte_obj: Node3D   # Etappe 2: Lichtergrotte im Raum (skripte/grotte_raum.gd)
var geschosse_obj: Node3D
var quests_obj: Node3D
var hud_node: Control
var welt_mgr
var online := false         # Spiel mit Server (Spielzustand.verbindung == "im_spiel" beim Start): Bewegung nur aus dem Netz
var figuren_verwalter
var darsteller_obj
var vorspann_obj
var flammen_obj
var darsteller_mitte := Vector2.ZERO
var welt_ladezeit_ms := 0
var neue_haeuser: Array = []

# ───────────────────────── Bewohner (NPCs) wie im Live-Client ─────────────────────────
var npc_sprites: Array = []
var npc_geher: Array = []
var npc_zeit := 0.0

## Darsteller-Betrieb (WebView-Fassung): Figuren, Stellen, Orte kommen von der Seite, nichts Eigenes
func _darst_modus() -> bool:
	# auch im Vorspann-Hintergrund (Godot-HUD-Fassung): keine eigenen Gegner/Bewohner/Orte, nur die Welt
	return "darsteller" in OS.get_cmdline_user_args() or Engine.has_meta("darsteller") or Engine.has_meta("vorspann_hinten")

func _npcs_bauen() -> void:
	var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://daten/npcs.json"))
	# Bildfiguren: Streifen aus Einzelbildern, Blickrichtung zur Kamera, ruhig vor und zurück durch die Bilder (wie welt3d.ts figuren())
	var i := 0
	for f in ([] if online else d["sprites"]):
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
	# Stadtwache als 3D-Figur am Osttor (mit Server stellt der Server die Wachen auf)
	if not online:
		var w := _figur_bauen("stadtwache3d")
		var wx := float(d["wache"]["x"])
		var wz := float(d["wache"]["y"])
		w["wurzel"].position = Vector3(wx, gelaende_obj.steh_hoehe(wx, wz), wz)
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
		g["wurzel"].position = Vector3(start.x, gelaende_obj.steh_hoehe(start.x, start.z), start.z)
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
				w.position.y = gelaende_obj.steh_hoehe(w.position.x, w.position.z)
				w.rotation.y = lerp_angle(w.rotation.y, atan2(r.x, r.z), minf(1.0, dt * 8.0))
				_anim(g, "gehen")

# ───────────────────────── Kollision und Wegfindung (Gehraster der Welt) ─────────────────────────
func _gitter_bauen() -> void:
	pass   # Das Gehraster liegt als Bild vor (daten/welt/geh.bild); A* läuft je Weg auf einem Fenster um Start und Ziel

func _zelle(x: float, z: float) -> Vector2i:
	return Vector2i(int(floor(x - gelaende_obj.x0)), int(floor(z - gelaende_obj.z0)))

func _frei(x: float, z: float) -> bool:
	var c := _zelle(x, z)
	return not gelaende_obj.gesperrt(c.x, c.y)

func _naechste_freie(c: Vector2i) -> Vector2i:
	# nächstes begehbares Feld (Spirale), z. B. wenn man in eine Wand tippt
	for r in range(0, 9):
		for dz in range(-r, r + 1):
			for dx in range(-r, r + 1):
				if maxi(absi(dx), absi(dz)) != r:
					continue
				var q := Vector2i(c.x + dx, c.y + dz)
				if not gelaende_obj.gesperrt(q.x, q.y):
					return q
	return c

func _weg_suchen(von: Vector3, nach: Vector3) -> Array:
	var ca := _zelle(von.x, von.z)
	var cz := _zelle(nach.x, nach.z)
	if ca.x < 0 or ca.y < 0 or ca.x >= gelaende_obj.b or ca.y >= gelaende_obj.h or cz.x < 0 or cz.y < 0 or cz.x >= gelaende_obj.b or cz.y >= gelaende_obj.h:
		return []   # Start oder Ziel liegt auf der anderen Karte (Oberwelt/Untergrund)
	var a := _naechste_freie(ca)
	var z := _naechste_freie(cz)
	var fenster := Rect2i(a, Vector2i.ZERO).expand(z).grow(60).intersection(Rect2i(0, 0, gelaende_obj.b, gelaende_obj.h))
	if fenster.size.x > 600 or fenster.size.y > 600:
		return []
	var gitter := AStarGrid2D.new()
	gitter.region = fenster
	gitter.cell_size = Vector2.ONE
	gitter.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	gitter.default_compute_heuristic = AStarGrid2D.HEURISTIC_OCTILE
	gitter.default_estimate_heuristic = AStarGrid2D.HEURISTIC_OCTILE
	gitter.update()
	var gb: PackedByteArray = gelaende_obj.geh_bytes()
	for fz in range(fenster.position.y, fenster.end.y):
		for fx in range(fenster.position.x, fenster.end.x):
			if gb[fz * gelaende_obj.b + fx] != 0:
				gitter.set_point_solid(Vector2i(fx, fz), true)
	var ids: Array[Vector2i] = gitter.get_id_path(a, z)
	var weg: Array = []
	for i in range(1, ids.size()):
		weg.append(Vector3(ids[i].x + gelaende_obj.x0 + 0.5, 0, ids[i].y + gelaende_obj.z0 + 0.5))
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

var lade_schicht: CanvasLayer
var bereit := false          # Welt fertig gebaut (vorher läuft der Ladebildschirm)

## Ladebildschirm (hud/laden.tscn, gebaut vom HUD): Fortschritt setzen und einen Bildlauf warten, damit er sich zeichnet
func _fortschritt(w: float) -> void:
	Spielzustand.ladefortschritt = w
	await get_tree().process_frame

func _ready() -> void:
	rng.seed = 4711
	Inhalte.phase("main _ready")
	get_tree().create_timer(8.0).timeout.connect(func(): Inhalte.phase("ende: Welt lief 8 s"))   # Absturz-Marker: ohne diese Zeile endete der Start vorher abrupt
	Spielzustand.ladefortschritt = 0.0
	if ResourceLoader.exists("res://hud/laden.tscn") and not "offline" in OS.get_cmdline_user_args() and not Engine.has_meta("darsteller") and not Engine.has_meta("vorspann_hinten"):
		lade_schicht = CanvasLayer.new()
		lade_schicht.layer = 100
		add_child(lade_schicht)
		lade_schicht.add_child(load("res://hud/laden.tscn").instantiate())
		await get_tree().process_frame
	if "voll" in OS.get_cmdline_user_args():
		Spielzustand.verbindung = "im_spiel"   # Test: volle Baumdichte und Server-Gehraster wie mit Verbindung
	welt = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt.json"))
	var t_start := Time.get_ticks_msec()
	online = Spielzustand.verbindung == "im_spiel"
	if online:
		# Verbindung endgültig weg (abgemeldet, Konto gelöscht, Sitzung ungültig): zurück zum Start (Anmeldung bzw. Willkommen), „verbindet“ bleibt in der Welt
		Spielzustand.verbindung_geaendert.connect(func(v: String):
			if v == "getrennt" or v == "angemeldet":
				get_tree().change_scene_to_file("res://start.tscn"))
	var gj: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/gegner.json"))
	for t in gj["typen"]:
		if not FIG.has(t):
			FIG[t] = {"pfad": gj["typen"][t]["pfad"], "h": gj["typen"][t]["h"], "basis": gj["typen"][t].get("basis", 1.8), "tempo": gj["typen"][t]["tempo"], "ruhe": "ruhe", "lauf": "gehen", "angriff": gj["typen"][t].get("angriff", "angriff")}
			if gj["typen"][t].has("sicht"):
				FIG[t]["aus"] = ["waffe.", "schild."]
				FIG[t]["sicht"] = gj["typen"][t]["sicht"]
		elif gj["typen"][t].has("angriff"):
			FIG[t]["angriff"] = gj["typen"][t]["angriff"]
		var v2 = gj["typen"][t].get("v2")
		fig_v2(FIG[t], gj["typen"][t], v2 is Dictionary and ResourceLoader.exists(String(v2.get("pfad", ""))))
	gegner_plaetze = gj["plaetze"]
	if _darst_modus():
		gegner_plaetze = []   # Darsteller-Betrieb: KEINE eigenen Gegner aus den gebackenen Plätzen (Ursache der Osthof-Banditen in Build 85), nur Figuren der Seite
	umgebung = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/welt.json"))
	gelaende_obj = load("res://skripte/gelaende.gd").new()
	Ton.haupt = self   # Schritte und Umgebung lesen den Boden unter dem Helden
	gelaende_obj.daten(umgebung)
	gelaende_obj.material_bauen(umgebung)
	await _fortschritt(0.15)
	_umgebung_bauen()
	szene_obj = load("res://skripte/szene.gd").new()
	szene_obj.laden(self, Vector3(-6400, 0, -6400))
	await _fortschritt(0.4)
	modern_obj = load("res://skripte/modern.gd").new()
	modern_obj.bauen(self, umgebung, _h, gelaende_obj)
	_einstellungen_laden()
	if "dachaus" in OS.get_cmdline_user_args():
		daecher_aus = true
	await _fortschritt(0.55)
	# Gelände, Gras, Gebäude und Kleinteile: Chunk-Manager (nur Chunks um den Helden sind geladen)
	welt_mgr = load("res://skripte/welt.gd").new()
	add_child(welt_mgr)
	skilling_obj = load("res://skripte/skilling.gd").new()
	add_child(skilling_obj)
	if not "ohneskill" in OS.get_cmdline_user_args():
		skilling_obj.starten(self)
	skilling_obj.nur_vorlagen = "darsteller" in OS.get_cmdline_user_args() or Engine.has_meta("darsteller")
	flammen_obj = load("res://skripte/flammen.gd").new()
	add_child(flammen_obj)
	flammen_obj.starten(self)
	tiere_obj = load("res://skripte/tiere.gd").new()
	add_child(tiere_obj)
	if not _darst_modus():
		tiere_obj.starten(self)   # im Darsteller-Betrieb schickt die Seite alle Figuren
	boden_obj = load("res://skripte/boden.gd").new()
	add_child(boden_obj)
	boden_obj.starten(self)
	orte_obj = load("res://skripte/orte.gd").new()
	add_child(orte_obj)
	if not _darst_modus():
		orte_obj.starten(self)   # Bankiers/Kapitäne/Schilder kommen im Darsteller-Betrieb von der Seite
	grotte_obj = load("res://skripte/grotte_raum.gd").new()
	add_child(grotte_obj)
	grotte_obj.starten(self)
	geschosse_obj = load("res://skripte/geschosse.gd").new()
	add_child(geschosse_obj)
	geschosse_obj.starten(self)
	welt_mgr.starten(self, gelaende_obj, modern_obj, szene_obj)
	gelaende_welt = gelaende_obj
	_untergrund_bauen()
	if "dfisch" in OS.get_cmdline_user_args():
		_fisch_test()
	if "dziele" in OS.get_cmdline_user_args():
		_ziele_test()
	# echte glb-Objekte (Kessel, Herd …) wieder setzen: Unterkante auf den Boden wie welt3d/weltglb.ts
	for q in JSON.parse_string(FileAccess.get_file_as_string("res://haus/kleinteile/glbteile.json")):
		var pfad := "res://modelle/" + String(q["glb"])
		if not ResourceLoader.exists(pfad): continue
		var o: Node3D = inst_sicher(pfad)
		if o == null: continue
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
		var o: Node3D = inst_sicher("res://haus/%s_klar.glb" % teil[0])
		if o == null: continue
		o.position = Vector3(teil[1], _h(teil[1], teil[2]), teil[2])
		_klar_anwenden(o)
		add_child(o)
		neue_haeuser.append(o)
	_gitter_bauen()
	if not _darst_modus():
		_npcs_bauen()   # mit Server: nur die Bewohner, die umhergehen (Nutzerwunsch 11.12.); feste Figuren und Wache kommen vom Server
	_held_bauen()
	if ("darsteller" in OS.get_cmdline_user_args() or Engine.has_meta("darsteller")) and not online:
		# Darsteller-Betrieb (WebView-Fassung): Figuren kommen als Nachrichten von der Seite, nicht aus Netz/Spielzustand
		figuren_verwalter = load("res://figuren/figuren.gd").new()
		add_child(figuren_verwalter)
		figuren_verwalter.starten(self)
		figuren_verwalter.set_process(false)
		darsteller_obj = load("res://skripte/darsteller.gd").new()
		add_child(darsteller_obj)
		darsteller_obj.starten(self)
		Engine.max_fps = 60   # Akku/Wärme: im Spiel 60 FPS (Vorspann 30)
		vorspann_obj = load("res://skripte/vorspann.gd").new()
		add_child(vorspann_obj)
		vorspann_obj.starten(self)
		darsteller_obj.vorspann = vorspann_obj
		vorspann_obj.warte_an = "vorspann" in OS.get_cmdline_user_args()   # Standard AUS bis zur Vorschau-Freigabe; mit Argument vorspann (oder Nachricht {t:"vorspann",an:true}) an
		var bruecke = load("res://skripte/webbruecke.gd").new()
		add_child(bruecke)
		bruecke.starten(self, darsteller_obj)
		if "dtest" in OS.get_cmdline_user_args():
			darsteller_obj.selbsttest()
		if "dfix" in OS.get_cmdline_user_args():
			darsteller_obj.fixtest()
		if "dwerk" in OS.get_cmdline_user_args():
			darsteller_obj.werktest()
		if "dlauf" in OS.get_cmdline_user_args():
			darsteller_obj.lauftest(false)
		if "dlaufd" in OS.get_cmdline_user_args():
			darsteller_obj.lauftest(true)
		if "dflamme" in OS.get_cmdline_user_args():
			darsteller_obj.flammentest()
		if "dtreff" in OS.get_cmdline_user_args():
			darsteller_obj.trefftest()
		if "dblick" in OS.get_cmdline_user_args():
			darsteller_obj.blicktest()
		if "dheld" in OS.get_cmdline_user_args():
			darsteller_obj.heldentest()
		if "dstress" in OS.get_cmdline_user_args():
			darsteller_obj.belastungstest()
	elif Engine.has_meta("vorspann_hinten") and not online:
		# Godot-HUD-Fassung: 3D-Vorspann (Kamerafahrt über Waldmark) HINTER Anmeldung und Willkommen. Nur Welt + Vorspann, kein Darsteller/WebView;
		# der Vorspann braucht den Figuren-Verwalter (Bewohner-Modelle). Beim Wechsel „Ins Spiel“ lädt start.gd die Welt neu (online).
		figuren_verwalter = load("res://figuren/figuren.gd").new()
		add_child(figuren_verwalter)
		figuren_verwalter.starten(self)
		figuren_verwalter.set_process(false)
		vorspann_obj = load("res://skripte/vorspann.gd").new()
		add_child(vorspann_obj)
		vorspann_obj.starten(self)
		vorspann_obj.warte_an = true
	if online:
		figuren_verwalter = load("res://figuren/figuren.gd").new()
		add_child(figuren_verwalter)
		figuren_verwalter.starten(self)
		quests_obj = load("res://skripte/quests.gd").new()
		add_child(quests_obj)
		quests_obj.starten(self, figuren_verwalter)
		if not Spielzustand.held.is_empty():
			var hp: Vector2 = Spielzustand.held.get("pos", Vector2(48, 38))
			held["wurzel"].position = Vector3(hp.x, gelaende_obj.steh_hoehe(hp.x, hp.y), hp.y)
	await _fortschritt(0.7)
	var t_welt := Time.get_ticks_msec()
	welt_mgr.aktualisieren(held["wurzel"].position if online else Vector3(48.0, 0.0, 38.0), true)   # Start: die Chunks um die Waldmark gleich laden
	skilling_obj._zeit = 1.0
	skilling_obj.aktualisieren(held["wurzel"].position if online else Vector3(48.0, 0.0, 38.0), 0.0)
	welt_ladezeit_ms = Time.get_ticks_msec() - t_welt
	await _fortschritt(1.0)
	if lade_schicht != null:
		lade_schicht.queue_free()
	bereit = true
	_kamera_bauen()
	_oberflaeche_bauen()
	if _darst_modus():
		for c in get_children():
			if c is CanvasLayer:
				(c as CanvasLayer).visible = false   # Godot-Debugfeld und -Oberfläche aus: die Oberfläche kommt aus der WebView
	var n0 := 50
	for a in OS.get_cmdline_user_args():
		if a.begins_with("dist="): dist = float(a.substr(5))
		if a.begins_with("n="): n0 = int(a.substr(2))
		if a.begins_with("pitch="): pitch = float(a.substr(6))
	_stil_setzen(stil_modern)
	ladezeit_ms = Time.get_ticks_msec() - t_start
	szene_mb = 0.0
	for f in ["szene.bin", "szene.json", "welt/hoehe.bild", "welt/splat.bild", "welt/geh.bild", "welt/welt.json", "detail.png"]:
		var fa := FileAccess.open("res://daten/" + f, FileAccess.READ)
		if fa != null:
			szene_mb += float(fa.get_length()) / 1048576.0
	for a in OS.get_cmdline_user_args():
		if a.begins_with("dist="): dist = float(a.substr(5))
		if a.begins_with("pitch="): pitch = float(a.substr(6))
		if a.begins_with("yaw="): yaw = deg_to_rad(float(a.substr(4)))
		if a.begins_with("held="): held["wurzel"].position = Vector3(float(a.substr(5).split(",")[0]), 0, float(a.substr(5).split(",")[1])); held["wurzel"].position.y = gelaende_obj.steh_hoehe(held["wurzel"].position.x, held["wurzel"].position.z)
		if a == "schatten": schatten_an = true; licht.shadow_enabled = true
		if a == "ohneschatten": schatten_an = false; licht.shadow_enabled = false
		if a.begins_with("sd="): licht.directional_shadow_max_distance = float(a.substr(3))
	if "darsteller" in OS.get_cmdline_user_args() or Engine.has_meta("darsteller"):
		n0 = 0   # Darsteller-Betrieb: Figuren kommen von der Seite
		pitch = 54.4   # Neigung wie live (0,95 rad); Abstand bleibt näher als live, damit die Figuren groß sind
		dist = 16.0
		yaw = 0.6
	_gegner_setzen(n0)
	for a in OS.get_cmdline_user_args():
		if a.begins_with("wegvon="):   # wegvon=x,z,x2,z2: Weg suchen und Ergebnis ausgeben
			var q := a.substr(7).split(",")
			var wg := _weg_suchen(Vector3(float(q[0]), 0, float(q[1])), Vector3(float(q[2]), 0, float(q[3])))
			print("WEG ", a, ": ", wg.size(), " Felder", (" Ende " + str(wg[-1]) if wg.size() > 0 else ""))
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
	_schoener(env)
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
	return gelaende_obj.hoehe_bei(x, z)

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
	load("res://skripte/bild.gd").anwenden(we.environment)   # nachladbare Farbwirkung (netz/einstellungen.json „bild“), Standard = unverändert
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

## Billige Aufwertung im gleichen Stil (OSRS-Look bleibt): sanfter Bloom, warmer Dunst, etwas mehr Kontrast, in Forward+ zusätzlich Ecken-Abdunklung.
func _schoener(env: Environment) -> void:
	if "ohneglanz" in OS.get_cmdline_user_args():
		return
	env.glow_enabled = true
	env.glow_intensity = 0.45
	env.glow_strength = 0.9
	env.glow_bloom = 0.04
	env.glow_hdr_threshold = 1.15
	env.adjustment_contrast = 1.07
	env.fog_light_color = Color("c9d6dc")
	env.fog_sun_scatter = 0.12   # Dunst nahe der Sonne leicht golden
	if RenderingServer.get_current_rendering_method() == "forward_plus":
		env.ssao_enabled = true
		env.ssao_radius = 1.2
		env.ssao_intensity = 1.6
		env.ssil_enabled = false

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

## versatz/dreh: Griffversatz der Waffe (Felder bzw. Grad, in der Lage des Handknochens; aussehen.gd griff_versatz/griff_dreh, nachladbar über
## netz/einstellungen.json haltung.waffe.<id> / haltung.art.<Art> / haltung.start.<x>). Gilt für an Knochen gehängte Teile; gehäutete Teile bleiben.
func _teil_anhaengen(skel: Skeleton3D, pfad: String, tausch: Texture2D = null, versatz := Vector3.ZERO, dreh := Vector3.ZERO) -> void:
	# Teil (Waffe, Schild, Rüstung) aus held5mann_teile (Waffen aus held4): an Knochen gehängte Teile kommen als BoneAttachment3D,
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
					_griff(k, versatz, dreh)
			continue
		if n is Node3D and not (n is MeshInstance3D) and skel.find_bone(String(n.name)) >= 0:
			# starres Teil unter einem Knoten mit Knochennamen (wie three.js: Lage relativ zu diesem Knochen)
			var ba2 := BoneAttachment3D.new()
			ba2.bone_name = String(n.name)
			skel.add_child(ba2)
			for c in n.get_children():
				if c is Node3D:
					var k2 := (c as Node3D).duplicate()
					ba2.add_child(k2)
					_griff(k2, versatz, dreh)
			continue
		if n is MeshInstance3D and (n as MeshInstance3D).skin != null:
			var mi := (n as MeshInstance3D).duplicate() as MeshInstance3D
			mi.skin = (n as MeshInstance3D).skin
			skel.add_child(mi)
			mi.skeleton = NodePath("..")
			mi.transform = Transform3D.IDENTITY
			if tausch != null:
				_material_tauschen(mi, "ruestung", tausch)   # Oberteilfarbe des Trainingsumhangs
			continue
		for c in n.get_children():
			stapel.append(c)
	t.queue_free()

func _griff(k: Node3D, versatz: Vector3, dreh: Vector3) -> void:
	if versatz != Vector3.ZERO:
		k.position += versatz
	if dreh != Vector3.ZERO:
		k.rotation_degrees += dreh

## Modell laden und aufstellen – null, wenn die Datei fehlt oder nicht lesbar ist (ein Aufruf auf null stürzt auf dem Gerät ab)
func inst_sicher(pfad: String) -> Node3D:
	var r = load(pfad)
	if r is PackedScene:
		return (r as PackedScene).instantiate()
	push_error("Modell fehlt oder nicht ladbar: " + pfad)
	return null

func _figur_bauen(art: String) -> Dictionary:
	var f: Dictionary = FIG[art]
	if not szenen.has(art):
		var ps = load(f["pfad"])
		if not (ps is PackedScene):
			push_error("Figurenmodell fehlt oder nicht ladbar: %s (%s)" % [art, f["pfad"]])
			Spielzustand.melden("Modell fehlt: %s | Missing model: %s" % [f["pfad"], f["pfad"]], "fehler")   # sichtbar im Chat (Systemzeile), damit der Fehler am Gerät auffindbar ist
			ps = null
		szenen[art] = ps
	var inst: Node3D
	if szenen[art] != null:
		inst = (szenen[art] as PackedScene).instantiate()
	else:
		# Ersatzfigur: eine Kapsel, damit das Spiel weiterläuft
		var kap := MeshInstance3D.new()
		var cm := CapsuleMesh.new()
		cm.radius = 0.3
		cm.height = 1.7
		kap.mesh = cm
		kap.position.y = 0.85
		inst = Node3D.new()
		inst.add_child(kap)
	var wurzel := Node3D.new()
	wurzel.add_child(inst)
	inst.scale = Vector3.ONE * float(f["h"]) / float(f.get("basis", 1.8))   # basis = Modellhöhe wie im Web (held3d.ts modellHoehe bzw. json.hoehe), sonst 1,8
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
								if f.has("haar") and (String(v).begins_with("kopf.haar") or String(v).begins_with("kopf.bart")):
									var hc: Color = f["haar"]
									var gb: Color = f["bart_gebaut"] if String(v).begins_with("kopf.bart") and f.has("bart_gebaut") else f["haar_gebaut"]
									var mi := n as MeshInstance3D
									for si in mi.mesh.get_surface_count():
										var m := mi.get_active_material(si)
										if m is StandardMaterial3D:
											var m2 := (m as StandardMaterial3D).duplicate() as StandardMaterial3D
											m2.albedo_color = Color(hc.srgb_to_linear().r / maxf(gb.srgb_to_linear().r, 0.01), hc.srgb_to_linear().g / maxf(gb.srgb_to_linear().g, 0.01), hc.srgb_to_linear().b / maxf(gb.srgb_to_linear().b, 0.01)).linear_to_srgb()
											mi.set_surface_override_material(si, m2)
	if f.has("haut") and ResourceLoader.exists(String(f["haut"])):
		_haut_tauschen(inst, load(String(f["haut"])))
	if f.has("oberteil_grund") and ResourceLoader.exists(String(f["oberteil_grund"])):
		_material_tauschen(inst, "grundkleidung", load(String(f["oberteil_grund"])))   # Oberteilfarbe: Hemd (Hose und Schuhe liegen auf derselben Textur und bleiben)
	if f.has("haar") and f.has("haar_gebaut"):
		_brauen_toenen(inst, f["haar"], f["haar_gebaut"])   # eine Haarfarbe für Haare, Bart und Augenbrauen
	for v in f.get("verdeckt", []):   # unter Rüstung/Helm: Körperteile aus (sonst sticht der Körper durch)
		var st2: Array = [inst]
		while st2.size() > 0:
			var kn: Node = st2.pop_back()
			for c2 in kn.get_children():
				st2.append(c2)
			if kn is MeshInstance3D and String(kn.name).begins_with("koerper_" + String(v)):
				(kn as MeshInstance3D).visible = false
	var skel := _skelett_finden(inst)
	if skel != null:
		for t in f.get("teile", []):
			var tex: Texture2D = null
			if String(t) == "ruestung.brust.training" and f.has("oberteil_training") and ResourceLoader.exists(String(f["oberteil_training"])):
				tex = load(String(f["oberteil_training"]))
			var waffe := String(t).begins_with("waffe.")
			_teil_anhaengen(skel, "res://modelle/figuren/%s/%s.glb" % [f.get("teile_ordner", "held5mann_teile"), t], tex,
				f.get("griff_versatz", Vector3.ZERO) if waffe and f.get("griff_versatz") is Vector3 else Vector3.ZERO,
				f.get("griff_dreh", Vector3.ZERO) if waffe and f.get("griff_dreh") is Vector3 else Vector3.ZERO)
		if f.has("haut") and ResourceLoader.exists(String(f["haut"])) and not (f.get("teile", []) as Array).is_empty():
			_haut_tauschen(skel, load(String(f["haut"])))   # Teile mit Hautflächen (fingerlose Waldläufer-Handschuhe: Material „Body“) bekommen die Hautfarbe des Helden
	if skel != null and String(f.get("amulett", "")) != "":
		load("res://figuren/amulett.gd").anlegen(skel, inst.scale.x, String(f["amulett"]))   # #234: Amulett sichtbar auf der obersten Schicht der Brust
	var ap := _ap_finden(inst)
	var ruhe_n: String = f["ruhe"]
	var lauf_n: String = f["lauf"]
	if ap != null:
		var namen := ap.get_animation_list()
		if not ap.has_animation(ruhe_n):
			for a in namen:
				if String(a).contains("ruhe") or String(a).contains("idle") or String(a).contains("am_boden") or String(a).contains("kreisen"):
					ruhe_n = String(a)
					break
		if not ap.has_animation(lauf_n):
			for a in namen:
				if String(a).contains("gehen") or String(a).contains("lauf") or String(a).contains("fliegen"):
					lauf_n = String(a)
					break
		for n in [ruhe_n, lauf_n]:
			if ap.has_animation(n):
				ap.get_animation(n).loop_mode = Animation.LOOP_LINEAR
	return {"wurzel": wurzel, "ap": ap, "anim": "", "tempo": f["tempo"], "ziel": Vector3.ZERO, "pause": 0.0, "art": art,
		"ruhe": ruhe_n, "lauf": lauf_n, "bb": Vector3.ONE * float(f["h"])}

## Grundfarbtextur aller Flächen mit dem Material <name> unter w tauschen (Oberteilfarbe: „grundkleidung“, „ruestung“)
func _material_tauschen(w: Node, mname: String, tex: Texture2D) -> void:
	if tex == null:
		return
	var stapel: Array = [w]
	while stapel.size() > 0:
		var n: Node = stapel.pop_back()
		for c in n.get_children():
			stapel.append(c)
		if n is MeshInstance3D and (n as MeshInstance3D).mesh != null:
			var mi := n as MeshInstance3D
			for si in mi.mesh.get_surface_count():
				var m := mi.get_active_material(si)
				if m is StandardMaterial3D and String((m as StandardMaterial3D).resource_name) == mname:
					var m2 := (m as StandardMaterial3D).duplicate() as StandardMaterial3D
					m2.albedo_texture = tex
					mi.set_surface_override_material(si, m2)

## Augenbrauen (Netz koerper.brauen) wie Haar und Bart tönen: Farbe geteilt durch die Baufarbe (grau), siehe held5<g>.json „haarfarbe“
func _brauen_toenen(w: Node, hc: Color, gb: Color) -> void:
	var stapel: Array = [w]
	while stapel.size() > 0:
		var n: Node = stapel.pop_back()
		for c in n.get_children():
			stapel.append(c)
		if n is MeshInstance3D and String(n.name).begins_with("koerper_brauen") and (n as MeshInstance3D).mesh != null:
			var mi := n as MeshInstance3D
			for si in mi.mesh.get_surface_count():
				var m := mi.get_active_material(si)
				if m is StandardMaterial3D:
					var m2 := (m as StandardMaterial3D).duplicate() as StandardMaterial3D
					m2.albedo_color = Color(hc.srgb_to_linear().r / maxf(gb.srgb_to_linear().r, 0.01), hc.srgb_to_linear().g / maxf(gb.srgb_to_linear().g, 0.01), hc.srgb_to_linear().b / maxf(gb.srgb_to_linear().b, 0.01))
					mi.set_surface_override_material(si, m2)

## Körpertextur des Helden gegen die Textur der gewählten Hautfarbe tauschen (Material „Body“)
func _haut_tauschen(wurzel: Node, tex: Texture2D) -> void:
	if tex == null:
		return
	var stapel: Array = [wurzel]
	while stapel.size() > 0:
		var n: Node = stapel.pop_back()
		for c in n.get_children():
			stapel.append(c)
		if n is MeshInstance3D and (n as MeshInstance3D).mesh != null:
			var mi := n as MeshInstance3D
			for si in mi.mesh.get_surface_count():
				var m := mi.get_active_material(si)
				if m is StandardMaterial3D and String((m as StandardMaterial3D).resource_name) == "Body":
					var m2 := (m as StandardMaterial3D).duplicate() as StandardMaterial3D
					m2.albedo_texture = tex
					mi.set_surface_override_material(si, m2)

func _anim(fg: Dictionary, name: String) -> void:
	if fg["ap"] == null or fg["anim"] == name:
		return
	fg["anim"] = name
	var ap: AnimationPlayer = fg["ap"]
	if ap.has_animation(name):
		# Schleifen: Arbeitshaltungen UND alle Geh-/Lauf-/Ruhe-Varianten (gehen_2h, laufen_bogen …). Nur ruhe/lauf der Figur waren geschleift:
		# mit Zweihandwaffe oder beim Rennen lief der Clip einmal durch und die Figur glitt ohne Animation weiter.
		for pre in ["hieb", "angeln", "werk_", "gehen", "laufen", "ruhe", "schild_laufen", "block"]:
			if name.begins_with(pre):
				ap.get_animation(name).loop_mode = Animation.LOOP_LINEAR
				break
		ap.play(name, 0.15)
		# Abspielgeschwindigkeit des Helden wie im Web (held3d.ts): Gehen ×1,12, Laufen/Rennen ×0,86 – dann gleiten die Füße nicht
		if String(fg.get("art", "")).begins_with("held"):
			ap.speed_scale = 1.12 if name.begins_with("gehen") else (0.86 if name.begins_with("laufen") else 1.0)

func _held_bauen() -> void:
	var eigen := "held"
	if online and Spielzustand.held.get("aussehen", null) is Dictionary:
		eigen = load("res://figuren/aussehen.gd").art_fuer(FIG, Spielzustand.held["aussehen"], String(Spielzustand.held.get("waffe", "schwert")))
	held = _figur_bauen(eigen)
	(held["wurzel"] as Node3D).name = "Held"   # ueberkopf.gd sucht den Knoten „Held“ für Trefferzahlen und Leiste am eigenen Helden (fehlte: keine Zahlen am Helden)
	var st: Array = welt["start"]
	held["wurzel"].position = Vector3(st[0], gelaende_obj.steh_hoehe(st[0], st[1]), st[1])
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
	# Die Knöpfe 50/100/200 bestimmen jetzt, wie viele Gegner je Gegnerplatz stehen (1 / 2 / 4); die Plätze selbst kommen aus den Weltdaten
	gegner_je_platz = 1 if n <= 50 else (2 if n <= 100 else 4)
	if welt_mgr != null:
		welt_mgr.gegner_neu()

## Ein Gegner der Art art an pos (Welt), heim = Mitte seines Gegnerplatzes
func gegner_spawnen(art: String, pos: Vector3, heim: Vector3) -> Dictionary:
	var g := _figur_bauen(art)
	pos.y = gelaende_obj.steh_hoehe(pos.x, pos.z)
	g["wurzel"].position = pos
	g["wurzel"].rotation.y = rng.randf() * TAU
	g["pause"] = rng.randf() * 3.0
	g["laeuft"] = false
	g["heim"] = heim
	add_child(g["wurzel"])
	_anim(g, g["ruhe"])
	if g["ap"] != null:
		(g["ap"] as AnimationPlayer).seek(rng.randf() * 2.0)
	gegner.append(g)
	anz_gegner = gegner.size()
	return g

func gegner_entfernen(g: Dictionary) -> void:
	gegner.erase(g)
	(g["wurzel"] as Node3D).queue_free()
	anz_gegner = gegner.size()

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
				w.position.y = gelaende_obj.steh_hoehe(w.position.x, w.position.z)
				w.rotation.y = lerp_angle(w.rotation.y, atan2(r.x, r.z), minf(1.0, dt * 8.0))
		else:
			g["pause"] -= dt
			if g["pause"] <= 0.0:
				var heim: Vector3 = g.get("heim", w.position)
				var ziel := w.position + Vector3(rng.randf_range(-6, 6), 0, rng.randf_range(-6, 6))
				ziel.x = clampf(ziel.x, heim.x - 8.0, heim.x + 8.0)
				ziel.z = clampf(ziel.z, heim.z - 8.0, heim.z + 8.0)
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
			w.position.y = gelaende_obj.steh_hoehe(w.position.x, w.position.z)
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

## Tipp auf einen Händler oder Questgeber: hingehen, dann Laden bzw. Gespräch öffnen (der Server prüft die Nähe)
func _npc_antippen(pos: Vector2) -> bool:
	if figuren_verwalter == null or hud_node == null:
		return false
	var best := npc_bei_bild(pos)
	if best == "":
		return false
	npc_sprechen(best)
	return true

## Ansprechbare Figur unter einem Bildpunkt ("" = keine): die Figur, deren Füße, Brust oder Kopf dem Tipp am nächsten sind
func npc_bei_bild(pos: Vector2) -> String:
	var best := ""
	var bd := Werte.zahl("tipp.figur", 60.0)
	for n in figuren_verwalter.knoten:
		if not String(n).begins_with("Npc_"):
			continue
		var e: Dictionary = Spielzustand.npcs.get(String(n).substr(4), {})
		if String(e.get("laden", "")) == "" and String(e.get("quest", "")) == "" and String(e.get("salon", "")) == "" and String(e.get("kontor", "")) == "" and String(e.get("jagdtafel", "")) == "":
			continue
		var w3: Node3D = figuren_verwalter.knoten[n]["fg"]["wurzel"]
		for hoch in Werte.liste("tipp.figur_hoehen", [0.3, 1.0, 1.7]):   # ganze Figur (Füße bis Kopf) zählt, nicht nur die Brust (Befund Build 114: Tipp auf die Beine landete beim Schild davor)
			var sp := kamera.unproject_position(w3.position + Vector3(0, hoch, 0))
			if sp.distance_to(pos) < bd:
				bd = sp.distance_to(pos)
				best = String(n).substr(4)
	return best

## Mit einer festen Figur reden (Händler: Gruß und Laden, Quest: Gespräch vom Server, Nia: Salon, Kontor/Jagd: Fenster). Auch von orte.gd (Schild an der Figur)
func npc_sprechen(best: String) -> bool:
	if not Spielzustand.npcs.has(best) or hud_node == null:
		return false
	var e: Dictionary = Spielzustand.npcs[best]
	Spielzustand.tat_zeigen("Mit %s sprechen" % String(e.get("name", "")).replace("Wachtmann ", "").replace("Wachtfrau ", ""))
	if String(e.get("jagdtafel", "")) != "" and orte_obj != null:   # Jagdmeisterin neben der Tafel: Jagdmarken-Laden (Nutzer 16.12.)
		orte_obj.jagdmeisterin(e, Vector2(held["wurzel"].position.x, held["wurzel"].position.z))
		return true
	if String(e.get("kontor", "")) != "" and orte_obj != null:   # Händler hinter dem Kontor-Tresen (Welt #596): wie am Schalter – hinlaufen, Kontor öffnen
		orte_obj.kontor_haendler(e, Vector2(held["wurzel"].position.x, held["wurzel"].position.z))
		return true
	var stand := _npc_stand(Vector2(e["pos"]), Vector2(held["wurzel"].position.x, held["wurzel"].position.z))
	if String(e.get("salon", "")) != "":
		Salonrede.sprechen(hud_node, stand)   # Nia im Salon: der EINZIGE Weg zum Spiegel (Nutzer 15.12.), Gruß mit Ja/Nein
	elif String(e.get("laden", "")) != "":
		Haendlerrede.sprechen(hud_node, String(e["laden"]), stand)   # wie im Web: erst reden (Gruß), dann „Laden ansehen“
	else:
		Netz.npc_ansprechen(best, stand)
	return true

func _npc_stand(ort: Vector2, held_p: Vector2) -> Vector2:
	var b := Vector2.INF
	for dx in range(-2, 3):
		for dz in range(-2, 3):
			var c := Vector2(floor(ort.x) + 0.5 + dx, floor(ort.y) + 0.5 + dz)
			if c.distance_to(ort) > 2.2 or c.distance_to(ort) < 0.9:
				continue
			if gelaende_obj.gesperrt(int(floor(c.x - gelaende_obj.x0)), int(floor(c.y - gelaende_obj.z0))):
				continue
			if b == Vector2.INF or c.distance_to(held_p) < b.distance_to(held_p):
				b = c
	return b

## Figur ohne Quest-Dialog: ihr Spruch als kurzes Gespräch, Sprechblase und Chat-Zeile (Regel des Nutzers 16.12.)
func _npc_ersatz(id: String) -> void:
	var text: String = load("res://hud/npcrede.gd").zeigen(hud_node, id)
	if figuren_verwalter != null and figuren_verwalter.has_method("npc_blase"):
		figuren_verwalter.npc_blase(id, text)

## Antwort des Servers im Gespräch: Fenster öffnen bzw. weiterführen
func _dialog_zeigen(m: Dictionary) -> void:
	if hud_node == null:
		return
	dialog_leiten(hud_node, m)

## Server-Nachricht {t:"dialog", npc, …} ans Gesprächsfenster: offenes Fenster desselben NPC bekommt sie weiter, sonst neues Fenster mit genau dieser Nachricht.
## Vorher (Build 114): das Gesprächsfenster sitzt als „direktes“ Fenster in hud._fenster_rf, hier wurde nur hud._fenster gefragt – jede weitere Nachricht
## schaltete das Fenster per fenster_oeffnen zu bzw. auf, und das neue Fenster nahm das gemerkte alte Gespräch (Fenna statt Udo).
static func dialog_leiten(hud: Node, m: Dictionary) -> void:
	var inh = dialog_fenster(hud)
	var npc := String(m.get("npc", ""))
	if inh != null:
		if npc == "" or String(inh.call("npc")) == "" or String(inh.call("npc")) == npc:
			inh.call("nachricht", m)
			return
		hud.call("fenster_schliessen")   # anderer NPC: altes Gespräch zu, neues Fenster
	if not m.get("ende", false):
		hud.call("fenster_oeffnen", "dialog", "dialog", m)

## das offene Gesprächsfenster im HUD oder null
static func dialog_fenster(hud: Node):
	if hud == null or not ("_offen" in hud) or String(hud.get("_offen")) != "dialog":
		return null
	for f in [hud.get("_fenster_rf"), hud.get("_fenster")]:
		if f == null or not is_instance_valid(f):
			continue
		if (f as Node).has_method("nachricht") and (f as Node).has_method("npc"):
			return f
		if "inhalt" in f and f.inhalt.get_child_count() > 0 and f.inhalt.get_child(0).has_method("nachricht"):
			return f.inhalt.get_child(0)
	return null

func _ziel_setzen(pos: Vector2) -> void:
	if online and float(Spielzustand.herstellen.get("glut_bis", 0)) > float(Time.get_ticks_msec()):
		Netz.herstellen_glut()   # Glut-/Garpunkt-Fenster: jeder Tipp zählt
		return
	if online and figuren_verwalter != null:
		# Tipp auf einen Gegner = angreifen (nächster Gegner im Bild, höchstens 70 Bildpunkte entfernt)
		var bester := ""
		var bd := Werte.zahl("tipp.gegner", 70.0)
		for n in figuren_verwalter.knoten:
			if String(n).begins_with("Gegner_"):
				if bool((Spielzustand.gegner.get(int(String(n).substr(7)), {}) as Dictionary).get("tot", false)):
					continue   # tote Gegner (liegen kurz, Server #670 / kampf.tot_nachlauf) sind nicht anwählbar
				var w3: Node3D = figuren_verwalter.knoten[n]["fg"]["wurzel"]
				var sp := kamera.unproject_position(w3.position + Vector3(0, 1.0, 0))
				if sp.distance_to(pos) < bd:
					bd = sp.distance_to(pos)
					bester = String(n)
		if bester != "":
			if hud_node != null and hud_node.has_method("gegner_aktion"):
				hud_node.gegner_aktion(int(bester.substr(7)), "Angriff")   # Pille oben: „Angriff: Wolf“ + Lvl in Gefahrenfarbe
			Netz.angreifen(int(bester.substr(7)))
			return
		if grotte_obj != null and grotte_obj.antippen(pos, kamera):   # Irrwisch in der Lichtergrotte verscheuchen
			return
		# Tipp auf eine Skilling-Stelle (Baum, Erz, Kraut, Fangstelle …)
		if boden_obj != null and boden_obj.antippen(pos, kamera):
			return
		if skilling_obj != null and skilling_obj.antippen(pos, kamera, held["wurzel"].position):
			return
		if skilling_obj != null and skilling_obj.werkstatt_antippen(pos, kamera, held["wurzel"].position):
			return
		if skilling_obj != null and skilling_obj.wegstein_antippen(pos, kamera, held["wurzel"].position):
			return
		if _npc_antippen(pos):
			return
	var p = _boden_punkt(pos)
	if p == null:
		return
	if quests_obj != null and quests_obj.antippen(p, held["wurzel"].position):
		return
	if orte_obj != null and orte_obj.tipp(pos, p, kamera, held["wurzel"].position):
		return
	_laufen_nach(p)

## Bodenpunkt (Weltkoordinaten) unter einem Bildpunkt; null = kein Treffer (Himmel)
func _boden_punkt(pos: Vector2):
	var o := kamera.project_ray_origin(pos)
	var n := kamera.project_ray_normal(pos)
	if absf(n.y) < 0.0001:
		return null
	var t := -o.y / n.y
	if t < 0.0:
		return null
	var p := o + n * t
	for i in 3:
		var t2 := (_h(p.x, p.z) - o.y) / n.y
		p = o + n * t2
	return p

## Zum Bodenpunkt p laufen (online: Absicht an den Server, offline: eigene Wegsuche)
func _laufen_nach(p: Vector3) -> void:
	if not Spielzustand.sammel_ziel.is_empty():
		Spielzustand.sammel_ziel = {}   # woandershin getippt
	p.x = clampf(p.x, float(gelaende_obj.x0) + 1.0, float(gelaende_obj.x0) + float(gelaende_obj.b) - 1.0)   # Grenzen der aktiven Karte (Oberwelt oder Untergrund)
	p.z = clampf(p.z, float(gelaende_obj.z0) + 1.0, float(gelaende_obj.z0) + float(gelaende_obj.h) - 1.0)
	if online:
		Netz.gehe_zu(Vector2(p.x, p.z))   # Absicht an den Server; er entscheidet Weg und Schritte
		marker.position = Vector3(p.x, _h(p.x, p.z) + 0.05, p.z)
		marker.visible = true
		return
	var weg := _weg_suchen(held["wurzel"].position, p)
	if weg.is_empty():
		return
	held["weg"] = weg
	held["ziel"] = weg[0]
	held["hat_ziel"] = true
	var e: Vector3 = weg[weg.size() - 1]
	marker.position = Vector3(e.x, _h(e.x, e.z) + 0.05, e.z)
	marker.visible = true

## Langdruck-Menü (Regel „Langdruck überall“, hud/figurenmenue.gd): alles unter dem Finger außer Figuren als
## [{art, name, farbe, aktionen: [{text, sym, tat: Callable, haupt: bool}]}]. Die Taten laufen wie beim Tipp (hingehen, dann erst Fenster/Aktion).
func ziele_bei(pos: Vector2) -> Array:
	var aus: Array = []
	if kamera == null or held.is_empty():
		return aus
	var hp: Vector3 = held["wurzel"].position
	if online:
		if boden_obj != null:
			var d: Dictionary = boden_obj.ziel_bei(pos, kamera)
			if not d.is_empty():
				aus.append(d)
		if skilling_obj != null:
			for d in [skilling_obj.ziel_stelle(pos, kamera, hp), skilling_obj.ziel_werkstatt(pos, kamera, hp), skilling_obj.ziel_wegstein(pos, kamera, hp)]:
				if not (d as Dictionary).is_empty():
					aus.append(d)
	var p = _boden_punkt(pos)
	if p != null and orte_obj != null:
		aus.append_array(orte_obj.ziele(pos, p, kamera, hp))
	return aus

## „Hierhin laufen“ aus dem Langdruck-Menü: zum Bodenpunkt unter dem Bildpunkt (ohne Treffer-Aktionen)
func hierhin(pos: Vector2) -> void:
	var p = _boden_punkt(pos)
	if p != null:
		_laufen_nach(p)

func _unhandled_input(ev: InputEvent) -> void:
	if not bereit:
		return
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
				press_t = jetzt
				lang_fired = false
				lang_geprueft = false
			else:
				if press_down and not moved and not lang_fired and jetzt > pinch_bis and touches.size() < 2 and darsteller_obj == null:
					_ziel_setzen(ev.position)   # im Darsteller-Betrieb entscheidet die Seite (tipp-Paket)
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
	cl.visible = Einstellungen.debug_hud   # Debug-Oberfläche (FPS, Chunks …): im Prüf-Build aus
	add_child(cl)
	if Spielzustand.verbindung == "im_spiel":
		var hl := CanvasLayer.new()   # die eigentliche Oberfläche (hud/): liest nur Spielzustand
		hl.layer = 2
		add_child(hl)
		var hud_inst: Control = load("res://hud/hud.tscn").instantiate()
		hud_node = hud_inst
		hl.add_child(hud_inst)
		Spielzustand.dialog_neu.connect(_dialog_zeigen)
		Spielzustand.npc_ersatz.connect(_npc_ersatz)
		# Tipp auf eine Werkstatt -> Rezeptfenster des HUD (Rezepte: Netz.rezepte_fuer(station))
		Spielzustand.werkstatt_gewaehlt.connect(func(station: String, wname: String, stand: Vector2):
			# Regel: erst hinlaufen, dann das Fenster (bei neuem Ziel/Kampf öffnet sich nichts; Netz.hingehen verwirft die Ankunft dann)
			var oeffnen := func():
				if station == "wegstein":
					hud_inst.fenster_oeffnen("teleport", "teleport")   # Wegstein-Menü (Ziele aus Netz.reisen())
				else:
					hud_inst.fenster_oeffnen("herstellen", "herstellen", {"station": station, "name": wname, "stand": stand})
			if online and stand != Vector2.INF:
				Netz.hingehen(stand, oeffnen)
			else:
				oeffnen.call())
	var wurzel := Control.new()
	wurzel.set_anchors_preset(Control.PRESET_FULL_RECT)
	wurzel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	wurzel.theme = _thema()
	cl.add_child(wurzel)
	# Debug-Werkzeuge einklappbar: kleiner Knopf oben in der Mitte (online zuerst eingeklappt)
	if Einstellungen.debug_hud:
		var tl := CanvasLayer.new()
		tl.layer = 100
		add_child(tl)
		var tk := Button.new()
		tk.custom_minimum_size = Vector2(0, 36)
		tk.focus_mode = Control.FOCUS_NONE
		tk.modulate = Color(1, 1, 1, 0.8)
		tl.add_child(tk)
		var zustand := {"offen": Spielzustand.verbindung != "im_spiel"}   # Dictionary, weil Lambdas einfache Werte nur kopieren
		var anwenden := func():
			wurzel.visible = zustand["offen"]
			if "_anzeige" in Netz and Netz._anzeige != null and is_instance_valid(Netz._anzeige):
				Netz._anzeige.visible = zustand["offen"]
			tk.text = "Debug ▴" if zustand["offen"] else "Debug ▾"
		tk.pressed.connect(func():
			zustand["offen"] = not zustand["offen"]
			anwenden.call())
		tk.set_anchors_preset(Control.PRESET_CENTER_TOP)
		tk.position = Vector2(-45, 2)
		anwenden.call()
		get_tree().create_timer(2.0).timeout.connect(func(): anwenden.call())   # die Netz-Anzeige entsteht erst nach dem Beitritt
	var tafel := PanelContainer.new()
	tafel.position = Vector2(14, 12)
	wurzel.add_child(tafel)
	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 6)
	tafel.add_child(vb)
	var titel := Label.new()
	titel.theme_type_variation = "Titel"
	titel.text = "Waldmark · " + VERSION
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
		Einstellungen.daecher_aus = not Einstellungen.daecher_aus
		daecher_aus = Einstellungen.daecher_aus
		daecher_knopf.text = "Dächer: " + ("Immer aus" if daecher_aus else "Automatisch"))
	hb3.add_child(daecher_knopf)
	var dk := Button.new()
	dk.text = "Dichte: " + ("voll" if Einstellungen.dichte_voll else "30 %")
	dk.custom_minimum_size = Vector2(0, 56)
	dk.pressed.connect(func():
		Einstellungen.dichte_voll = not Einstellungen.dichte_voll
		dk.text = "Dichte: " + ("voll" if Einstellungen.dichte_voll else "30 %")
		welt_mgr.alles_neu())
	hb3.add_child(dk)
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
	daecher_aus = Einstellungen.daecher_aus or "dachaus" in OS.get_cmdline_user_args()   # eine Quelle: Einstellungen (HUD) und Debug-Knopf
	# Automatisch: Dach ausblenden, solange der Held im Raum steht (Obergeschosse gibt es nicht); „Immer aus“: alle Dächer dauerhaft weg
	if daecher_aus:
		for dn in welt_mgr.alle_daecher:
			if is_instance_valid(dn):
				(dn as Node3D).visible = false
				if dn.has_meta("innen"):   # Modell-Gebäude (Kontore): Innenteile sichtbar, wenn das Dach fehlt
					(dn.get_meta("innen") as Node3D).visible = true
		return
	var hp: Vector3 = held["wurzel"].position
	var p2 := Vector2(hp.x, hp.z)
	var drin := {}
	for r in welt_mgr.raeume:
		if (r["rect"] as Rect2).grow(0.15).has_point(p2):
			drin[r["dach"]] = true
	for dn in welt_mgr.alle_daecher:
		if is_instance_valid(dn):
			(dn as Node3D).visible = not drin.has(dn)
			if dn.has_meta("innen"):
				(dn.get_meta("innen") as Node3D).visible = drin.has(dn)

func _einstellungen_laden() -> void:
	var cf := ConfigFile.new()
	if cf.load("user://einstellungen.cfg") == OK:
		daecher_aus = bool(cf.get_value("anzeige", "daecher_aus", false))

func _einstellungen_speichern() -> void:
	var cf := ConfigFile.new()
	cf.load("user://einstellungen.cfg")
	cf.set_value("anzeige", "daecher_aus", daecher_aus)
	cf.save("user://einstellungen.cfg")

var _kl_lag := 0.0
var _kl_dt_max := 0.0
var _kl_n := 0
var _kl_t := 0.0

func _process(dt: float) -> void:
	if press_down and not moved and not lang_geprueft and darsteller_obj == null and online and touches.size() < 2 and Time.get_ticks_msec() / 1000.0 - press_t >= 0.45:
		lang_geprueft = true
		if hud_node != null and FigurenMenue.oeffnen(self, hud_node, press_pos):
			lang_fired = true    # Menü offen: Loslassen löst keinen Tipp mehr aus (ohne Figur gilt es weiter als Tipp)
	if not bereit:
		return
	_mess += 1
	if _mess == 30 and "dweg" in OS.get_cmdline_user_args() and skilling_obj != null:
		_wegstein_test()
	if "kamlog" in OS.get_cmdline_user_args() and rig != null and held != null and not held.is_empty():
		# Messung F8: Abstand Kamerapunkt (rig) zum Helden VOR der Kamera-Nachführ dieses Bildes (= Nachhängen um ein Bild) und Bildzeiten, alle 2 s
		var lag := (rig.position - ((held["wurzel"] as Node3D).position + Vector3(0, 1.0, 0))).length()
		_kl_lag = maxf(_kl_lag, lag)
		if _kl_n == 0:
			print("KAMLOG Held ", (held["wurzel"] as Node3D).position, " Boden ", gelaende_obj.steh_hoehe((held["wurzel"] as Node3D).position.x, (held["wurzel"] as Node3D).position.z), " Karte ", "Untergrund" if unter_aktiv else "Oberwelt", " dist ", dist, " Kamera ", kamera.global_position if kamera != null else "?")
		_kl_dt_max = maxf(_kl_dt_max, dt)
		_kl_n += 1
		_kl_t += dt
		if _kl_t >= 2.0:
			print("KAMLOG Bilder %d, Bildzeit Ø %.1f ms, max %.1f ms, max Nachhängen Kamera %.3f Felder" % [_kl_n, _kl_t / _kl_n * 1000.0, _kl_dt_max * 1000.0, _kl_lag])
			_kl_n = 0
			_kl_t = 0.0
			_kl_dt_max = 0.0
			_kl_lag = 0.0
	if vorspann_obj != null and vorspann_obj.warte_an:
		vorspann_obj.warte_an = false
		vorspann_obj.an(true)
	if _mess == 40 and "messen" in OS.get_cmdline_user_args():
		print("MESSUNG dc=", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " tri=", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
	if not online and darsteller_obj == null:
		_held_bewegen(dt)
	_karte_pruefen()
	welt_mgr.aktualisieren(held["wurzel"].position)
	if unter_mgr != null:
		unter_mgr.aktualisieren(held["wurzel"].position)
	skilling_obj.aktualisieren(held["wurzel"].position, dt)
	if flammen_obj != null:
		flammen_obj.aktualisieren(held["wurzel"].position, dt)
	if not _darst_modus():
		tiere_obj.aktualisieren(held["wurzel"].position, dt)
	boden_obj.aktualisieren(dt)
	if not _darst_modus():
		orte_obj.aktualisieren(held["wurzel"].position, dt)
	geschosse_obj.aktualisieren(dt)
	if quests_obj != null:
		quests_obj.aktualisieren(held["wurzel"].position, dt)
	_npcs_bewegen(dt)   # Bewohner gehen auch mit Server umher (wie im Web, rein darstellend)
	_daecher_pruefen()
	if not online:
		_gegner_bewegen(dt)
	if vorspann_obj != null and vorspann_obj.aktiv:
		vorspann_obj.schritt(dt)
	else:
		_kamera_setzen()
	t_info -= dt
	if t_info <= 0.0:
		t_info = 0.25
		var dc := RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME)
		var tri := RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)
		info.text = "Renderer: " + RenderingServer.get_current_rendering_method() + " · " + RenderingServer.get_video_adapter_name() + "\nSzene %.1f MB · Laden %.1f s (+%.1f s Chunks)\nChunks %d (gebaut %d, %.0f ms je Chunk) · Speicher %.0f MB\n" % [szene_mb, ladezeit_ms / 1000.0, welt_ladezeit_ms / 1000.0, welt_mgr.chunks.size(), welt_mgr.bau_anzahl, welt_mgr.bau_ms_gesamt / maxf(1.0, welt_mgr.bau_anzahl), Performance.get_monitor(Performance.MEMORY_STATIC) / 1048576.0] + szene_obj.status + "\n%d FPS  ·  %.1f ms\n%d Draw Calls  ·  %dk Dreiecke\n%d Figuren  (%d Gegner + Held)" % [
			Engine.get_frames_per_second(), 1000.0 / maxf(1.0, Engine.get_frames_per_second()), dc, tri / 1000, anz_gegner + 1, anz_gegner]
		info.text += "\n" + Inhalte.diag() + _hud_log_ende()   # letzte Zeilen von user://hud_log.txt (z. B. MINIKARTE …) ins Diag-Foto

var _hud_log_t := -10.0
var _hud_log_text := ""
## Letzte 4 Zeilen von user://hud_log.txt (alle 2 s neu gelesen), damit Diagnosezeilen des HUD (MINIKARTE …) im Diag-Foto stehen
func _hud_log_ende() -> String:
	var jetzt := Time.get_ticks_msec() / 1000.0
	if jetzt - _hud_log_t < 2.0:
		return _hud_log_text
	_hud_log_t = jetzt
	_hud_log_text = ""
	if FileAccess.file_exists("user://hud_log.txt"):
		var z := FileAccess.get_file_as_string("user://hud_log.txt").strip_edges().split("\n")
		var ab := maxi(0, z.size() - 4)
		_hud_log_text = "\nHUD-Log:\n" + "\n".join(z.slice(ab))
	return _hud_log_text

## Selbsttest (Argument dweg): Tipp auf einen Wegstein meldet die Station „wegstein“; ein Tipp 4 Felder daneben nicht
func _wegstein_test() -> void:
	skilling_obj._wegsteine_laden()
	var w: Dictionary = {}
	for e in skilling_obj._wegsteine:
		if Vector2(e["x"] - held["wurzel"].position.x, e["z"] - held["wurzel"].position.z).length() < 40.0:
			w = e
			break
	if w.is_empty():
		w = skilling_obj._wegsteine[0]
		held["wurzel"].position = Vector3(w["x"] - 3.0, _h(w["x"] - 3.0, w["z"]), w["z"])
		await get_tree().process_frame
		await get_tree().process_frame
	var gemeldet := [""]
	Spielzustand.werkstatt_gewaehlt.connect(func(st: String, _n: String, _sd: Vector2): gemeldet[0] = st)
	var fuss := Vector3(w["x"], _h(w["x"], w["z"]) + 0.8, w["z"])
	var treffer_px: bool = skilling_obj.wegstein_antippen(kamera.unproject_position(fuss), kamera, held["wurzel"].position)
	print("WEGSTEIN Tipp auf ", w["id"], " → ", treffer_px, ", Station ", gemeldet[0], " (muss true, wegstein sein)")
	gemeldet[0] = ""
	var daneben: bool = skilling_obj.wegstein_antippen(kamera.unproject_position(fuss + kamera.global_transform.basis.x * 4.0), kamera, held["wurzel"].position)
	print("WEGSTEIN Tipp 4 Felder daneben → ", daneben, " (muss false sein)")

# ───────────────────────── Untergrund: zweite Karte (Höhlen, Stollen, Gruften, Türme, Innenräume) ─────────────────────────
## Daten: daten/untergrund/* (bauen_welt.py <Weltdaten> untergrund), liegen im Streifen ab Weltfeld y 9600. Gelände und Objekte laden wie die Oberwelt (welt.gd);
## gelaende_obj zeigt immer auf die Karte, in der der Held steht (Wechsel in _karte_pruefen), damit Höhe, Kollision und Wegfindung überall gelten.
func _untergrund_bauen() -> void:
	if not FileAccess.file_exists("res://daten/untergrund/welt.json"):
		return
	var u2: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://daten/untergrund/welt.json"))
	gelaende_unter = load("res://skripte/gelaende.gd").new()
	gelaende_unter.daten(u2, "res://daten/untergrund")
	gelaende_unter.hoehe_max = 1.5   # Felswände niedrig halten: die Kamera schaut von schräg oben, hohe Wände verdeckten den Helden
	gelaende_unter.material_bauen(u2)
	unter_mgr = load("res://skripte/welt.gd").new()
	unter_mgr.name = "WeltUntergrund"
	add_child(unter_mgr)
	unter_mgr.starten(self, gelaende_unter, modern_obj, szene_obj, "res://daten/untergrund", true)
	env_unter = Environment.new()
	env_unter.background_mode = Environment.BG_COLOR
	env_unter.background_color = Color("0b0a0e")
	env_unter.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env_unter.ambient_light_color = Color("8a93b0")
	env_unter.ambient_light_energy = 0.9
	env_unter.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env_unter.fog_enabled = true
	env_unter.fog_light_color = Color("0b0a0e")
	env_unter.fog_density = 0.012
	load("res://skripte/bild.gd").anwenden(env_unter)
	fackel = OmniLight3D.new()
	fackel.light_color = Color("ffb870")
	fackel.light_energy = 2.2
	fackel.omni_range = 11.0
	fackel.visible = false
	add_child(fackel)

func _in_unter(p: Vector3) -> bool:
	return gelaende_unter != null and p.x >= gelaende_unter.x0 and p.x < gelaende_unter.x0 + float(gelaende_unter.b) and p.z >= gelaende_unter.z0 and p.z < gelaende_unter.z0 + float(gelaende_unter.h)

func _karte_pruefen() -> void:
	if gelaende_unter == null or held.is_empty():
		return
	var p: Vector3 = held["wurzel"].position
	var unten := _in_unter(p)
	if unten != unter_aktiv:
		_karte_setzen(unten)
	if unter_aktiv and fackel != null:
		fackel.global_position = p + Vector3(0, 2.2, 0)

func _karte_setzen(unten: bool) -> void:
	unter_aktiv = unten
	gelaende_obj = gelaende_unter if unten else gelaende_welt
	var hp: Vector3 = held["wurzel"].position
	held["wurzel"].position = Vector3(hp.x, gelaende_obj.steh_hoehe(hp.x, hp.z), hp.z)   # Höhe der neuen Karte übernehmen
	if unten:
		env_vor = we.environment
		licht_vor = licht.light_energy
		we.environment = env_unter
		licht.light_energy = 0.15
		licht.shadow_enabled = false
	else:
		if env_vor != null:
			we.environment = env_vor
		licht.light_energy = licht_vor
		licht.shadow_enabled = schatten_an
	if fackel != null:
		fackel.visible = unten

## Test (Argument `dziele`): Langdruck-Ziele und „Hierhin laufen“ an bekannten Stellen (Bankschalter, Schild/Tür, leerer Boden)
func _ziele_test() -> void:
	while not bereit or orte_obj == null:
		await get_tree().process_frame
	await get_tree().create_timer(2.0).timeout
	var pkt := {}
	if not orte_obj.bank["schalter"].is_empty():
		var b: Dictionary = orte_obj.bank["schalter"][0]
		pkt["Bankschalter"] = Vector3(b["x"], 0, b["z"])
	for ia in orte_obj.interaktionen:
		if float(ia[2]) > 0.0 and float(ia[2]) < 90.0 and float(ia[3]) > 0.0 and float(ia[3]) < 60.0:
			pkt["Schild " + str(ia[0])] = Vector3(ia[2], 0, ia[3])
			break
	pkt["leerer Boden"] = held["wurzel"].position + Vector3(3, 0, 3)
	for k in pkt:
		var w: Vector3 = pkt[k]
		w.y = _h(w.x, w.z)
		held["wurzel"].position = Vector3(w.x - 2.5, _h(w.x - 2.5, w.z), w.z)
		await get_tree().create_timer(1.0).timeout
		var bild := kamera.unproject_position(w)
		var z := ziele_bei(bild)
		var namen: Array = []
		for e in z:
			var akt: Array = []
			for a in e["aktionen"]:
				akt.append(a["text"])
			namen.append("%s[%s]" % [e["name"], ",".join(akt)])
		held["hat_ziel"] = false
		hierhin(bild)
		print("ZIELE ", k, " -> ", namen, " | hierhin: ", held.get("hat_ziel", false))
	get_tree().quit()

## Test (Argument `dfisch`): Wellenkreise, dann Schnur/Pose, Strömung (Schaum) und Platsch an der ersten Fangstelle (Bilder aus dem Film)
func _fisch_test() -> void:
	while not bereit or skilling_obj == null:
		await get_tree().process_frame
	var stelle: Array = []
	var prefix := "spiegelsee"
	for a in OS.get_cmdline_user_args():
		if a.begins_with("fang="):
			prefix = a.substr(5)
	for o in skilling_obj.objekte:
		if o[0] == "fang" and String(o[7]).begins_with(prefix):
			stelle = o
			break
	if stelle.is_empty():
		print("FISCH keine Fangstelle")
		return
	var sp := Vector2(stelle[2], stelle[3])
	held["wurzel"].position = Vector3(sp.x - 2.8, _h(sp.x - 2.8, sp.y), sp.y)
	held["wurzel"].rotation.y = PI / 2.0
	await get_tree().create_timer(3.0).timeout
	Spielzustand.sammel_ziel = {"text": "Test", "id": String(stelle[7]), "beruf": "fisch", "name": "", "pos": sp}
	Spielzustand.sammeln = {"aktiv": true, "beruf": "fisch", "id": String(stelle[7]), "moment_bis": 0.0}
	await get_tree().create_timer(3.0).timeout
	Spielzustand.sammeln["moment_bis"] = float(Time.get_ticks_msec()) + 3000.0
	await get_tree().create_timer(3.0).timeout
	Spielzustand.sammel_ereignis.emit({"beruf": "fisch", "tat": "fang"})

## Banditen V2 (W&W #731): Eine Art mit typen[t].v2 bekommt das neue Modell, wenn es auf dem Gerät liegt (v2_da; Paket nachladbar).
## Neue Modelle heißen ruhe/gehen/angriff/treffer/tod und brauchen kein Ausblenden (aus/sicht). Sonst bleibt das alte Modell.
## angriff_dauer/kontakt (s) gelten je Art, aus v2 bzw. direkt aus typen[t].
static func fig_v2(f: Dictionary, typ: Dictionary, v2_da: bool) -> void:
	var quelle: Dictionary = typ
	var v2 = typ.get("v2")
	if v2 is Dictionary and v2_da:
		quelle = v2
		f["pfad"] = String(v2.get("pfad", f.get("pfad", "")))
		f["basis"] = float(v2.get("basis", f.get("basis", 1.8)))
		f["angriff"] = String(v2.get("angriff", "angriff"))
		f["ruhe"] = "ruhe"
		f["lauf"] = "gehen"
		f.erase("aus")
		f.erase("sicht")
	for k in ["angriff_dauer", "kontakt"]:
		if quelle.has(k):
			f[k] = float(quelle[k])
