extends "res://start.gd"
## Test (godot --headless --path godot res://ci/start_erneut_test.tscn -- inhalte): Zeitgrenze beim Start (Build 2.1). Ein Server, der nie antwortet
## (Port 18773, startet der Test selbst über python3), lässt den Inhalte-Abgleich hängen → nach start.zeitgrenze erscheint
## „Die Verbindung ist gerade langsam“; „Erneut versuchen“ startet neu, „Ohne Update weiter“ geht sofort mit dem letzten guten Stand weiter.
var fehler := 0
var _pid := -1
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	_pid = OS.create_process("python3", ["-c", "import socket,time\ns=socket.socket();s.setsockopt(socket.SOL_SOCKET,socket.SO_REUSEADDR,1);s.bind(('127.0.0.1',18773));s.listen(8)\nc=[]\nwhile True: c.append(s.accept()[0])"])
	await get_tree().create_timer(0.8).timeout
	Werte.setzen({"start": {"zeitgrenze": 1.0}})
	var b0 := Inhalte.basis
	Inhalte.basis = "http://127.0.0.1:18773"
	if Inhalte.plattform == "":
		Inhalte.plattform = "test"
	_pruef(Inhalte.aktiv(), "Inhalte aktiv (hängender Server)")
	var z := {"fertig": false, "t": 0}
	var lauf := func():
		await _inhalte_laden()
		z["fertig"] = true
	var t0 := Time.get_ticks_msec()
	lauf.call()
	await get_tree().create_timer(0.5).timeout
	_pruef(_haenger_cl == null, "vor der Zeitgrenze keine Meldung")
	await get_tree().create_timer(1.0).timeout
	_pruef(_haenger_cl != null and _haenger_cl.get_node_or_null("Nochmal") != null and _haenger_cl.get_node_or_null("Weiter") != null, "nach der Zeitgrenze: Meldung mit „Erneut versuchen“ und „Ohne Update weiter“")
	if _haenger_cl != null:
		(_haenger_cl.get_node("Nochmal") as Button).pressed.emit()
	await get_tree().create_timer(0.4).timeout
	_pruef(not z["fertig"] and _haenger_cl == null, "„Erneut versuchen“: Meldung weg, neuer Versuch läuft")
	# Der erste Abbruch lädt die Paketwerte neu. Dieselbe Testfrist auch für Versuch zwei verwenden.
	Werte.setzen({"start": {"zeitgrenze": 1.0}})
	await get_tree().create_timer(1.3).timeout
	_pruef(_haenger_cl != null, "hängt weiter: Meldung kommt wieder")
	var t1 := Time.get_ticks_msec()
	if _haenger_cl != null:
		(_haenger_cl.get_node("Weiter") as Button).pressed.emit()
	while not z["fertig"] and Time.get_ticks_msec() - t1 < 3000:
		await get_tree().process_frame
	_pruef(z["fertig"] and Time.get_ticks_msec() - t1 < 1000, "„Ohne Update weiter“: Start geht sofort weiter (%d ms)" % (Time.get_ticks_msec() - t1))
	_pruef(Inhalte.letzter_fehler == "abgebrochen" and not Inhalte.abbruch, "letzter guter Stand bleibt (Fehler „abgebrochen“, Abbruch zurückgesetzt)")
	_pruef(_haenger_cl == null, "Meldung danach weg")
	print("gesamt %.1f s" % ((Time.get_ticks_msec() - t0) / 1000.0))
	Inhalte.basis = b0
	Werte.setzen(null)
	if _pid > 0:
		OS.kill(_pid)
	print("START_ERNEUT: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
