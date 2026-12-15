extends Node
## Ausgänge und Boss-Instanzen (Paket 4) live gegen den Server mit FRISCHEM Testkonto (am Ende gelöscht).
## Start: godot --headless --path . res://netz/test/bossinstanz_test.tscn -- --server=ws://localhost:8788/r1   (relais.mjs läuft)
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

func _ready() -> void:
	# offline: Daten und Schalter
	var I := Netz.instanzen()
	_pruef(I.size() >= 8 and I[0].has("feld") and I[0].has("tod_instanz"), "%d Instanzen, Beispiel: %s" % [I.size(), str(I[0].get("id", ""))])
	var fm := {}
	for x in I:
		if x.id == "federmutter_kammer": fm = x
	_pruef(not fm.is_empty() and fm.danach == "federmutter_danach", "Federmutter-Kammer: danach = %s, Eintritt %s, Tod %s/%s" % [fm.get("danach"), fm.get("eintritt"), fm.get("tod_oeffentlich"), fm.get("tod_instanz")])
	var mitte := Vector2((fm.feld[0] + fm.feld[2]) / 2.0, (fm.feld[1] + fm.feld[3]) / 2.0)
	_pruef(Netz.boss_eingang(mitte).is_empty() and not Netz.schalter_an("federmutter_danach"), "ohne Quest: kein Boss-Eingang, Schalter aus")
	var qid := ""
	for q in Netz.quests_daten():
		if q.get("schalter", {}).has("federmutter_danach"): qid = q.id
	_pruef(qid != "", "Quest mit dem Schalter federmutter_danach: %s" % qid)
	Netz._quest_roh = {qid: "fertig"}
	_pruef(Netz.schalter_an("federmutter_danach") and Netz.boss_eingang(mitte).get("id", "") == "federmutter_kammer", "Quest fertig: Schalter an, Boss-Eingang vor der Kammer")
	_pruef(Netz.boss_eingang(Vector2(10, 10)).is_empty(), "Boss-Eingang weit weg: nichts")
	_pruef(Netz.instanz_bei(mitte).get("id", "") == "federmutter_kammer" and Netz.instanz_bei(Vector2(10, 10)).is_empty(), "instanz_bei: in der Kammer ja, weit weg nein")
	Netz._quest_roh = {}
	# Ausgang-Ziele (offline Prüfung der Rückgabe)
	_pruef(not Netz.ausgang({"art": "kampf", "ort": "x", "kampf": "y"}) and not Netz.ausgang({"art": "welt", "region": "gibt_es_nicht", "x": 1, "y": 1}), "Ausgang: Kampagnen-Ziele und unbekannte Regionen springen nicht")
	# live
	await Konto.registrieren(_name, _pw)
	Netz.held_erstellen({"aussehen": {"g": "frau", "frisur": "pferdeschwanz", "bart": "ohne", "haar": "dunkelbraun", "haut": "hell"}, "waffe": "bogen"})
	_pruef(await _warte(func(): return Spielzustand.verbindung == "im_spiel" and not Spielzustand.held.is_empty(), 30.0), "im Spiel")
	await get_tree().create_timer(1.0).timeout
	# Boss-Wahl ohne die Quest: der Server lehnt ab
	var erg := [null]
	Spielzustand.boss_wahl_ergebnis.connect(func(id, ok, text): erg[0] = [id, ok, text])
	var ok: bool = await Netz.boss_wahl("federmutter_kammer", "oeffentlich")
	_pruef(not ok and erg[0] != null and erg[0][1] == false, "Boss-Wahl ohne Quest abgelehnt: %s" % str(erg[0]))
	_pruef(Netz.boss_wahl_zuletzt("federmutter_kammer") == "", "nichts gemerkt")
	# Ausgang: Sprung in die Waldmark (Startplatz 23,5 / 18,25)
	var vorher: Vector2 = Spielzustand.held.pos
	var sprung := Netz.ausgang({"art": "welt", "region": "waldmark", "x": 23.5, "y": 18.25})
	_pruef(sprung, "ausgang(waldmark) springt")
	var ziel := Vector2(6423.5 - 6400.0, 6418.25 - 6400.0)
	var da := await _warte(func(): return Spielzustand.verbindung == "im_spiel" and not Spielzustand.held.is_empty() and Spielzustand.held.pos.distance_to(ziel) < 4.0, 20.0)
	print("Held vorher %s, jetzt %s, Ziel %s" % [str(vorher), str(Spielzustand.held.get("pos", "?")), str(ziel)])
	_pruef(da, "Held steht nach dem Sprung am Ziel")
	# „ohne Frage“ merken
	_pruef(not Netz.boss_ohne_frage("federmutter_kammer"), "ohne Frage: anfangs nein")
	Netz.boss_ohne_frage_merken("federmutter_kammer")
	_pruef(Netz.boss_ohne_frage("federmutter_kammer"), "ohne Frage: gemerkt")
	var cf := ConfigFile.new(); cf.load("user://netz.cfg"); cf.set_value("boss", "ohne_frage", []); cf.save("user://netz.cfg")
	await Netz.konto_loeschen(_pw)
	_pruef(Spielzustand.konto == null and not Konto.angemeldet(), "Testkonto gelöscht")
	_ende()

func _ende() -> void:
	print("Ergebnis: %d Fehler" % _fehler)
	await get_tree().create_timer(0.3).timeout
	get_tree().quit(1 if _fehler else 0)
