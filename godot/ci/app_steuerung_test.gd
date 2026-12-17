extends Node
## Test (godot --headless --path godot res://ci/app_steuerung_test.tscn): App-Steuerung beim Start (hud/app_steuerung.gd).
## Bewertung (Wartung, Pflicht-Update, Empfehlung, Hinweis) und Abruf; ohne Server/zu langsam → {} (normaler Start). Optional APP_URL = laufender Testserver.
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	var A = AppSteuerung
	var st := "20261217165057"
	_pruef(A.bewerten({}, st, "ios")["art"] == "", "leere Antwort: normaler Start")
	_pruef(A.bewerten({"wartung": true}, st, "ios")["art"] == "wartung", "wartung:true")
	var w: Dictionary = A.bewerten({"wartung": "Gleich zurück | Back soon", "version": {"min": "29990101000000"}}, st, "ios")
	_pruef(w["art"] == "wartung" and w["text"] == Tx.wahl("Gleich zurück | Back soon"), "Wartung mit Text geht vor Update")
	var u: Dictionary = A.bewerten({"version": {"min": "20261218000000", "store": {"ios": "https://apps.apple.com/x", "android": "https://play.google.com/y"}}}, st, "ios")
	_pruef(u["art"] == "update" and u["store"] == "https://apps.apple.com/x", "zu alt: Pflicht-Update mit Store-Link der Plattform")
	_pruef(A.bewerten({"version": {"min": st}}, st, "ios")["art"] == "", "gleich alt wie min: kein Update")
	_pruef(A.bewerten({"version": {"min": "20261201000000", "empfohlen": "20261218000000"}}, st, "android")["art"] == "empfohlen", "empfohlen neuer: Empfehlung")
	_pruef(A.bewerten({"hinweis": "Heute Abend Fest! | Party tonight!"}, st, "ios")["art"] == "hinweis", "Hinweis")
	_pruef(A.bewerten({"version": {"min": "20261218000000"}}, "", "ios")["art"] == "", "ohne Basisstand (Editor) nie gesperrt")
	_pruef(A.aelter("118", "119") and not A.aelter("120", "119") and A.aelter("9", "10"), "Build-Nummern als Zahl verglichen")
	# Abruf: Adresse ohne Server → {} schnell (normaler Start)
	var d: Dictionary = (Werte._daten() as Dictionary).duplicate(true)
	d["app"] = {"warten": 3.0, "url": OS.get_environment("APP_URL") if OS.get_environment("APP_URL") != "" else "http://127.0.0.1:9/app.json"}
	Werte.setzen(d)
	var t0 := Time.get_ticks_msec()
	var j: Dictionary = await A.abrufen(self)
	var dauer := (Time.get_ticks_msec() - t0) / 1000.0
	if OS.get_environment("APP_URL") != "":
		_pruef(j.get("hinweis", "") == "probe", "Abruf vom Testserver: %s" % str(j))
	else:
		_pruef(j.is_empty() and dauer <= Werte.zahl("app.warten", 3.0) + 0.5, "kein Server: {} nach %.1f s" % dauer)
	print("APP_STEUERUNG: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
