extends Node
## Ein Konto, ein Gerät + Abmeldung bei Inaktivität (wie im Web): ZWEI Prozesse mit eigenem XDG_DATA_HOME (= zwei Geräte), dasselbe frische Testkonto (am Ende gelöscht).
## --rolle=a: spielt, prüft die Inaktivitäts-Abmeldung und dass das Konto danach sofort frei ist; --rolle=b: zweites Gerät, wird abgewiesen (4410). Absprache über --datei=PFAD.
var _rolle := "a"
var _datei := ""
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

func _datei_schreiben(pfad: String, text: String) -> void:
	var f := FileAccess.open(pfad, FileAccess.WRITE); f.store_string(text); f.close()

func _ready() -> void:
	for a in OS.get_cmdline_user_args() + OS.get_cmdline_args():
		if a.begins_with("--rolle="): _rolle = a.substr(8)
		elif a.begins_with("--datei="): _datei = a.substr(8)
	if _rolle == "a": await _a()
	else: await _b()
	print("Ergebnis [%s]: %d Fehler" % [_rolle, _fehler])
	await get_tree().create_timer(0.3).timeout
	get_tree().quit(1 if _fehler else 0)

func _a() -> void:
	await Konto.registrieren(_name, _pw)
	Netz.held_erstellen({"aussehen": {"g": "frau", "frisur": "pferdeschwanz", "bart": "ohne", "haar": "dunkelbraun", "haut": "hell"}, "waffe": "bogen"})
	_pruef(await _warte(func(): return Spielzustand.verbindung == "im_spiel" and not Spielzustand.held.is_empty(), 30.0), "[a] im Spiel als %s, Gerät %s" % [_name, Netz.geraete_id().left(6)])
	_pruef(Netz.untaetig_rest_s() > 290, "[a] Inaktivitäts-Zähler läuft: noch %d s" % Netz.untaetig_rest_s())
	_datei_schreiben(_datei, _name + "\n" + _pw)
	_pruef(await _warte(func(): return FileAccess.file_exists(_datei + ".b_fertig"), 90.0), "[a] zweites Gerät ist durch")
	_pruef(Spielzustand.verbindung == "im_spiel", "[a] bleibt im Spiel, das zweite Gerät hat sie nicht verdrängt")
	# Inaktivität: 5 Minuten vorspulen
	Netz.untaetig_vorspulen(5 * 60 * 1000 + 1000)
	_pruef(await _warte(func(): return Spielzustand.verbindung == "angemeldet", 5.0), "[a] nach 5 Minuten ohne Eingabe abgemeldet (verbindung = %s)" % Spielzustand.verbindung)
	_pruef(String(Spielzustand.abmelde_grund.get("grund", "")) == "ruhe" and "untätig" in String(Spielzustand.meldung.get("text", "")), "[a] Grund ruhe, Text: %s" % String(Spielzustand.meldung.get("text", "")).left(70))
	_pruef(Konto.angemeldet(), "[a] Konto bleibt angemeldet (zurück zur Willkommensseite)")
	# Das Konto ist sofort frei (kein Warten auf die Frist): das zweite Gerät kommt jetzt hinein
	_datei_schreiben(_datei + ".a_ruhe", "ja")
	_pruef(await _warte(func(): return FileAccess.file_exists(_datei + ".b_drin"), 60.0), "[a] Konto war sofort frei: das zweite Gerät ist im Spiel")
	await Netz.konto_loeschen(_pw)
	_pruef(Spielzustand.konto == null and not Konto.angemeldet(), "[a] Testkonto gelöscht")

func _b() -> void:
	_pruef(await _warte(func(): return FileAccess.file_exists(_datei), 60.0), "[b] Zugangsdaten da")
	var z := FileAccess.get_file_as_string(_datei).split("\n")
	_pruef(await Konto.anmelden(z[0], z[1]), "[b] am selben Konto angemeldet (anderes Gerät %s)" % Netz.geraete_id().left(6))
	await _warte(func(): return not Spielzustand.helden.is_empty(), 15.0)
	Netz.beitreten()
	_pruef(await _warte(func(): return Spielzustand.abmelde_grund.get("grund", "") == "bereits", 30.0), "[b] abgewiesen (4410): %s" % str(Spielzustand.abmelde_grund))
	_pruef(Spielzustand.verbindung != "im_spiel", "[b] nicht im Spiel (verbindung = %s)" % Spielzustand.verbindung)
	_pruef("schon ein Gerät in Riftmere" in String(Spielzustand.meldung.get("text", "")), "[b] Meldung wie im Web: %s" % String(Spielzustand.meldung.get("text", "")).left(80))
	_datei_schreiben(_datei + ".b_fertig", "ja")
	_pruef(await _warte(func(): return FileAccess.file_exists(_datei + ".a_ruhe"), 60.0), "[b] das erste Gerät ist untätig abgemeldet")
	Netz.beitreten()
	_pruef(await _warte(func(): return Spielzustand.verbindung == "im_spiel", 30.0), "[b] jetzt im Spiel (Konto sofort frei, ohne Wartefrist)")
	_datei_schreiben(_datei + ".b_drin", "ja")
