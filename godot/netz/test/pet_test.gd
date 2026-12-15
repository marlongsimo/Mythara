extends Node
## Pets (Paket 6): Daten da, Rufen ohne Pet im Rucksack wird mit Systemtext abgelehnt, Wegschicken bleibt still, Verbindung bleibt – frisches Testkonto (am Ende gelöscht).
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
	var p := Netz.pets()
	_pruef(p.has("nagbert") and p.has("splitterfuchs") and p.splitterfuchs.gruender and p.rabenkueken.nur_beute, "Pet-Daten da: %s" % ", ".join(p.keys()))
	_pruef(Netz.pet_aus_gegenstand("pet_nagbert") == "nagbert" and Netz.pet_aus_gegenstand("schwert") == "", "pet_aus_gegenstand")
	await Konto.registrieren(_name, _pw)
	Netz.held_erstellen({"aussehen": {"g": "frau", "frisur": "pferdeschwanz", "bart": "ohne", "haar": "dunkelbraun", "haut": "hell"}, "waffe": "bogen"})
	_pruef(await _warte(func(): return Spielzustand.verbindung == "im_spiel" and not Spielzustand.held.is_empty(), 30.0), "im Spiel als %s" % _name)
	var chat := []
	Spielzustand.chat_neu.connect(func(m): chat.append(m))
	Netz.pet_rufen("nagbert")
	await get_tree().create_timer(2.0).timeout
	_pruef(Netz.pet_aktiv() == "", "kein Pet im Rucksack: nichts aktiv (%s), Chat: %s" % [Netz.pet_aktiv(), str(chat).left(120)])
	Netz.pet_weg()
	await get_tree().create_timer(1.0).timeout
	_pruef(Spielzustand.verbindung == "im_spiel" and Netz.pet_aktiv() == "", "Wegschicken ohne Pet: Verbindung bleibt")
	await Netz.konto_loeschen(_pw)
	_pruef(Spielzustand.konto == null and not Konto.angemeldet(), "Testkonto gelöscht")
	print("Ergebnis: %d Fehler" % _fehler)
	await get_tree().create_timer(0.3).timeout
	get_tree().quit(1 if _fehler else 0)
