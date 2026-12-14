extends Node
## Weltwechsel (Netz.verlassen) live mit FRISCHEM Testkonto (am Ende gelöscht): beitreten → verlassen (angemeldet bleiben, Heldenliste bleibt, Welt leer)
## → wieder beitreten → verlassen → Admin-Welt wählen (ohne Recht!) → beitreten: der Server meldet die echte Welt („weltid“), die Wahl wird zurückgesetzt.
## Start: godot --headless --path . res://netz/test/verlassen_test.tscn -- --server=ws://localhost:8788/r1   (relais.mjs läuft)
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
	_pruef(await _warte(func(): return Spielzustand.verbindung == "im_spiel" and not Spielzustand.held.is_empty(), 30.0), "in der Welt (beta)")
	await _warte(func(): return Netz.get_meta("welt_id", "") == "beta", 5.0)
	_pruef(Netz.get_meta("welt_id", "") == "beta", "Server meldet die Welt: %s" % str(Netz.get_meta("welt_id", "")))
	await get_tree().create_timer(1.0).timeout
	_pruef(not Spielzustand.spieler.is_empty() or not Spielzustand.npcs.is_empty() or not Spielzustand.gegner.is_empty(), "Welt ist belebt (Figuren da)")
	var helden_vorher: int = Spielzustand.helden.size()
	# 1. verlassen
	Netz.verlassen()
	_pruef(Spielzustand.verbindung == "angemeldet" and Konto.angemeldet(), "verlassen: angemeldet geblieben, Verbindung = angemeldet")
	_pruef(Spielzustand.held.is_empty() and Spielzustand.spieler.is_empty() and Spielzustand.npcs.is_empty() and Spielzustand.gegner.is_empty(), "verlassen: Welt leer (Held, Spieler, NPCs, Gegner)")
	_pruef(Spielzustand.helden.size() == helden_vorher and helden_vorher == 1, "verlassen: Heldenliste bleibt (%d)" % Spielzustand.helden.size())
	await get_tree().create_timer(2.0).timeout
	_pruef(Spielzustand.verbindung == "angemeldet", "verlassen: bleibt getrennt (kein Neuverbinden)")
	# 2. wieder beitreten (normale Welt)
	Netz.beitreten()
	_pruef(await _warte(func(): return Spielzustand.verbindung == "im_spiel" and not Spielzustand.held.is_empty(), 30.0), "wieder beigetreten (beta)")
	# 3. verlassen und Admin-Welt wählen, ohne Admin-Recht
	Netz.verlassen()
	Netz.set_meta("welt_id", "admin")
	Netz.beitreten()
	var drin: bool = await _warte(func(): return Spielzustand.verbindung == "im_spiel" and not Spielzustand.held.is_empty(), 30.0)
	await _warte(func(): return Netz.get_meta("welt_id", "") != "admin", 5.0)
	print("Admin-Wunsch ohne Recht: im Spiel=%s, welt_id jetzt %s" % [str(drin), str(Netz.get_meta("welt_id", ""))])
	_pruef(drin and Netz.get_meta("welt_id", "") == "beta", "ohne Admin-Recht: Server setzt die Welt auf beta zurück (weltid)")
	Netz.verlassen()
	await Netz.konto_loeschen(_pw)
	_pruef(Spielzustand.konto == null and not Konto.angemeldet(), "Testkonto gelöscht")
	_ende()

func _ende() -> void:
	print("Ergebnis: %d Fehler" % _fehler)
	await get_tree().create_timer(0.3).timeout
	get_tree().quit(1 if _fehler else 0)
