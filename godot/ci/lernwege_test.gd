extends SceneTree
# Mit temporärem XDG_DATA_HOME ausführen, da lokaler Fortschritt gespeichert wird.
var fehler := 0

func _initialize() -> void:
	call_deferred("_test")

func _pruefe(ok: bool, text: String) -> void:
	if not ok:
		push_error(text)
		fehler += 1

func _test() -> void:
	var L = load("res://hud/lernwege.gd")
	var d = JSON.parse_string(FileAccess.get_file_as_string(L.DATEI))
	_pruefe(L.gueltig(d), "Vollständige Beispieldaten")
	var test = d.duplicate(true)
	for falsch in [{"aktion":"befehl","ziel":"teleport"}, {"aktion":"fenster","ziel":"admin"}, {"aktion":"seite","ziel":"unbekannt"}, {"aktion":"lernen","ziel":"falsch"}]:
		test.seiten.einstieg.teile[1] = {"art":"knopf","text":"Test"}.merged(falsch)
		_pruefe(not L.gueltig(test), str(falsch))
	test = d.duplicate(true)
	test.kurse.orientierung.schritte[0].bei = "gesendet"
	_pruefe(not L.gueltig(test), "Unbekanntes Signal")
	var z = load("res://hud/test/fenster_zeigen.tscn").instantiate()
	root.add_child(z)
	await create_timer(1.35).timeout  # Minikartenprüfung des HUD (1,2 s) abwarten
	var hud = z._hud
	var l = hud.lernen
	var spiel = root.get_node("Spielzustand")
	spiel.held.name = "test_lernwege_1"
	spiel.held_geaendert.emit()
	hud.fenster_oeffnen("hilfe","hilfe")
	hud._fenster_rf.knopf("lernen",false)
	await process_frame
	await process_frame
	_pruefe(hud._offen == "lernmenue", "Einstieg über Hilfe")
	hud._fenster_rf.knopf("2",false)
	_pruefe(hud._fenster_rf._seite == "werkzeuge", "Seitenwechsel")
	hud._fenster_rf.knopf("4",false)
	hud._fenster_rf.knopf("0",false)
	_pruefe(l.aktiv == "orientierung" and l._hinweis.visible, "Übung starten")
	spiel.sammel_melden({"tat":"start"})
	_pruefe(l.stand("orientierung") == 0, "Falsches Ereignis zählt nicht")
	hud.fenster_oeffnen("inventar","rucksack")
	_pruefe(l.stand("orientierung") == 1, "Rucksack geöffnet")
	l._hinweis.pressed.emit()
	hud._fenster_rf.knopf("pause",false)
	await hud.fenster_oeffnen("karte","karte")
	_pruefe(l.aktiv == "" and l.stand("orientierung") == 1, "Pausiert")
	spiel.held.name = "test_lernwege_2"
	spiel.held_geaendert.emit()
	_pruefe(l.stand("orientierung") == 0, "Zweiter Held")
	spiel.held.name = "test_lernwege_1"
	spiel.held_geaendert.emit()
	_pruefe(l.stand("orientierung") == 1, "Gespeicherten Stand geladen")
	l.starten("orientierung")
	hud.fenster_schliessen()
	await hud.fenster_oeffnen("karte","karte")
	spiel.dialog_neu.emit({"ende":true})
	_pruefe(l.stand("orientierung") == 2, "Gesprächsende zählt nicht")
	spiel.dialog_neu.emit({"text":"Hallo"})
	hud.fenster_oeffnen("quests","quests")
	_pruefe(l.stand("orientierung") == 4 and l.aktiv == "", "Erste Übung abgeschlossen")
	l.starten("handwerk")
	hud.fenster_oeffnen("skills","skills")
	spiel.sammel_melden({"tat":"start"})
	spiel.herstell_melden({"tat":"fertig","verbrannt":true})
	_pruefe(l.stand("handwerk") == 2, "Verbrannt zählt nicht")
	spiel.herstell_melden({"tat":"fertig"})
	hud.fenster_oeffnen("inventar","rucksack")
	_pruefe(l.stand("handwerk") == 4 and l.aktiv == "", "Handwerk abgeschlossen")
	l.starten("handwerk")
	_pruefe(l.stand("handwerk") == 0, "Wiederholen")
	hud.fenster_schliessen()
	z.aufraeumen()
	await process_frame
	await create_timer(0.5).timeout
	print("LERNWEGE: ", "ok" if not fehler else "FEHLER")
	quit(fehler)
