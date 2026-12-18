class_name NetzQuestlogik
## Questmarker und Questobjekte aus den Quest-Ständen des Servers – 1:1 wie realtime/shared/questbau.ts (lage, moeglich, zeichen, zeichenAlle, objektLage, gilt).
## Daten: netz/quests.json (erzeugt von netz/werkzeug/quests.mjs). Bedingungen, die der Client nicht kennt (Inventar, Skills …), gelten wie im Web als nicht erfüllt.

## Lage einer Quest aus dem Stand: {phase: "neu"|"laeuft"|"fertig", bits, z: Array, angeboten, abholen}
static func lage(q: Dictionary, s: String) -> Dictionary:
	var zs: Array = q.schritte.filter(func(x): return x.has("anzahl"))
	var alle: int = (1 << q.schritte.size()) - 1
	var leer: Array = []
	leer.resize(zs.size()); leer.fill(0)
	if s == "fertig" or s == "abholbereit":
		return {"phase": "fertig", "bits": alle, "z": zs.map(func(x): return int(x.anzahl)), "angeboten": true, "abholen": s == "abholbereit"}
	if s == "angeboten":
		return {"phase": "neu", "bits": 0, "z": leer, "angeboten": true}
	var m := RegEx.create_from_string("^auftrag_(\\d{1,10})((?:_\\d{1,4})*)(?:_r(\\d{1,4}))?$").search(s)
	if m:
		var b := int(m.get_string(1))
		var teile: Array = m.get_string(2).substr(1).split("_", false) if m.get_string(2) != "" else []
		if b <= alle and teile.size() <= zs.size():
			var z: Array = []
			for i in zs.size():
				z.append(mini(int(teile[i]) if i < teile.size() else 0, int(zs[i].anzahl)))
			return {"phase": "laeuft", "bits": b, "z": z, "angeboten": true}
	return {"phase": "neu", "bits": 0, "z": leer, "angeboten": false}

static func _bit(q: Dictionary, id: String) -> int:
	for i in q.schritte.size():
		if q.schritte[i].id == id:
			return 1 << i
	return 0

static func moeglich(q: Dictionary, s: String, id: String) -> bool:
	var l: Dictionary = lage(q, s)
	var S = null
	for x in q.schritte:
		if x.id == id: S = x
	if S == null or l.phase != "laeuft" or (l.bits & _bit(q, id)):
		return false
	for n in S.nach:
		if (l.bits & _bit(q, n)) == 0:
			return false
	return true

static func erledigt(q: Dictionary, s: String, id: String) -> bool:
	return (lage(q, s).bits & _bit(q, id)) != 0

## Zeichen einer Quest über einer Figur: "!" | "?" | ""
static func zeichen(q: Dictionary, s: String, npc: String) -> String:
	var l: Dictionary = lage(q, s)
	if l.phase == "neu":
		return "!" if npc == q.geber else ""
	if l.phase == "fertig":
		return ""
	if l.bits == (1 << q.schritte.size()) - 1:
		return "?" if npc == q.abgabe else ""
	for x in q.schritte:
		if moeglich(q, s, x.id) and npc in x.bei:
			return "!"
	return ""

## Zeichen über einer Figur aus allen Quests: „?“ vor „!“; zaehlt(q) wie im Web (verfolgt, Einführung noch neu …)
static func zeichen_alle(liste: Array, stand: Callable, npc: String, zaehlt: Callable) -> String:
	var aus := ""
	for q in liste:
		if not (npc in q.figuren) or not zaehlt.call(q):
			continue
		var z: String = zeichen(q, stand.call(q.id), npc)
		if z == "?":
			return "?"
		if z != "":
			aus = z
	return aus

## Bedingung (nur die Teile, die der Client kennt; „mehr“ = weitere Bedingungen → wie im Web ohne Kontext: gilt nicht)
static func gilt(q: Dictionary, s: String, b) -> bool:
	if not (b is Dictionary) or b.is_empty():
		return true
	if b.get("mehr", false):
		return false
	var l: Dictionary = lage(q, s)
	if b.has("phase") and not (l.phase in b.phase): return false
	if b.has("angeboten") and b.angeboten != l.angeboten: return false
	if b.has("erledigt") and not b.erledigt.all(func(id): return (l.bits & _bit(q, id)) != 0): return false
	if b.has("offen") and not b.offen.all(func(id): return (l.bits & _bit(q, id)) == 0): return false
	if b.has("alle") and b.alle != (l.bits == (1 << q.schritte.size()) - 1): return false
	return true

## Schalter dieser Quest für diesen Stand (shared/questbau.ts schalter): true, wenn irgendeine seiner Bedingungen gilt; false, wenn die Quest ihn nicht kennt
static func schalter(q: Dictionary, s: String, id: String) -> bool:
	var B = q.get("schalter", {}).get(id)
	if not (B is Array):
		return false
	for b in B:
		if gilt(q, s, b):
			return true
	return false

## Zustand eines Questobjekts: {weg (aufgehoben), heil (repariert), leuchtet (jetzt dran)}
static func objekt_lage(q: Dictionary, s: String, O: Dictionary) -> Dictionary:
	var S = null
	for x in q.schritte:
		if x.get("objekt", "") == O.id: S = x
	var fertig: bool = lage(q, s).phase == "fertig"
	var heil := false
	for b in O.heil:
		if gilt(q, s, b): heil = true
	return {"weg": O.tat == "aufheben" and (fertig or (S != null and erledigt(q, s, S.id))), "heil": heil, "leuchtet": S != null and moeglich(q, s, S.id)}
