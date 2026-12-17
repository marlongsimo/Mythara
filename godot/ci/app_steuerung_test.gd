extends Node
## Test (godot --headless --path godot res://ci/app_steuerung_test.tscn): App-Steuerung beim Start (hud/app_steuerung.gd).
## Bewertung (Wartung, Pflicht-Update, Empfehlung, Hinweis) und Abruf; ohne Server/zu langsam → {} (normaler Start). Optional APP_URL = laufender Testserver.
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	var A = AppSteuerung
	var st := 119
	_pruef(A.bewerten({}, st, "ios")["art"] == "", "leere Antwort: normaler Start")
	_pruef(A.bewerten({"wartung": {"text": "Kurz weg | Away"}}, st, "ios")["art"] == "wartung", "Wartung {text}")
	var w: Dictionary = A.bewerten({"wartung": {"text": "Gleich zurück | Back soon"}, "version": {"min": 500}}, st, "ios")
	_pruef(w["art"] == "wartung" and w["text"].begins_with(Tx.wahl("Gleich zurück | Back soon")), "Wartung mit Text geht vor Update")
	var u: Dictionary = A.bewerten({"version": {"min": 120, "store": {"ios": "https://apps.apple.com/x", "android": "https://play.google.com/y"}}}, st, "ios")
	_pruef(u["art"] == "update" and u["store"] == "https://apps.apple.com/x", "zu alt: Pflicht-Update mit Store-Link der Plattform")
	_pruef(A.bewerten({"version": {"min": 119, "empfohlen": 119}}, st, "ios")["art"] == "", "gleich alt wie min: kein Update")
	_pruef(A.bewerten({"version": {"min": 100, "empfohlen": 121}}, st, "android")["art"] == "empfohlen", "empfohlen neuer: Empfehlung")
	_pruef(A.bewerten({"hinweis": "Heute Abend Fest! | Party tonight!"}, st, "ios")["art"] == "hinweis", "Hinweis")
	_pruef(A.bewerten({"version": {"min": 120}}, 0, "ios")["art"] == "", "ohne Build-Nummer (Editor) nie gesperrt")
	_pruef(A.bewerten({"version": {"min": 0, "empfohlen": 0}}, st, "ios")["art"] == "", "Server ohne Datei (min 0): keine Sperre")
	var wb: Dictionary = A.bewerten({"wartung": {"text": "W", "bis": "2026-12-20T18:00:00+01:00"}}, st, "ios")
	_pruef(wb["art"] == "wartung" and ":00" in wb["text"], "Wartung mit bis zeigt die Uhrzeit: %s" % wb["text"].replace("\n", " / "))
	_pruef(A.aelter(118, 119) and not A.aelter(120, 119) and A.aelter(9, 10) and not A.aelter(9, null), "Build-Nummern als Zahl verglichen")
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
	_pruef(A.bewerten({"version": {"min": {"ios": 120, "android": 50}}}, 119, "ios")["art"] == "update" and A.bewerten({"version": {"min": {"ios": 120, "android": 50}}}, 119, "android")["art"] == "", "min je Plattform")
	print("APP_STEUERUNG: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
