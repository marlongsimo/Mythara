extends "res://hud/fenster_server.gd"
static func frei() -> bool: return true
## Lokales Hilfebuch. Die Daten dürfen nur bekannte Ansichten öffnen und nie Netzbefehle senden.
const DATEI := "res://netz/hilfe.json"
const ZIELE := {"rucksack": "inventar", "karte": "karte", "quests": "quests", "stil": "stil", "skills": "skills", "ausruestung": "ausruestung"}
var _seiten: Array = []
var _index := -1

static func pruefen(d) -> Array:
	if not d is Dictionary or d.get("version") != 1 or not d.get("seiten") is Array or d.seiten.size() > 32:
		return []
	var ids := {}
	for s in d.seiten:
		if not s is Dictionary or not s.get("id") is String or not s.id.is_valid_identifier() or ids.has(s.id):
			return []
		if not s.has("titel") or (not s.has("text") and not (s.has("pc") and s.has("handy"))):
			return []
		for feld in ["titel", "text", "pc", "handy", "hinweis"]:
			if s.has(feld) and (not s[feld] is String or s[feld].strip_edges().is_empty() or s[feld].length() > (90 if feld == "titel" else 600)):
				return []
		if s.has("ziel") and not ZIELE.has(s.ziel):
			return []
		ids[s.id] = true
	return d.seiten

static func laden() -> Array:
	if not FileAccess.file_exists(DATEI):
		return []
	return pruefen(JSON.parse_string(FileAccess.get_file_as_string(DATEI)))

func _ready() -> void:
	_seiten = laden()
	if _seiten.is_empty():
		for id in preload("res://hud/fenster_tipp.gd").TIPPS:
			_seiten.append(preload("res://hud/fenster_tipp.gd").TIPPS[id])
	daten = {"titel": "Spielhilfe | Game guide", "breite": "mittel", "teile": _inhalt()}
	super()

func _inhalt() -> Array:
	var teile := []
	if _index < 0:
		var hud := GhHilfe.hud_von(self)
		if hud != null and hud.get("lernen") != null and not hud.lernen.buch.is_empty():
			teile.append({"art":"knopf","id":"lernen","stil":"haupt","text":"Spiel lernen | Learn to play"})
			teile.append({"art":"trenner"})
		for i in _seiten.size():
			teile.append({"art": "knopf", "id": str(i), "text": _seiten[i].titel})
		return teile
	var s: Dictionary = _seiten[_index]
	teile.append({"art": "text", "text": "%d / %d" % [_index + 1, _seiten.size()], "fortschritt": float(_index + 1) / _seiten.size()})
	teile.append({"art": "text", "stil": "titel", "text": s.titel})
	teile.append({"art": "text", "text": s.get("handy" if DisplayServer.is_touchscreen_available() else "pc", s.get("text", ""))})
	if s.has("hinweis"):
		teile.append({"art": "text", "stil": "hinweis", "text": s.hinweis})
	if s.has("ziel"):
		teile.append({"art": "knopf", "stil": "haupt", "id": "ziel", "text": "Jetzt öffnen | Open now"})
	var nav := [{"art": "knopf", "id": "inhalt", "text": "Übersicht | Contents"}]
	if _index > 0:
		nav.append({"art": "knopf", "id": "vor", "text": "Zurück | Back"})
	if _index + 1 < _seiten.size():
		nav.append({"art": "knopf", "id": "weiter", "text": "Weiter | Next"})
	teile.append({"art": "reihe", "teile": nav})
	return teile

func knopf(kid: String, _zu_nachher: bool) -> void:
	match kid:
		"lernen":
			var hud := GhHilfe.hud_von(self)
			if hud != null:
				schliessen.emit()
				hud.fenster_oeffnen.call_deferred("lernmenue", "lernmenue")
			return
		"inhalt": _index = -1
		"weiter": _index = mini(_index + 1, _seiten.size() - 1)
		"vor": _index = maxi(0, _index - 1)
		"ziel":
			if _index >= 0 and _seiten[_index].has("ziel"):
				var ziel: String = _seiten[_index].ziel
				var hud := GhHilfe.hud_von(self)
				if hud != null:
					schliessen.emit()
					hud.fenster_oeffnen.call_deferred(ZIELE[ziel], ziel)
			return
		_:
			if not kid.is_valid_int() or int(kid) < 0 or int(kid) >= _seiten.size():
				return
			_index = int(kid)
	daten.teile = _inhalt()
	_bauen()

func _zu(_melden: bool) -> void:
	schliessen.emit()
