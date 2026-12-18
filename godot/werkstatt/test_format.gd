extends SceneTree
## Prüfung: Die Werkstatt schreibt unveränderte Weltdateien Zeichen für Zeichen gleich zurück (keine unnötigen Unterschiede im PR).
## Aufruf: godot --headless --path godot -s res://werkstatt/test_format.gd

const Quelle := preload("res://werkstatt/quelle.gd")

func _init() -> void:
	var q := Quelle.new()
	var dateien: Array = ["realtime/shared/holz_standorte.json", "realtime/shared/bergbau_standorte.json", "realtime/shared/seelenlicht_standorte.json", "realtime/shared/fanggruende.json", "realtime/shared/kochstellen.json", "realtime/welt/stationen_orte.json", "realtime/welt/kraeuter_standorte.json", "realtime/welt/orte_wegenetz.json", "realtime/welt/wegenetz.json", "realtime/welt/lager.json", "realtime/welt/gegnerplaetze.json"]
	for r in q.regionen():
		dateien.append("realtime/welt/regionen/%s/objekte.json" % r["id"])
		dateien.append("realtime/welt/regionen/%s/spiel.json" % r["id"])
	var gut := 0
	var schlecht: Array = []
	for p in dateien:
		var alt := q.text(p)
		if alt == "":
			continue
		var daten = JSON.parse_string(alt)
		var neu := Quelle.objekt_zeilen(daten, alt) if p.ends_with("stationen_orte.json") else Quelle.formatiert(daten, alt)
		if neu == alt:
			gut += 1
		else:
			var i := 0
			while i < mini(alt.length(), neu.length()) and alt[i] == neu[i]:
				i += 1
			schlecht.append("%s ab Zeichen %d: alt «%s» neu «%s»" % [p, i, alt.substr(maxi(0, i - 30), 60).c_escape(), neu.substr(maxi(0, i - 30), 60).c_escape()])
	# Höhenfelder (hoehen.json) wie hoehe.gd sie schreibt
	const Hoehe := preload("res://werkstatt/hoehe.gd")
	for r in q.regionen():
		var p := "realtime/welt/regionen/%s/hoehen.json" % r["id"]
		var alt := q.text(p)
		if alt == "":
			continue
		var j: Dictionary = JSON.parse_string(alt)
		var neu := Hoehe.text(alt, String(j["hinweis"]), j["werte"])
		if neu == alt:
			gut += 1
		else:
			schlecht.append("%s: alt %d Zeichen, neu %d" % [p, alt.length(), neu.length()])
	# npc_orte.json über npcs.gd schreiben (ein Eintrag je Zeile)
	if q.text("realtime/welt/npc_orte.json") != "":
		var N = load("res://werkstatt/npcs.gd").new(null)
		var alt := q.text("realtime/welt/npc_orte.json")
		N.orte = JSON.parse_string(alt)
		N._orte_schmutzig = true
		var schreib := FakeQuelle.new(q)
		N.w = FakeW.new(schreib)
		N._orte_speichern()
		print("FORMAT npc_orte.json ", "gleich" if schreib.letzter == alt else "VERSCHIEDEN")
		if schreib.letzter == alt:
			gut += 1
		else:
			var i := 0
			while i < mini(alt.length(), schreib.letzter.length()) and alt[i] == schreib.letzter[i]:
				i += 1
			schlecht.append("npc_orte.json ab Zeichen %d: alt «%s» neu «%s»" % [i, alt.substr(maxi(0, i - 30), 60).c_escape(), schreib.letzter.substr(maxi(0, i - 30), 60).c_escape()])
		N.free()
	print("FORMAT gleich: %d, verschieden: %d" % [gut, schlecht.size()])
	for s in schlecht.slice(0, 12):
		print("FORMAT ", s)
	quit(1 if not schlecht.is_empty() else 0)

class FakeQuelle:
	var q
	var letzter := ""
	func _init(echt) -> void:
		q = echt
	func text(p: String) -> String:
		return q.text(p)
	func schreiben(_p: String, inhalt: String, _g: String) -> void:
		letzter = inhalt

class FakeW:
	var quelle
	func _init(fq) -> void:
		quelle = fq
