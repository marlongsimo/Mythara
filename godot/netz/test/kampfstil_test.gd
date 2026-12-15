extends Node
## Kampfstil nach dem Anmelden: der gespeicherte Stil (user://hud_kampf.cfg) wird beim Beitritt dem Server gegeben (Bug aus Build 104: Anzeige „aggressiv“, Server rechnete mit dem Standard).
## Der Server meldet den Stil nicht zurück; geprüft werden die gelesenen Werte und dass das Senden beim „hallo“ lief (Netz._stil_art wird dort gesetzt). Frisches Testkonto, am Ende gelöscht.
## Mit eigenem XDG_DATA_HOME starten (der Test schreibt user://hud_kampf.cfg).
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
	var cf := ConfigFile.new()
	cf.set_value("stil", "nah", 2)       # „Aggressiv“
	cf.set_value("stil", "fern", 0)
	cf.set_value("kampf", "auto", false)
	cf.save("user://hud_kampf.cfg")
	_pruef(Netz.stil_gespeichert("nah") == 2 and Netz.stil_gespeichert("fern") == 0 and Netz.stil_gespeichert("magie") == 1, "gespeicherte Stile gelesen: nah 2, fern 0, magie 1 (Standard)")
	_pruef(not Netz.autoangriff_gespeichert(), "Autoangriff aus gelesen")
	_pruef(Netz.kampfart_jetzt() == "nah", "ohne Waffe: Kampfart nah")
	_pruef(Netz._stil_art == "", "vor dem Beitritt noch nichts gesendet")
	await Konto.registrieren(_name, _pw)
	Netz.held_erstellen({"aussehen": {"g": "frau", "frisur": "pferdeschwanz", "bart": "ohne", "haar": "dunkelbraun", "haut": "hell"}, "waffe": "bogen"})
	_pruef(await _warte(func(): return Spielzustand.verbindung == "im_spiel" and not Spielzustand.held.is_empty(), 30.0), "im Spiel als %s" % _name)
	_pruef(await _warte(func(): return Netz._stil_art != "", 20.0), "beim Beitritt gesendet (Kampfart %s)" % Netz._stil_art)
	_pruef(Spielzustand.verbindung == "im_spiel", "Verbindung bleibt")
	await Netz.konto_loeschen(_pw)
	_pruef(Spielzustand.konto == null and not Konto.angemeldet(), "Testkonto gelöscht")
	print("Ergebnis: %d Fehler" % _fehler)
	await get_tree().create_timer(0.3).timeout
	get_tree().quit(1 if _fehler else 0)
