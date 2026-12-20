extends Node
## Kampfbewegungen (Spielzustand.kampf_ereignis): Angriff des Helden bzw. der Gegner, Treffer beim Gegner.
## Schadenszahlen und Lebensbalken zeichnet das HUD (hud/ueberkopf.gd). Besitzer: Lead.

## client_daten: Clips, Namen, Bossereignisse und frei kombinierbare Partikelschichten.
const BILD_DATEI := "res://netz/kampfbild.json"
var bild: Dictionary = _bild_laden()

static func _zahl(v, klein: float, gross: float) -> bool:
	return (v is float or v is int) and v >= klein and v <= gross

## Beispiel clips.held.stich = {"dauer":0.8, "kontakt":0.4, "tempo":1.2, "alias":["hieb"]}.
## Zeit in Clipsekunden. Ohne explizites Tempo richtet kontakt den Hieb an kampf.kontakt_ziel aus.
static func _clips_gueltig(clips) -> bool:
	if not clips is Dictionary:
		return false
	for rolle in clips:
		if rolle not in ["held", "spieler", "gegner"] or not clips[rolle] is Dictionary:
			return false
		for clip in clips[rolle]:
			var regel = clips[rolle][clip]
			if not clip is String or clip.strip_edges().is_empty() or not regel is Dictionary:
				return false
			for feld in regel:
				match feld:
					"dauer":
						if not _zahl(regel.dauer, 0.01, 10): return false
					"tempo":
						if not _zahl(regel.tempo, 0.1, 5): return false
					"kontakt":
						if not _zahl(regel.kontakt, 0, 10): return false
					"blende":
						if not _zahl(regel.blende, 0, 1): return false
					"effekt":
						if not regel.effekt is String or regel.effekt.strip_edges().is_empty() or regel.effekt.length() > 64: return false
					"alias":
						if not regel.alias is Array or regel.alias.size() > 8: return false
						for a in regel.alias:
							if not a is String or a.strip_edges().is_empty(): return false
					_:
						return false
			if regel.get("kontakt", 0) > regel.get("dauer", 10):
				return false
	return true

static func bild_gueltig(d) -> bool:
	if not d is Dictionary or not _zahl(d.get("blick_ms"), 0, 10000) or not _zahl(d.get("blick_reichweite"), 0, 100) or not _zahl(d.get("spezial_dauer"), 0.01, 10):
		return false
	if not _clips_gueltig(d.get("clips", {})):
		return false
	for gruppe in ["waffen", "spezial"]:
		if not d.get(gruppe) is Dictionary:
			return false
		for v in d[gruppe].values():
			if not v is String or v.is_empty():
				return false
	if not d.get("boss") is Array or not d.get("partikel") is Dictionary:
		return false
	for art in d.boss:
		if not art is String or art.is_empty() or art in ["schaden", "kritisch", "verfehlt"]:
			return false
	for lagen in d.partikel.values():
		if not lagen is Array or lagen.size() > 8:
			return false
		for t in lagen:
			if not t is Dictionary or not t.get("form") in ["ring", "kugel", "punkt"]:
				return false
			if not t.get("farbe") is String or not Color.html_is_valid(t.farbe):
				return false
			if not _zahl(t.get("anzahl"), 1, 256) or t.anzahl != int(t.anzahl) or not _zahl(t.get("dauer"), 0.01, 10) or not _zahl(t.get("groesse"), 0.001, 2):
				return false
			for key in t:
				if key in ["form", "farbe", "anzahl", "dauer", "groesse"]:
					continue
				var grenzen := {"radius":[0,10], "innen":[0,10], "hoehe":[-10,10], "streuung":[0,180], "tempo_min":[0,50], "tempo_max":[0,50], "umlauf_min":[0,10], "umlauf_max":[0,10], "schwerkraft":[-50,50], "stoss":[0,1], "bei":[0,10]}
				if not grenzen.has(key) or not _zahl(t[key], grenzen[key][0], grenzen[key][1]):
					return false
			if t.get("innen", 0) > t.get("radius", 0) or t.get("tempo_min", 0) > t.get("tempo_max", 0) or t.get("umlauf_min", 0) > t.get("umlauf_max", 0):
				return false
	return true

static func _bild_laden() -> Dictionary:
	if FileAccess.file_exists(BILD_DATEI):
		var d = JSON.parse_string(FileAccess.get_file_as_string(BILD_DATEI))
		if bild_gueltig(d):
			return d
	push_warning("kampfbild.json fehlt oder ist ungültig, nutze Basisanimationen")
	return {"waffen":{"schwert":"stich", "bogen":"bogen", "stab":"zauber_stab"}, "spezial":{}, "boss":BOSS_EREIGNISSE, "partikel":{}}

var haupt: Node
var fig: Node       # Figuren-Verwalter (knoten)

func starten(h: Node, f: Node) -> void:
	haupt = h
	fig = f
	effekte = load("res://figuren/effekte.gd").new()
	add_child(effekte)
	effekte.starten(h, self)
	Spielzustand.kampf_ereignis.connect(_ereignis)

## Effekt-Baukasten (figuren/effekte.gd, Rezepte netz/effekte.json – nachladbar)
var effekte: Node
## Boss-Ereignisse mit Effekt-Rezept (Gruppe „ereignis“); „ansage“ hat eine eigene Gruppe
const BOSS_EREIGNISSE := ["bossphase", "trinken", "schweben", "landen", "stil", "flackern", "eingraben", "boee", "knall", "aufgabe"]

## Lage einer Figur nach Server-ID: {pos: Vector3 (Boden), fg} – Held, Mitspieler oder Gegner
func _lage(id: int, ich: bool) -> Dictionary:
	var p = null
	var fg: Dictionary = {}
	if ich or id == int(Spielzustand.held.get("id", -2)):
		p = Spielzustand.held.get("pos")
		fg = haupt.held if haupt.get("held") is Dictionary else {}
	elif Spielzustand.gegner.has(id):
		p = Spielzustand.gegner[id].get("pos")
		fg = _gegner_fg(id)
	elif Spielzustand.get("spieler") is Dictionary and Spielzustand.spieler.has(id):
		p = Spielzustand.spieler[id].get("pos")
		fg = fig.knoten.get("Spieler_%s" % str(id), {}).get("fg", {})
	if not (p is Vector2):
		return {}
	var h: float = haupt._h(p.x, p.y) if haupt.has_method("_h") else 0.0
	return {"pos": Vector3(p.x, h, p.y), "fg": fg}

## Boss-Ansage, Phasenwechsel & Co. → Rezept abspielen
func _boss_effekt(art: String, e: Dictionary) -> void:
	if effekte == null:
		return
	var L := _lage(int(e.get("ziel_id", -1)), bool(e.get("ich", false)))
	var ctx := {"name": String(e.get("name", "")), "text": String(e.get("text", e.get("name", ""))), "t": float(e.get("t", 0.0)),
		"b": String(e.get("b", "")), "felder": e.get("felder_g", [])}
	if not L.is_empty():
		ctx["quelle"] = L["pos"]
		ctx["quelle_fg"] = L["fg"]
	elif e.get("ort_g") is Vector2:
		var o: Vector2 = e["ort_g"]
		ctx["quelle"] = Vector3(o.x, haupt._h(o.x, o.y) if haupt.has_method("_h") else 0.0, o.y)
	elif not (ctx["felder"] as Array).is_empty():
		var v: Vector2 = ctx["felder"][0]
		ctx["quelle"] = Vector3(v.x, haupt._h(v.x, v.y) if haupt.has_method("_h") else 0.0, v.y)
	else:
		return
	# Rezept: der Server sagt es (#673 „fx“), sonst Name bzw. Ereignisart (Rückfall)
	var fx := String(e.get("fx", ""))
	if fx == "" and ctx.has("quelle_fg"):
		fx = ctx.quelle_fg.get("form_fx", {}).get(art, "")
	if art == "ansage":
		effekte.ausloesen("ansage", fx if fx != "" else ctx["name"], ctx)
	else:
		effekte.ausloesen("ereignis", fx if fx != "" else art, ctx)

## Ein Durchlauf in Listenreihenfolge, ohne rekursive Alias-Ketten.
func _clip_name(fg: Dictionary, rolle: String, name: String) -> String:
	if fg.get("form_clips", {}).has(name):
		return fg.form_clips[name]
	if _hat_clip(fg, name):
		return name
	for a in bild.get("clips", {}).get(rolle, {}).get(name, {}).get("alias", []):
		if _hat_clip(fg, a):
			return a
	return ""

## Rückgabe ist die visuelle Kontaktzeit in echten Sekunden für Effektrezepte.
func _bewegung(fg: Dictionary, name: String, dauer: float, tempo: float = 1.0, rolle := "") -> float:
	var clip := _clip_name(fg, rolle, name)
	if clip == "":
		return 0.0
	var regeln: Dictionary = bild.get("clips", {}).get(rolle, {})
	var regel: Dictionary = regeln.get(clip, {})
	if clip != name:
		regel = regel.merged(regeln.get(name, {}), true)
	dauer = float(regel.get("dauer", dauer))
	var kontakt := minf(dauer, float(regel.get("kontakt", 0.0)))
	if regel.has("tempo"):
		tempo = float(regel.tempo)
	elif kontakt > 0.0:
		var ziel := Werte.zahl("kampf.kontakt_ziel", 0.5)
		if ziel > 0.0:
			tempo = clampf(kontakt / ziel, 0.1, 5.0)
	if not regel.is_empty():
		fg["anim"] = ""   # Bei Wiederholung auch geändertes Tempo anwenden.
	fg["ueber"] = clip
	fg["ueber_tempo"] = tempo
	fg["ueber_blende"] = float(regel.get("blende", 0.15))
	fg["ueber_bis"] = Time.get_ticks_msec() + int(dauer / maxf(tempo, 0.05) * 1000.0)
	var zeit := kontakt / maxf(tempo, 0.05)
	# Effekte können ihrerseits Bewegungen ohne Rolle abspielen. Diese dürfen keine Kette starten.
	if rolle != "" and regel.has("effekt") and effekte != null and fg.get("wurzel") is Node3D:
		var w: Node3D = fg.wurzel
		if w.is_inside_tree():
			effekte.ausloesen("clip", regel.effekt, {"quelle": w.global_position, "quelle_fg": fg, "t": zeit, "b": clip})
	return zeit

## Abspieltempo einer Gegnerbewegung (was = angriff | treffer | tod), nachladbar (Wunsch des Nutzers 18.12., Banditen V2):
## 1. einstellungen.json kampf.gegner_tempo[art][was], 2. gegner.json typen[art].<was>_tempo, 3. automatisch:
## Angriff so schnell, dass der Kontakt (typen.kontakt, s ab Clipbeginn) nach kampf.kontakt_ziel liegt und der Clip nie länger ist als der
## Angriffstakt (typen.takt, sonst Server-Takt aus netz/gegner_info.json, sonst kampf.gegner_takt); Treffer so, dass er in kampf.treffer_dauer passt; Tod 1,0. Nie langsamer als 1,0 (automatisch).
static func gegner_tempo(f: Dictionary, art: String, was: String, clip_s: float) -> float:
	var ueber = Werte.wert("kampf.gegner_tempo", {})
	if ueber is Dictionary and ueber.get(art) is Dictionary and (ueber[art] as Dictionary).has(was):
		return clampf(float(ueber[art][was]), 0.1, 5.0)
	if f.has(was + "_tempo"):
		return clampf(float(f[was + "_tempo"]), 0.1, 5.0)
	var t := 1.0
	if was == "angriff":
		var k := float(f.get("kontakt", 0.0))
		var ziel := Werte.zahl("kampf.kontakt_ziel", 0.5)
		if k > 0.0 and ziel > 0.0:
			t = maxf(t, k / ziel)
		var takt := float(f.get("takt", 0.0))
		if takt <= 0.0 and art != "":
			takt = Netz.gegner_takt(art)   # Server-Takt (netz/gegner_info.json, erzeugt aus config.ts)
		if takt <= 0.0:
			takt = Werte.zahl("kampf.gegner_takt", 1.2)
		if takt > 0.0:
			t = maxf(t, clip_s / takt)
	elif was == "treffer":
		var td := Werte.zahl("kampf.treffer_dauer", 0.45)
		if td > 0.0:
			t = maxf(t, clip_s / td)
	return clampf(t, 1.0, Werte.zahl("kampf.tempo_max", 3.0))

func _clip_s(fg: Dictionary, name: String) -> float:
	var ap = fg.get("ap")
	return (ap as AnimationPlayer).get_animation(name).length if ap is AnimationPlayer and (ap as AnimationPlayer).has_animation(name) else 0.0

func _gegner_fg(id) -> Dictionary:
	var k: Dictionary = fig.knoten.get("Gegner_%s" % str(id), {})
	var fg: Dictionary = k.get("fg", {})
	# Ereignisse desselben Pakets kommen vor dem nächsten Bild.
	if not fg.is_empty() and fig.get("formen") is Dictionary:
		preload("res://figuren/formen.gd").setzen(fig.formen, fg, Spielzustand.gegner.get(id, {}))
	return fg

## Dreht die Figur im Kampf zu einem Ziel (Weltpunkt in Godot-Feldern); figuren.gd wendet blick_ziel an, solange blick_bis nicht abgelaufen ist
func _zuwenden(fg: Dictionary, von: Vector2, nach: Vector2) -> void:
	if fg.is_empty() or von.distance_to(nach) < 0.05:
		return
	var d := nach - von
	fg["blick_ziel"] = atan2(d.x, d.y)   # Modell blickt bei rotation.y = 0 nach +z
	fg["blick_bis"] = Time.get_ticks_msec() + int(bild.get("blick_ms", 1500))

## Spezialangriff (Etappe 1, sim.ts spezialNehmen: {a:"spezial", id: Angreifer, s: SpezialId, anim, z: Ziel}): Bewegung am Angreifer (spezial_*, Held v5),
## dazu ein farbiger Lichtring am Ziel (Farbe je Spezialangriff)
func _spezial(e: Dictionary) -> void:
	var wer := int(e.get("ziel_id", -1))   # bei „spezial“ ist id der Angreifer
	var fg: Dictionary = {}
	if bool(e.get("ich", false)) and not haupt.held.is_empty():
		fg = haupt.held
	else:
		fg = fig.knoten.get("Spieler_%s" % str(wer), {}).get("fg", {})
	var anim := String(e.get("anim", ""))
	var kontakt := 0.0
	if anim != "":
		kontakt = _bewegung(fg, anim, float(bild.get("spezial_dauer", 1.2)), 1.0, "held" if e.get("ich", false) else "spieler")
	# Effekt aus dem Rezept (Gruppe „spezial“: wirbelwind, arkansiegel, eisenschuss, ranken, bruch, sonst _standard)
	var z := int(e.get("z", -1))
	var A := _lage(wer, bool(e.get("ich", false)))
	var Z := _lage(z, false) if z >= 0 else {}
	if effekte != null and not A.is_empty():
		var ctx := {"quelle": A["pos"], "quelle_fg": A["fg"], "t": kontakt, "name": bild.spezial.get(String(e.get("s", "")), "")}
		if not Z.is_empty():
			ctx["ziel"] = Z["pos"]
			ctx["ziel_fg"] = Z["fg"]
		effekte.ausloesen("spezial", String(e.get("fx", "")) if String(e.get("fx", "")) != "" else String(e.get("s", "")), ctx)

## Ein Rezept kann über „profil“ weitere Schichten aus kampfbild.json auswählen.
func partikel(p: Vector3, profil: String) -> void:
	for t in bild.partikel.get(profil, []):
		var bei := float(t.get("bei", 0))
		if bei > 0:
			_nachher(bei, _schicht.bind(p, t))
		else:
			_schicht(p, t)

func _schicht(p: Vector3, d: Dictionary) -> void:
	var tl := _teilchen(p + Vector3.UP * float(d.get("hoehe", 0)), int(d.anzahl), Color(d.farbe), d.groesse, d.dauer)
	if d.form == "ring":
		tl.emission_shape = CPUParticles3D.EMISSION_SHAPE_RING
		tl.emission_ring_axis = Vector3.UP
		tl.emission_ring_radius = d.get("radius", 0)
		tl.emission_ring_inner_radius = d.get("innen", 0)
		tl.emission_ring_height = 0.0
	elif d.form == "kugel":
		tl.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
		tl.emission_sphere_radius = d.get("radius", 0)
	if d.has("streuung"):
		tl.direction = Vector3.UP
		tl.spread = d.streuung
	tl.initial_velocity_max = d.get("tempo_max", 0)
	tl.initial_velocity_min = d.get("tempo_min", 0)
	tl.orbit_velocity_max = d.get("umlauf_max", 0)
	tl.orbit_velocity_min = d.get("umlauf_min", 0)
	tl.gravity = Vector3.UP * float(d.get("schwerkraft", 0))
	tl.explosiveness = d.get("stoss", 0.5)

func _nachher(s: float, f: Callable) -> void:
	haupt.get_tree().create_timer(s).timeout.connect(f)

## einmaliger Teilchenstoß (würfelige Teilchen wie im Low-Poly-Stil); räumt sich nach der Lebensdauer selbst weg
func _teilchen(p: Vector3, n: int, farbe: Color, gr: float, dauer: float) -> CPUParticles3D:
	var t := CPUParticles3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(gr, gr, gr)
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.albedo_color = farbe
	mat.vertex_color_use_as_albedo = true
	bm.material = mat
	t.mesh = bm
	t.amount = n
	t.lifetime = dauer
	t.one_shot = true
	t.explosiveness = 0.5
	t.scale_amount_curve = _welken()
	t.position = p
	haupt.add_child(t)
	t.emitting = true
	_nachher(dauer + 1.2, func(): if is_instance_valid(t): t.queue_free())
	return t

var _welk_kurve: Curve
func _welken() -> Curve:
	if _welk_kurve == null:
		_welk_kurve = Curve.new()
		_welk_kurve.add_point(Vector2(0, 0.3))
		_welk_kurve.add_point(Vector2(0.2, 1.0))
		_welk_kurve.add_point(Vector2(0.75, 1.0))
		_welk_kurve.add_point(Vector2(1, 0.0))
	return _welk_kurve

## kurzer Lichtring am Boden (wächst und verblasst in 0,6 s)
func _ring(p: Vector3, farbe: Color) -> void:
	var m := MeshInstance3D.new()
	var t := TorusMesh.new()
	t.inner_radius = 0.55
	t.outer_radius = 0.7
	m.mesh = t
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.albedo_color = farbe
	mat.emission_enabled = true
	mat.emission = farbe
	m.material_override = mat
	m.position = p
	haupt.add_child(m)
	var tw := m.create_tween()
	tw.set_parallel(true)
	tw.tween_property(m, "scale", Vector3(2.2, 1.0, 2.2), 0.6)
	tw.tween_property(mat, "albedo_color:a", 0.0, 0.6)
	tw.chain().tween_callback(m.queue_free)

func _ereignis(e: Dictionary) -> void:
	var art := String(e.get("art", ""))
	if art == "spezial":
		_spezial(e)
		return
	if art == "hieb":
		_hieb(e)
		return
	if art == "ansage" or art in bild.boss:
		_boss_effekt(art, e)
		return
	var ziel := int(e.get("ziel_id", -1))   # JSON-Zahlen sind Floats; Dictionary.has(12.0) trifft den Schlüssel 12 nicht
	var pos: Vector2 = e.get("pos", Vector2.ZERO)
	var gegner_ziel := Spielzustand.gegner.has(ziel)
	if art == "schaden" or art == "kritisch" or art == "verfehlt":
		if gegner_ziel:
			# Treffer am Gegner: nur die Trefferbewegung. Die Angriffsbewegung kommt vom Ereignis „hieb“ des Angreifers (_hieb) – bisher spielte
			# JEDER Schaden am Gegner (auch von Mitspielern) und jeder „hieb“ eines Gegners den Angriff des eigenen Helden (Build 118: Wüstenwind „zu schnell“)
			if art != "verfehlt":
				var tfg := _gegner_fg(ziel)
				var tf: Dictionary = haupt.FIG.get(String(Spielzustand.gegner[ziel].get("art", "")), {})
				var tl := _clip_s(tfg, _clip_name(tfg, "gegner", "treffer"))
				_bewegung(tfg, "treffer", tl if tl > 0.0 else Werte.zahl("kampf.treffer_dauer", 0.45), gegner_tempo(tf, String(Spielzustand.gegner[ziel].get("art", "")), "treffer", tl), "gegner")

## Angriffsbewegung (sim.ts: {a:"hieb", id: ANGREIFER} bei jedem Angriff, wie im Web kampf.ts hieb(id)). Eigener Held: Bewegung nach Waffe,
## Blick zum eigenen Ziel; Gegner: seine Angriffsbewegung, Blick zum Helden, wenn der in Reichweite steht.
## Doppelstart-Sperre (Leitstelle 17.12.): kommen nach einem Netzruckler zwei „hieb“ derselben Figur dicht hintereinander, läuft die Bewegung
## einmal durch statt neu zu starten (kampf.angriff_sperre s, nachladbar)
func _hat_clip(fg: Dictionary, name: String) -> bool:
	var ap = fg.get("ap")
	return name != "" and ap is AnimationPlayer and (ap as AnimationPlayer).has_animation(name)

func _gesperrt(fg: Dictionary) -> bool:
	if fg.is_empty():
		return false
	var jetzt := Time.get_ticks_msec()
	if jetzt < int(fg.get("hieb_sperre_bis", 0)):
		return true
	fg["hieb_sperre_bis"] = jetzt + int(Werte.zahl("kampf.angriff_sperre", 0.35) * 1000.0)
	return false

func _hieb(e: Dictionary) -> void:
	var wer := int(e.get("ziel_id", -1))   # bei „hieb“ ist id der Angreifer
	if bool(e.get("ich", false)):
		if haupt.held.is_empty():
			return
		var waffe := String(Spielzustand.held.get("waffe", "schwert"))
		var eigen := String(haupt.FIG.get(String(haupt.held.get("art", "")), {}).get("angriff", ""))   # Nischenwaffe: eigener Angriff (aussehen.gd HALTUNG)
		if not _gesperrt(haupt.held):
			# Server sagt die Bewegung (#673 „hieb_b“: b nach Waffenart); eigene Zuordnung nur als Rückfall
			var clip := String(e.get("b", ""))
			if _clip_name(haupt.held, "held", clip) == "":
				clip = eigen if eigen != "" else bild.waffen.get(waffe, "stich")
			_bewegung(haupt.held, clip, Werte.zahl("kampf.angriff_dauer", 0.6), 1.0, "held")
		var zid := int(Spielzustand.kampf.get("ziel_id", 0))
		if Spielzustand.gegner.has(zid) and Spielzustand.gegner[zid].has("pos"):
			var gp: Vector2 = Spielzustand.gegner[zid]["pos"]
			var hp: Vector2 = Spielzustand.held.get("pos", gp)
			_zuwenden(haupt.held, hp, gp)
			_zuwenden(_gegner_fg(zid), gp, hp)
		return
	# Mitspieler greift an (Kampfprüfung 17.12.: bewegte sich bisher nicht): Bewegung nach seiner Waffe, Blick zum nächsten Gegner
	if Spielzustand.spieler.has(wer):
		var sfg: Dictionary = fig.knoten.get("Spieler_%s" % str(wer), {}).get("fg", {})
		if not sfg.is_empty() and not _gesperrt(sfg):
			var sw := String(Spielzustand.spieler[wer].get("waffe", "schwert"))
			var clip := String(e.get("b", "")) if _clip_name(sfg, "spieler", String(e.get("b", ""))) != "" else String(bild.waffen.get(sw, "stich"))
			if _clip_name(sfg, "spieler", clip) == "":
				clip = "stich"
			_bewegung(sfg, clip, Werte.zahl("kampf.angriff_dauer", 0.6), 1.0, "spieler")
		return
	if Spielzustand.gegner.has(wer):
		var g: Dictionary = Spielzustand.gegner[wer]
		var gfg := _gegner_fg(wer)
		if not _gesperrt(gfg):
			var gf: Dictionary = haupt.FIG.get(String(g.get("art", "")), {})
			var gclip := String(e.get("b", ""))
			if _clip_name(gfg, "gegner", gclip) == "":
				if gfg.has("form_angriff"):
					gf = gf.merged(gfg.form_angriff, true)
				gclip = String(gf.get("angriff", "angriff"))
			# Länge je Art aus den Gegnerdaten (typen[t].angriff_dauer, z. B. Knüppel/Bogen 1,5 s), sonst der allgemeine Wert; Tempo nach gegner_tempo
			var gd := float(gf.get("angriff_dauer", Werte.zahl("kampf.gegner_angriff_dauer", 0.7)))
			_bewegung(gfg, gclip, gd, gegner_tempo(gf, String(g.get("art", "")), "angriff", gd), "gegner")
		if g.has("pos") and Spielzustand.held.has("pos") and (g["pos"] as Vector2).distance_to(Spielzustand.held["pos"]) < float(bild.get("blick_reichweite", 4.5)):
			_zuwenden(_gegner_fg(wer), g["pos"], Spielzustand.held["pos"])
			if not haupt.held.is_empty():
				_zuwenden(haupt.held, Spielzustand.held["pos"], g["pos"])
