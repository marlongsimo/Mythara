extends Node
## Riftmere Werkstatt – Hauptszene. Lädt die Spielwelt (main.tscn, ohne Server) als Hintergrund, blendet Held, Gegner und Spiel-Oberfläche aus
## und legt darüber die bearbeitbaren Objekte der gewählten Region (realtime/welt/regionen/<r>/objekte.json).
## Die Spiel-App bleibt unberührt: diese Szene startet nur über das Feature „werkstatt“ (Export-Preset „Werkstatt macOS“) oder per --werkstatt-Szene.

const Quelle := preload("res://werkstatt/quelle.gd")
const Modelle := preload("res://werkstatt/modelle.gd")
const Kamera := preload("res://werkstatt/kamera.gd")
const Oberflaeche := preload("res://werkstatt/oberflaeche.gd")
const Wege := preload("res://werkstatt/wege.gd")
const Boden := preload("res://werkstatt/boden.gd")
const Lager := preload("res://werkstatt/lager.gd")
const Haus := preload("res://werkstatt/haus.gd")
const Npcs := preload("res://werkstatt/npcs.gd")
const Hoehe := preload("res://werkstatt/hoehe.gd")
const Skilling := preload("res://werkstatt/skilling.gd")
const Pruefungen := preload("res://werkstatt/pruefungen.gd")
const GitHub := preload("res://werkstatt/github.gd")
const Boden3D := preload("res://werkstatt/boden3d.gd")
const Mauern := preload("res://werkstatt/mauern.gd")
const EinstellungenSeite := preload("res://werkstatt/einstellungen.gd")
const NeuigkeitenSeite := preload("res://werkstatt/neuigkeiten.gd")
const GegnerSeite := preload("res://werkstatt/gegner.gd")
const SpawnSeite := preload("res://werkstatt/spawn.gd")
const BeuteSeite := preload("res://werkstatt/beute.gd")
const ServerZugang := preload("res://werkstatt/server.gd")

var quelle: Quelle
var modelle: Modelle
var kamera: Kamera
var ui: Oberflaeche
var wege: Wege
var boden: Boden
var lager: Lager
var hausgen   ## Reiter „Haus bauen“ (haus.gd)
var npcs: Npcs
var hoehe: Hoehe
var skilling: Skilling
var stationen: Skilling
var pruefungen: Pruefungen
var github: GitHub
var einstellungen: EinstellungenSeite   ## Reiter „Einstellungen“ (einstellungen.gd)
var neuigkeiten: NeuigkeitenSeite       ## Reiter „Neuigkeiten“ (neuigkeiten.gd)
var gegner: GegnerSeite                 ## Reiter „Gegner“ (gegner.gd)
var spawn: SpawnSeite                   ## Reiter „Spawn-Gebiete“ (spawn.gd)
var beute: BeuteSeite                   ## Reiter „Beute und Läden“ (beute.gd)
var server: ServerZugang                ## Werkstatt-Schnittstelle des Spielservers (server.gd)
var haupt: Node3D        ## main.gd (Spielwelt)
var bib := {}            ## Bibliothek: id -> Eintrag
var bereit := false

# Region
var region: Dictionary = {}
var ox := 0.0            ## Versatz Region -> Godot-Koordinaten (Felder)
var oz := 0.0
var objekte: Array = []  ## Einträge aus objekte.json (werden direkt bearbeitet)
var knoten := {}         ## id -> Node3D
var ebene: Node3D        ## Eltern der bearbeitbaren Objekte
var _entfernt_gebacken: Array = []   ## [Wörterbuch, Schlüssel, Eintrag] – beim Regionswechsel zurücklegen
var ungespeichert := false

# Bearbeiten
var modus := "objekte"   ## objekte | wege | boden
var auswahl: Array = []  ## ids
var undo := UndoRedo.new()
var raster := 2.0        ## 0 = frei
var daecher_an := true
var zwischenablage: Array = []
var _platzieren := ""    ## Objektart, die gerade gesetzt wird ("" = keine)
var _geist: Node3D
var _ziehen := false
var _geist_eintrag := {}   ## zuletzt gezeigte Lage des Geists (beim Einrasten von Mauern weicht sie vom Raster ab)
var mauern
var _ziehen_start := Vector3.ZERO
var _ziehen_vorher: Array = []
var _druck_pos := Vector2.ZERO
var _rahmen := false
var _rahmen_knoten: ReferenceRect
var _auswahl_kasten: Array = []      ## Linien-Knoten um die Auswahl
var _id_zaehler := 0

func _ready() -> void:
	Engine.set_meta("werkstatt", true)
	get_window().title = "Riftmere Werkstatt"
	# Oberfläche in echter Größe (das Spiel skaliert auf 1280 x 720; die Werkstatt braucht Platz für Leisten)
	get_tree().root.content_scale_mode = Window.CONTENT_SCALE_MODE_DISABLED
	get_tree().root.content_scale_factor = maxf(1.0, DisplayServer.screen_get_scale())
	quelle = Quelle.new()
	for e in (quelle.json("realtime/welt/bibliothek/objekte.json") as Dictionary)["objekte"]:
		bib[String(e["id"])] = e
	await _inhalte_laden()
	haupt = load("res://main.tscn").instantiate()
	add_child(haupt)
	while not haupt.bereit:
		await get_tree().process_frame
	_spielwelt_anpassen()
	kamera = Kamera.new()
	kamera.hoehe_bei = Callable(haupt, "_h")
	add_child(kamera)
	ebene = Node3D.new()
	ebene.name = "Werkstatt_Objekte"
	haupt.add_child(ebene)
	modelle = Modelle.new(haupt, haupt.welt_mgr, bib)
	modelle.werk = self
	var bpl = quelle.json("realtime/welt/bibliothek/bauplaene.json")   # Häuser aus dem Haus-Generator: aus den Bauteilen gebaut
	if bpl is Dictionary:
		for pl in bpl["bauplaene"]:
			if String(pl["id"]).begins_with("ws_haus_"):
				modelle.plaene[String(pl["id"])] = pl
	modelle.stile_lesen(quelle.json("img/objekte3d/stil/huellen.json"))
	_boden3d_starten()
	wege = Wege.new(self)
	add_child(wege)
	boden = Boden.new(self)
	add_child(boden)
	lager = Lager.new(self)
	add_child(lager)
	hausgen = Haus.new(self)
	add_child(hausgen)
	mauern = Mauern.new(self)
	add_child(mauern)
	npcs = Npcs.new(self)
	add_child(npcs)
	hoehe = Hoehe.new(self)
	add_child(hoehe)
	skilling = Skilling.new(self)
	add_child(skilling)
	stationen = Skilling.new(self, true)
	add_child(stationen)
	pruefungen = Pruefungen.new(self)
	einstellungen = EinstellungenSeite.new(self)
	add_child(einstellungen)
	neuigkeiten = NeuigkeitenSeite.new(self)
	add_child(neuigkeiten)
	server = ServerZugang.new()
	add_child(server)
	gegner = GegnerSeite.new(self)
	gegner.server = server
	add_child(gegner)
	spawn = SpawnSeite.new(self)
	add_child(spawn)
	beute = BeuteSeite.new(self)
	beute.server = server
	add_child(beute)
	github = GitHub.new()
	add_child(github)
	ui = Oberflaeche.new(self)
	add_child(ui)
	bereit = true
	var start := "waldmark"
	for a in OS.get_cmdline_user_args():
		if a.begins_with("region="):
			start = a.substr(7)
	region_laden(start)
	if "selbsttest" in OS.get_cmdline_user_args():
		_selbsttest()

## Neueste Modelle und Weltdaten wie die Spiel-App (Inhaltspakete aus R2); ohne Netz bleibt der letzte Stand
func _inhalte_laden() -> void:
	if not Inhalte.aktiv():
		return
	var l := Label.new()
	l.set_anchors_preset(Control.PRESET_CENTER)
	l.text = "Neue Inhalte werden geladen …"
	var cl := CanvasLayer.new()
	cl.add_child(l)
	add_child(cl)
	var hoeren := func(_anteil: float, t: String): l.text = t
	Inhalte.fortschritt.connect(hoeren)
	await Inhalte.aktualisieren()
	Inhalte.fortschritt.disconnect(hoeren)
	cl.queue_free()

## Held, Gegner, Spiel-Oberfläche und Nebel aus; Eingaben der Spielwelt aus
func _spielwelt_anpassen() -> void:
	haupt.set_process_unhandled_input(false)
	haupt.held["wurzel"].visible = false
	# Keine Offline-Gegner: die Spielwelt würde sie ohne Server aus dem Godot-Schnappschuss (daten/welt, gegner_plaetze)
	# setzen – die stehen nicht in lager.json, sind im Spiel nicht zu sehen und lassen sich nicht bearbeiten.
	# Gegner bearbeitet man im Reiter Lager (Markierungen aus lager.json).
	haupt.gegner_je_platz = 0
	if haupt.welt_mgr != null:
		haupt.welt_mgr.gegner_neu()
	for c in haupt.get_children():
		if c is CanvasLayer:
			(c as CanvasLayer).visible = false
	if haupt.we != null and haupt.we.environment != null:
		haupt.we.environment.fog_enabled = false
		haupt.we.environment.volumetric_fog_enabled = false
	haupt.welt_mgr.radius_laden = 6
	haupt.welt_mgr.radius_halten = 7
	if haupt.licht != null:
		haupt.licht.directional_shadow_max_distance = 220.0

# ───────────────────────── Bodenbaukasten (nur Werkstatt) ─────────────────────────
var _boden_alt: Material
var _boden_neu: Material
var neuer_boden := false
func _boden3d_starten() -> void:
	var gel = haupt.gelaende_obj
	_boden_alt = gel.mat
	var b := Boden3D.new()
	_boden_neu = b.bauen(gel, quelle)
	if _boden_neu == null:
		print("WERKSTATT ", b.fehler)
		return
	# Nutzer 15.12.: Boden wie bisher; der neue Boden nur über den Schalter „Neuer Boden“
	if ui != null and ui.boden_knopf != null:
		ui.boden_knopf.set_pressed_no_signal(false)

func boden_umschalten(an: bool) -> void:
	if _boden_neu == null:
		return
	neuer_boden = an
	if ui != null and ui.boden_knopf != null:
		ui.boden_knopf.set_pressed_no_signal(an)
	haupt.gelaende_obj.mat = _boden_neu if an else _boden_alt
	haupt.welt_mgr.alles_neu()

func _process(_dt: float) -> void:
	if not bereit:
		return
	# Chunks um den Blickpunkt laden: die Spielwelt lädt um den (unsichtbaren) Helden
	var w: Node3D = haupt.held["wurzel"]
	w.position = Vector3(kamera.mitte.x, w.position.y, kamera.mitte.z)
	_grenze_pruefen()
	for g in haupt.gegner:
		if g.has("wurzel") and is_instance_valid(g["wurzel"]):
			(g["wurzel"] as Node3D).visible = false
	_auswahl_kasten_nachfuehren()

## Durch die Welt fliegen (Nutzer 15.12.): liegt die Kameramitte eine Weile in einer anderen Region, wechselt die Werkstatt dorthin
## (vorher speichern). Zwischenschritt bis zum nahtlosen Bearbeiten mehrerer Regionen.
var _grenz_zeit := 0.0
var _grenz_ziel := ""
var auto_wechsel := true
func _grenze_pruefen() -> void:
	if not auto_wechsel or _platzieren != "" or _ziehen or region.is_empty():
		_grenz_zeit = 0.0
		return
	var r: Dictionary = boden._region_von(int(floor(kamera.mitte.x + 6400.0)), int(floor(kamera.mitte.z + 6400.0)))
	var rid := String(r.get("id", ""))
	if rid == "" or rid == String(region.get("id", "")):
		_grenz_zeit = 0.0
		return
	if rid != _grenz_ziel:
		_grenz_ziel = rid
		_grenz_zeit = 0.0
	_grenz_zeit += get_process_delta_time()
	if _grenz_zeit > 0.6:
		_grenz_zeit = 0.0
		var blick := kamera.mitte
		var abstand := kamera.dist
		if ungespeichert:
			speichern()
		region_laden(rid, false)
		kamera.zu(blick, abstand)
		ui.meldung("Gebiet: %s" % String(region.get("name", rid)))

# ───────────────────────── Region laden und speichern ─────────────────────────
func region_pfad(datei: String) -> String:
	return "realtime/welt/regionen/%s/%s" % [String(region["id"]), datei]

func region_laden(id: String, kamera_setzen := true) -> void:
	if ungespeichert:
		speichern()
	var r = quelle.json("realtime/welt/regionen/%s/region.json" % id)
	if not (r is Dictionary):
		ui.meldung("Region „%s“ nicht gefunden." % id, true)
		return
	_gebacken_zuruecklegen()
	for k in knoten.values():
		(k as Node).queue_free()
	knoten.clear()
	auswahl.clear()
	undo.clear_history()
	region = r
	_id_zaehler = 0
	ox = float(region["ursprung"][0]) * 32.0 - 6400.0
	oz = float(region["ursprung"][1]) * 32.0 - 6400.0
	var o = quelle.json(region_pfad("objekte.json"))
	objekte = o if o is Array else []
	_gebacken_ausblenden()
	for e in objekte:
		_knoten_neu(e)
	var b := float(region["chunks"][0]) * 32.0
	var h := float(region["chunks"][1]) * 32.0
	if kamera_setzen:
		kamera.zu(Vector3(ox + b * 0.5, 0, oz + h * 0.5), clampf(maxf(b, h) * 0.9, 30.0, 400.0))
	wege.region_geladen()
	boden.region_geladen()
	lager.region_geladen()
	npcs.region_geladen()
	hoehe.region_geladen()
	skilling.region_geladen()
	stationen.region_geladen()
	mauern.zeigen()
	ungespeichert = false
	ui.region_geladen()
	ui.meldung("%s geladen: %d Objekte (%s)" % [region.get("name", id), objekte.size(), quelle.herkunft(region_pfad("objekte.json"))])

## Die gebackenen Objekte, die zu dieser Region gehören, aus dem Chunk-Manager nehmen – sie kommen bearbeitbar aus objekte.json
func _gebacken_ausblenden() -> void:
	var wm = haupt.welt_mgr
	for e in objekte:
		var typ := String(e["objekt"])
		var x := ox + float(e["x"])
		var z := oz + float(e["y"])
		var k: Vector2i = wm._chunk_von(x, z)
		var ti: int = wm.obj_typen.find(typ)
		for d in [wm.obj_je_chunk, wm.gebaeude_je_chunk, wm.klein_je_chunk]:
			var liste: Array = d.get(k, [])
			for i in range(liste.size() - 1, -1, -1):
				var p = liste[i]
				var gleich := false
				if p is Array:
					var pt := String(wm.obj_typen[int(p[0])]) if int(p[0]) < wm.obj_typen.size() else ""
					var art_gleich := int(p[0]) == ti or pt == "n:" + typ or pt.begins_with("n:" + typ + "@")   # Deko-Bäume mit neuem Modell (#495)
					gleich = art_gleich and absf(float(p[1]) - x) < 0.6 and absf(float(p[2]) - z) < 0.6
				elif p is Dictionary:
					# Godots Kleinteile (haus/kleinteile.json) führen alle Palisaden als dorf_palisade_01 – sonst bleiben z. B.
					# dorf_palisade_02 gebacken stehen und lassen sich nicht löschen (Befund des Nutzers 15.12.)
					var pid := String(p["id"])
					var art_gleich := pid == typ or pid.begins_with(typ + "__") or (pid.begins_with("dorf_palisade") and typ.begins_with("dorf_palisade"))   # Häuser mit Hülle: „typ__stil“ (#502)
					gleich = art_gleich and absf(float(p["x"]) - x) < 1.6 and absf(float(p["y"]) - z) < 1.6
				if gleich:
					_entfernt_gebacken.append([d, k, p])
					liste.remove_at(i)
					break
	wm.alles_neu()

func _gebacken_zuruecklegen() -> void:
	for t in _entfernt_gebacken:
		var d: Dictionary = t[0]
		if not d.has(t[1]):
			d[t[1]] = []
		d[t[1]].append(t[2])
	_entfernt_gebacken.clear()

func _knoten_neu(e: Dictionary) -> Node3D:
	if not e.has("id"):
		e["id"] = neue_id(String(e["objekt"]))
	modelle.stil_jetzt = modelle.stil_von(ox + float(e.get("x", 0)) + 6400.0, oz + float(e.get("y", 0)) + 6400.0)
	var n := modelle.bauen(String(e["objekt"]))
	ebene.add_child(n)
	modelle.platzieren(n, e, ox, oz)
	n.set_meta("eintrag", e)
	_lauf_zeigen(n, String(e["objekt"]))
	var d := n.get_node_or_null("dach")
	if d != null:
		(d as Node3D).visible = daecher_an
	knoten[String(e["id"])] = n
	return n

## Begehbare Fläche von Brücken, Stegen und Hafenteilen (Bibliotheksfeld lauf [x0, y0, x1, y1, Höhe], Welt 15.12.):
## als grüne Fläche am Modell – dreht und skaliert mit wie im Gehraster (shared/welt/bau.ts, drehe()).
var _lauf_mat: StandardMaterial3D
func _lauf_zeigen(n: Node3D, typ: String) -> void:
	var l = bib.get(typ, {}).get("lauf", null)
	if not (l is Array) or (l as Array).size() < 4:
		return
	if _lauf_mat == null:
		_lauf_mat = StandardMaterial3D.new()
		_lauf_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		_lauf_mat.albedo_color = Color(0.3, 1.0, 0.4, 0.35)
		_lauf_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		_lauf_mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	var pm := PlaneMesh.new()
	pm.size = Vector2(absf(float(l[2]) - float(l[0])), absf(float(l[3]) - float(l[1])))
	var mi := MeshInstance3D.new()
	mi.name = "lauf"
	mi.mesh = pm
	mi.material_override = _lauf_mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.position = Vector3((float(l[0]) + float(l[2])) * 0.5, 0.08, (float(l[1]) + float(l[3])) * 0.5)
	n.add_child(mi)

## Eine Datei, die mehrere Werkzeuge bearbeiten (z. B. kraeuter_standorte.json: Kräuter und Kräuterkessel): ein gemeinsames Wörterbuch
var _geteilt := {}
func datei_geteilt(pfad: String):
	if not _geteilt.has(pfad):
		_geteilt[pfad] = quelle.json(pfad)
	return _geteilt[pfad]

func eintrag(id: String) -> Dictionary:
	var n: Node3D = knoten.get(id)
	return n.get_meta("eintrag") if n != null else {}

## Neue ids: Präfix ws_ (kein Welt-Skript löscht es, Absprache mit Welt 15.12.) + laufende Nummer je Region
func neue_id(_typ: String) -> String:
	if _id_zaehler == 0:
		for e in objekte:
			var id := String(e.get("id", ""))
			if id.begins_with("ws_") and id.substr(3).is_valid_int():
				_id_zaehler = maxi(_id_zaehler, int(id.substr(3)))
	while true:
		_id_zaehler += 1
		var id := "ws_%d" % _id_zaehler
		if not knoten.has(id):
			return id
	return ""

func speichern() -> void:
	if region.is_empty():
		return
	_ueber_grenze_verschieben()
	quelle.json_schreiben(region_pfad("objekte.json"), objekte, "Objekte in %s" % region.get("name", region["id"]))
	wege.speichern()
	boden.speichern()
	lager.speichern()
	npcs.speichern()
	hoehe.speichern()
	skilling.speichern()
	stationen.speichern()
	ungespeichert = false
	ui.region_geladen()
	ui.meldung("Gespeichert (%d Dateien warten auf „Veröffentlichen“)." % quelle.geaendert.size())

## Teile, die über die Grenze der geladenen Region hinaus gesetzt oder geschoben wurden, gehören in die Region, in der sie stehen
## (Fehler #515: Bäume südlich der Waldmark landeten in waldmark/objekte.json, welt-daten lässt nur 4 Felder davor bzw. 8 dahinter zu).
## Beim Speichern: in die objekte.json der Nachbarregion (neue ws_-Kennung, Lage dort umgerechnet), hier entfernen.
func _ueber_grenze_verschieben() -> void:
	var b := float(region["chunks"][0]) * 32.0
	var h := float(region["chunks"][1]) * 32.0
	var x0 := float(region["ursprung"][0]) * 32.0
	var y0 := float(region["ursprung"][1]) * 32.0
	var weg: Array = []
	var ziele := {}   ## Regions-id -> [Region, Liste der Einträge]
	for e in objekte:
		var x := float(e.get("x", 0.0))
		var y := float(e.get("y", 0.0))
		if x >= -4.0 and y >= -4.0 and x <= b + 8.0 and y <= h + 8.0:
			continue
		var r: Dictionary = boden._region_von(int(floor(x0 + x)), int(floor(y0 + y)))
		if r.is_empty() or String(r["id"]) == String(region["id"]):
			continue
		if not ziele.has(r["id"]):
			var d = quelle.json("realtime/welt/regionen/%s/objekte.json" % r["id"])
			if not (d is Array):
				continue
			ziele[r["id"]] = [r, d]
		weg.append(e)
		var liste: Array = ziele[r["id"]][1]
		var n := 0
		for o in liste:
			var id := String(o.get("id", ""))
			if id.begins_with("ws_") and id.trim_prefix("ws_").is_valid_int():
				n = maxi(n, int(id.trim_prefix("ws_")))
		var k: Dictionary = e.duplicate(true)
		k["id"] = "ws_%d" % (n + 1)
		k["x"] = snappedf(x0 + x - float(r["x0"]), 0.01)
		k["y"] = snappedf(y0 + y - float(r["y0"]), 0.01)
		liste.append(k)
	if weg.is_empty():
		return
	for id in ziele:
		quelle.json_schreiben("realtime/welt/regionen/%s/objekte.json" % id, ziele[id][1], "Objekte in %s (über die Grenze gesetzt)" % id)
	for e in weg:
		var n: Node3D = knoten.get(String(e["id"]))
		objekte.erase(e)
		if n != null:
			knoten.erase(String(e["id"]))
			auswahl.erase(String(e["id"]))
			n.queue_free()
	ui.meldung("%d Teil(e) standen außerhalb von %s und gehören jetzt zu %s." % [weg.size(), region.get("name", region["id"]), ", ".join(PackedStringArray(ziele.keys()))])

func geaendert_markieren() -> void:
	ungespeichert = true
	if mauern != null:
		mauern.zeigen()
	ui.titel_aktualisieren()
	ui.eigenschaften_zeigen()

# ───────────────────────── Änderungen mit Rückgängig ─────────────────────────
## Ein Eintrag bekommt neue Werte (Kopie), Knoten wird nachgeführt
func _werte_setzen(id: String, werte: Dictionary) -> void:
	var n: Node3D = knoten.get(id)
	if n == null:
		return
	var e: Dictionary = n.get_meta("eintrag")
	e.clear()
	e.merge(werte.duplicate(true))
	modelle.platzieren(n, e, ox, oz)
	modelle.bruecke_nachfuehren(e, ox, oz)
	geaendert_markieren()

func _hinzufuegen(e: Dictionary) -> void:
	objekte.append(e)
	_knoten_neu(e)
	modelle.bruecke_nachfuehren(e, ox, oz)
	geaendert_markieren()

func _wieder_einsetzen(zurueck: Array) -> void:
	for z in zurueck:
		var e: Dictionary = z[1]
		var i: int = int(z[0])
		if i < 0 or i > objekte.size():
			objekte.append(e)
		else:
			objekte.insert(i, e)
		_knoten_neu(e)
	geaendert_markieren()

func _entfernen(id: String) -> void:
	var n: Node3D = knoten.get(id)
	if n == null:
		return
	objekte.erase(n.get_meta("eintrag"))
	knoten.erase(id)
	auswahl.erase(id)
	n.queue_free()
	geaendert_markieren()

func aendern(ids: Array, neu: Array, name: String) -> void:
	var alt: Array = []
	for id in ids:
		alt.append(eintrag(id).duplicate(true))
	undo.create_action(name)
	for i in ids.size():
		undo.add_do_method(_werte_setzen.bind(ids[i], neu[i]))
		undo.add_undo_method(_werte_setzen.bind(ids[i], alt[i]))
	undo.commit_action()

func hinzufuegen(eintraege: Array, name: String) -> void:
	undo.create_action(name)
	for e in eintraege:
		undo.add_do_method(_hinzufuegen.bind(e))
		undo.add_undo_method(_entfernen.bind(String(e["id"])))
	undo.commit_action()
	auswahl = eintraege.map(func(e): return String(e["id"]))
	ui.eigenschaften_zeigen()

func loeschen(ids: Array) -> void:
	if ids.is_empty():
		return
	undo.create_action("Löschen")
	var zurueck: Array = []   ## [alte Stelle in objekte, Eintrag] – Rückgängig setzt sie genau dorthin (sonst ändert sich die Reihenfolge der Datei)
	for id in ids:
		var e: Dictionary = eintrag(id)
		undo.add_do_method(_entfernen.bind(id))
		zurueck.append([objekte.find(e), e])
	zurueck.sort_custom(func(a, b): return int(a[0]) < int(b[0]))
	undo.add_undo_method(_wieder_einsetzen.bind(zurueck))
	undo.commit_action()
	auswahl.clear()
	ui.eigenschaften_zeigen()

func rueckgaengig() -> void:
	if undo.has_undo():
		ui.meldung("Rückgängig: " + undo.get_current_action_name())
		undo.undo()

func wiederholen() -> void:
	if undo.has_redo():
		undo.redo()
		ui.meldung("Wiederholt: " + undo.get_current_action_name())

func drehen(grad: float) -> void:
	var neu: Array = []
	for id in auswahl:
		var e := eintrag(id).duplicate(true)
		var d := fposmod(float(e.get("dreh", 0)) + grad, 360.0)
		if d == 0.0:
			e.erase("dreh")
		else:
			e["dreh"] = d
		neu.append(e)
	aendern(auswahl.duplicate(), neu, "Drehen")

func kopieren() -> void:
	zwischenablage = auswahl.map(func(id): return eintrag(id).duplicate(true))
	ui.meldung("%d kopiert" % zwischenablage.size())

func einfuegen(versatz := Vector2(2, 2)) -> void:
	if zwischenablage.is_empty():
		return
	var neu: Array = []
	for e in zwischenablage:
		var k: Dictionary = (e as Dictionary).duplicate(true)
		k["id"] = neue_id(String(k["objekt"]))
		k["x"] = float(k["x"]) + versatz.x
		k["y"] = float(k["y"]) + versatz.y
		neu.append(k)
	hinzufuegen(neu, "Einfügen")
	zwischenablage = neu.map(func(e): return (e as Dictionary).duplicate(true))

## Anhängen (Wunsch des Nutzers 15.12., Mauer- und Brückenbaukasten): Kopie des gewählten Teils genau an sein Ende,
## gleiche Richtung, lückenlos. Länge und Achse aus der Bibliothek („anbau“: {laenge, achse}); sonst aus dem Kollisionsrechteck.
## rueckwaerts = an den Anfang statt ans Ende.
func anbau_laenge(objekt: String) -> Array:
	var b: Dictionary = bib.get(objekt, {})
	var ra = b.get("raster", null)   # Baukasten von Welt (#499): raster.laenge in Metern entlang x, Ursprung Mitte
	if ra is Dictionary and float(ra.get("laenge", 0.0)) > 0.0:
		return [float(ra["laenge"]), "x"]
	var an = b.get("anbau", null)
	if an is Dictionary and float(an.get("laenge", 0.0)) > 0.0:
		return [float(an["laenge"]), String(an.get("achse", "x"))]
	var k = b.get("kollision", null)
	if k is Dictionary and String(k.get("art", "")) == "rechteck":
		var bx := float(k.get("b", 0.0))
		var hy := float(k.get("h", 0.0))
		if bx >= hy and bx > 0.0:
			return [bx, "x"]
		if hy > 0.0:
			return [hy, "z"]
	return [2.0, "x"]

func anhaengen(rueckwaerts := false) -> void:
	if auswahl.size() != 1:
		ui.meldung("Zum Anhängen genau ein Teil wählen.", true)
		return
	var id: String = auswahl[0]
	var e: Dictionary = eintrag(id)
	var n: Node3D = knoten.get(id)
	if e.is_empty() or n == null:
		return
	var la := anbau_laenge(String(e["objekt"]))
	var achse: Vector3 = n.global_transform.basis.x if la[1] == "x" else n.global_transform.basis.z
	var richtung := Vector2(achse.x, achse.z).normalized() * float(la[0]) * float(e.get("s", 1.0))
	if rueckwaerts:
		richtung = -richtung
	var k: Dictionary = e.duplicate(true)
	k["id"] = neue_id(String(k["objekt"]))
	k["x"] = snappedf(float(e["x"]) + richtung.x, 0.01)
	k["y"] = snappedf(float(e["y"]) + richtung.y, 0.01)
	hinzufuegen([k], "Anhängen")

func einrasten(v: float) -> float:
	if raster <= 0.0:
		return snappedf(v, 0.05)
	return snappedf(v, raster)

func daecher(an: bool) -> void:
	daecher_an = an
	for n in knoten.values():
		var d := (n as Node3D).get_node_or_null("dach")
		if d != null:
			(d as Node3D).visible = an
	for d in haupt.welt_mgr.alle_daecher:
		if is_instance_valid(d):
			(d as Node3D).visible = an

# ───────────────────────── Platzieren aus der Palette ─────────────────────────
func platzieren_beginnen(typ: String) -> void:
	platzieren_ende()
	_platzieren = typ
	modelle.stil_jetzt = modelle.stil_von(kamera.mitte.x + 6400.0, kamera.mitte.z + 6400.0)
	_geist = modelle.bauen(typ)
	ebene.add_child(_geist)
	_geist_einfaerben(_geist)
	ui.meldung("„%s“ setzen: klicken (Shift = mehrere), R dreht, Esc bricht ab." % String(bib.get(typ, {}).get("name", typ)))

func platzieren_ende() -> void:
	_platzieren = ""
	if _geist != null:
		_geist.queue_free()
		_geist = null

func _geist_einfaerben(n: Node) -> void:
	if n is GeometryInstance3D:
		(n as GeometryInstance3D).transparency = 0.45
	for c in n.get_children():
		_geist_einfaerben(c)

func _geist_bewegen(px: Vector2) -> void:
	var p = boden_treffer(px)
	if p == null:
		return
	var e := {"objekt": _platzieren, "x": einrasten(p.x - ox), "y": einrasten(p.z - oz)}
	var d := float(_geist.get_meta("dreh", 0.0))
	if d != 0.0:
		e["dreh"] = d
	if mauern.ist_reihe(_platzieren):
		# Mauern, Palisaden, Zäune: an freien Enden einrasten (sonst wie bisher im Raster)
		var roh := e.duplicate()
		roh["x"] = snappedf(p.x - ox, 0.01)
		roh["y"] = snappedf(p.z - oz, 0.01)
		var k: Dictionary = mauern.einrasten(roh)
		if k != roh:
			e = k
	_geist_eintrag = e
	modelle.platzieren(_geist, e, ox, oz)

func _geist_absetzen() -> void:
	var e := {"id": neue_id(_platzieren), "objekt": _platzieren, "x": einrasten(_geist.position.x - ox), "y": einrasten(_geist.position.z - oz)}
	var d := float(_geist.get_meta("dreh", 0.0))
	if d != 0.0:
		e["dreh"] = d
	if String(_geist_eintrag.get("objekt", "")) == _platzieren and mauern.ist_reihe(_platzieren):
		e = _geist_eintrag.duplicate()   # eingerastete Lage und Drehung übernehmen
		e["id"] = neue_id(_platzieren)
	hinzufuegen([e], "Setzen")

# ───────────────────────── Strahl, Treffer ─────────────────────────
## Punkt am Boden unter dem Bildpunkt (oder null)
func boden_treffer(px: Vector2):
	var s := kamera.strahl(px)
	var o: Vector3 = s[0]
	var d: Vector3 = s[1]
	var t := 0.0
	var vorher := 0.0
	while t < 2500.0:
		var p := o + d * t
		if p.y <= haupt._h(p.x, p.z):
			var a := vorher
			var b := t
			for i in 12:
				var m := (a + b) * 0.5
				var q := o + d * m
				if q.y <= haupt._h(q.x, q.z):
					b = m
				else:
					a = m
			return o + d * b
		vorher = t
		t += maxf(0.25, t * 0.01)
	if absf(d.y) > 0.001:
		var tb := -o.y / d.y
		if tb > 0.0:
			return o + d * tb
	return null

## Nächstes bearbeitbares Objekt unter dem Bildpunkt (id oder "")
func objekt_treffer(px: Vector2) -> String:
	var s := kamera.strahl(px)
	var o: Vector3 = s[0]
	var d: Vector3 = s[1]
	var bester := ""
	var best_t := INF
	for id in knoten:
		var n: Node3D = knoten[id]
		var inv := n.global_transform.affine_inverse()
		var lo := inv * o
		var ld := (inv.basis * d)
		var bb: AABB = modelle.aabb(n)
		var t = _strahl_aabb(lo, ld, bb.grow(0.15))
		if t != null and float(t) < best_t:
			best_t = float(t)
			bester = id
	return bester

static func _strahl_aabb(o: Vector3, d: Vector3, bb: AABB):
	var tmin := -INF
	var tmax := INF
	for i in 3:
		if absf(d[i]) < 1e-8:
			if o[i] < bb.position[i] or o[i] > bb.end[i]:
				return null
		else:
			var t1 := (bb.position[i] - o[i]) / d[i]
			var t2 := (bb.end[i] - o[i]) / d[i]
			tmin = maxf(tmin, minf(t1, t2))
			tmax = minf(tmax, maxf(t1, t2))
	if tmax < maxf(tmin, 0.0):
		return null
	return maxf(tmin, 0.0)

# ───────────────────────── Eingabe ─────────────────────────
func _unhandled_input(ev: InputEvent) -> void:
	if not bereit:
		return
	if ev is InputEventKey and ev.pressed and not ev.echo:
		if _taste(ev as InputEventKey):
			get_viewport().set_input_as_handled()
			return
	if ev is InputEventKey and (ev as InputEventKey).keycode == KEY_SPACE:
		kamera.leertaste = ev.pressed
	if kamera.eingabe(ev):
		get_viewport().set_input_as_handled()
		return
	if modus == "wege":
		if wege.eingabe(ev):
			get_viewport().set_input_as_handled()
		return
	if modus == "boden":
		if boden.eingabe(ev):
			get_viewport().set_input_as_handled()
		return
	if modus == "lager":
		if lager.eingabe(ev):
			get_viewport().set_input_as_handled()
		return
	if modus == "npcs":
		if npcs.eingabe(ev):
			get_viewport().set_input_as_handled()
		return
	if modus == "gelaende":
		if hoehe.eingabe(ev):
			get_viewport().set_input_as_handled()
		return
	if modus == "skilling":
		if skilling.eingabe(ev):
			get_viewport().set_input_as_handled()
		return
	if modus == "stationen":
		if stationen.eingabe(ev):
			get_viewport().set_input_as_handled()
		return
	_objekte_eingabe(ev)

func _objekte_eingabe(ev: InputEvent) -> void:
	if ev is InputEventMouseMotion:
		var mm := ev as InputEventMouseMotion
		if _platzieren != "":
			_geist_bewegen(mm.position)
			return
		if _ziehen:
			var p = boden_treffer(mm.position)
			if p != null:
				var dx: float = einrasten(p.x - _ziehen_start.x) if raster > 0.0 else p.x - _ziehen_start.x
				var dz: float = einrasten(p.z - _ziehen_start.z) if raster > 0.0 else p.z - _ziehen_start.z
				for i in auswahl.size():
					var n: Node3D = knoten.get(auswahl[i])
					if n == null:
						continue
					var e: Dictionary = n.get_meta("eintrag")
					e["x"] = einrasten(float(_ziehen_vorher[i]["x"]) + dx)
					e["y"] = einrasten(float(_ziehen_vorher[i]["y"]) + dz)
					if auswahl.size() == 1 and mauern.ist_reihe(String(e.get("objekt", ""))):
						var roh: Dictionary = e.duplicate()
						roh["x"] = snappedf(float(_ziehen_vorher[i]["x"]) + p.x - _ziehen_start.x, 0.01)
						roh["y"] = snappedf(float(_ziehen_vorher[i]["y"]) + p.z - _ziehen_start.z, 0.01)
						roh["dreh"] = float(_ziehen_vorher[i].get("dreh", 0.0))
						var k: Dictionary = mauern.einrasten(roh, [e])
						if k != roh:
							e.merge(k, true)
							if not k.has("dreh"):
								e.erase("dreh")
					modelle.platzieren(n, e, ox, oz)
			return
		if _rahmen:
			_rahmen_knoten.position = Vector2(minf(_druck_pos.x, mm.position.x), minf(_druck_pos.y, mm.position.y))
			_rahmen_knoten.size = (mm.position - _druck_pos).abs()
			return
	if ev is InputEventMouseButton and (ev as InputEventMouseButton).button_index == MOUSE_BUTTON_LEFT:
		var mb := ev as InputEventMouseButton
		if mb.pressed:
			_druck_pos = mb.position
			if _platzieren != "":
				_geist_bewegen(mb.position)
				_geist_absetzen()
				if not mb.shift_pressed:
					platzieren_ende()
				return
			var id := objekt_treffer(mb.position)
			if id == "" and not mb.shift_pressed:
				# Klick in ein anderes Gebiet (z. B. die Häuser im Osthof, während die Waldmark geladen ist): dorthin wechseln,
				# damit alle Häuser aller Orte bearbeitbar sind (Befund des Nutzers 15.12.)
				var bp = boden_treffer(mb.position)
				if bp != null:
					var r: Dictionary = boden._region_von(int(floor(bp.x + 6400.0)), int(floor(bp.z + 6400.0)))
					if not r.is_empty() and String(r.get("id", "")) != String(region.get("id", "")):
						if ungespeichert:
							speichern()
						region_laden(String(r["id"]), false)
						ui.meldung("Gebiet gewechselt: %s" % String(region.get("name", r["id"])))
						id = objekt_treffer(mb.position)
						if id != "":
							auswahl = [id]
							ui.eigenschaften_zeigen()
							return
			if id == "":
				if not mb.shift_pressed:
					auswahl.clear()
				_rahmen = true
				_rahmen_knoten = ReferenceRect.new()
				_rahmen_knoten.border_color = Color(1, 0.85, 0.3)
				_rahmen_knoten.editor_only = false
				_rahmen_knoten.position = mb.position
				ui.ebene.add_child(_rahmen_knoten)
			else:
				if mb.shift_pressed or mb.is_command_or_control_pressed():
					if id in auswahl:
						auswahl.erase(id)
					else:
						auswahl.append(id)
				elif not (id in auswahl):
					auswahl = [id]
				if id in auswahl:
					var p = boden_treffer(mb.position)
					if p != null:
						if mb.alt_pressed:
							kopieren()
							einfuegen(Vector2.ZERO)
						_ziehen = true
						_ziehen_start = p
						_ziehen_vorher = auswahl.map(func(i): return eintrag(i).duplicate(true))
			ui.eigenschaften_zeigen()
		else:
			if _ziehen:
				_ziehen = false
				var neu: Array = auswahl.map(func(i): return eintrag(i).duplicate(true))
				var bewegt := false
				for i in neu.size():
					if not is_equal_approx(float(neu[i]["x"]), float(_ziehen_vorher[i]["x"])) or not is_equal_approx(float(neu[i]["y"]), float(_ziehen_vorher[i]["y"])):
						bewegt = true
				if bewegt:
					# zurück auf vorher und als eine Aktion mit Rückgängig ausführen
					for i in auswahl.size():
						_werte_setzen(auswahl[i], _ziehen_vorher[i])
					aendern(auswahl.duplicate(), neu, "Verschieben")
			if _rahmen:
				_rahmen = false
				var r := Rect2(_rahmen_knoten.position, _rahmen_knoten.size)
				_rahmen_knoten.queue_free()
				if r.size.length() > 6.0:
					for id in knoten:
						var n: Node3D = knoten[id]
						if kamera.cam.is_position_behind(n.global_position):
							continue
						if r.has_point(kamera.cam.unproject_position(n.global_position)) and not (id in auswahl):
							auswahl.append(id)
				ui.eigenschaften_zeigen()

func _taste(k: InputEventKey) -> bool:
	if get_viewport().gui_get_focus_owner() is LineEdit or get_viewport().gui_get_focus_owner() is SpinBox:
		return false
	var cmd := k.is_command_or_control_pressed()
	match k.keycode:
		KEY_ESCAPE:
			platzieren_ende()
			auswahl.clear()
			wege.abbrechen()
			lager.abbrechen()
			npcs.abbrechen()
			skilling.abbrechen()
			stationen.abbrechen()
			ui.eigenschaften_zeigen()
			return true
		KEY_Z:
			if cmd:
				if k.shift_pressed: wiederholen()
				else: rueckgaengig()
				return true
		KEY_Y:
			if cmd:
				wiederholen()
				return true
		KEY_S:
			if cmd:
				speichern()
				return true
		KEY_C:
			if cmd:
				kopieren()
				return true
		KEY_V:
			if cmd:
				einfuegen()
				return true
		KEY_D:
			if cmd:
				kopieren()
				einfuegen()
				return true
		KEY_T:
			if modus == "objekte" and not auswahl.is_empty():
				anhaengen(k.shift_pressed)
				return true
		KEY_R:
			var grad := 15.0 if k.shift_pressed else 90.0
			if _geist != null:
				_geist.set_meta("dreh", fposmod(float(_geist.get_meta("dreh", 0.0)) + grad, 360.0))
				_geist_bewegen(get_viewport().get_mouse_position())
			elif modus == "objekte" and not auswahl.is_empty():
				drehen(grad)
			return true
		KEY_DELETE, KEY_BACKSPACE:
			if modus == "objekte":
				loeschen(auswahl.duplicate())
			elif modus == "wege":
				wege.punkt_loeschen()
			elif modus == "lager":
				lager.loeschen()
			elif modus == "npcs":
				npcs.loeschen()
			elif modus == "skilling":
				skilling.loeschen()
			elif modus == "stationen":
				stationen.loeschen()
			return true
		KEY_G:
			ui.raster_umschalten()
			return true
		KEY_H:
			daecher(not daecher_an)
			ui.daecher_knopf_setzen()
			return true
		KEY_F:
			if not auswahl.is_empty():
				var n: Node3D = knoten.get(auswahl[0])
				if n != null:
					kamera.zu(n.global_position, 30.0)
			return true
		KEY_1:
			ui.modus_setzen("objekte"); return true
		KEY_2:
			ui.modus_setzen("wege"); return true
		KEY_3:
			ui.modus_setzen("boden"); return true
		KEY_4:
			ui.modus_setzen("lager"); return true
		KEY_5:
			ui.modus_setzen("npcs"); return true
		KEY_6:
			ui.modus_setzen("gelaende"); return true
		KEY_7:
			ui.modus_setzen("skilling"); return true
		KEY_8:
			ui.modus_setzen("stationen"); return true
		KEY_0:
			ui.modus_setzen("einstellungen"); return true
		KEY_MINUS:
			ui.modus_setzen("neuigkeiten"); return true
		KEY_EQUAL:
			ui.modus_setzen("gegner"); return true
		KEY_BRACKETLEFT:
			ui.modus_setzen("spawn"); return true
		KEY_BRACKETRIGHT:
			ui.modus_setzen("beute"); return true
	return false

# ───────────────────────── Auswahl-Rahmen in 3D ─────────────────────────
var _kasten_mat: StandardMaterial3D
func _auswahl_kasten_nachfuehren() -> void:
	if _kasten_mat == null:
		_kasten_mat = StandardMaterial3D.new()
		_kasten_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		_kasten_mat.albedo_color = Color(1.0, 0.82, 0.25)
		_kasten_mat.no_depth_test = true
	while _auswahl_kasten.size() > auswahl.size():
		(_auswahl_kasten.pop_back() as Node).queue_free()
	while _auswahl_kasten.size() < auswahl.size():
		var mi := MeshInstance3D.new()
		mi.material_override = _kasten_mat
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		ebene.add_child(mi)
		_auswahl_kasten.append(mi)
	for i in auswahl.size():
		var n: Node3D = knoten.get(auswahl[i])
		var mi: MeshInstance3D = _auswahl_kasten[i]
		if n == null:
			mi.visible = false
			continue
		mi.visible = true
		var bb: AABB = modelle.aabb(n)
		if mi.get_meta("bb", AABB()) != bb:
			mi.mesh = _kasten_mesh(bb)
			mi.set_meta("bb", bb)
		mi.global_transform = n.global_transform

static func _kasten_mesh(bb: AABB) -> ImmediateMesh:
	var m := ImmediateMesh.new()
	m.surface_begin(Mesh.PRIMITIVE_LINES)
	var p := bb.position
	var e := bb.end
	var ecken := [Vector3(p.x, p.y, p.z), Vector3(e.x, p.y, p.z), Vector3(e.x, p.y, e.z), Vector3(p.x, p.y, e.z),
		Vector3(p.x, e.y, p.z), Vector3(e.x, e.y, p.z), Vector3(e.x, e.y, e.z), Vector3(p.x, e.y, e.z)]
	for kante in [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]:
		m.surface_add_vertex(ecken[kante[0]])
		m.surface_add_vertex(ecken[kante[1]])
	m.surface_end()
	return m

# ───────────────────────── Selbsttest (Linux, ohne Fenster: Bilder für den Nutzer) ─────────────────────────
func _selbsttest() -> void:
	auto_wechsel = false   # die Schritte springen mit der Kamera; der Gebietswechsel wird unten eigens geprüft
	var ordner := ""
	for a in OS.get_cmdline_user_args():
		if a.begins_with("bilder="):
			ordner = a.substr(7)
	await _warten(40)
	# Ansicht für Vorschaubilder: ansicht=<Weltfeld x>,<Weltfeld y>,<Abstand>[,<Name>] (Gebiet mit region=<id>)
	for a in OS.get_cmdline_user_args():
		if String(a).begins_with("ansicht=") and ordner != "":
			var t := String(a).trim_prefix("ansicht=").split(",")
			kamera.zu(Vector3(float(t[0]) - 6400.0, 0, float(t[1]) - 6400.0), float(t[2]))
			await _warten(60)
			await _bild(ordner, t[3] if t.size() > 3 else "ansicht")
			get_tree().quit()
			return
	# Palette „Natur“ bei „Alte Teile zeigen“ = aus: nur neue Modelle, keine doppelten Namen
	var natur := ui.find_child("Natur", true, false)
	if natur != null:
		var il: ItemList = natur.find_children("*", "ItemList", true, false)[0]
		var namen: PackedStringArray = []
		for i in il.item_count:
			namen.append(il.get_item_text(i))
		print("SELBSTTEST Palette Natur (%d): %s" % [namen.size(), ", ".join(namen)])
	var vorher_r := String(region.get("id", ""))
	var ziel_feld := Vector2(6544.0, 6432.0) if vorher_r != "osthof" else Vector2(6460.0, 6430.0)   # Osthof bzw. Waldmark
	var bild_pos: Vector2 = kamera.cam.unproject_position(Vector3(ziel_feld.x - 6400.0, 0.0, ziel_feld.y - 6400.0))
	kamera.zu(Vector3(ziel_feld.x - 6400.0, 0, ziel_feld.y - 6400.0), 40.0)
	await _warten(5)
	bild_pos = kamera.cam.unproject_position(Vector3(ziel_feld.x - 6400.0, haupt._h(ziel_feld.x - 6400.0, ziel_feld.y - 6400.0), ziel_feld.y - 6400.0))
	_maus_klick(bild_pos)
	await _warten(20)
	print("SELBSTTEST Gebietswechsel per Klick: ", vorher_r, " -> ", region.get("id", ""))
	region_laden(vorher_r)
	await _warten(10)
	auto_wechsel = true
	kamera.zu(Vector3(6544.0 - 6400.0, 0, 6432.0 - 6400.0), 60.0)
	await _warten(60)
	print("SELBSTTEST Gebietswechsel beim Fliegen: ", vorher_r, " -> ", region.get("id", ""))
	auto_wechsel = false
	region_laden(vorher_r)
	await _warten(20)
	var rest_klein := 0
	for kk in haupt.welt_mgr.klein_je_chunk:
		for q in haupt.welt_mgr.klein_je_chunk[kk]:
			var qx := float(q["x"]) - ox
			var qz := float(q["y"]) - oz
			if qx >= 0 and qz >= 0 and qx < float(region["chunks"][0]) * 32.0 and qz < float(region["chunks"][1]) * 32.0:
				rest_klein += 1
	print("SELBSTTEST gebackene Kleinteile im Gebiet (nicht bearbeitbar): ", rest_klein)
	var platz := 0
	var haeuser := 0
	for kid in knoten:
		var am := String((knoten[kid] as Node3D).get_meta("art", ""))
		if am == "platzhalter":
			platz += 1
		elif am == "gebaeude":
			haeuser += 1
	print("SELBSTTEST Häuser mit Modell: ", haeuser, ", Platzhalter: ", platz)
	var stilbaeume := 0
	for kid in knoten:
		if modelle.stil_typ(String(eintrag(kid).get("objekt", ""))) != "":
			stilbaeume += 1
	var n_rest := 0
	for kk in haupt.welt_mgr.obj_je_chunk:
		for p in haupt.welt_mgr.obj_je_chunk[kk]:
			if String(haupt.welt_mgr.obj_typen[int(p[0])]).begins_with("n:"):
				var px := float(p[1]) - ox
				var pz := float(p[2]) - oz
				if px >= 0 and pz >= 0 and px < float(region["chunks"][0]) * 32.0 and pz < float(region["chunks"][1]) * 32.0:
					n_rest += 1
	print("SELBSTTEST neue Baummodelle in der Werkstatt: ", stilbaeume, ", gebackene neue Bäume ohne Gegenstück: ", n_rest)
	print("SELBSTTEST offen beim Start: ", quelle.geaendert.size(), ", Gegner in der Welt: ", haupt.gegner.size())
	if "bodenvergleich" in OS.get_cmdline_user_args():
		# Vorher/Nachher für den Nutzer: gleiche Ansichten mit altem und neuem Boden
		var ansichten := [[Vector3(ox + 48.0, 0, oz + 34.0), 34.0, 55.0, 0.6], [Vector3(ox + 64.0, 0, oz + 50.0), 14.0, 50.0, 0.9], [Vector3(ox + 30.0, 0, oz + 30.0), 70.0, 60.0, 0.3]]
		for i in ansichten.size():
			var a: Array = ansichten[i]
			kamera.yaw = a[3]
			kamera.pitch = a[2]
			kamera.zu(a[0], a[1])
			for an in [false, true]:
				boden_umschalten(an)
				await _warten(25)
				await _bild(ordner, "boden_%d_%s" % [i + 1, "nachher" if an else "vorher"])
		get_tree().quit()
		return
	if "mauern" in OS.get_cmdline_user_args():
		# Einrasten: Palisade 2 m liegt; ein Tor wird schief und versetzt an ihr rechtes Ende gehalten, eine Ecke an ihr linkes,
		# dann eine Palisade quer an die Ecke – alle rasten lückenlos ein, offene Enden werden gezählt
		var bx := 30.0
		var by := 20.0
		hinzufuegen([{"id": neue_id("p"), "objekt": "palisade_2m", "x": bx, "y": by}], "Mauer")
		var ergebnis := []
		var roh := [{"objekt": "palisade_tor_4m", "x": bx + 3.4, "y": by + 0.5, "dreh": 10.0},
			{"objekt": "palisade_ecke", "x": bx - 1.6, "y": by - 0.3},
			{"objekt": "palisade_2m", "x": bx - 1.2, "y": by - 1.8, "dreh": 90.0}]
		for r in roh:
			var k: Dictionary = mauern.einrasten(r)
			k["id"] = neue_id("p")
			hinzufuegen([k], "Mauer")
			ergebnis.append("%s (%.2f|%.2f, %s°)" % [k["objekt"], float(k["x"]), float(k["y"]), str(k.get("dreh", 0))])
		print("SELBSTTEST Mauern eingerastet: ", ", ".join(PackedStringArray(ergebnis)))
		print("SELBSTTEST Mauern offene Enden: ", mauern.offene_enden().filter(func(e): return (e[0] as Vector2).distance_to(Vector2(bx, by)) < 10.0).size(), " (erwartet 2: Torende rechts, Palisadenende oben)")
		kamera.zu(Vector3(ox + bx, 0, oz + by), 12.0)
		await _warten(30)
		for a in OS.get_cmdline_user_args():
			if String(a).begins_with("bilder="):
				await _bild(String(a).trim_prefix("bilder="), "mauern")
		get_tree().quit()
		return
	if "bruecke" in OS.get_cmdline_user_args():
		# Brücke übers Wasser: erste Wasserstrecke (4–12 Felder, beidseits Ufer) im Gebiet suchen, Teile darüberlegen, Höhen prüfen
		var gel = haupt.gelaende_obj
		var gefunden := []
		for lz in range(4, int(region["chunks"][1]) * 32 - 4):
			var lauf := 0
			for lx in range(2, int(region["chunks"][0]) * 32 - 2):
				var fx := int(ox + lx - gel.x0)
				var fz := int(oz + lz - gel.z0)
				if gel.nass(fx, fz):
					lauf += 1
				else:
					if lauf >= 4 and lauf <= 12:
						gefunden = [lx - lauf, lx - 1, lz]
						break
					lauf = 0
			if not gefunden.is_empty():
				break
		if gefunden.is_empty():
			print("SELBSTTEST Brücke: kein Wasser im Gebiet")
		else:
			var x0: float = gefunden[0] - 1.0
			var x1: float = gefunden[1] + 2.0
			var neu: Array = [{"id": neue_id("b"), "objekt": "bruecke_holz_b3_kopf", "x": x0, "y": gefunden[2] + 0.5}]
			var x := x0 + 1.5
			while x < x1:
				neu.append({"id": neue_id("b"), "objekt": "bruecke_holz_b3_mitte_2m", "x": x, "y": gefunden[2] + 0.5})
				x += 2.0
			neu.append({"id": neue_id("b"), "objekt": "bruecke_holz_b3_kopf", "x": x - 0.5, "y": gefunden[2] + 0.5, "dreh": 180})
			hinzufuegen(neu, "Brücke")
			var mitte: Dictionary = neu[neu.size() / 2]
			var n: Node3D = knoten[mitte["id"]]
			var fxm := int(ox + float(mitte["x"]) - gel.x0)
			var fzm := int(oz + float(mitte["y"]) - gel.z0)
			print("SELBSTTEST Brücke: Wasser x %d–%d, Deck %.2f, Grund %.2f, Wasserspiegel %.2f, Teile auf gleicher Höhe: %s" % [gefunden[0], gefunden[1], n.position.y,
				haupt._h(n.position.x, n.position.z), gel.wasser_punkt(fxm, fzm), str(neu.all(func(e): return absf((knoten[e["id"]] as Node3D).position.y - n.position.y) < 0.01))])
			kamera.zu(Vector3(n.position.x, 0, n.position.z), 14.0)
			await _warten(30)
			var ordner_b := ""
			for a in OS.get_cmdline_user_args():
				if String(a).begins_with("bilder="):
					ordner_b = String(a).trim_prefix("bilder=")
			if ordner_b != "":
				await _bild(ordner_b, "bruecke")
		get_tree().quit()
		return
	if "grenze" in OS.get_cmdline_user_args():
		# Ein Baum 20 Felder südlich der Gebietsgrenze: beim Speichern gehört er zur Nachbarregion
		var hh := float(region["chunks"][1]) * 32.0
		hinzufuegen([{"id": neue_id("wald_baum2"), "objekt": "wald_baum2", "x": 40.0, "y": hh + 20.0}], "Grenze")
		var vorher := objekte.size()
		speichern()
		var r: Dictionary = boden._region_von(int(region["ursprung"][0]) * 32 + 40, int(region["ursprung"][1]) * 32 + int(hh) + 20)
		var d = quelle.json("realtime/welt/regionen/%s/objekte.json" % r.get("id", "?"))
		var da := false
		if d is Array:
			for o in d:
				if String(o.get("objekt", "")) == "wald_baum2" and is_equal_approx(float(o["x"]), float(region["ursprung"][0]) * 32.0 + 40.0 - float(r["x0"])):
					da = true
		print("SELBSTTEST Grenze: hier %d -> %d Objekte, in %s angekommen: %s" % [vorher, objekte.size(), r.get("id", "?"), str(da)])
		get_tree().quit()
		return
	if "haus" in OS.get_cmdline_user_args():
		# Haus-Generator: Reiter öffnen, Haus einstellen (8 × 5, 2 Geschosse, Walmdach, Anbau rechts), speichern, setzen, Bild
		kamera.zu(Vector3(ox + 30.0, 0, oz + 44.0), 26.0)
		await _warten(20)
		ui.modus_setzen("haus")
		hausgen.p.merge({"breite": 8, "tiefe": 5, "geschosse": 2, "dach": "walm", "anbau": "rechts", "anbau_b": 3, "anbau_t": 3, "name": "Probehaus"}, true)
		if "kontor" in OS.get_cmdline_user_args():   # Kuppel, Vorhalle mit Bögen, Anbauten links und rechts (Sandwaage, 16.12.)
			kamera.zu(Vector3(ox + 30.0, 0, oz + 44.0), 40.0)
			hausgen.p.merge({"breite": 14, "tiefe": 14, "geschosse": 2, "dach": "kuppel", "anbau": "beide", "anbau_b": 6, "anbau_t": 8, "vorhalle": "4", "name": "Probekontor"}, true)
		hausgen._regler_setzen()
		hausgen._neu_bauen = true
		await _warten(20)
		print("SELBSTTEST Haus Vorschau: fehlende Bauteile ", hausgen.hb.fehlend, ", Teile ", hausgen._vorschau.get_child_count() if hausgen._vorschau else -1)
		var ordner_h := ""
		for a in OS.get_cmdline_user_args():
			if String(a).begins_with("bilder="):
				ordner_h = String(a).trim_prefix("bilder=")
		if ordner_h != "":
			await _bild(ordner_h, "haus_vorschau")
		hausgen.speichern_und_setzen()
		var neu_id := _platzieren
		_geist_bewegen(get_viewport().get_visible_rect().size / 2)
		_geist_absetzen()
		platzieren_ende()
		speichern()
		var bp = quelle.json("realtime/welt/bibliothek/bauplaene.json")
		var in_bp: bool = bp is Dictionary and (bp["bauplaene"] as Array).any(func(x): return String(x["id"]) == neu_id)
		print("SELBSTTEST Haus gespeichert: ", neu_id, " Bauplan ", in_bp, ", Bibliothek ", bib.has(neu_id), ", gesetzt ", objekte.any(func(e): return String(e["objekt"]) == neu_id), ", Art ", modelle.art(neu_id))
		await _warten(20)
		if ordner_h != "":
			await _bild(ordner_h, "haus_gesetzt")
		get_tree().quit()
		return
	if "hafen" in OS.get_cmdline_user_args():
		# Hafenbaukasten am Teich der Waldmark: Plattform, Steg mit Kopf, Mitte, Joch, Ende, Poller, Kran
		var teile := [["dorf_bruecke_01", 40.0, 40.0], ["hafen_platte_4x4", 34.0, 46.0], ["hafen_steg_b4_kopf", 24.5, 46.0], ["hafen_steg_b4_mitte_2m", 26.0, 46.0], ["hafen_steg_b4_mitte_2m", 28.0, 46.0],
			["hafen_steg_b4_joch", 29.0, 46.0], ["hafen_steg_b4_mitte_2m", 30.0, 46.0], ["hafen_steg_b4_poller", 27.0, 47.6], ["hafen_ladekran", 35.0, 45.0]]
		var neu: Array = []
		for t in teile:
			neu.append({"id": neue_id(t[0]), "objekt": t[0], "x": t[1], "y": t[2]})
		hinzufuegen(neu, "Hafen")
		print("SELBSTTEST Hafen-Arten: ", neu.map(func(e): return modelle.art(e["objekt"])))
		kamera.zu(Vector3(ox + 30.0, 0, oz + 46.0), 22.0)
		for id in auswahl:
			var kn: Node3D = knoten[id]
			print("SELBSTTEST ", id, " Teile ", kn.get_child_count(), " Umriss ", modelle.aabb(kn))
		auswahl.clear()
		ui.eigenschaften_zeigen()
		await _warten(20)
		await _bild(ordner, "9_hafen")
		get_tree().quit()
		return
	await _bild(ordner, "1_region")
	var n0 := objekte.size()
	var mitte := Vector2(float(region["chunks"][0]) * 16.0, float(region["chunks"][1]) * 16.0)
	kamera.zu(Vector3(ox + mitte.x + 12.0, 0, oz + mitte.y + 6.0), 34.0)
	await _warten(5)
	var vp := get_viewport().get_visible_rect().size
	# 1. aus der Palette ziehen und absetzen (wie Drag and Drop): Haus wählen, Maus bewegen, klicken
	platzieren_beginnen("dorf_haus_holz_02")
	_maus_bewegen(vp * Vector2(0.55, 0.5))
	_taste_druecken(KEY_R)
	_maus_klick(vp * Vector2(0.55, 0.5))
	await _warten(3)
	var haus: String = auswahl[0] if not auswahl.is_empty() else ""
	print("SELBSTTEST Palette→Welt: ", objekte.size() - n0, " neu, Drehung ", eintrag(haus).get("dreh", 0))
	# Anhängen: Kopie ans Ende, zweimal, dann gedreht noch einmal
	auswahl = [haus]
	var ea: Dictionary = eintrag(haus).duplicate()
	anhaengen()
	var an1: Dictionary = eintrag(auswahl[0]).duplicate()
	anhaengen()
	var an2: Dictionary = eintrag(auswahl[0]).duplicate()
	print("SELBSTTEST Anhängen: Länge ", anbau_laenge(String(ea["objekt"])), " Lagen ", Vector2(ea["x"], ea["y"]), " -> ", Vector2(an1["x"], an1["y"]), " -> ", Vector2(an2["x"], an2["y"]), " Abstand gleich: ", is_equal_approx(Vector2(ea["x"], ea["y"]).distance_to(Vector2(an1["x"], an1["y"])), Vector2(an1["x"], an1["y"]).distance_to(Vector2(an2["x"], an2["y"]))))
	rueckgaengig()
	rueckgaengig()
	auswahl = [haus]
	# Baukasten (#499): Mauerteil setzen und zweimal anhängen
	var mauer := ""
	for bid in bib:
		if String(bib[bid].get("gruppe", "")) == "Mauern & Zäune" and float((bib[bid].get("raster", {}) as Dictionary).get("laenge", 0.0)) >= 2.0:
			mauer = bid
			break
	if mauer != "":
		var me: Dictionary = {"id": neue_id(mauer), "objekt": mauer, "x": 40.0, "y": 50.0}
		hinzufuegen([me], "Mauer")
		anhaengen()
		anhaengen()
		drehen(90.0)
		anhaengen()
		print("SELBSTTEST Baukasten: ", mauer, " Länge ", anbau_laenge(mauer), " Teile ", objekte.filter(func(o): return o["objekt"] == mauer).map(func(o): return Vector2(o["x"], o["y"])))
		kamera.zu(Vector3(ox + 44.0, 0, oz + 50.0), 16.0)
		await _warten(30)
		await _bild(ordner, "2b_mauer")
	# 2. Baum setzen, dann mit der Maus verschieben (Raster 2 m)
	platzieren_beginnen("stil_eiche_01")
	_maus_bewegen(vp * Vector2(0.7, 0.62))
	_maus_klick(vp * Vector2(0.7, 0.62))
	await _warten(3)
	var baum: String = auswahl[0]
	var vorher := eintrag(baum).duplicate()
	var bp := kamera.cam.unproject_position(knoten[baum].global_position + Vector3(0, 1.5, 0))
	_maus_druck(bp, true)
	for i in 10:
		_maus_bewegen(bp + Vector2(i * 9.0, -i * 4.0))
	_maus_druck(bp + Vector2(90, -40), false)
	await _warten(2)
	print("SELBSTTEST Verschieben: ", vorher["x"], ",", vorher["y"], " → ", eintrag(baum)["x"], ",", eintrag(baum)["y"])
	_taste_druecken(KEY_Z, true)
	print("SELBSTTEST Rückgängig: ", eintrag(baum)["x"], ",", eintrag(baum)["y"])
	_taste_druecken(KEY_Z, true, true)
	# 3. Rahmen-Auswahl und kopieren
	_maus_druck(vp * Vector2(0.45, 0.4), true)
	_maus_bewegen(vp * Vector2(0.8, 0.75))
	_maus_druck(vp * Vector2(0.8, 0.75), false)
	print("SELBSTTEST Rahmen: ", auswahl.size(), " gewählt")
	auswahl = [haus]
	ui.eigenschaften_zeigen()
	await _warten(10)
	await _bild(ordner, "2_gesetzt")
	daecher(false)
	await _warten(5)
	await _bild(ordner, "3_ohne_dach")
	daecher(true)
	# 4. Weg anlegen (drei Punkte) – wird in den Boden gemalt
	ui.modus_setzen("wege")
	await _warten(2)
	wege._weg_neu({"name": "Testweg", "breite": 2, "zeichen": "p", "punkte": []})
	wege._neu_modus = true
	for f in [Vector2(0.3, 0.75), Vector2(0.45, 0.6), Vector2(0.62, 0.68)]:
		_maus_klick(vp * f)
	wege.abbrechen()
	await _warten(10)
	await _bild(ordner, "4_weg")
	# 5. Boden malen (Sand)
	ui.modus_setzen("boden")
	boden.art = "s"
	boden.groesse = 2
	_maus_druck(vp * Vector2(0.35, 0.35), true)
	for i in 12:
		_maus_bewegen(vp * Vector2(0.35 + i * 0.01, 0.35))
	_maus_druck(vp * Vector2(0.47, 0.35), false)
	await _warten(10)
	await _bild(ordner, "5_boden")
	# 6. Lager setzen und Art dazu, 7. NPC setzen
	ui.modus_setzen("lager")
	lager._neu = "lager"
	_maus_klick(vp * Vector2(0.62, 0.3))
	print("SELBSTTEST Lager: ", lager.gewaehlt, " ", lager.daten["lager"][-1])
	# Regler: Umherstreifen 8, Größe 3 (Leine bleibt Standard) und Wegwarnung
	var li: int = int(lager.gewaehlt.get("i", -1))
	if li >= 0:
		var ln: Dictionary = lager.daten["lager"][li].duplicate(true)
		ln["wandern"] = 8
		ln["radius"] = 3
		lager._eintrag_setzen("lager", li, ln, "Regler")
		print("SELBSTTEST Lager-Regler: ", lager.daten["lager"][li], " Aufstellung ", lager.aufstellung(lager.daten["lager"][li]), " Warnung: ", lager.weg_warnung(lager.daten["lager"][li]), " Aggro bekannt: ", lager._aggro.size())
		print("SELBSTTEST Lager-Wegwarnung (Bandit, wandern 10): ", lager.weg_warnung({"x": 6461, "y": 6427, "g": {"bandit_schlaeger": 7}, "wandern": 10}))
	await _warten(10)
	await _bild(ordner, "7_lager")
	ui.modus_setzen("npcs")
	npcs._neu = "junge"
	_maus_klick(vp * Vector2(0.5, 0.55))
	print("SELBSTTEST NPC: ", npcs._liste()[-1])
	await _warten(15)
	await _bild(ordner, "8_npcs")
	# Händler bzw. Quest-Figur verschieben und drehen (npc_orte.json)
	if not npcs._feste_knoten.is_empty():
		var k: String = npcs._feste_knoten.keys()[0]
		for kk in npcs._feste_knoten:
			if kamera.cam.unproject_position(npcs._feste_knoten[kk].position).distance_to(vp * 0.5) < kamera.cam.unproject_position(npcs._feste_knoten[k].position).distance_to(vp * 0.5):
				k = kk
		var fp := kamera.cam.unproject_position((npcs._feste_knoten[k] as Node3D).position + Vector3(0, 1.0, 0))
		_maus_druck(fp, true)
		_maus_bewegen(fp + Vector2(40, 0))
		_maus_druck(fp + Vector2(40, 0), false)
		npcs.fest_drehen()
		print("SELBSTTEST Händler/Quest verschoben: ", k, " ", npcs.orte[k.get_slice("/", 0)][k.get_slice("/", 1)])
	# 8. Gelände: Hügel heben, Teich (Wasser) malen
	ui.modus_setzen("gelaende")
	kamera.zu(Vector3(ox + 20.0, 0, oz + 44.0), 30.0)
	await _warten(5)
	hoehe.werkzeug = "heben"
	hoehe.staerke = 0.6
	for k in 6:
		_maus_druck(vp * Vector2(0.4, 0.45), true)
		_maus_druck(vp * Vector2(0.4, 0.45), false)
	hoehe.werkzeug = "wasser"
	hoehe.groesse = 3
	_maus_druck(vp * Vector2(0.62, 0.6), true)
	for k in 8:
		_maus_bewegen(vp * Vector2(0.62 + k * 0.015, 0.6 + k * 0.01))
	_maus_druck(vp * Vector2(0.74, 0.68), false)
	await _warten(15)
	await _bild(ordner, "10_gelaende")
	print("SELBSTTEST Gelände: Zusatz Mitte ", hoehe._werte.keys(), " geändert ", hoehe._schmutzig.keys())
	# 9. Skilling: eine Stelle wählen und verschieben, eine gleiche dazu
	ui.modus_setzen("skilling")
	kamera.zu(Vector3(ox + 48.0, 0, oz + 32.0), 90.0)
	await _warten(5)
	if not skilling._punkte.is_empty():
		var sp: Dictionary = skilling._punkte[0]
		for kand in skilling._punkte:   # die Stelle, die der Bildmitte am nächsten ist (nicht unter einer Leiste)
			if kamera.cam.unproject_position(kand["pos"]).distance_to(vp * 0.5) < kamera.cam.unproject_position(sp["pos"]).distance_to(vp * 0.5):
				sp = kand
		var px := kamera.cam.unproject_position(sp["pos"] + Vector3(0, 0.8, 0))
		_maus_druck(px, true)
		_maus_bewegen(px + Vector2(30, 10))
		_maus_druck(px + Vector2(30, 10), false)
		print("SELBSTTEST Skilling verschoben: ", skilling.QUELLEN[sp["q"]]["name"], " ", sp["liste"][sp["i"]] if sp["i"] < sp["liste"].size() else "", " geändert: ", skilling._schmutzig.keys())
		var se = sp["liste"][sp["i"]] if sp["i"] < sp["liste"].size() else null
		if se is Dictionary:
			for o in haupt.skilling_obj.objekte:
				if String(o[7]) == String(se.get("id", "")):
					print("SELBSTTEST Spielwelt folgt: ", o[7], " ", Vector2(o[2], o[3]), " soll ", Vector2(float(se["x"]) - 6400.0, float(se["y"]) - 6400.0))
	await _warten(10)
	await _bild(ordner, "11_skilling")
	# Skilling: neue Stellen je Art setzen (nahe Gruppe bzw. neue Gruppe), dann eine ganze Gruppe leer löschen
	var sk_arten: Array = skilling._sk_arten()
	var gesetzt := {}
	for sa in sk_arten:
		var nm := String(skilling.QUELLEN[sa[0]]["name"])
		if gesetzt.has(nm):
			continue
		gesetzt[nm] = true
		skilling._sk_art = sa
		_maus_klick(vp * Vector2(0.42 + 0.03 * gesetzt.size(), 0.6))
		print("SELBSTTEST Skilling neu: ", nm, " ", sa[1])
	for sp2 in skilling._punkte:
		var gr: Dictionary = sp2["gruppe"]
		if gr.has("baeume") and (gr["baeume"] as Array).size() >= 1:
			var nl0 := (skilling.daten[sp2["q"]]["lichtungen"] as Array).size()
			var zahl := (gr["baeume"] as Array).size()
			var gname := String(gr.get("name", ""))
			for k in zahl:
				for lg in skilling._listen(sp2["q"]):   # nach jeder Änderung frische Listen (Rückgängig ersetzt die Daten)
					if String(lg[1].get("name", "")) == gname and not (lg[0] as Array).is_empty():
						skilling.gewaehlt = {"q": sp2["q"], "liste": lg[0], "i": 0, "gruppe": lg[1]}
						skilling.loeschen()
						if not skilling.gewaehlt.is_empty():
							skilling.loeschen()
						break
			print("SELBSTTEST Lichtung leer gelöscht: ", gr.get("name", ""), " Lichtungen ", nl0, " -> ", (skilling.daten[sp2["q"]]["lichtungen"] as Array).size())
			break
	ui.modus_setzen("stationen")
	kamera.zu(Vector3(ox + 52.0, 0, oz + 32.0), 40.0)
	await _warten(10)
	print("SELBSTTEST Stationen sichtbar: ", stationen._punkte.size())
	var st_kand: Array = stationen._punkte.filter(func(sp): return stationen.QUELLEN[sp["q"]]["datei"].ends_with("stationen_orte.json"))
	st_kand.sort_custom(func(a, b): return kamera.cam.unproject_position(a["pos"]).distance_to(vp * 0.5) < kamera.cam.unproject_position(b["pos"]).distance_to(vp * 0.5))
	for sp in st_kand:
		if true:
			kamera.zu(sp["pos"], 25.0)
			await _warten(3)
			var px := kamera.cam.unproject_position(sp["pos"] + Vector3(0, 0.8, 0))
			_maus_druck(px, true)
			_maus_bewegen(px + Vector2(25, 0))
			_maus_druck(px + Vector2(25, 0), false)
			print("SELBSTTEST Station verschoben: ", sp["gruppe"].get("name", ""), " ", stationen._schmutzig.keys())
			break
	# neue Stationen setzen und eine vorhandene löschen (zweimal Entf, falls gewarnt)
	for na in stationen.NEU_ARTEN:
		if na[0] in ["Amboss", "Kräuterkessel", "Herd", "Bankkiste"]:
			stationen._neu_art = na
			_maus_klick(vp * Vector2(0.5 + 0.04 * stationen.NEU_ARTEN.find(na) / 4.0, 0.55))
	var vorhandene: Array = stationen._punkte.filter(func(sp): return stationen.QUELLEN[sp["q"]]["datei"].ends_with("stationen_orte.json") and String(sp["gruppe"].get("name", "")) == "werkstaetten")
	if not vorhandene.is_empty():
		stationen.gewaehlt = vorhandene[0]
		var del_id: String = stationen._gewaehlt_id()
		stationen.loeschen()
		if not stationen.gewaehlt.is_empty():
			stationen.loeschen()
		print("SELBSTTEST Station gelöscht: ", del_id)
	await _warten(10)
	var hw_n := 0
	for e2 in Netz.handwerk().get("werkstaetten", []):
		if String(e2.get("id", "")).begins_with("ws_"):
			hw_n += 1
	var bk_n := 0
	for e3 in haupt.orte_obj.bank.get("kisten", []):
		if String(e3.get("id", "")).begins_with("ws_"):
			bk_n += 1
	print("SELBSTTEST Stationen in der Spielwelt (ws_): Werkstätten ", hw_n, ", Bankkisten ", bk_n, ", Modelle gebaut ", haupt.skilling_obj.werk_da.size())
	kamera.zu(Vector3(6460.0 - 6400.0, 0, 6430.0 - 6400.0), 18.0)
	await _warten(30)
	await _bild(ordner, "13_stationen_neu")
	await _bild(ordner, "12_stationen")
	ui.modus_setzen("objekte")
	ui._pruefen_zeigen(pruefungen.alle())
	await _warten(3)
	await _bild(ordner, "6_pruefung")
	print("SELBSTTEST Prüfungen: ", pruefungen.alle().map(func(e): return ("ok " if e["ok"] else "NEIN ") + e["text"]))
	if "speichern" in OS.get_cmdline_user_args():
		speichern()
		print("SELBSTTEST geändert: ", quelle.geaendert)
	print("SELBSTTEST fertig")
	get_tree().quit()

func _maus_bewegen(p: Vector2) -> void:
	var e := InputEventMouseMotion.new()
	e.position = p
	e.global_position = p
	Input.parse_input_event(e)
	Input.flush_buffered_events()

func _maus_druck(p: Vector2, an: bool) -> void:
	var e := InputEventMouseButton.new()
	e.button_index = MOUSE_BUTTON_LEFT
	e.pressed = an
	e.position = p
	e.global_position = p
	Input.parse_input_event(e)
	Input.flush_buffered_events()

func _maus_klick(p: Vector2) -> void:
	_maus_druck(p, true)
	_maus_druck(p, false)

func _taste_druecken(k: Key, cmd := false, shift := false) -> void:
	var e := InputEventKey.new()
	e.keycode = k
	e.pressed = true
	e.ctrl_pressed = cmd
	e.shift_pressed = shift
	Input.parse_input_event(e)
	Input.flush_buffered_events()

func _warten(n: int) -> void:
	for i in n:
		await get_tree().process_frame

func _bild(ordner: String, name: String) -> void:
	if ordner == "":
		return
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(ordner.path_join(name + ".png"))
	print("SELBSTTEST Bild ", name)
