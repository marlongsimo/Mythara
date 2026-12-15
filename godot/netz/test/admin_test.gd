extends Node
## Admin-Netz (Paket 7): Ohne Admin-Recht lehnt der Server mit Text ab; der Aufbau (Signale, Zustand, Verbindung bleibt) wird geprüft – frisches Testkonto (am Ende gelöscht).
## Ein echter Admin-Lauf (Teleport, Spielstand ändern) ist ohne Admin-Konto nicht prüfbar.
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
	_pruef(await _warte(func(): return Spielzustand.verbindung == "im_spiel" and not Spielzustand.held.is_empty(), 30.0), "im Spiel als %s" % _name)
	var st := [0]
	Spielzustand.admin_stand_geaendert.connect(func(): st[0] += 1)
	Netz.admin_befehl({"tat": "lesen"})
	_pruef(await _warte(func(): return st[0] > 0, 10.0) and Spielzustand.admin_stand.get("ok", true) == false and String(Spielzustand.admin_stand.get("text", "")) != "", "admin_befehl ohne Admin abgelehnt: %s" % str(Spielzustand.admin_stand))
	Netz.admin_ziele_laden()
	await get_tree().create_timer(1.5).timeout
	_pruef(Netz.admin_ziele().is_empty(), "keine Ziele ohne Admin")
	var m0 := String(Spielzustand.meldung.get("text", ""))
	Netz.admin_teleport("irgendwas")
	await get_tree().create_timer(1.5).timeout
	_pruef(Spielzustand.verbindung == "im_spiel" and Netz.admin_ziele().is_empty(), "Teleport ohne Admin: Verbindung bleibt, Meldung: %s" % String(Spielzustand.meldung.get("text", "")))
	await Netz.konto_loeschen(_pw)
	_pruef(Spielzustand.konto == null and not Konto.angemeldet(), "Testkonto gelöscht")
	print("Ergebnis: %d Fehler" % _fehler)
	await get_tree().create_timer(0.3).timeout
	get_tree().quit(1 if _fehler else 0)
