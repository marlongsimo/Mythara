extends Node
## Spielerliste und Arbeit (Paket 3) live mit ZWEI frischen Testkonten (am Ende gelöscht): zwei Prozesse mit eigenem Speicherordner (XDG_DATA_HOME),
## --rolle=a: arbeitet (Holz, dann Werken – Zustand wird gesetzt, der Server bekommt „w“ in der Position), --rolle=b: beobachtet über die Spielerliste.
## Absprache über eine Datei (--datei=PFAD). Start: siehe netz/LIESMICH.md „Paket 3“.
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

func _ready() -> void:
	for a in OS.get_cmdline_user_args() + OS.get_cmdline_args():
		if a.begins_with("--rolle="): _rolle = a.substr(8)
		elif a.begins_with("--datei="): _datei = a.substr(8)
	await Konto.registrieren(_name, _pw)
	Netz.held_erstellen({"aussehen": {"g": "frau", "frisur": "pferdeschwanz", "bart": "ohne", "haar": "dunkelbraun", "haut": "hell"}, "waffe": "bogen" if _rolle == "a" else "stab"})
	_pruef(await _warte(func(): return Spielzustand.verbindung == "im_spiel" and not Spielzustand.held.is_empty(), 30.0), "[%s] im Spiel als %s" % [_rolle, _name])
	if _rolle == "a": await _arbeiter()
	else: await _beobachter()
	await Netz.konto_loeschen(_pw)
	_pruef(Spielzustand.konto == null and not Konto.angemeldet(), "[%s] Testkonto gelöscht" % _rolle)
	print("Ergebnis [%s]: %d Fehler" % [_rolle, _fehler])
	await get_tree().create_timer(0.3).timeout
	get_tree().quit(1 if _fehler else 0)

func _arbeiter() -> void:
	var f := FileAccess.open(_datei, FileAccess.WRITE); f.store_string(_name); f.close()
	await get_tree().create_timer(12.0).timeout   # B kommt dazu
	var p: Vector2 = Spielzustand.held.pos
	# Holz: Beil in der Hand, Ziel 3 Felder östlich
	Netz._arbeit_ziel = p + Vector2(3, 0)
	Spielzustand.sammeln = {"beruf": "holz", "id": "test", "aktiv": true, "moment_bis": 0, "werkzeug": "holzbeil_training"}
	var w := Netz.arbeit_eigene()
	_pruef(w.get("a", "") == "hieb" and String(w.get("u", "")).ends_with("holzbeil.training.glb") and w.has("x"), "[a] eigene Arbeit Holz: %s" % str(w))
	await get_tree().create_timer(7.0).timeout
	Spielzustand.sammeln = {}
	# Werken an der Werkbank (Rezept bogensehne), die nächste Werkstatt ist weit weg → ohne Ziel
	Spielzustand.herstellen = {"rezept": "bogensehne", "station": "werkbank", "aktiv": true, "menge": 1, "rest": 1}
	w = Netz.arbeit_eigene()
	_pruef(w.get("a", "") == "werken" and w.get("c", "") == "werk_weben", "[a] eigene Arbeit Werken: %s" % str(w))
	await get_tree().create_timer(7.0).timeout
	Spielzustand.herstellen = {}
	_pruef(Netz.arbeit_eigene().is_empty(), "[a] ohne Tätigkeit: keine Arbeit")
	await get_tree().create_timer(4.0).timeout

func _beobachter() -> void:
	_pruef(await _warte(func(): return FileAccess.file_exists(_datei), 40.0), "[b] Absprache-Datei da")
	var a_name := FileAccess.get_file_as_string(_datei)
	var da := await _warte(func(): return Spielzustand.welt_spieler.any(func(s): return s.name == a_name), 40.0)
	_pruef(da, "[b] sieht %s in der Spielerliste (%d Spieler, online %d)" % [a_name, Spielzustand.welt_spieler.size(), Spielzustand.online])
	if not da: return
	var s: Dictionary = Spielzustand.welt_spieler.filter(func(x): return x.name == a_name)[0]
	_pruef(int(s.level) >= 1 and s.pos != Vector2.INF and not s.gast and s.held != "" and s.aussehen.get("g", "") == "frau", "[b] Daten von %s: Held %s, Stufe %d, Stelle %s, Aussehen %s (nur vorhanden, wenn der Server es kennt)" % [a_name, s.held, int(s.level), str(s.pos), str(s.aussehen)])
	var holz := await _warte(func(): return Netz.arbeit_von(a_name).get("a", "") == "hieb", 25.0)
	var wh := Netz.arbeit_von(a_name)
	_pruef(holz and String(wh.get("u", "")).ends_with("holzbeil.training.glb"), "[b] sieht die Arbeit von %s: %s" % [a_name, str(wh)])
	var werk := await _warte(func(): return Netz.arbeit_von(a_name).get("a", "") == "werken", 25.0)
	_pruef(werk, "[b] sieht danach Werken: %s" % str(Netz.arbeit_von(a_name)))
	var ende := await _warte(func(): return Netz.arbeit_von(a_name).is_empty(), 25.0)
	_pruef(ende, "[b] am Ende wieder keine Arbeit")
	# Mischung in die Kampfwelt-Spieler
	var gemischt := Spielzustand.spieler.values().any(func(x): return x.get("name", "") == a_name and x.has("arbeit"))
	print("Kampfwelt-Eintrag von %s mit Arbeit-Feld: %s" % [a_name, str(gemischt)])
