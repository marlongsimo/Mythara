extends SceneTree
# godot --headless --path godot -s ci/hilfe_test.gd
var fehler := 0

func _initialize() -> void:
	call_deferred("_test")

func _pruefe(ok: bool, text: String) -> void:
	if not ok:
		push_error(text)
		fehler += 1

func _test() -> void:
	var H = load("res://hud/fenster_hilfe.gd")
	var seiten: Array = H.laden()
	_pruefe(seiten.size() >= 2, "Hilfeseiten laden")
	for falsch in [{"ziel":"admin"}, {"handy": 2}, {"titel":null}, {"id":"../x"}]:
		_pruefe(H.pruefen({"version":1,"seiten":[{"titel":"Test","text":"T","id":"a"}.merged(falsch, true)]}).is_empty(), str(falsch))
	var z = load("res://hud/test/fenster_zeigen.tscn").instantiate()
	root.add_child(z)
	await create_timer(1.35).timeout  # Minikartenprüfung des HUD (1,2 s) abwarten
	var hud = z._hud
	hud.fenster_oeffnen("einstellungen", "einstellungen")
	await process_frame
	var hilfe = hud._fenster_rf.find_children("*", "Button", true, false).filter(func(b): return b.text in ["Hilfe", "Help"])
	_pruefe(hilfe.size() == 1, "Hilfe in Einstellungen")
	hilfe[0].pressed.emit()
	await process_frame
	await process_frame
	var w = hud._fenster_rf
	_pruefe(hud._offen == "hilfe", "Hilfefenster geöffnet")
	w.knopf("0", false)
	await process_frame
	_pruefe(w.find_children("*", "ProgressBar", true, false).size() == 1, "Fortschritt")
	w.knopf("weiter", false)
	_pruefe(w._index == 1, "Nächste Seite")
	w.knopf("vor", false)
	_pruefe(w._index == 0, "Vorige Seite")
	var i := seiten.find_custom(func(s): return s.get("ziel") == "rucksack")
	w.knopf(str(i), false)
	w.knopf("ziel", false)
	await process_frame
	await process_frame
	_pruefe(hud._offen == "rucksack", "Rucksack über die Spielhilfe geöffnet")
	var probe: Dictionary = load("res://hud/fenster_server.gd").testdaten("")
	probe.teile[2].wahl = true
	probe.teile[2].gewaehlt = "ankerholm"
	hud.fenster_oeffnen("server", "server:probe", probe)
	var f = hud._fenster_rf
	f._eingaben.anzahl.feld.text = "3"
	var knoepfe = f.find_children("*", "Button", true, false).filter(func(b): return b.text == "Kielmund")
	_pruefe(f.werte().ziel == "ankerholm", "Auswahl beim Zurückblättern")
	knoepfe[0].pressed.emit()
	_pruefe(f.werte().ziel == "kielmund" and f.werte().anzahl == 3, "Auswahl erhält die Eingabe")
	z.aufraeumen()
	await process_frame
	await create_timer(0.5).timeout
	print("HILFE: ", "ok" if not fehler else "FEHLER")
	quit(fehler)
