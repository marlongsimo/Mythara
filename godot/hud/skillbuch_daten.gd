class_name SkillbuchDaten
## Inhalt des Skillbuchs je Skill (Original: skillfuehrer.ts reiter()/kampfFreischaltungen(), Daten aus shared/berufe.ts und shared/gegenstaende.ts).
## Liest res://hud/daten/skillbuch.json: {"skills": {<skill>: {"reiter": [{"name", "zeilen": [{"level", "bild", "name", "text"}]}], "info": [wofuer, so_steigst_du_auf]}}}.
## Fehlt die Datei oder der Skill, bleibt das Skillbuch ohne Reiter (nur Kopf). Besitzer: HUD.
static var _d: Dictionary = {}
static var _geladen := false

static func _laden() -> void:
	_geladen = true
	var f := FileAccess.open("res://hud/daten/skillbuch.json", FileAccess.READ)
	if f:
		var j = JSON.parse_string(f.get_as_text())
		if j is Dictionary:
			_d = j.get("skills", {})

static func reiter(k: String) -> Array:
	if not _geladen:
		_laden()
	var e = _d.get(k, {})
	var out: Array = []
	if not (e is Dictionary):
		return out
	for r in e.get("reiter", []):
		var zeilen: Array = []
		for z in r.get("zeilen", []):
			var zz: Dictionary = (z as Dictionary).duplicate()
			zz["bild"] = Bhl.ding_tex(String(z.get("g", "")))     # Gegenstandsbild wie im Rucksack
			zeilen.append(zz)
		out.append({"name": r.get("name", ""), "zeilen": zeilen})
	return out

static func info(k: String) -> Array:
	if not _geladen:
		_laden()
	var e = _d.get(k, {})
	return e.get("info", []) if e is Dictionary else []
