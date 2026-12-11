extends Node
## Live-Test Boden: frisches Konto → Held → Plünderer besiegen → Beute am Boden (Spielzustand.boden) → aufheben → Inventar. Konto wird am Ende gelöscht.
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
	Spielzustand.chat_neu.connect(func(z): if z.kanal == "system": print("system: ", z.text))
	Spielzustand.boden_geaendert.connect(func(): print("boden: ", Spielzustand.boden.values().map(func(b): return "%s×%d@%s" % [b.g, b.n, b.pos])))
	await Konto.registrieren(_name, _pw)
	Netz.held_erstellen({"aussehen": {"g": "mann", "frisur": "glatze", "bart": "ohne", "haar": "schwarz", "haut": "mittel"}, "waffe": "schwert"})
	await _warte(func(): return Spielzustand.verbindung == "im_spiel" and not Spielzustand.held.is_empty(), 30.0)
	var tot := [false]
	Spielzustand.kampf_ereignis.connect(func(e): if e.get("a") == "erlegt": tot[0] = true)
	var ziel := -1
	var nah := INF
	for id in Spielzustand.gegner:
		var g: Dictionary = Spielzustand.gegner[id]
		if g.typ == "pluenderer" and not g.tot and g.pos.distance_to(Spielzustand.held.pos) < nah: ziel = id; nah = g.pos.distance_to(Spielzustand.held.pos)
	Netz.angreifen(ziel)
	_pruef(await _warte(func(): return tot[0], 120.0), "Plünderer besiegt")
	_pruef(await _warte(func(): return not Spielzustand.boden.is_empty(), 10.0), "Beute am Boden: %d" % Spielzustand.boden.size())
	if not Spielzustand.boden.is_empty():
		var vorher: int = Spielzustand.inventar.get("plaetze", []).size()
		var id = Spielzustand.boden.keys()[0]
		var p: Vector2 = Spielzustand.boden[id].pos
		Netz.aufheben(Spielzustand.boden.keys(), Vector2(floor(p.x) + 0.5, floor(p.y) + 0.5))
		_pruef(await _warte(func(): return Spielzustand.inventar.get("plaetze", []).size() > vorher, 20.0), "aufgehoben: Rucksack %d → %d Fächer" % [vorher, Spielzustand.inventar.get("plaetze", []).size()])
		_pruef(await _warte(func(): return not Spielzustand.boden.has(id), 5.0), "Boden danach leer an der Stelle")
	Netz._kanal({"t": "abreise", "tp": false})
	await Netz.konto_loeschen(_pw)
	_pruef(Spielzustand.verbindung == "getrennt", "Testkonto gelöscht")
	print("Ergebnis: %d Fehler" % _fehler)
	get_tree().quit(1 if _fehler else 0)
