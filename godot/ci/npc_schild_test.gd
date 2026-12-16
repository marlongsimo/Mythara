extends Node
## Test (godot --headless --path godot res://ci/npc_schild_test.tscn): Schild/Eingang an einer Figur (Befund Build 114, Osthof/Waldmark: „Er verkauft Beile …
## (Dieser Zugang ist in der App noch nicht verfügbar.)“) – der Tipp redet mit der Figur statt nur den Text zu zeigen.
var fehler := 0
var gesprochen := ""
func npc_sprechen(id: String) -> bool:
	gesprochen = id
	return true
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1
func _ready() -> void:
	Spielzustand.npcs.clear()
	Netz._npcs_setzen()
	var o = load("res://skripte/orte.gd").new()
	o.haupt = self
	o.interaktionen = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/interaktionen.json"))
	var chat := [""]
	Spielzustand.chat_neu.connect(func(z): chat[0] = String(z.get("text", "")))
	for paar in [["handwerker_laden", "laden_handwerker"], ["baecker_tuer", ""]]:
		var ia: Array = o.interaktionen.filter(func(e): return String(e[0]) == paar[0])[0]
		gesprochen = ""
		chat[0] = ""
		o._interaktion_tun(ia, Vector2(float(ia[2]) + 5.0, float(ia[3])))
		if paar[1] != "":
			_pruef(gesprochen == paar[1], "%s: redet mit %s (%s)" % [paar[0], paar[1], gesprochen])
		else:
			_pruef(gesprochen != "", "%s: redet mit der Figur davor (%s)" % [paar[0], gesprochen])
		_pruef(not chat[0].contains("noch nicht verfügbar"), "%s: kein „noch nicht verfügbar“" % paar[0])
	var hl: Array = o.interaktionen.filter(func(e): return String(e[0]) == "halle_tuer")[0]
	chat[0] = ""
	gesprochen = ""
	o._interaktion_tun(hl, Vector2(float(hl[2]) + 5.0, float(hl[3])))
	_pruef(gesprochen == "" and chat[0].begins_with("Die Heldenhalle") and not chat[0].contains("noch nicht verfügbar"), "Heldenhalle ohne Figur: nur der Text")
	o.free()
	print("NPC_SCHILD: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
