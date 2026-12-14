class_name Tx
## Texte: Deutsch ist der Schlüssel (wie shared/sprache), Englisch aus res://hud/texte_en.json.
## Fehlt die englische Fassung, erscheint der deutsche Satz. Platzhalter {1}, {2} …
static var _en: Dictionary = {}
static var _geladen := false

static func _laden() -> void:
	_geladen = true
	# Hauptdatei plus alle Dateien in res://hud/texte/ (je Fenster eine, damit parallele Arbeit nicht kollidiert)
	var dateien := ["res://hud/texte_en.json"]
	var dir := DirAccess.open("res://hud/texte")
	if dir:
		for n in dir.get_files():
			if n.ends_with(".json"):
				dateien.append("res://hud/texte/" + n)
	for pfad in dateien:
		var f := FileAccess.open(pfad, FileAccess.READ)
		if f:
			var d = JSON.parse_string(f.get_as_text())
			if d is Dictionary:
				_en.merge(d, true)

static func t(de: String, a: Array = []) -> String:
	if not _geladen:
		_laden()
	var s := de
	if Einstellungen.sprache == "en" and _en.has(de):
		s = String(_en[de])
	for i in a.size():
		s = s.replace("{%d}" % (i + 1), str(a[i]))
	return s
