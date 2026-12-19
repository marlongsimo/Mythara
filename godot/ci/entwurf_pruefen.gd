extends SceneTree
## Aufruf aus godot/: godot --headless -s ci/entwurf_pruefen.gd -- /tmp/entwurf.json
## Der Entwurf enthält vollständige Tabellen, nur geänderte Pfade. Keine Entwurfsdaten schreiben.
const BASIS := "godot/netz/"
const TABELLEN := ["lernwege.json", "hilfe.json", "kampfbild.json", "einstellungen.json", "effekte.json"]
const BAUSTEINE := ["feld", "ring", "spirale", "strahl", "stoss", "siegel", "wolke", "licht", "wackeln", "bewegung", "text", "ranken", "bruch", "partikel", "szene"]
const ORTE := ["quelle", "ziel", "boden_quelle", "boden_ziel", "felder", "felder_alle"]
var _ergebnis := 1

func _initialize() -> void:
	# Autoloads müssen vor den Spielskripten bereit sein. Auch Skriptfehler bleiben rot.
	call_deferred("_pruefen")
	call_deferred("_beenden")

func _beenden() -> void:
	quit(_ergebnis)

func _pruefen() -> void:
	var argumente := OS.get_cmdline_user_args()
	if argumente.size() != 1 or not FileAccess.file_exists(argumente[0]):
		printerr("Eine Entwurfsdatei erwartet")
		return
	var json := JSON.new()
	if json.parse(FileAccess.get_file_as_string(argumente[0])) != OK:
		printerr("Ungültiges JSON in Zeile ", json.get_error_line())
		return
	if not json.data is Dictionary or json.data.is_empty():
		printerr("Entwurf muss mindestens eine Tabelle enthalten")
		return
	var entwurf: Dictionary = json.data
	for pfad in entwurf:
		if not pfad.begins_with(BASIS) or not pfad.trim_prefix(BASIS) in TABELLEN or not entwurf[pfad] is Dictionary:
			printerr("Unbekannte Tabelle oder ungültiges Datenformat: ", pfad)
			return
	var ok := true
	for datei in TABELLEN:
		var pfad: String = BASIS + datei
		if not entwurf.has(pfad): continue
		var d: Dictionary = entwurf[pfad]
		var gueltig := false
		match datei:
			"lernwege.json":
				gueltig = load("res://hud/lernwege.gd").gueltig(d)
			"hilfe.json":
				gueltig = not load("res://hud/fenster_hilfe.gd").pruefen(d).is_empty()
			"kampfbild.json":
				gueltig = load("res://figuren/kampf.gd").bild_gueltig(d)
			"einstellungen.json":
				gueltig = _einstellungen(d)
				if gueltig:
					load("res://hud/werte.gd").setzen(d)
			"effekte.json":
				var bild = entwurf.get(BASIS + "kampfbild.json", JSON.parse_string(FileAccess.get_file_as_string("res://netz/kampfbild.json")))
				gueltig = _effekte(d, bild)
		if not gueltig:
			printerr(pfad, " ist fachlich ungültig")
			ok = false
	if ok:
		print("Entwurf geprüft: ", entwurf.size(), " Tabellen")
		_ergebnis = 0

func _zahl(v, klein := -1000000.0, gross := 1000000.0) -> bool:
	return (v is float or v is int) and v >= klein and v <= gross

func _strings(v) -> bool:
	if not v is Array: return false
	for s in v:
		if not s is String or s.strip_edges().is_empty(): return false
	return true

func _bekannte_werte(d: Dictionary, standard: Dictionary, basis := "") -> bool:
	for k in d:
		if k.begins_with("_"): continue
		var pfad: String = basis + k
		if "." in k: return false
		if standard.has(pfad): continue
		if not d[k] is Dictionary or d[k].is_empty() or not _bekannte_werte(d[k], standard, pfad + "."):
			printerr("Unbekannte Einstellung: ", pfad)
			return false
	return true

func _einstellungen(d: Dictionary) -> bool:
	var standard = JSON.parse_string(FileAccess.get_file_as_string("res://netz/einstellungen_standard.json"))
	if not standard is Dictionary or not standard.get("werte") is Dictionary: return false
	if not _bekannte_werte(d, standard.werte): return false
	for pfad in standard.werte:
		var def: Dictionary = standard.werte[pfad]
		var v = d
		for k in pfad.split("."):
			if not v is Dictionary or not v.has(k):
				printerr("Fehlende Einstellung: ", pfad)
				return false
			v = v[k]
		var ok := false
		match def.art:
			"zahl": ok = _zahl(v)
			"ganz": ok = _zahl(v) and v == int(v)
			"an": ok = v is bool
			"wert", "tabelle": ok = typeof(v) == typeof(def.standard)
			"liste":
				ok = v is Array
				if ok and pfad == "interaktion.regeln":
					for regel in v:
						if not regel is Dictionary: return false
				elif ok and pfad in ["tipp.figur_hoehen", "minikarte.zoom", "minikarte.karte_knopf", "dialog.groesse", "ueberkopf.held_versatz", "ueberkopf.gegner_versatz"]:
					if pfad == "minikarte.zoom":
						if v.is_empty(): return false
					elif v.size() != def.standard.size(): return false
					for n in v:
						if not _zahl(n) or (pfad in ["minikarte.zoom", "dialog.groesse"] and n <= 0): return false
				elif ok: ok = _strings(v)
		if not ok:
			printerr("Ungültiger Typ oder Wert: ", pfad)
			return false
		if pfad.begins_with("kampf.") and _zahl(v) and v < 0: return false
		if pfad.begins_with("ueberkopf.farbe_") and not Color.html_is_valid(v): return false
	for werte in d.kampf.gegner_tempo.values():
		if not werte is Dictionary: return false
		for art in werte:
			if art not in ["angriff", "treffer", "tod"] or not _zahl(werte[art], 0.1, 5): return false
	for ordner in d.effekte.szene_ordner:
		if not ordner.begins_with("res://effekte/") or not ordner.ends_with("/") or ".." in ordner or "\\" in ordner: return false
	return true

func _farbe(f, palette: Dictionary) -> bool:
	return f is String and (f == "element" or palette.has(f) or Color.html_is_valid(f))

func _effekte(d: Dictionary, bild: Dictionary) -> bool:
	if not d.get("elemente") is Dictionary or not bild.get("partikel") is Dictionary: return false
	for f in d.elemente.values():
		if not f is String or not Color.html_is_valid(f): return false
	if not _farbe(d.get("feld_farbe", "#ff3a2a"), d.elemente): return false
	var markierung = d.get("markierung", {})
	if not markierung is Dictionary or not markierung.get("heilort", {}) is Dictionary: return false
	var heilort: Dictionary = markierung.get("heilort", {})
	if not _farbe(heilort.get("farbe", "#3adf6a"), d.elemente) or not heilort.get("puls", true) is bool: return false
	for k in ["deckkraft", "rand_deckkraft", "rand"]:
		if heilort.has(k) and not _zahl(heilort[k], 0, 1): return false
	for gruppe in ["ansage", "spezial", "ereignis"]:
		if not d.get(gruppe) is Dictionary or not d[gruppe].has("_standard"): return false
		for name in d[gruppe]:
			var r = d[gruppe][name]
			if not r is Dictionary or not r.get("teile") is Array or r.teile.size() > 64: return false
			if r.has("element") and not d.elemente.has(r.element): return false
			for i in r.teile.size():
				var t = r.teile[i]
				if not t is Dictionary or not _teil(t, d.elemente, bild.partikel):
					printerr("Ungültiger Effekt: ", gruppe, ".", name, ".teile[", i, "]")
					return false
	return true

func _teil(t: Dictionary, palette: Dictionary, profile: Dictionary) -> bool:
	if t.get("art") not in BAUSTEINE or t.get("ort", "quelle") not in ORTE: return false
	if t.art in ["ranken", "bruch", "partikel"] and not profile.has(t.get("profil", t.art)): return false
	if t.get("wer", "quelle") not in ["quelle", "ziel"]: return false
	if t.get("richtung", "rund") not in ["rund", "auf", "ab", "fall"]: return false
	if t.get("ersatz", "ducken") not in ["ducken", "wachsen", "springen", "drehen"]: return false
	if t.art == "szene":
		if not t.get("szene") is String: return false
		var spiel = load("res://figuren/effekte.gd").new()
		var erlaubt: bool = spiel.szene_erlaubt(t.szene)
		spiel.free()
		if not erlaubt: return false
	for k in t:
		var v = t[k]
		match k:
			"farbe", "farbe2":
				if not _farbe(v, palette): return false
			"bei":
				if not (v is String and v == "ende") and not _zahl(v, 0, 120): return false
			"anzahl":
				if not _zahl(v, 1, 256) or v != int(v): return false
			"dauer", "teilchen", "groesse", "breite":
				if not _zahl(v, 0.001, 120): return false
			"stoss", "deckkraft":
				if not _zahl(v, 0, 1): return false
			"versatz", "schwerkraft", "steigen", "hoehe", "drehen", "staerke", "tempo", "streuung", "aufweiten", "von", "bis", "fallhoehe":
				if not _zahl(v, -360, 360): return false
			"name":
				if not v is String and not _strings(v): return false
			"vom_server":
				if not v is bool: return false
			"art", "ort", "text", "ersatz", "anim", "wer", "richtung", "profil", "szene":
				if not v is String: return false
			_: return false
	return true
