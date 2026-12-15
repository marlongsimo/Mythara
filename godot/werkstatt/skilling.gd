extends Node3D
## Skilling-Stellen verschieben, setzen, löschen – direkt in den Quellen, die der SERVER liest (Entscheidung des Nutzers 15.12.):
##   realtime/shared/holz_standorte.json      lichtungen[].baeume[]  {id, art, x, y, region}
##   realtime/shared/bergbau_standorte.json   senken[].adern[]       {id, art, x, y, region}
##   realtime/shared/seelenlicht_standorte.json  lichter[]           {id, art, x, y, region}
##   realtime/shared/fanggruende.json         gruende[].felder[]     [x, y]  (Art und Region gelten für den ganzen Fanggrund)
##   realtime/welt/kraeuter_standorte.json    stellen[]              {id, art, x, y, region}
## Alle Lagen in Weltfeldern. Nach dem Merge braucht es „Welt live“ (Server) und die Godot-Pakete.

const SKILLING := [
	{"name": "Holz", "datei": "realtime/shared/holz_standorte.json", "aussen": "lichtungen", "innen": "baeume", "farbe": Color(0.45, 0.85, 0.35)},
	{"name": "Erz", "datei": "realtime/shared/bergbau_standorte.json", "aussen": "senken", "innen": "adern", "farbe": Color(0.75, 0.6, 0.45)},
	{"name": "Seelenlicht", "datei": "realtime/shared/seelenlicht_standorte.json", "aussen": "", "innen": "lichter", "farbe": Color(0.6, 0.8, 1.0)},
	{"name": "Fisch", "datei": "realtime/shared/fanggruende.json", "aussen": "gruende", "innen": "felder", "farbe": Color(0.3, 0.6, 1.0)},
	{"name": "Kräuter", "datei": "realtime/welt/kraeuter_standorte.json", "aussen": "", "innen": "stellen", "farbe": Color(0.9, 0.5, 0.9)},
]
## Reiter „Stationen“ (Wunsch des Nutzers): dieselbe Bedienung, andere Quellen. Kartensymbole setzt Systeme automatisch aus den Lagen;
## die Werkstatt zeigt nur, wo das Symbol landen wird. Weitere Stationen (Amboss, Esse, Werkbank, Schneidertisch, Bank, Bindestein)
## kommen dazu, sobald Systeme ihre Lagen in Datendateien ausgelagert hat.
const STATIONEN := [
	{"name": "Kochstelle", "datei": "realtime/shared/kochstellen.json", "aussen": "", "innen": "stellen", "artfeld": "station", "regionfeld": "ort", "farbe": Color(1.0, 0.55, 0.2), "symbol": true},
	# stationen_orte.json (Systeme): Gruppen id → {x, y[, station]}; nur verschieben (die Stationen selbst stehen im Spielcode)
	# Neu und Löschen (Format von Systeme 15.12.): neue Schlüssel ws_…; Code-Einträge (ohne ws_) werden mit null gelöscht, ws_-Einträge entfernt
	{"name": "Station", "datei": "realtime/welt/stationen_orte.json", "gruppen": ["werkstaetten", "bankschalter", "bankkisten", "salons", "salon"],
		"artfeld": "station", "farbe": Color(0.95, 0.85, 0.3), "symbol": true, "zeilen": true},
	{"name": "Kräuterkessel", "datei": "realtime/welt/kraeuter_standorte.json", "aussen": "", "innen": "kessel", "regionfeld": "region", "farbe": Color(0.75, 0.45, 0.95)},
]
## Was sich im Reiter Stationen neu setzen lässt: [Anzeige, Datei-Endung, Gruppe bzw. Liste, Stationsart]
const NEU_ARTEN := [
	["Amboss", "stationen_orte.json", "werkstaetten", "amboss"], ["Esse", "stationen_orte.json", "werkstaetten", "esse"],
	["Werkbank", "stationen_orte.json", "werkstaetten", "werkbank"], ["Schneidertisch", "stationen_orte.json", "werkstaetten", "schneidertisch"],
	["Bindestein", "stationen_orte.json", "werkstaetten", "bindestein"], ["Bankkiste", "stationen_orte.json", "bankkisten", ""],
	["Bankschalter", "stationen_orte.json", "bankschalter", ""], ["Friseur", "stationen_orte.json", "salons", ""],
	["Feuer (Kochen)", "kochstellen.json", "stellen", "feuer"], ["Herd", "kochstellen.json", "stellen", "herd"],
	["Backofen", "kochstellen.json", "stellen", "backofen"], ["Kessel (Kochen)", "kochstellen.json", "stellen", "kessel"],
	["Räucherhütte", "kochstellen.json", "stellen", "raeucherhuette"], ["Kräuterkessel", "kraeuter_standorte.json", "kessel", ""],
]
var QUELLEN: Array = SKILLING
var titel := "Skilling-Stellen"
var w
var daten := {}                ## Quellen-Index -> Dictionary
var _schmutzig := {}
var gewaehlt := {}             ## {q, liste: Array, i}
var _neu := false
var _ziehen := false
var _vorher = null
var _an := false
var _knoten: Node3D
var _leiste: VBoxContainer
var _punkte: Array = []        ## [{q, liste, i, pos: Vector3}]
var _mats := {}
var _neu_art: Array = []        ## Eintrag aus NEU_ARTEN, der als Nächstes gesetzt wird
var _loeschen_bestaetigt := ""  ## id, deren Warnung schon gezeigt wurde (zweites Entf löscht)

func _init(werkstatt, stationen := false) -> void:
	w = werkstatt
	if stationen:
		QUELLEN = STATIONEN
		titel = "Stationen"

func _ready() -> void:
	_knoten = Node3D.new()
	add_child(_knoten)
	visible = false
	for q in QUELLEN.size():
		var m := StandardMaterial3D.new()
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.albedo_color = QUELLEN[q]["farbe"]
		m.no_depth_test = true
		_mats[q] = m
	var mw := StandardMaterial3D.new()
	mw.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mw.albedo_color = Color(1, 1, 0.4)
	mw.no_depth_test = true
	_mats["wahl"] = mw

func region_geladen() -> void:
	if daten.is_empty():
		for q in QUELLEN.size():
			var d = w.datei_geteilt(QUELLEN[q]["datei"])
			if d is Dictionary:
				daten[q] = d
	gewaehlt = {}
	_zeichnen()
	spiel_spiegeln()

## Die Spielwelt im Hintergrund zeigt Bäume, Erze, Seelenlichter und Kräuter aus ihrem Godot-Schnappschuss (daten/welt/skilling.json).
## Verschobene, neue oder gelöschte Stellen der Werkstatt erschienen dort nicht (alte Bäume blieben stehen). Darum baut die Werkstatt
## die Liste der Spielwelt aus ihren eigenen Daten neu: gleiche Kennung → gleiches Modell, neue Stelle → Modell einer Stelle derselben Art.
const SPIEGEL := {"Holz": "holz", "Erz": "erz", "Seelenlicht": "licht", "Kräuter": "kraut"}
var _vorlage_id := {}
var _vorlage_art := {}
func spiel_spiegeln() -> void:
	if QUELLEN == STATIONEN:
		_stationen_spiegeln()
		return
	if QUELLEN != SKILLING or w.haupt == null or w.haupt.get("skilling_obj") == null:
		return
	var so = w.haupt.skilling_obj
	var arten: Array = []   # nur Arten, deren Datei geladen ist – fehlt sie, bleiben die Stellen der Spielwelt stehen
	for q in daten:
		var k = SPIEGEL.get(String(QUELLEN[q]["name"]))
		if k != null:
			arten.append(k)
	if _vorlage_id.is_empty():
		for o in so.objekte:
			if arten.has(o[0]):
				_vorlage_id[String(o[0]) + ":" + String(o[7])] = o
	var eintraege: Array = []   # [Art im Spiel, Eintrag]
	for q in daten:
		var k = SPIEGEL.get(String(QUELLEN[q]["name"]))
		if k == null:
			continue
		for lg in _listen(q):
			for e in lg[0]:
				if e is Dictionary:
					eintraege.append([k, e])
					var v = _vorlage_id.get(String(k) + ":" + String(e.get("id", "")))
					if v != null and not _vorlage_art.has(String(k) + ":" + String(e.get("art", ""))):
						_vorlage_art[String(k) + ":" + String(e.get("art", ""))] = v
	var neu: Array = so.objekte.filter(func(o): return not arten.has(o[0]))
	for ke in eintraege:
		var e: Dictionary = ke[1]
		var v = _vorlage_id.get(String(ke[0]) + ":" + String(e.get("id", "")), _vorlage_art.get(String(ke[0]) + ":" + String(e.get("art", ""))))
		if v == null:
			continue
		var o: Array = (v as Array).duplicate()
		o[2] = float(e["x"]) - 6400.0
		o[3] = float(e["y"]) - 6400.0
		o[7] = String(e.get("id", o[7]))
		neu.append(o)
	for i in so.da:
		if is_instance_valid(so.da[i]):
			(so.da[i] as Node).queue_free()
	so.da.clear()
	so.objekte = neu

func sichtbar(an: bool) -> void:
	_an = an
	visible = an
	if an:
		_zeichnen()

## alle Listen einer Quelle, in denen Stellen stehen: [[Liste, Gruppe (Dictionary oder {})], …]
func _listen(q: int) -> Array:
	var d: Dictionary = daten.get(q, {})
	var Q: Dictionary = QUELLEN[q]
	if Q.has("gruppen"):
		var aus: Array = []
		for g in Q["gruppen"]:
			var v = d.get(g, null)
			if v is Dictionary and v.has("x"):
				aus.append([[v], {"name": g, "ids": [g], "einzeln": true}])
			elif v is Dictionary:
				var werte: Array = []
				var ids: Array = []
				for k in v:
					if v[k] is Dictionary:   # null = gelöscht
						werte.append(v[k])
						ids.append(k)
				aus.append([werte, {"name": g, "ids": ids}])
		return aus
	if Q["aussen"] == "":
		return [[d.get(Q["innen"], []), {}]]
	var aus: Array = []
	for g in d.get(Q["aussen"], []):
		aus.append([g.get(Q["innen"], []), g])
	return aus

static func _xy(e) -> Vector2:
	if e is Array:
		return Vector2(float(e[0]), float(e[1]))
	return Vector2(float(e["x"]), float(e["y"]))

func _nah(p: Vector2) -> bool:
	var r: Dictionary = w.region
	var x0 := float(r["ursprung"][0]) * 32.0 - 32.0
	var y0 := float(r["ursprung"][1]) * 32.0 - 32.0
	return p.x >= x0 and p.y >= y0 and p.x <= x0 + float(r["chunks"][0]) * 32.0 + 64.0 and p.y <= y0 + float(r["chunks"][1]) * 32.0 + 64.0

func _art(e, gruppe: Dictionary, q := -1) -> String:
	if e is Dictionary:
		var f := String(QUELLEN[q].get("artfeld", "art")) if q >= 0 else "art"
		var a := String(e.get(f, e.get("art", "")))
		return a if a != "" else {"bankschalter": "Bankschalter", "bankkisten": "Bankkiste", "salon": "Friseur", "salons": "Friseur", "": String(QUELLEN[q]["name"]) if q >= 0 else ""}.get(String(gruppe.get("name", "")), String(gruppe.get("name", "")))
	return String(gruppe.get("art", ""))

func _zeichnen() -> void:
	if not _an:
		return
	for c in _knoten.get_children():
		c.queue_free()
	_punkte.clear()
	for q in daten:
		for lg in _listen(q):
			var liste: Array = lg[0]
			for i in liste.size():
				var p := _xy(liste[i])
				if not _nah(p):
					continue
				var pos := Vector3(p.x - 6400.0, w.haupt._h(p.x - 6400.0, p.y - 6400.0), p.y - 6400.0)
				var wahl: bool = not gewaehlt.is_empty() and gewaehlt["liste"] == liste and int(gewaehlt["i"]) == i
				var m := MeshInstance3D.new()
				var cm := TorusMesh.new()   # flacher Ring am Boden: das Modell bleibt sichtbar (Nutzer 15.12.)
				cm.inner_radius = 0.75 if not wahl else 0.9
				cm.outer_radius = 0.95 if not wahl else 1.2
				m.mesh = cm
				m.material_override = _mats["wahl"] if wahl else _mats[q]
				m.position = pos + Vector3(0, 0.15, 0)
				_knoten.add_child(m)
				var t := Label3D.new()
				t.text = _art(liste[i], lg[1], q)
				if wahl and liste[i] is Dictionary and liste[i].has("name"):
					t.text += "\n" + String(liste[i]["name"])   # Kennungen nur rechts unter „Details“
				t.visible = wahl or titel != "Stationen"
				t.billboard = BaseMaterial3D.BILLBOARD_ENABLED
				t.no_depth_test = true
				t.font_size = 32
				t.pixel_size = 0.012 if titel != "Stationen" else 0.02
				t.outline_size = 8
				t.position = pos + Vector3(0, 2.0, 0)
				_knoten.add_child(t)
				if QUELLEN[q].get("symbol", false) and wahl:
					var s := Label3D.new()
					s.text = "◆ Kartensymbol"
					s.billboard = BaseMaterial3D.BILLBOARD_ENABLED
					s.no_depth_test = true
					s.font_size = 28
					s.pixel_size = 0.016
					s.outline_size = 6
					s.modulate = Color(1, 0.9, 0.5)
					s.position = pos + Vector3(0, 3.0, 0)
					_knoten.add_child(s)
				_punkte.append({"q": q, "liste": liste, "i": i, "pos": pos, "gruppe": lg[1]})
	_leiste_fuellen()

# ───────────────────────── Eingabe ─────────────────────────
func _treffer(px: Vector2) -> Dictionary:
	var cam: Camera3D = w.kamera.cam
	var best := {}
	var bd := 24.0
	for p in _punkte:
		var a: Vector3 = p["pos"] + Vector3(0, 0.8, 0)
		if cam.is_position_behind(a):
			continue
		var d := cam.unproject_position(a).distance_to(px)
		if d < bd:
			bd = d
			best = p
	return best

func _setze_xy(e, x: float, y: float, q := -1) -> void:
	if e is Array:
		e[0] = x
		e[1] = y
	else:
		if e.has("stehen") and e["stehen"] is Array:   # Standplatz (Kräuterkessel) wandert mit
			e["stehen"] = [snappedf(float(e["stehen"][0]) + x - float(e["x"]), 0.1), snappedf(float(e["stehen"][1]) + y - float(e["y"]), 0.1)]
		e["x"] = x
		e["y"] = y
		var rf := String(QUELLEN[q].get("regionfeld", "region")) if q >= 0 else "region"
		if e.has(rf):
			var r: Dictionary = w.boden._region_von(int(floor(x)), int(floor(y)))
			if not r.is_empty():
				e[rf] = r["id"]

func eingabe(ev: InputEvent) -> bool:
	if ev is InputEventMouseMotion and _ziehen:
		var p = w.boden_treffer((ev as InputEventMouseMotion).position)
		if p != null:
			_setze_xy(gewaehlt["liste"][gewaehlt["i"]], floor(p.x + 6400.0) + 0.5, floor(p.z + 6400.0) + 0.5, int(gewaehlt["q"]))
			_zeichnen()
		return true
	if not (ev is InputEventMouseButton and (ev as InputEventMouseButton).button_index == MOUSE_BUTTON_LEFT):
		return false
	var mb := ev as InputEventMouseButton
	if not mb.pressed:
		if _ziehen:
			_ziehen = false
			_aenderung_fertig(int(gewaehlt["q"]), _vorher, "Skilling verschieben")
		return true
	var p = w.boden_treffer(mb.position)
	if not _neu_art.is_empty() and p != null:
		_neu_setzen(floor(p.x + 6400.0) + 0.5, floor(p.z + 6400.0) + 0.5)
		return true
	if not _sk_art.is_empty() and p != null:
		_sk_setzen(floor(p.x + 6400.0) + 0.5, floor(p.z + 6400.0) + 0.5)
		return true
	if _neu and p != null and not gewaehlt.is_empty():
		_neu = false
		var q: int = gewaehlt["q"]
		var vorher = daten[q].duplicate(true)
		var liste: Array = gewaehlt["liste"]
		var vorlage = liste[gewaehlt["i"]]
		var e = vorlage.duplicate(true)
		_setze_xy(e, floor(p.x + 6400.0) + 0.5, floor(p.z + 6400.0) + 0.5, q)
		if e is Dictionary:
			e["id"] = _neue_id(q, _art(e, {}, q) if not e.has("id") or not String(e["id"]).contains("_") else String(e["id"]).rsplit("_", true, 1)[0])
		liste.append(e)
		gewaehlt = {"q": q, "liste": liste, "i": liste.size() - 1}
		_aenderung_fertig(q, vorher, "Skilling setzen")
		return true
	gewaehlt = _treffer(mb.position)
	if not gewaehlt.is_empty():
		_ziehen = true
		_vorher = daten[int(gewaehlt["q"])].duplicate(true)
	_zeichnen()
	return true

func _neue_id(q: int, art: String) -> String:
	var n := 0
	for lg in _listen(q):
		for e in lg[0]:
			if e is Dictionary:
				var id := String(e.get("id", ""))
				if id.begins_with(art + "_") and id.substr(art.length() + 1).is_valid_int():
					n = maxi(n, int(id.substr(art.length() + 1)))
	return "%s_%d" % [art, n + 1]

## Neue Station nach NEU_ARTEN setzen (Kennung ws_<art>_<n>, eindeutig in der Datei)
func _neu_setzen(x: float, y: float) -> void:
	var na: Array = _neu_art
	_neu_art = []
	var q := -1
	for i in QUELLEN.size():
		if String(QUELLEN[i]["datei"]).ends_with(na[1]):
			q = i
	if q < 0 or not daten.has(q):
		w.ui.meldung("Datei für „%s“ fehlt." % na[0], true)
		return
	var vorher: Dictionary = daten[q].duplicate(true)
	var d: Dictionary = daten[q]
	var art: String = na[3] if na[3] != "" else {"bankkisten": "bankkiste", "bankschalter": "bankschalter", "salons": "salon", "kessel": "kraeuterkessel"}.get(na[2], na[2])
	var id := _ws_id(q, art)
	var r: Dictionary = w.boden._region_von(int(floor(x)), int(floor(y)))
	if na[1] == "stationen_orte.json":
		var gruppe: String = na[2]
		if gruppe == "salons" and not d.has("salons"):
			w.ui.meldung("Mehrere Friseure gehen erst mit der neuen Datei von Systeme (salons).", true)
			return
		if not (d.get(gruppe, null) is Dictionary):
			d[gruppe] = {}
		d[gruppe][id] = {"station": na[3], "x": x, "y": y} if na[3] != "" else {"x": x, "y": y}
	elif na[1] == "kochstellen.json":
		(d["stellen"] as Array).append({"id": id, "station": na[3], "x": x, "y": y, "ort": r.get("id", ""), "name": String(na[0]).get_slice(" (", 0)})
	else:
		(d["kessel"] as Array).append({"id": id, "ort": "Kräuterkessel (Werkstatt)", "x": x, "y": y, "stehen": [x, snappedf(y + 1.2, 0.1)], "region": r.get("id", "")})
	_aenderung_fertig(q, vorher, "Station setzen")
	w.ui.meldung("„%s“ gesetzt (%s)." % [na[0], id])

func _ws_id(q: int, art: String) -> String:
	var text := JSON.stringify(daten[q])
	var n := 1
	while text.contains("\"ws_%s_%d\"" % [art, n]):
		n += 1
	return "ws_%s_%d" % [art, n]

## Stationen: Die Spielwelt zeigt Werkstätten (Netz.handwerk) und Bankschalter/-kisten (orte.gd, bank.json) aus ihrem Schnappschuss.
## Neu gesetzte Stationen erschienen dort nur als Markierung, verschobene blieben stehen (Befund des Nutzers 15.12.).
## Darum bekommt die Spielwelt die Listen aus den Werkstatt-Daten: gleiche Kennung → neue Lage, null → weg, ws_… → neu (mit Modell).
var _snap_werk: Array = []
var _snap_bank := {}
func _stationen_spiegeln() -> void:
	if w.haupt == null or w.haupt.get("skilling_obj") == null:
		return
	var hw: Dictionary = Netz.handwerk()
	if _snap_werk.is_empty() and hw.has("werkstaetten"):
		_snap_werk = (hw["werkstaetten"] as Array).duplicate(true)
	var so: Dictionary = {}
	var koch: Array = []
	for q in daten:
		var dat := String(QUELLEN[q]["datei"])
		if dat.ends_with("stationen_orte.json"):
			so = daten[q]
		elif dat.ends_with("kochstellen.json"):
			koch = daten[q].get("stellen", [])
	var werk: Dictionary = so.get("werkstaetten", {}) if so.get("werkstaetten", {}) is Dictionary else {}
	var koch_id := {}
	for k in koch:
		if k is Dictionary:
			koch_id[String(k.get("id", ""))] = k
	var neu: Array = []
	var da := {}
	for e in _snap_werk:
		var id := String(e.get("id", ""))
		da[id] = true
		var n: Dictionary = e.duplicate()
		if werk.has(id):
			if werk[id] == null:
				continue
			n["x"] = float(werk[id]["x"]) - 6400.0
			n["y"] = float(werk[id]["y"]) - 6400.0
		elif koch_id.has(id):
			n["x"] = float(koch_id[id]["x"]) - 6400.0
			n["y"] = float(koch_id[id]["y"]) - 6400.0
		elif String(e.get("station", "")) in ["feuer", "herd", "kessel", "backofen", "raeucherhuette"] and not koch.is_empty() and id.contains("_") and not werk.has(id) and _koch_aus_datei(id):
			continue   # Kochstelle aus der Datei gelöscht
		neu.append(n)
	for id in werk:
		if not da.has(id) and werk[id] is Dictionary and werk[id].has("station"):
			neu.append({"id": id, "station": werk[id]["station"], "name": String(werk[id]["station"]).capitalize(), "x": float(werk[id]["x"]) - 6400.0, "y": float(werk[id]["y"]) - 6400.0})
	for id in koch_id:
		if not da.has(id) and id != "":
			var k: Dictionary = koch_id[id]
			neu.append({"id": id, "station": k.get("station", "feuer"), "name": k.get("name", ""), "x": float(k["x"]) - 6400.0, "y": float(k["y"]) - 6400.0})
	hw["werkstaetten"] = neu
	var sk = w.haupt.skilling_obj
	for i in sk.werk_da:
		if is_instance_valid(sk.werk_da[i]):
			(sk.werk_da[i] as Node).queue_free()
	sk.werk_da.clear()
	# Bank: Schalter und Kisten
	var ob = w.haupt.get("orte_obj")
	if ob == null or not (ob.get("bank") is Dictionary):
		return
	if _snap_bank.is_empty():
		_snap_bank = (ob.bank as Dictionary).duplicate(true)
	for paar in [["schalter", "bankschalter"], ["kisten", "bankkisten"]]:
		var gruppe: Dictionary = so.get(paar[1], {}) if so.get(paar[1], {}) is Dictionary else {}
		var liste: Array = []
		var bekannt := {}
		for e in _snap_bank.get(paar[0], []):
			var id := String(e.get("id", ""))
			bekannt[id] = true
			var n: Dictionary = e.duplicate()
			if gruppe.has(id):
				if gruppe[id] == null:
					continue
				n["x"] = float(gruppe[id]["x"]) - 6400.0
				n["z"] = float(gruppe[id]["y"]) - 6400.0
			liste.append(n)
		for id in gruppe:
			if not bekannt.has(id) and gruppe[id] is Dictionary:
				liste.append({"id": id, "x": float(gruppe[id]["x"]) - 6400.0, "z": float(gruppe[id]["y"]) - 6400.0, "name": "Bank"})
		ob.bank[paar[0]] = liste
	for k in ob.bankmodell_da:
		if is_instance_valid(ob.bankmodell_da[k]):
			(ob.bankmodell_da[k] as Node).queue_free()
	ob.bankmodell_da.clear()

var _koch_ids_datei := {}
func _koch_aus_datei(id: String) -> bool:
	# stand die Kochstelle in der mitgelieferten kochstellen.json? (dann ist „fehlt jetzt“ = gelöscht)
	if _koch_ids_datei.is_empty():
		var d = w.quelle.json("realtime/shared/kochstellen.json")
		_koch_ids_datei["-"] = true
		if d is Dictionary:
			for k in d.get("stellen", []):
				if k is Dictionary:
					_koch_ids_datei[String(k.get("id", ""))] = true
	return _koch_ids_datei.has(id)

## Kennung der gewählten Station (für Löschen und Warnung)
func _gewaehlt_id() -> String:
	var g: Dictionary = gewaehlt.get("gruppe", {})
	if g.has("ids") and int(gewaehlt["i"]) < (g["ids"] as Array).size():
		return String(g["ids"][gewaehlt["i"]])
	var e = gewaehlt["liste"][gewaehlt["i"]]
	return String(e.get("id", "")) if e is Dictionary else ""

func loeschen() -> void:
	if gewaehlt.is_empty():
		return
	var q: int = gewaehlt["q"]
	var liste: Array = gewaehlt["liste"]
	if titel == "Stationen":
		var id := _gewaehlt_id()
		var g: Dictionary = gewaehlt.get("gruppe", {})
		var vdatei = w.quelle.json("realtime/welt/stationen_verweise.json")
		var verweise = vdatei.get("verweise", {}) if vdatei is Dictionary else {}
		if verweise is Dictionary and verweise.has(id) and _loeschen_bestaetigt != id:
			_loeschen_bestaetigt = id
			w.ui.meldung("Achtung: „%s“ wird gebraucht von %s. Nochmal Entf = trotzdem löschen (die Prüfung meldet es dann)." % [id, ", ".join(PackedStringArray(verweise[id]))], true)
			return
		_loeschen_bestaetigt = ""
		var vorher: Dictionary = daten[q].duplicate(true)
		if g.has("ids"):
			var gruppe: String = g["name"]
			if g.get("einzeln", false):
				daten[q][gruppe] = null
			elif id.begins_with("ws_"):
				(daten[q][gruppe] as Dictionary).erase(id)
			else:
				daten[q][gruppe][id] = null   # Code-Eintrag: mit null löschen (Format von Systeme)
		else:
			liste.remove_at(int(gewaehlt["i"]))
		gewaehlt = {}
		_aenderung_fertig(q, vorher, "Station löschen")
		return
	if QUELLEN[q].get("fest", false):
		w.ui.meldung("Diese Station steht im Spielcode – sie lässt sich verschieben, aber nicht löschen.", true)
		return
	var e = liste[int(gewaehlt["i"])]
	var sid := String(e.get("id", "")) if e is Dictionary else ""
	var gr: Dictionary = gewaehlt.get("gruppe", {})
	if sid == "" and gr.has("id"):
		sid = String(gr["id"])   # Fischfeld: der Fanggrund
	var wer := _verweise(sid)
	if wer.is_empty() and liste.size() == 1 and String(gr.get("name", "")) != "":
		wer = _verweise(String(gr["name"]))   # letzte Stelle: die ganze Gruppe fällt weg (skilling_verweise.json kennt Gruppennamen)
		if not wer.is_empty():
			sid = String(gr["name"])
	if not wer.is_empty() and _loeschen_bestaetigt != sid:
		_loeschen_bestaetigt = sid
		w.ui.meldung("Achtung: „%s“ wird gebraucht von %s. Nochmal Entf = trotzdem löschen (die Prüfung meldet es dann)." % [sid, ", ".join(PackedStringArray(wer))], true)
		return
	_loeschen_bestaetigt = ""
	var vorher = daten[q].duplicate(true)
	liste.remove_at(int(gewaehlt["i"]))
	var Q: Dictionary = QUELLEN[q]
	if liste.is_empty() and Q["aussen"] != "":
		(daten[q][Q["aussen"]] as Array).erase(gr)   # leere Lichtung/Senke/Fanggrund fällt weg
		w.ui.meldung("Letzte Stelle gelöscht – „%s“ fällt mit weg." % String(gr.get("name", "Gruppe")))
	gewaehlt = {}
	_aenderung_fertig(q, vorher, "Skilling löschen")

## Wer eine Kennung braucht (Quests, Tests, Code): welt/stationen_verweise.json und welt/skilling_verweise.json („verweise“: id → [Text])
func _verweise(id: String) -> Array:
	if id == "":
		return []
	for pf in ["realtime/welt/skilling_verweise.json", "realtime/welt/stationen_verweise.json"]:
		var v = w.quelle.json(pf)
		if v is Dictionary and v.get("verweise", {}) is Dictionary and v["verweise"].has(id):
			return v["verweise"][id]
	return []

## Neue Skilling-Stelle der gewählten Art (Kennung ws_<art>_<n>): in die nächste Gruppe im Umkreis von 30 Feldern, sonst eine neue Gruppe
const SK_UMKREIS := 30.0
var _sk_art: Array = []   ## [Quellen-Index, Art]
func _sk_arten() -> Array:
	var aus: Array = []
	for q in QUELLEN.size():
		if not daten.has(q):
			continue
		var arten := {}
		for lg in _listen(q):
			var a := String(lg[1].get("art", "")) if QUELLEN[q]["name"] == "Fisch" else ""
			if a != "":
				arten[a] = true
				continue
			for e in lg[0]:
				if e is Dictionary and String(e.get("art", "")) != "":
					arten[String(e["art"])] = true
		var l: Array = arten.keys()
		l.sort()
		for a in l:
			aus.append([q, a])
	return aus

func _gruppe_mitte(g: Dictionary, liste: Array) -> Vector2:
	if g.has("x") and g.has("y"):
		return Vector2(float(g["x"]), float(g["y"]))
	var m := Vector2.ZERO
	for e in liste:
		m += _xy(e)
	return m / maxf(1.0, float(liste.size()))

func _sk_setzen(x: float, y: float) -> void:
	var q: int = _sk_art[0]
	var art: String = _sk_art[1]
	_sk_art = []
	var Q: Dictionary = QUELLEN[q]
	var vorher: Dictionary = daten[q].duplicate(true)
	var region := String(w.boden._region_von(int(floor(x)), int(floor(y))).get("id", ""))
	var fisch: bool = Q["name"] == "Fisch"
	if fisch:
		var gel = w.haupt.gelaende_obj
		var zc := String(w.boden.zeichen_bei(int(floor(x)), int(floor(y))))
		var zi: int = String(gel.zeichen).find(zc) if zc != "" else -1
		if zi < 0 or int(gel.nass_art[zi]) != 1:
			w.ui.meldung("Fischgründe nur auf Wasser setzen.", true)
			return
	var neu_e = [x, y] if fisch else {"id": _ws_id(q, art), "art": art, "x": x, "y": y, "region": region}
	if Q["aussen"] == "":
		(daten[q][Q["innen"]] as Array).append(neu_e)
	else:
		var beste = null
		var bd := SK_UMKREIS
		for lg in _listen(q):
			if fisch and String(lg[1].get("art", "")) != art:
				continue
			if (lg[0] as Array).is_empty():
				continue
			var dd := _gruppe_mitte(lg[1], lg[0]).distance_to(Vector2(x, y))
			if dd < bd:
				bd = dd
				beste = lg
		if beste != null:
			(beste[0] as Array).append(neu_e)
		else:
			var g := {}
			match String(Q["aussen"]):
				"lichtungen":
					g = {"name": "Lichtung (Werkstatt)", "baeume": [neu_e]}
				"senken":
					g = {"name": "Senke (Werkstatt)", "x": x, "y": y, "r": 6, "adern": [neu_e]}
				"gruende":
					g = {"id": _ws_id(q, "fang"), "name": "Fanggrund (Werkstatt)", "art": art, "region": region, "aktiv": 2, "felder": [neu_e]}
			(daten[q][Q["aussen"]] as Array).append(g)
			w.ui.meldung("Neue Gruppe „%s“ angelegt." % g["name"])
	_aenderung_fertig(q, vorher, "Skilling setzen")
	if not fisch:
		w.ui.meldung("„%s“ gesetzt (%s)." % [art, neu_e["id"]])

func abbrechen() -> void:
	_neu = false
	_neu_art = []
	_sk_art = []
	_ziehen = false

## Undo über Schnappschuss der ganzen Datei (die Dateien sind klein)
func _aenderung_fertig(q: int, vorher: Dictionary, name: String) -> void:
	var nachher: Dictionary = daten[q].duplicate(true)
	if nachher == vorher:
		_zeichnen()
		return
	w.undo.create_action(name)
	w.undo.add_do_method(_daten_setzen.bind(q, nachher))
	w.undo.add_undo_method(_daten_setzen.bind(q, vorher))
	w.undo.commit_action()

func _daten_setzen(q: int, d: Dictionary) -> void:
	# an Ort und Stelle ersetzen: Skilling und Stationen teilen sich z. B. kraeuter_standorte.json
	var ziel: Dictionary = daten[q]
	ziel.clear()
	ziel.merge(d.duplicate(true))
	gewaehlt = {}
	_schmutzig[q] = true
	w.geaendert_markieren()
	_zeichnen()
	spiel_spiegeln()

func speichern() -> void:
	for q in _schmutzig:
		if QUELLEN[q].get("zeilen", false):
			var Qd = preload("res://werkstatt/quelle.gd")
			w.quelle.schreiben(QUELLEN[q]["datei"], Qd.objekt_zeilen(daten[q], w.quelle.text(QUELLEN[q]["datei"])), "Stationen")
		else:
			w.quelle.json_schreiben(QUELLEN[q]["datei"], daten[q], "Skilling: " + String(QUELLEN[q]["name"]))
	_schmutzig.clear()

# ───────────────────────── Werkzeug-Leiste ─────────────────────────
func ui_bauen(c: VBoxContainer) -> void:
	var t := Label.new()
	t.text = titel
	t.add_theme_font_size_override("font_size", 16)
	c.add_child(t)
	var h := Label.new()
	h.text = ("Grün Holz · braun Erz · hellblau Seelenlicht · blau Fisch · rosa Kräuter." if titel != "Stationen" else "Orange = Kochstellen, gelb = Werkstätten, Bank, Bankkisten, Friseur, lila = Kräuterkessel. Neue Kennungen ws_…; braucht eine Quest die Station, warnt Entf zuerst. „◆ Kartensymbol“ zeigt, wo das Symbol landet (setzt das Spiel selbst).") + "\nAnklicken = wählen, ziehen = verschieben, Entf = löschen.\nNeue Stelle: unter „Neu setzen“ die Art wählen oder eine Stelle wählen und „Gleiche dazu“, dann klicken."
	h.autowrap_mode = TextServer.AUTOWRAP_WORD
	h.custom_minimum_size.x = 220
	c.add_child(h)
	var b := Button.new()
	b.text = "Gleiche dazu"
	b.focus_mode = Control.FOCUS_NONE
	b.pressed.connect(func():
		if gewaehlt.is_empty():
			w.ui.meldung("Erst eine Stelle wählen.", true)
		elif QUELLEN[int(gewaehlt["q"])].has("gruppen"):
			w.ui.meldung("Werkstätten, Bank und Friseur unter „Neu setzen“ wählen.", true)
		else:
			_neu = true
			w.ui.meldung("In die Welt klicken, wo die neue Stelle hin soll."))
	c.add_child(b)
	if titel != "Stationen":
		var sl := Label.new()
		sl.text = "Neu setzen:"
		c.add_child(sl)
		var so := OptionButton.new()
		so.focus_mode = Control.FOCUS_NONE
		var sk_liste: Array = []
		so.add_item("– wählen –")
		so.pressed.connect(func():   # Arten erst beim Öffnen (die Daten kommen mit der Region)
			so.clear()
			so.add_item("– wählen –")
			sk_liste = _sk_arten()
			for sa in sk_liste:
				so.add_item("%s: %s" % [QUELLEN[sa[0]]["name"], sa[1]]))
		so.item_selected.connect(func(k):
			if k > 0 and k - 1 < sk_liste.size():
				_sk_art = sk_liste[k - 1]
				w.ui.meldung("„%s“: in die Welt klicken (kommt in die nächste Gruppe, sonst eine neue)." % _sk_art[1])
			so.select(0))
		c.add_child(so)
	if titel == "Stationen":
		var nl := Label.new()
		nl.text = "Neu setzen:"
		c.add_child(nl)
		var o := OptionButton.new()
		o.focus_mode = Control.FOCUS_NONE
		o.add_item("– wählen –")
		for na in NEU_ARTEN:
			o.add_item(na[0])
		o.item_selected.connect(func(k):
			if k > 0:
				_neu_art = NEU_ARTEN[k - 1]
				w.ui.meldung("„%s“: in die Welt klicken." % _neu_art[0])
			o.select(0))
		c.add_child(o)
	_leiste = VBoxContainer.new()
	c.add_child(_leiste)
	var hw := Label.new()
	hw.text = "Diese Lagen liest der Server: nach dem Merge braucht es „Welt live“." + ("\nNach Verschieben von Esse, Amboss, Werkbank oder Bindestein erzeugt die Prüfung bedienstellen.json neu (steht im PR)." if titel == "Stationen" else "")
	hw.autowrap_mode = TextServer.AUTOWRAP_WORD
	hw.custom_minimum_size.x = 220
	hw.modulate = Color(1, 1, 1, 0.7)
	c.add_child(hw)
	_leiste_fuellen()

func _leiste_fuellen() -> void:
	if _leiste == null or not is_instance_valid(_leiste):
		return
	for k in _leiste.get_children():
		k.queue_free()
	if gewaehlt.is_empty():
		return
	var q: int = gewaehlt["q"]
	var e = gewaehlt["liste"][gewaehlt["i"]]
	var l := Label.new()
	l.text = "%s: %s" % [QUELLEN[q]["name"], (e.get("id", "") if e is Dictionary else String(gewaehlt.get("gruppe", {}).get("name", "Fanggrund")))]
	_leiste.add_child(l)
	if e is Dictionary:
		var arten := {}
		for lg in _listen(q):
			for x in lg[0]:
				if x is Dictionary:
					arten[_art(x, {}, q)] = true
		var o := OptionButton.new()
		o.focus_mode = Control.FOCUS_NONE
		for a in arten:
			o.add_item(a)
			if a == _art(e, {}, q):
				o.select(o.item_count - 1)
		o.item_selected.connect(func(k):
			var vorher = daten[q].duplicate(true)
			e[String(QUELLEN[q].get("artfeld", "art"))] = o.get_item_text(k)
			_aenderung_fertig(q, vorher, "Skilling-Art"))
		_leiste.add_child(o)
