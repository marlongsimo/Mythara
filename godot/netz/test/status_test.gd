extends Node
## Status vom Server (Paket 6a): Etappen (live beim Anmelden), Update-Countdown, Stufe, Filmmodus – live mit FRISCHEM Testkonto (am Ende gelöscht);
## Update und Stufe werden als Servernachricht nachgestellt (nicht live auslösbar).
## Start: godot --headless --path . res://netz/test/status_test.tscn -- --server=ws://localhost:8788/r1   (relais.mjs läuft)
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
	await Konto.registrieren(_name, _pw)
	Netz.held_erstellen({"aussehen": {"g": "frau", "frisur": "pferdeschwanz", "bart": "ohne", "haar": "dunkelbraun", "haut": "hell"}, "waffe": "bogen"})
	_pruef(await _warte(func(): return Spielzustand.verbindung == "im_spiel" and not Spielzustand.held.is_empty(), 30.0), "im Spiel")
	# Etappen kommen beim Anmelden
	var da := await _warte(func(): return Spielzustand.etappen_empfangen, 10.0)
	_pruef(da, "Server hat die Etappen gemeldet: %s (Etappe 1 an: %s)" % [str(Spielzustand.etappen), str(Netz.etappe_an(1))])
	# Filmmodus: kein Admin → nicht erlaubt, Befehle gehen nicht raus
	_pruef(not Spielzustand.film.erlaubt, "Filmmodus für Nicht-Admin: aus")
	Netz.film_befehl("unverwundbar", {"an": true})
	# Update (nachgestellt)
	var gemeldet := [0]
	Spielzustand.update_geaendert.connect(func(): gemeldet[0] += 1)
	var jetzt := Time.get_unix_time_from_system() * 1000.0
	Netz._nachricht(JSON.stringify({"t": "update", "stufe": "countdown", "um": jetzt + 600000.0, "rest": 600000, "jetzt": jetzt + 5000.0, "text": "Neue Höhle", "minuten": 10, "sperre": true}))
	var rest := Netz.update_rest_ms()
	_pruef(gemeldet[0] == 1 and Spielzustand.update.stufe == "countdown" and Spielzustand.update.text == "Neue Höhle" and Spielzustand.update.sperre, "Update-Countdown: Signal, Stufe, Text, Sperre")
	_pruef(rest > 594000.0 and rest < 596000.0, "Rest bis zum Live-Gang: 10 min minus 5 s (Serveruhr geht 5 s vor) = %.0f ms" % rest)
	Netz._nachricht(JSON.stringify({"t": "update", "stufe": "laeuft", "um": jetzt, "rest": 0, "jetzt": jetzt, "text": "", "sperre": true}))
	_pruef(Netz.update_rest_ms() < 0.0 and gemeldet[0] == 2, "Update läuft: kein Countdown mehr")
	# Stufe (nachgestellt)
	var lv: int = int(Spielzustand.held.get("level", 0))
	Netz._nachricht(JSON.stringify({"t": "stufe", "stufe": lv + 1}))
	_pruef(int(Spielzustand.held.get("level", 0)) == lv + 1, "Heldenstufe aktualisiert: %d → %d" % [lv, int(Spielzustand.held.get("level", 0))])
	# Film erlaubt (nachgestellt): Befehl geht raus, der Server ignoriert ihn ohne Admin
	Netz._nachricht(JSON.stringify({"t": "film", "erlaubt": true, "studio": false}))
	_pruef(Spielzustand.film.erlaubt, "Filmmodus erlaubt (nachgestellt)")
	Netz.film_befehl("unverwundbar", {"an": true})
	await get_tree().create_timer(1.5).timeout
	_pruef(Spielzustand.verbindung == "im_spiel" and int(Spielzustand.held.get("lp", 1)) >= 0, "Server ignoriert den Filmbefehl ohne Admin, Verbindung bleibt")
	await Netz.konto_loeschen(_pw)
	_pruef(Spielzustand.konto == null and not Konto.angemeldet(), "Testkonto gelöscht")
	_ende()

func _ende() -> void:
	print("Ergebnis: %d Fehler" % _fehler)
	await get_tree().create_timer(0.3).timeout
	get_tree().quit(1 if _fehler else 0)
