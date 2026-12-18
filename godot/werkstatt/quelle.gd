extends RefCounted
## Weltquellen der Werkstatt (realtime/welt/…): lesen, ändern, schreiben – NUR in den vorhandenen Formaten.
## Reihenfolge beim Lesen: 1. user://werkstatt/quelle/<pfad> (geholt mit „Aktualisieren“ oder schon bearbeitet),
## 2. res://werkstatt/welt_basis/<pfad> (Schnappschuss, den der Mac-Build mitliefert), 3. das Repo selbst (Entwicklung: godot/../<pfad>).
## Geänderte Dateien stehen in user://werkstatt/aenderungen.json (Pfad → Grund), bis „Veröffentlichen“ sie als PR schickt.

const CACHE := "user://werkstatt/quelle/"
const BASIS := "res://werkstatt/welt_basis/"
const AENDERUNGEN := "user://werkstatt/aenderungen.json"

const ZEITEN := "user://werkstatt/aenderungen_zeit.json"
const STAND := "user://werkstatt/stand.json"
const BASIS_STAND := "res://werkstatt/welt_basis/stand.json"

var geaendert := {}   ## Pfad (z. B. "realtime/welt/regionen/waldmark/objekte.json") -> Kurzbeschreibung
var zeiten := {}      ## Pfad -> Zeitpunkt der letzten Änderung (Unix-Sekunden); fehlt bei Änderungen von vor dem 15.12.
var start := 0.0      ## Start dieser Sitzung: ältere Änderungen sind „aus einer früheren Sitzung“

func _init() -> void:
	start = Time.get_unix_time_from_system()
	DirAccess.make_dir_recursive_absolute(CACHE)
	var t := _lesen_roh_aus(AENDERUNGEN)
	if t != "":
		var j = JSON.parse_string(t)
		if j is Dictionary:
			geaendert = j
	var z = JSON.parse_string(_lesen_roh_aus(ZEITEN)) if FileAccess.file_exists(ZEITEN) else null
	if z is Dictionary:
		zeiten = z
	_aufraeumen()

## Änderung aus dieser Sitzung? (sonst aus einer früheren – wird beim Veröffentlichen nicht vorausgewählt)
func aus_dieser_sitzung(pfad: String) -> bool:
	return float(zeiten.get(pfad, 0.0)) >= start

## Git-Kennung (Blob-sha) eines Textes – so lässt sich ohne Netz prüfen, ob er dem geholten Stand gleicht
static func blob_sha(inhalt: String) -> String:
	var b := inhalt.to_utf8_buffer()
	var h := HashingContext.new()
	h.start(HashingContext.HASH_SHA1)
	h.update(("blob %d" % b.size()).to_utf8_buffer())
	h.update(PackedByteArray([0]))
	h.update(b)
	return h.finish().hex_encode()

## Blob-sha der Datei im zuletzt geholten (bzw. mitgelieferten) Stand, "" wenn unbekannt
func _stand_sha(pfad: String) -> String:
	for d in [STAND, BASIS_STAND]:
		if FileAccess.file_exists(d):
			var j = JSON.parse_string(FileAccess.get_file_as_string(d))
			if j is Dictionary:
				return String((j.get("dateien", {}) as Dictionary).get(pfad, ""))
	return ""

## Gleicht der Text dem Stand, von dem aus bearbeitet wurde? Dann ist es keine Änderung.
func _wie_vorher(pfad: String, inhalt: String) -> bool:
	var s := _stand_sha(pfad)
	if s != "":
		return blob_sha(inhalt) == s
	return inhalt == _basis_text(pfad)

## Stand ohne eigene Änderung: mitgelieferter Schnappschuss, sonst das Repo
func _basis_text(pfad: String) -> String:
	var t := _lesen_roh_aus(BASIS + pfad)
	return t if t != "" else _lesen_roh_aus(repo_pfad(pfad))

## Einträge ohne echte Änderung entfernen (Datei gleicht dem mitgelieferten Stand, z. B. nach „Speichern“ ohne Änderung)
func _aufraeumen() -> void:
	var weg := false
	for pfad in geaendert.keys():
		if ist_binaer(pfad):
			continue   # Bilder: offene Änderung bleibt, bis sie veröffentlicht oder verworfen wird
		var c := _lesen_roh_aus(CACHE + pfad)
		if c == "" or _wie_vorher(pfad, c):
			geaendert.erase(pfad)
			zeiten.erase(pfad)
			weg = true
	if weg:
		_aenderungen_sichern()

## Bilder und andere Binärdateien: nicht als Text lesen/schreiben, beim Veröffentlichen als base64 senden
static func ist_binaer(pfad: String) -> bool:
	return pfad.get_extension().to_lower() in ["webp", "png", "jpg", "jpeg"]

## Inhalt einer Binärdatei (Zwischenspeicher, mitgeliefert, Repo) oder leer
func roh(pfad: String) -> PackedByteArray:
	for d in [CACHE + pfad, BASIS + pfad, repo_pfad(pfad)]:
		if d != "" and FileAccess.file_exists(d):
			return FileAccess.get_file_as_bytes(d)
	return PackedByteArray()

## Binärdatei in den Zwischenspeicher schreiben und für „Veröffentlichen“ merken
func schreiben_roh(pfad: String, inhalt: PackedByteArray, grund: String) -> void:
	var ziel := CACHE + pfad
	DirAccess.make_dir_recursive_absolute(ziel.get_base_dir())
	var f := FileAccess.open(ziel, FileAccess.WRITE)
	f.store_buffer(inhalt)
	f.close()
	geaendert[pfad] = grund
	zeiten[pfad] = Time.get_unix_time_from_system()
	_aenderungen_sichern()

## Pfad im Repo (godot/..) – nur in der Entwicklung vorhanden
static func repo_pfad(pfad: String) -> String:
	var g := ProjectSettings.globalize_path("res://")
	if g == "" or not g.begins_with("/"):
		return ""
	return g.path_join("..").simplify_path().path_join(pfad)

func _lesen_roh_aus(datei: String) -> String:
	if datei == "" or not FileAccess.file_exists(datei):
		return ""
	return FileAccess.get_file_as_string(datei)

## Woher eine Datei gerade kommt ("geholt", "mitgeliefert", "repo" oder "")
func herkunft(pfad: String) -> String:
	if FileAccess.file_exists(CACHE + pfad):
		return "geholt"
	if FileAccess.file_exists(BASIS + pfad):
		return "mitgeliefert"
	var r := repo_pfad(pfad)
	if r != "" and FileAccess.file_exists(r):
		return "repo"
	return ""

func text(pfad: String) -> String:
	for d in [CACHE + pfad, BASIS + pfad, repo_pfad(pfad)]:
		var t := _lesen_roh_aus(d)
		if t != "":
			return t
	return ""

func json(pfad: String) -> Variant:
	var t := text(pfad)
	if t == "":
		return null
	return JSON.parse_string(t)

func vorhanden(pfad: String) -> bool:
	return herkunft(pfad) != ""

## Schreibt in den Zwischenspeicher und merkt die Änderung für „Veröffentlichen“
func schreiben(pfad: String, inhalt: String, grund: String) -> void:
	if inhalt == text(pfad):
		return   # nichts geändert: nicht als „offen“ zählen
	var ziel := CACHE + pfad
	DirAccess.make_dir_recursive_absolute(ziel.get_base_dir())
	var f := FileAccess.open(ziel, FileAccess.WRITE)
	f.store_string(inhalt)
	f.close()
	if _wie_vorher(pfad, inhalt):
		# zurückgeändert (z. B. Rückgängig, Verschieben und zurück): keine offene Änderung mehr
		geaendert.erase(pfad)
		zeiten.erase(pfad)
	else:
		geaendert[pfad] = grund
		zeiten[pfad] = Time.get_unix_time_from_system()
	_aenderungen_sichern()

## Nach dem Veröffentlichen: die gesendeten Dateien aus der Liste nehmen (sie bleiben als neuer Stand im Zwischenspeicher);
## ohne Angabe alle. Nicht gesendete Änderungen bleiben offen.
func aenderungen_leeren(pfade: Array = []) -> void:
	if pfade.is_empty():
		geaendert.clear()
		zeiten.clear()
	for p in pfade:
		geaendert.erase(p)
		zeiten.erase(p)
	_aenderungen_sichern()

## Eine Änderung verwerfen: Datei aus dem Zwischenspeicher löschen, damit wieder der geholte/mitgelieferte Stand gilt
func verwerfen(pfad: String) -> void:
	if FileAccess.file_exists(CACHE + pfad):
		DirAccess.remove_absolute(CACHE + pfad)
	geaendert.erase(pfad)
	zeiten.erase(pfad)
	_aenderungen_sichern()

func _aenderungen_sichern() -> void:
	DirAccess.make_dir_recursive_absolute(AENDERUNGEN.get_base_dir())
	var f := FileAccess.open(AENDERUNGEN, FileAccess.WRITE)
	f.store_string(JSON.stringify(geaendert, " "))
	f.close()
	var z := FileAccess.open(ZEITEN, FileAccess.WRITE)
	z.store_string(JSON.stringify(zeiten))
	z.close()

## Alle Regionen (Ordner unter realtime/welt/regionen), die eine region.json haben
func regionen() -> Array:
	var namen := {}
	for d in [CACHE + "realtime/welt/regionen", BASIS + "realtime/welt/regionen", repo_pfad("realtime/welt/regionen")]:
		if d == "" or not DirAccess.dir_exists_absolute(d):
			continue
		for n in DirAccess.get_directories_at(d):
			namen[n] = true
	var aus: Array = []
	for n in namen:
		var r = json("realtime/welt/regionen/%s/region.json" % n)
		if r is Dictionary:
			aus.append(r)
	aus.sort_custom(func(a, b): return String(a.get("name", a["id"])).naturalnocasecmp_to(String(b.get("name", b["id"]))) < 0)
	return aus

# ───────────────────────── Schreiben im Stil der vorhandenen Dateien ─────────────────────────

## Zahl wie Python/JS: ganze Zahlen ohne „.0“, sonst höchstens 6 Nachkommastellen
static func zahl(v: float) -> String:
	if is_equal_approx(v, roundf(v)) and absf(v) < 1e15:
		return str(int(roundf(v)))
	return String.num(v, 6)

static func _kompakt(v: Variant) -> String:
	match typeof(v):
		TYPE_DICTIONARY:
			var teile: PackedStringArray = []
			for k in v:
				teile.append(JSON.stringify(String(k)) + ":" + _kompakt(v[k]))
			return "{" + ",".join(teile) + "}"
		TYPE_ARRAY:
			var teile: PackedStringArray = []
			for e in v:
				teile.append(_kompakt(e))
			return "[" + ",".join(teile) + "]"
		TYPE_FLOAT, TYPE_INT:
			return zahl(float(v))
		TYPE_NIL:
			return "null"
		TYPE_BOOL:
			return "true" if v else "false"
		_:
			return JSON.stringify(v)

## Liste mit einem Eintrag je Zeile (Stil von regionen/*/objekte.json): "[\n {…},\n {…}\n]\n".
## `alt` = bisheriger Dateiinhalt: unveränderte Einträge behalten ihre Zeile Zeichen für Zeichen (z. B. „358.0“ statt „358“).
static func liste_zeilen(liste: Array, alt := "") -> String:
	if liste.is_empty():
		return "[\n]\n"
	var bekannt := {}
	for z in alt.split("\n"):
		var t := z.strip_edges()
		if t.ends_with(","):
			t = t.substr(0, t.length() - 1)
		if t.begins_with("{"):
			var e = JSON.parse_string(t)
			if e is Dictionary:
				bekannt[_kompakt(e)] = z.substr(0, z.length() - 1) if z.ends_with(",") else z
	var zeilen: PackedStringArray = []
	for e in liste:
		var k := _kompakt(e)
		zeilen.append(bekannt.get(k, " " + k))
	return "[\n" + ",\n".join(zeilen) + "\n]\n"

## Zeilen, die sich nur durch „.0“ an einer Zahl unterscheiden, so lassen wie in der alten Datei (Python schreibt 6095.0, Godot 6095).
## Die Zeilen werden der Reihe nach zugeordnet (Suchfenster), damit gleiche Werte an anderer Stelle nicht verwechselt werden.
static func _nullen_wie_vorher(neu: String, alt: String) -> String:
	if alt == "":
		return neu
	var a := alt.split("\n")
	var n := neu.split("\n")
	var j := 0
	for i in n.size():
		var ende := mini(a.size(), j + 60)
		var ni := ""
		for k in range(j, ende):
			if a[k] == n[i]:
				j = k + 1
				break
			if ni == "":
				ni = _zahlen_glatt(n[i])
			if _zahlen_glatt(a[k]) == ni:
				n[i] = a[k]
				j = k + 1
				break
	return "\n".join(n)

static var _rx_zahl: RegEx
## Zeile mit vereinheitlichten Zahlen (6 Nachkommastellen, ohne „.0“) zum Vergleichen
static func _zahlen_glatt(z: String) -> String:
	if _rx_zahl == null:
		_rx_zahl = RegEx.create_from_string("-?\\d+\\.\\d+(e-?\\d+)?")
	var aus := ""
	var pos := 0
	for m in _rx_zahl.search_all(z):
		aus += z.substr(pos, m.get_start() - pos) + zahl(float(m.get_string()))
		pos = m.get_end()
	return aus + z.substr(pos)

## Objekt mit Gruppen „id → Eintrag“, ein Eintrag je Zeile (Stil von npc_orte.json und stationen_orte.json):
## {\n "hinweis": "…",\n "gruppe": {\n  "id": {…},\n  …\n },\n …\n}\n – unveränderte Zeilen bleiben Zeichen für Zeichen wie in `alt`.
static func objekt_zeilen(daten: Dictionary, alt: String) -> String:
	var bekannt := {}
	for z in alt.split("\n"):
		var t := z.strip_edges().trim_suffix(",")
		var i := t.find("\": ")
		if t.begins_with("\"") and i > 0 and (t.ends_with("}") or t.ends_with("]")):
			var e = JSON.parse_string(t.substr(i + 3))
			if e != null:
				bekannt[t.substr(0, i + 1) + _kompakt(e)] = z.strip_edges(true, false).trim_suffix(",")
	var teile: PackedStringArray = []
	for k in daten:
		var v = daten[k]
		var schluessel := JSON.stringify(String(k))
		if v is Dictionary and not v.is_empty() and (v.values() as Array).all(func(x): return x is Dictionary or x == null):
			var zeilen: PackedStringArray = []
			for id in v:
				var sid := JSON.stringify(String(id))
				zeilen.append("  " + String(bekannt.get(sid + _kompakt(v[id]), sid + ": " + _kompakt(v[id]))))   # null = gelöscht
			teile.append(" %s: {\n%s\n }" % [schluessel, ",\n".join(zeilen)])
		elif v is Dictionary:
			# einzelnes Objekt (z. B. "salon"): eine Zeile wie bei Systeme
			teile.append(" " + String(bekannt.get(schluessel + _kompakt(v), schluessel + ": " + _kompakt(v))))
		else:
			teile.append(" %s: %s" % [schluessel, python_json(v, 1, 1)])
	return "{\n" + ",\n".join(teile) + "\n}" + ("\n" if alt == "" or alt.ends_with("\n") else "")

## Wie Pythons json.dumps(x, indent=n, ensure_ascii=False)
static func python_json(v: Variant, einzug := 1, tiefe := 0) -> String:
	var e := " ".repeat(einzug * (tiefe + 1))
	var e0 := " ".repeat(einzug * tiefe)
	match typeof(v):
		TYPE_DICTIONARY:
			if (v as Dictionary).is_empty():
				return "{}"
			var teile: PackedStringArray = []
			for k in v:
				teile.append(e + JSON.stringify(String(k)) + ": " + python_json(v[k], einzug, tiefe + 1))
			return "{\n" + ",\n".join(teile) + "\n" + e0 + "}"
		TYPE_ARRAY:
			if (v as Array).is_empty():
				return "[]"
			var teile: PackedStringArray = []
			for x in v:
				teile.append(e + python_json(x, einzug, tiefe + 1))
			return "[\n" + ",\n".join(teile) + "\n" + e0 + "]"
		_:
			return _kompakt(v)

## Schreibt eine JSON-Datei im Stil der vorhandenen Datei (erkennt „eine Zeile je Eintrag“ bzw. Einrückung)
func json_schreiben(pfad: String, daten: Variant, grund: String) -> void:
	schreiben(pfad, formatiert(daten, text(pfad)), grund)

## Text einer JSON-Datei im Stil der bisherigen Datei `alt`
static func formatiert(daten: Variant, alt: String) -> String:
	if daten is Array and (alt.begins_with("[\n {") or alt.begins_with("[\n]") or alt == ""):
		return liste_zeilen(daten, alt)
	var einzug := 1
	if alt.begins_with("{\n  ") or alt.begins_with("[\n  "):
		einzug = 2
	elif alt.begins_with("{\n\"") or alt.begins_with("[\n{"):
		einzug = 0
	var inhalt := _nullen_wie_vorher(python_json(daten, einzug), alt)
	if alt.ends_with("\n"):
		inhalt += "\n"
	return inhalt
