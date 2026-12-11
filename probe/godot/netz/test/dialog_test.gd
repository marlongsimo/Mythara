extends Node
## Headless-Test Gespräch/Quests/Laden/Bank (live: Ankerholm, Kapitänin Telse Brack).
## Start: GT_NAME=… GT_PW=… godot --headless --path . res://netz/test/dialog_test.tscn -- --server=… [--npc=telse_brack,5838,3303.5]
var _t := 0.0
var _schritt := 0
var _ab := 0.0
var _fertig := false
var _dialoge := 0
var _antwort := ""
var _quests := 0
var _system: Array = []

func _ready() -> void:
	Spielzustand.chat_neu.connect(func(z): if z.kanal == "system": _system.append(z.text); print("system: ", z.text))
	Spielzustand.dialog_neu.connect(func(m):
		_dialoge += 1
		print("dialog: ", JSON.stringify(m).substr(0, 300))
		var d = m.get("dialog", {})
		if d is Dictionary and d.get("antworten") is Array and d.antworten.size(): _antwort = String(d.antworten[0].get("id", "")))
	Spielzustand.quests_geaendert.connect(func(): _quests += 1)
	await Netz.anmelden(OS.get_environment("GT_NAME"), OS.get_environment("GT_PW"))
	Netz.beitreten()

func _process(dt: float) -> void:
	if _fertig: return
	_t += dt
	if Spielzustand.verbindung != "im_spiel" or Spielzustand.held.is_empty():
		if _t > 30.0: _ende(1)
		return
	var a := "telse_brack,5838,3303.5"
	for x in OS.get_cmdline_user_args(): if x.begins_with("--npc="): a = x.substr(6)
	var t := a.split(",")
	match _schritt:
		0:
			print("Quests: ", Spielzustand.quests.size(), " Stände, Punkte ", Spielzustand.questpunkte)
			Netz.npc_ansprechen(t[0], Vector2(float(t[1]), float(t[2]))); _schritt = 1; _ab = _t
		1:
			if _dialoge > 0 and _t - _ab > 2.0:
				if _antwort != "": print("antworte ", _antwort); Netz.dialog_antwort(t[0], _antwort)
				_schritt = 2; _ab = _t
			elif _t - _ab > 25.0: _schritt = 2; _ab = _t
		2:
			if _t - _ab > 3.0:
				Netz.laden_kaufen("waffen", "holzbeil_training"); Netz.bank_bitten({"tat": "alles", "was": "rucksack"}); _schritt = 3; _ab = _t
		3:
			if _t - _ab > 3.0:
				var ok_d := _dialoge > 0
				var ok_q := Spielzustand.quests.size() > 0
				var ok_lb := _system.size() >= 2
				print(("✓ " if ok_d else "✗ ") + "Gespräch: %d Nachrichten" % _dialoge)
				print(("✓ " if ok_q else "✗ ") + "Quest-Stände: %d, Punkte %d, Änderungen %d" % [Spielzustand.quests.size(), Spielzustand.questpunkte, _quests])
				print(("✓ " if ok_lb else "✗ ") + "Laden und Bank beantwortet")
				_ende(0 if ok_d and ok_q and ok_lb else 1)

func _ende(code: int) -> void:
	_fertig = true
	Netz._kanal({"t": "abreise", "tp": false})
	await get_tree().create_timer(0.5).timeout
	Netz.abmelden()
	await get_tree().create_timer(0.3).timeout
	get_tree().quit(code)
