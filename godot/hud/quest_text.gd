class_name QuestText
## Texte zum Questfenster aus dem Stand der Quest – Port von questbau.ts (questlog, erledigteSchritte, einsetzen/fortschritt).
## Texte: hud/daten/quest_texte.json (erzeugt von hud/werkzeug/quest_texte.mjs), Logik/Stand: NetzQuestlogik.lage + Spielzustand.quests_roh + netz/quests.json (Netz.quests_daten()).

static var _texte := {}

static func _laden() -> void:
	if not _texte.is_empty():
		return
	var f := FileAccess.open("res://hud/daten/quest_texte.json", FileAccess.READ)
	if f:
		var d = JSON.parse_string(f.get_as_text())
		if d is Dictionary:
			_texte = d

static func new_texte() -> Dictionary:
	_laden()
	return _texte

static func texte(id: String) -> Dictionary:
	_laden()
	return _texte.get(id, {})

## Daten für Spielzustand-unabhängige Tests: stand direkt mitgeben
static func _quest_netz(id: String) -> Dictionary:
	for q in Netz.quests_daten():
		if String(q.id) == id:
			return q
	return {}

static func _zaehler(qn: Dictionary, lage: Dictionary, id: String) -> int:
	var i := 0
	for st in qn.schritte:
		if st.has("anzahl"):
			if String(st.id) == id:
				return int((lage["z"] as Array)[i]) if i < (lage["z"] as Array).size() else 0
			i += 1
	return 0

static func _bit(qn: Dictionary, id: String) -> int:
	for i in qn.schritte.size():
		if String(qn.schritte[i].id) == id:
			return 1 << i
	return 0

static func _fortschritt(qt: Dictionary, qn: Dictionary, lage: Dictionary, id: String) -> String:
	for st in qt.get("schritte", []):
		if String(st.id) == id and st.has("anzahl"):
			return "%d/%d" % [_zaehler(qn, lage, id), int(st.anzahl)]
	var gruppe: Array = (qt.get("schritte", []) as Array).filter(func(x): return String(x.get("gruppe", "")) == id)
	var fertig := 0
	for x in gruppe:
		if (int(lage["bits"]) & _bit(qn, String(x.id))) != 0:
			fertig += 1
	return "%d/%d" % [fertig, gruppe.size()]

static func einsetzen(qt: Dictionary, qn: Dictionary, lage: Dictionary, text: String) -> String:
	var re := RegEx.create_from_string("\\{n:([a-z0-9_]+)\\}")
	var aus := text
	for m in re.search_all(text):
		aus = aus.replace(m.get_string(0), _fortschritt(qt, qn, lage, m.get_string(1)))
	return aus.replace("{reihe}", "")

## Der Satz „Was jetzt?“ (questlog): alle gerade möglichen Schritte, eine Gruppe als ein Satz
static func jetzt(id: String, stand: String) -> String:
	var qt := texte(id)
	var qn := _quest_netz(id)
	if qt.is_empty() or qn.is_empty():
		return ""
	var lage := NetzQuestlogik.lage(qn, stand)
	var log: Dictionary = qt.get("log", {})
	if lage["phase"] == "neu":
		return String(log.get("angeboten", "")) if lage.get("angeboten", false) and String(log.get("angeboten", "")) != "" else String(log.get("neu", ""))
	if lage["phase"] == "fertig":
		return String(log.get("fertig", ""))
	var alle: int = (1 << (qn.schritte as Array).size()) - 1
	if int(lage["bits"]) == alle:
		return einsetzen(qt, qn, lage, String(log.get("abgabe", "")))
	var gesehen := {}
	var saetze: Array = []
	for st in qt.get("schritte", []):
		if not NetzQuestlogik.moeglich(qn, stand, String(st.id)):
			continue
		var g := String(st.get("gruppe", ""))
		if g != "":
			if gesehen.has(g):
				continue
			gesehen[g] = true
		var t := einsetzen(qt, qn, lage, String(st.get("log", "")))
		if not saetze.has(t):
			saetze.append(t)
	return " ".join(saetze) if not saetze.is_empty() else einsetzen(qt, qn, lage, String(log.get("abgabe", "")))

## Erledigte Schritte (Text, in Reihenfolge; eine Gruppe zählt, wenn sie ganz erledigt ist)
static func erledigt(id: String, stand: String) -> Array:
	var qt := texte(id)
	var qn := _quest_netz(id)
	var aus: Array = []
	if qt.is_empty() or qn.is_empty():
		return aus
	var lage := NetzQuestlogik.lage(qn, stand)
	if lage["phase"] == "neu":
		return aus
	var schritte: Array = qt.get("schritte", [])
	for x in schritte:
		var fertig := (int(lage["bits"]) & _bit(qn, String(x.id))) != 0
		var g := String(x.get("gruppe", ""))
		if fertig and g != "":
			fertig = schritte.filter(func(y): return String(y.get("gruppe", "")) == g).all(func(y): return (int(lage["bits"]) & _bit(qn, String(y.id))) != 0)
		if fertig and not aus.has(String(x.text)):
			aus.append(String(x.text))
	return aus
