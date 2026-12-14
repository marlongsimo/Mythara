extends Node
## Live-Test Questmarker, Questobjekte, Schiff/Fähre mit frischem Konto (am Ende gelöscht).
var _name := "GT" + str(randi() % 900000 + 100000)
var _pw := "t-" + str(randi()) + "-" + str(randi())
var _fehler := 0

func _pruef(ok: bool, text: String) -> void:
	print(("✓ " if ok else "✗ ") + text)
	if not ok: _fehler += 1

func _warte(bed: Callable, s: float) -> bool:
	var t := 0.0
	while not bed.call() and t < s:
		await get_tree().process_frame
		t += get_process_delta_time()
	return bed.call()

func _marker() -> String:
	var aus := []
	for id in ["telse_brack", "merle_haff", "arvid_thorn", "hauke_morn"]: aus.append("%s:%s" % [id, Netz.quest_marker(id)])
	return ", ".join(aus)

func _ready() -> void:
	Spielzustand.chat_neu.connect(func(z): if z.kanal == "system": print("system: ", z.text))
	var reise: Array = []
	Spielzustand.reise_ereignis.connect(func(e): reise.append(e); print("reise: ", e))
	var dialog: Array = []
	Spielzustand.dialog_neu.connect(func(m): dialog.append(m))
	await Konto.registrieren(_name, _pw)
	Netz.held_erstellen({"aussehen": {"g": "frau", "frisur": "bob", "bart": "ohne", "haar": "schwarz", "haut": "oliv"}, "waffe": "stab"})
	await _warte(func(): return Spielzustand.verbindung == "im_spiel" and not Spielzustand.held.is_empty() and Spielzustand.quests.size() > 0, 30.0)
	var m0 := _marker()
	print("Marker vorher: ", m0)
	_pruef(Netz.quest_marker("telse_brack") == "!", "Telse zeigt „!“ (Auftrag)")
	Netz.npc_ansprechen("telse_brack", Vector2(5838, 3303.5))
	await _warte(func(): return dialog.size() > 0, 15.0)
	var d = dialog[0].get("dialog", {}) if dialog.size() else {}
	if d is Dictionary and d.get("antworten") is Array and d.antworten.size():
		Netz.dialog_antwort("telse_brack", String(d.antworten[0].id))
	await _warte(func(): return Netz._stand("ankerholm_gestrandet") != "" and Netz._stand("ankerholm_gestrandet") != "angeboten", 10.0)
	print("Stand ankerholm_gestrandet: ", Netz._stand("ankerholm_gestrandet"), " · Marker nachher: ", _marker())
	_pruef(_marker() != m0, "Marker ändern sich mit dem Quest-Stand")
	var obj := Netz.quest_objekte().filter(func(o): return o.leuchtet)
	print("Questobjekte gesamt ", Netz.quest_objekte().size(), ", jetzt dran: ", obj.map(func(o): return "%s@%s(%s)" % [o.id, o.pos, o.tat]))
	Netz.schiff_ziele()
	Netz.faehre("graufurt")
	await _warte(func(): return reise.size() >= 2, 8.0)
	_pruef(reise.size() >= 2 and reise.all(func(e): return e.tat == "nein"), "Schiff und Fähre vom Server beantwortet (hier kein Anleger/Kapitän)")
	Netz._kanal({"t": "abreise", "tp": false})
	await Netz.konto_loeschen(_pw)
	_pruef(Spielzustand.verbindung == "getrennt", "Testkonto gelöscht")
	print("Ergebnis: %d Fehler" % _fehler)
	get_tree().quit(1 if _fehler else 0)
