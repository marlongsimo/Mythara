extends Node
## Nias Salon (Paket 6): Daten da, ungültiges Aussehen / zu weit weg wird mit Grund abgelehnt (Server prüft), leder_look bekannt – mit frischem Testkonto (am Ende gelöscht).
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
	var s := Netz.salon_daten()
	_pruef(String(s.get("name", "")) == "Nias Salon" and int(s.get("preis", 0)) > 0, "Salon-Daten da: %s, %s Splitter" % [s.get("name"), s.get("preis")])
	_pruef(Netz.am_salon(Vector2(float(s.x), float(s.y))) and not Netz.am_salon(Vector2(0, 0)), "am_salon: an der Tür ja, im Ursprung nein")
	await Konto.registrieren(_name, _pw)
	Netz.held_erstellen({"aussehen": {"g": "frau", "frisur": "pferdeschwanz", "bart": "ohne", "haar": "dunkelbraun", "haut": "hell"}, "waffe": "bogen"})
	_pruef(await _warte(func(): return Spielzustand.verbindung == "im_spiel" and not Spielzustand.held.is_empty(), 30.0), "im Spiel als %s" % _name)
	var erg := [null]
	Spielzustand.salon_ergebnis.connect(func(ok, t, p): erg[0] = [ok, t, p])
	# 1) ungültiges Aussehen
	Netz.salon_bitten({"g": "xx", "frisur": "gibts_nicht", "bart": "ohne", "haar": "dunkelbraun", "haut": "hell"})
	_pruef(await _warte(func(): return erg[0] != null, 10.0) and erg[0][0] == false, "ungültiges Aussehen abgelehnt: %s" % str(erg[0]))
	# 2) gültig, aber anderes Aussehen und weit vom Salon
	erg[0] = null
	Netz.salon_bitten({"g": "frau", "frisur": "kurz", "bart": "ohne", "haar": "schwarz", "haut": "hell"})
	_pruef(await _warte(func(): return erg[0] != null, 10.0) and erg[0][0] == false, "anderes Aussehen (vom Server geprüft) abgelehnt: %s" % str(erg[0]))
	# 3) gleiches Aussehen
	erg[0] = null
	Netz.salon_bitten(Spielzustand.held.get("aussehen", {}))
	_pruef(await _warte(func(): return erg[0] != null, 10.0) and erg[0][0] == false, "eigenes Aussehen zurückgeschickt, abgelehnt: %s" % str(erg[0]))
	_pruef(Spielzustand.verbindung == "im_spiel", "Verbindung bleibt")
	await Netz.konto_loeschen(_pw)
	_pruef(Spielzustand.konto == null and not Konto.angemeldet(), "Testkonto gelöscht")
	print("Ergebnis: %d Fehler" % _fehler)
	await get_tree().create_timer(0.3).timeout
	get_tree().quit(1 if _fehler else 0)
