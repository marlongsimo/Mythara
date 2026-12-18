extends RefCounted
## Baut für eine Objektart (id aus realtime/welt/bibliothek/objekte.json) dasselbe Modell wie das Spiel:
## Gebäude aus haus/bauten/<id>.glb (Hülle + Dach getrennt), Kleinteile aus haus/kleinteile/<id>.glb, Bäume/Felsen aus der Szenen-Bibliothek,
## sonst das glb aus daten/welt/objekte.json; fehlt alles, ein Platzhalter-Quader in der Größe der Kollision.
## Nutzt die geladenen Teile des Chunk-Managers (welt.gd) mit, ändert ihn aber nicht.

var haupt     ## main.gd
var welt      ## welt.gd (Chunk-Manager)
var bib := {} ## id -> Eintrag aus bibliothek/objekte.json
var _platzhalter_mat: StandardMaterial3D
var _aabb_cache := {}

func _init(h, w, bibliothek: Dictionary) -> void:
	haupt = h
	welt = w
	bib = bibliothek
	_platzhalter_mat = StandardMaterial3D.new()
	_platzhalter_mat.albedo_color = Color(0.85, 0.55, 0.25, 0.75)
	_platzhalter_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA

## Häuser mit Stil-Hülle heißen im Godot-Datenbau „<typ>__<stil>“ (#502, bauten_klar.py: Stil der Lage aus huellen.json „gebiete“).
## Ohne das fand die Werkstatt sie nicht und zeigte orange Platzhalter (Befund des Nutzers 15.12.).
var stile: Array = []          ## Stilnamen aus huellen.json (gebiete)
var stil_gebiete: Array = []   ## [x0, y0, x1, y1, stil] in Weltfeldern
var stil_jetzt := ""           ## Stil an der Stelle, die gerade gebaut wird (setzt werkstatt.gd)
func stile_lesen(h) -> void:
	if not (h is Dictionary):
		return
	for g in h.get("gebiete", []):
		stil_gebiete.append(g)
		if not stile.has(String(g[4])):
			stile.append(String(g[4]))

func stil_von(wx: float, wy: float) -> String:
	for g in stil_gebiete:
		if wx >= float(g[0]) and wy >= float(g[1]) and wx < float(g[2]) and wy < float(g[3]):
			return String(g[4])
	return ""

## Dateiname des Hausmodells (ohne .glb) oder ""
func haus_datei(typ: String) -> String:
	if stil_jetzt != "" and ResourceLoader.exists("res://haus/bauten/%s__%s.glb" % [typ, stil_jetzt]):
		return typ + "__" + stil_jetzt
	if ResourceLoader.exists("res://haus/bauten/%s.glb" % typ):
		return typ
	for st in stile:
		if ResourceLoader.exists("res://haus/bauten/%s__%s.glb" % [typ, st]):
			return typ + "__" + String(st)
	return ""

## Deko-Bäume mit neuem Modell (#495, stilobj.py): im Godot-Datenbau als „n:<Art>[@<Stil>]“ mit eigenem glb.
## Die Werkstatt zeigt dasselbe Modell (sonst alter Kegelbaum neben dem neuen, und der neue ließ sich nicht löschen).
func stil_typ(typ: String) -> String:
	if welt == null or not (welt.obj_glb is Dictionary):
		return ""
	for k in ["n:%s@%s" % [typ, stil_jetzt], "n:" + typ]:
		if stil_jetzt == "" and k.contains("@"):
			continue
		if welt.obj_glb.has(k) and String(welt.obj_glb[k]) != "" and ResourceLoader.exists("res://modelle/" + String(welt.obj_glb[k]).replace("img/objekte3d/", "")):
			return k
	return ""

## werk (werkstatt.gd): weiter unten bei den Brücken deklariert
var plaene := {}  ## Haus-Generator: Bauplan-id -> Bauplan (neue Häuser ohne fertiges Modell, gebaut aus den Bauteilen)
var _hausbau

func art(typ: String) -> String:
	if haus_datei(typ) != "":
		return "gebaeude"
	if plaene.has(typ):
		return "plan"
	if stil_typ(typ) != "":
		return "glb"
	if ResourceLoader.exists("res://haus/kleinteile/%s.glb" % typ):
		return "klein"
	if welt.szene != null and welt.szene.bib_mesh(typ) != null:
		return "bib"
	if welt.obj_glb.has(typ) and String(welt.obj_glb[typ]) != "" and ResourceLoader.exists("res://modelle/" + String(welt.obj_glb[typ]).replace("img/objekte3d/", "")):
		return "glb"
	if roh_pfad(typ) != "":
		return "roh"
	return "platzhalter"

## Modelle, die (noch) in keinem Inhaltspaket stehen, z. B. der Hafenbaukasten: das glb aus der Bibliothek (modell3d.url) direkt laden –
## aus dem Zwischenspeicher (beim Aktualisieren geholt, user://werkstatt/quelle/<url>) oder in der Entwicklung aus dem Repo.
func roh_pfad(typ: String) -> String:
	var m = bib.get(typ, {}).get("modell3d", null)
	if not (m is Dictionary) or String(m.get("url", "")) == "":
		return ""
	var url := String(m["url"])
	for imp in ["res://modelle/" + url.replace("img/objekte3d/", ""), "res://werkstatt/modelle/" + url.replace("img/objekte3d/", "")]:
		if ResourceLoader.exists(imp):
			return imp   # vom Bau entpackt (werkstatt/modelle_roh.py) – zur Laufzeit kann Godot meshopt-glb nicht lesen
	for d in ["user://werkstatt/quelle/" + url, preload("res://werkstatt/quelle.gd").repo_pfad(url)]:
		if d != "" and FileAccess.file_exists(d):
			return d
	return ""

var _roh_cache := {}
func _roh_laden(pfad: String) -> Node3D:
	if pfad.begins_with("res://"):
		return haupt.inst_sicher(pfad)
	if not _roh_cache.has(pfad):
		var doc := GLTFDocument.new()
		var zustand := GLTFState.new()
		_roh_cache[pfad] = null
		if doc.append_from_file(pfad, zustand) == OK:
			var n := doc.generate_scene(zustand) as Node3D
			if n != null:
				_kollision_weg(n)
				_roh_cache[pfad] = n   # Vorlage (nicht im Baum); jede Verwendung ist eine Kopie
	var v: Node3D = _roh_cache[pfad]
	return v.duplicate() as Node3D if v != null else null

## Kollisionsquader (Namen mit „-colonly“/„-convcolonly“) sind beim Laden zur Laufzeit sichtbare Netze – entfernen
func _kollision_weg(n: Node) -> void:
	for c in n.get_children():
		if String(c.name).contains("colonly"):
			n.remove_child(c)
			c.free()
		else:
			_kollision_weg(c)

## Neues Modell (Knoten mit Kind „dach“ bei Gebäuden). Lage setzt der Aufrufer über platzieren().
func bauen(typ: String) -> Node3D:
	var wurzel := Node3D.new()
	wurzel.name = typ
	var a := art(typ)
	wurzel.set_meta("art", a)
	match a:
		"gebaeude":
			var v: Dictionary = welt._vorlage(haus_datei(typ))
			var klar: Material = haupt._klar_material()
			var dach := Node3D.new()
			dach.name = "dach"
			wurzel.add_child(dach)
			for t in v["huelle"]:
				_mi(wurzel, t[0], t[1], klar)
			for t in v["dach"]:
				_mi(dach, t[0], t[1], klar)
		"plan":
			if _hausbau == null:
				_hausbau = preload("res://werkstatt/hausbau.gd").new()
			var st: Array = werk.hausgen.stil_an_name(stil_jetzt) if werk != null else ["holz", "ziegel"]
			_hausbau.wand = st[0]
			_hausbau.deckung = st[1]
			var h: Node3D = _hausbau.bauen(plaene[typ])
			var dach := Node3D.new()
			dach.name = "dach"
			wurzel.add_child(dach)
			wurzel.add_child(h)
		"klein":
			_mi(wurzel, welt._klein_mesh(typ), Transform3D.IDENTITY, haupt._klar_material())
		"bib":
			_mi(wurzel, welt.szene.bib_mesh(typ), Transform3D.IDENTITY, null)
		"glb":
			var gt := stil_typ(typ)
			if gt == "":
				gt = typ
			var pfad := String(welt.obj_glb[gt]).replace("img/objekte3d/", "")
			var v: Dictionary = welt._glb_vorlage(pfad)
			var s := float(welt.obj_masst.get(gt, 1.0))
			var innen := Node3D.new()
			innen.scale = Vector3.ONE * s
			innen.position.y = -float(v["unten"]) * s
			wurzel.add_child(innen)
			for t in v["teile"]:
				_mi(innen, t[0], t[1], null)
		"roh":
			var inst := _roh_laden(roh_pfad(typ))
			if inst != null:
				inst.scale = Vector3.ONE * float(bib.get(typ, {}).get("massstab", 1.0))
				wurzel.add_child(inst)
		_:
			var groesse := _kollisionsgroesse(typ)
			var bm := BoxMesh.new()
			bm.size = groesse
			var mi := _mi(wurzel, bm, Transform3D(Basis.IDENTITY, Vector3(0, groesse.y * 0.5, 0)), _platzhalter_mat)
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return wurzel

func _mi(eltern: Node3D, mesh: Mesh, t: Transform3D, mat: Material) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.transform = t
	if mat != null:
		mi.material_override = mat
	eltern.add_child(mi)
	return mi

func _kollisionsgroesse(typ: String) -> Vector3:
	var e: Dictionary = bib.get(typ, {})
	var k = e.get("kollision", null)
	if k is Dictionary:
		match String(k.get("art", "")):
			"rechteck":
				return Vector3(maxf(0.4, float(k.get("b", 1))), 1.2, maxf(0.4, float(k.get("h", 1))))
			"kreis":
				var r := float(k.get("r", 0.5)) * 2.0
				return Vector3(r, maxf(1.0, r), r)
			"gebaeude":
				var x0 := 0.0; var x1 := 0.0; var y0 := 0.0; var y1 := 0.0
				for kp in k.get("koerper", []):
					x0 = minf(x0, float(kp["x0"])); x1 = maxf(x1, float(kp["x1"]))
					y0 = minf(y0, float(kp["y0"])); y1 = maxf(y1, float(kp["y1"]))
				return Vector3(maxf(1.0, x1 - x0), 3.0, maxf(1.0, y1 - y0))
	return Vector3(1, 1, 1)

## Lage wie im Spiel: x/y in Feldern der Region, Drehung „dreh“ in Grad, Größe „s“
func platzieren(knoten: Node3D, eintrag: Dictionary, ox: float, oz: float) -> void:
	var x := ox + float(eintrag.get("x", 0))
	var z := oz + float(eintrag.get("y", 0))
	var s := float(eintrag.get("s", 1.0))
	var hy: float = haupt._h(x, z - 0.5) if knoten.get_meta("art", "") == "gebaeude" else haupt._h(x, z)
	var typ := String(eintrag.get("objekt", ""))
	if bib.get(typ, {}).get("lauf", null) is Array:
		hy = lauf_hoehe(eintrag, ox, oz, hy)
	knoten.position = Vector3(x, hy, z)
	knoten.rotation = Vector3(0, -deg_to_rad(float(eintrag.get("dreh", 0))), 0)
	knoten.scale = Vector3.ONE * s

# ───────────────────────── Brücken, Stege, Trittsteine: Höhe übers Wasser ─────────────────────────
## Regel (Welt 15.12., gleich in godot/bauen_welt.py): Teile mit Lauffläche (Bibliothek „lauf“) stehen nicht auf dem Grund.
## - Trittsteine und Floß: auf dem Wasserspiegel, wenn sie im Wasser liegen.
## - Brückenteile: alle sich berührenden Teile (Abstand ≤ 0,6 m, wie drei.mjs) bilden eine Brücke; liegt sie über Wasser,
##   kommt die ganze Brücke auf Uferhöhe = höchster trockener Boden im Umkreis von 1,5 m um ihre Laufflächen
##   (gibt es keinen, 30 cm über dem Wasserspiegel). An Land bleibt jedes Teil auf seinem Boden.
var werk   ## werkstatt.gd (für die übrigen Teile derselben Brücke); ohne bleibt nur das einzelne Teil

const UFER_RAND := 1.5

## Lauffläche eines Eintrags in Godot-Koordinaten [x0, z0, x1, z1] (gedreht und skaliert wie shared/welt/bau.ts drehe())
func lauf_rechteck(e: Dictionary, ox: float, oz: float) -> Array:
	var l: Array = bib[String(e["objekt"])]["lauf"]
	var s := float(e.get("s", 1.0))
	var d := (int(round(float(e.get("dreh", 0.0)))) % 360 + 360) % 360
	var ecken := []
	for p in [[float(l[0]), float(l[1])], [float(l[2]), float(l[3])]]:
		var u: float = p[0]
		var v: float = p[1]
		var q := [u, v]
		if d == 90: q = [-v, u]
		elif d == 180: q = [-u, -v]
		elif d == 270: q = [v, -u]
		ecken.append(Vector2(ox + float(e.get("x", 0)) + q[0] * s, oz + float(e.get("y", 0)) + q[1] * s))
	return [minf(ecken[0].x, ecken[1].x), minf(ecken[0].y, ecken[1].y), maxf(ecken[0].x, ecken[1].x), maxf(ecken[0].y, ecken[1].y)]

static func _schwimmt(typ: String) -> bool:
	return "trittstein" in typ or "floss" in typ

## Felder [fx, fz] des Geländebilds unter einem Rechteck (Godot-Koordinaten), um rand erweitert
func _felder(r: Array, rand: float) -> Array:
	var gel = haupt.gelaende_obj
	var aus := []
	for fz in range(int(floor(r[1] - rand - gel.z0)), int(floor(r[3] + rand - gel.z0)) + 1):
		for fx in range(int(floor(r[0] - rand - gel.x0)), int(floor(r[2] + rand - gel.x0)) + 1):
			if fx >= 0 and fz >= 0 and fx < gel.b and fz < gel.h:
				aus.append(Vector2i(fx, fz))
	return aus

func lauf_hoehe(e: Dictionary, ox: float, oz: float, boden: float) -> float:
	var gel = haupt.gelaende_obj
	if gel == null or gel.wasser_b.is_empty():
		return boden
	var typ := String(e["objekt"])
	if _schwimmt(typ):
		var w := -INF
		for f in _felder(lauf_rechteck(e, ox, oz), 0.0):
			if gel.nass(f.x, f.y):
				w = maxf(w, gel.wasser_punkt(f.x, f.y))
		return w if w > -INF else boden
	# Brücke: zusammenhängende Teile sammeln
	var gruppe := [e]
	if werk != null:
		var andere := []
		for o in werk.objekte:
			if o != e and bib.get(String(o.get("objekt", "")), {}).get("lauf", null) is Array and not _schwimmt(String(o["objekt"])):
				andere.append(o)
		var offen := [e]
		while not offen.is_empty():
			var a: Dictionary = offen.pop_back()
			var ra := lauf_rechteck(a, ox, oz)
			for o in andere.duplicate():
				var rb := lauf_rechteck(o, ox, oz)
				if ra[0] < rb[2] + 0.6 and rb[0] < ra[2] + 0.6 and ra[1] < rb[3] + 0.6 and rb[1] < ra[3] + 0.6:
					andere.erase(o)
					gruppe.append(o)
					offen.append(o)
	var nass := false
	var ufer := -INF
	var spiegel := -INF
	for g in gruppe:
		var r := lauf_rechteck(g, ox, oz)
		for f in _felder(r, 0.0):
			if gel.nass(f.x, f.y):
				nass = true
				spiegel = maxf(spiegel, gel.wasser_punkt(f.x, f.y))
		for f in _felder(r, UFER_RAND):
			if not gel.nass(f.x, f.y):
				ufer = maxf(ufer, gel.hoehe_bei(gel.x0 + f.x + 0.5, gel.z0 + f.y + 0.5))
	if not nass:
		return boden
	return ufer if ufer > -INF else spiegel + 0.3

## Nach dem Setzen oder Verschieben eines Brückenteils: alle Teile derselben Brücke neu auf Höhe bringen
func bruecke_nachfuehren(e: Dictionary, ox: float, oz: float) -> void:
	if werk == null or not (bib.get(String(e.get("objekt", "")), {}).get("lauf", null) is Array):
		return
	for o in werk.objekte:
		if bib.get(String(o.get("objekt", "")), {}).get("lauf", null) is Array:
			var n = werk.knoten.get(String(o.get("id", "")))
			if n != null:
				platzieren(n, o, ox, oz)

## Umriss des Modells (lokal, ohne Lage) – für Auswahl und Prüfungen
func aabb(knoten: Node3D) -> AABB:
	var typ := String(knoten.name)
	if _aabb_cache.has(typ):
		return _aabb_cache[typ]
	var teile: Array = []
	haupt._meshes_sammeln(knoten, Transform3D.IDENTITY, teile)
	var r: AABB = haupt._aabb_von(teile) if not teile.is_empty() else AABB(Vector3(-0.5, 0, -0.5), Vector3.ONE)
	_aabb_cache[typ] = r
	return r

## Dreiecke eines Modells (für die Handy-Last-Prüfung)
func dreiecke(knoten: Node3D) -> int:
	var teile: Array = []
	haupt._meshes_sammeln(knoten, Transform3D.IDENTITY, teile)
	var n := 0
	for t in teile:
		var m: Mesh = t[0]
		for i in m.get_surface_count():
			var arr := m.surface_get_arrays(i)
			var idx = arr[Mesh.ARRAY_INDEX]
			if idx != null and (idx as PackedInt32Array).size() > 0:
				n += (idx as PackedInt32Array).size() / 3
			else:
				n += (arr[Mesh.ARRAY_VERTEX] as PackedVector3Array).size() / 3
	return n
