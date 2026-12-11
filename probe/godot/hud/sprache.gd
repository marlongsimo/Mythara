class_name Tx
## Texte: Deutsch ist der Schlüssel (wie shared/sprache), Englisch aus res://hud/texte_en.json.
## Fehlt die englische Fassung, erscheint der deutsche Satz. Platzhalter {1}, {2} …
static var _en: Dictionary = {}
static var _geladen := false

static func _laden() -> void:
	_geladen = true
	var f := FileAccess.open("res://hud/texte_en.json", FileAccess.READ)
	if f:
		var d = JSON.parse_string(f.get_as_text())
		if d is Dictionary:
			_en = d

static func t(de: String, a: Array = []) -> String:
	if not _geladen:
		_laden()
	var s := de
	if Einstellungen.sprache == "en" and _en.has(de):
		s = String(_en[de])
	for i in a.size():
		s = s.replace("{%d}" % (i + 1), str(a[i]))
	return s
