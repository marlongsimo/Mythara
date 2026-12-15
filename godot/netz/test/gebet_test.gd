extends Node
## Beten (Paket 8): Daten da, Heilstelle in Reichweite erkannt, fern von jeder Kapelle antwortet der Server „Hier kann man nicht beten.“ – frisches Testkonto (am Ende gelöscht).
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
	var h := Netz.heilstellen()
	_pruef(h.size() >= 2 and String(h[0].id) == "kapelle_waldmark", "Heilstellen da: %d" % h.size())
	_pruef(not Netz.heilstelle_bei(Vector2(float(h[0].x), float(h[0].y))).is_empty() and Netz.heilstelle_bei(Vector2(0, 0)).is_empty(), "heilstelle_bei: an der Kapelle ja, im Ursprung nein")
	await Konto.registrieren(_name, _pw)
	Netz.held_erstellen({"aussehen": {"g": "frau", "frisur": "pferdeschwanz", "bart": "ohne", "haar": "dunkelbraun", "haut": "hell"}, "waffe": "bogen"})
	_pruef(await _warte(func(): return Spielzustand.verbindung == "im_spiel" and not Spielzustand.held.is_empty(), 30.0), "im Spiel als %s" % _name)
	var chat := []
	Spielzustand.chat_neu.connect(func(z): chat.append(String(z.get("text", ""))))
	Netz.beten()
	_pruef(await _warte(func(): return chat.any(func(t): return "beten" in t or "Kapelle" in t or "gebetet" in t), 10.0), "Antwort im Chat: %s" % str(chat).left(160))
	_pruef(Spielzustand.verbindung == "im_spiel", "Verbindung bleibt")
	await Netz.konto_loeschen(_pw)
	_pruef(Spielzustand.konto == null and not Konto.angemeldet(), "Testkonto gelöscht")
	print("Ergebnis: %d Fehler" % _fehler)
	await get_tree().create_timer(0.3).timeout
	get_tree().quit(1 if _fehler else 0)
