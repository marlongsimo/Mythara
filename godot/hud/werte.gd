class_name Werte
## Nachladbare Einstellwerte (Wunsch des Nutzers 16.12.: Kleinigkeiten ohne neuen App-Build ändern). Quelle: res://netz/einstellungen.json
## (Paket „client_daten“, kommt über das Nachladen). Schlüssel mit Punkten („tipp.npc“); fehlt die Datei oder der Schlüssel, gilt der Standardwert
## im Code (Rückfall). ci/werte_test.gd prüft, dass jeder im Code benutzte Schlüssel in der Datei steht und denselben Standardwert hat.
## Benutzung: Werte.zahl("tipp.npc", 60.0) · Werte.an("ui.grotte_leiste", true) · Werte.wert("haltung.Stab", {})

static var _d = null

static func _daten() -> Dictionary:
	if _d == null:
		_d = {}
		if FileAccess.file_exists("res://netz/einstellungen.json"):
			var j = JSON.parse_string(FileAccess.get_file_as_string("res://netz/einstellungen.json"))
			if j is Dictionary:
				_d = j
	return _d

## Nur für Tests: Werte neu lesen bzw. vorgeben
static func setzen(d) -> void:
	_d = d

## Wert unter dem Pfad „a.b.c“ oder standard
static func wert(pfad: String, standard = null):
	var cur = _daten()
	for teil in pfad.split("."):
		if cur is Dictionary and (cur as Dictionary).has(teil):
			cur = cur[teil]
		else:
			return standard
	return cur

static func zahl(pfad: String, standard: float) -> float:
	var v = wert(pfad, standard)
	return float(v) if (v is float or v is int) else standard

static func ganz(pfad: String, standard: int) -> int:
	var v = wert(pfad, standard)
	return int(v) if (v is float or v is int) else standard

static func an(pfad: String, standard: bool) -> bool:
	var v = wert(pfad, standard)
	return bool(v) if v is bool else standard

static func liste(pfad: String, standard: Array) -> Array:
	var v = wert(pfad, standard)
	return v if v is Array else standard

static func tabelle(pfad: String, standard: Dictionary) -> Dictionary:
	var v = wert(pfad, standard)
	return v if v is Dictionary else standard
