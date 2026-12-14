extends Node
## Fester Live-Ablauf vor jeder „fertig“-Meldung (Leitstelle 11.12.), mit frischem Konto (am Ende gelöscht):
## Anmelden → Welt → Laufen → Kampf → Sammeln → Laden → Bank → Chat → Abmelden → Wiederanmelden an derselben Stelle → Hintergrund und zurück.
## Start: godot --headless --path . res://netz/test/ablauf_test.tscn -- --server=ws://localhost:8788/r1
var _name := "GT" + str(randi() % 900000 + 100000)
var _pw := "t-" + str(randi()) + "-" + str(randi())
var _fehler := 0
var _system: Array = []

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
	Spielzustand.chat_neu.connect(func(z): if z.kanal == "system": _system.append(z.text))
	var treffer := [0]
	Spielzustand.kampf_ereignis.connect(func(e): if e.get("a") in ["hieb", "schaden", "null", "block"]: treffer[0] += 1)
	var sammel: Array = []
	Spielzustand.sammel_ereignis.connect(func(e): sammel.append(e.tat))
	var chat := [false]
	Spielzustand.chat_neu.connect(func(z): if z.text == "Ablauftest": chat[0] = true)
	# 1. Anmelden (frisches Konto) → 2. Welt
	await Konto.registrieren(_name, _pw)
	_pruef(Spielzustand.verbindung == "angemeldet", "1 Anmelden (neues Konto %s)" % _name)
	Netz.held_erstellen({"aussehen": {"g": "mann", "frisur": "glatze", "bart": "kurz", "haar": "schwarz", "haut": "mittel"}, "waffe": "schwert"})
	_pruef(await _warte(func(): return Spielzustand.verbindung == "im_spiel" and not Spielzustand.held.is_empty(), 30.0), "2 Held erstellt, Welt betreten bei %s" % str(Spielzustand.held.get("pos", "")))
	_pruef(Spielzustand.held.get("pos", Vector2.ZERO).distance_to(Vector2(5840.5, 3302.5)) < 3.0, "2b Ort: neue Figur auf Ankerholm am Feuer (Region %s)" % Netz.region_bei(Spielzustand.held.get("pos", Vector2.ZERO)))
	if Spielzustand.held.is_empty(): _ende(); return
	# 3. Laufen
	var st: Vector2 = Spielzustand.held.pos
	Netz.gehe_zu(st + Vector2(4, 0))
	_pruef(await _warte(func(): return Spielzustand.held.pos.distance_to(st + Vector2(4, 0)) < 0.8, 8.0), "3 Laufen %s → %s (Takt %.0f ms)" % [st, Spielzustand.held.pos, Netz.takt_ms])
	# 4. Kampf
	var ziel := -1
	var nah := INF
	for id in Spielzustand.gegner:
		var g: Dictionary = Spielzustand.gegner[id]
		if not ("zielscheibe" in g.typ or "puppe" in g.typ) and not g.tot and g.pos.distance_to(Spielzustand.held.pos) < nah: ziel = id; nah = g.pos.distance_to(Spielzustand.held.pos)
	if ziel >= 0:
		Netz.angreifen(ziel)
		var erlegt := [false]
		Spielzustand.kampf_ereignis.connect(func(e): if e.get("a") == "erlegt": erlegt[0] = true)
		_pruef(await _warte(func(): return treffer[0] > 0, 60.0), "4 Kampf: %d Treffer an %s" % [treffer[0], Spielzustand.gegner.get(ziel, {}).get("typ", ziel)])
		_pruef(await _warte(func(): return erlegt[0], 60.0), "4b Gegner tot (erlegt)")
		_pruef(await _warte(func(): return not Spielzustand.boden.is_empty(), 10.0), "4c Beute am Boden: %s" % str(Spielzustand.boden.values().map(func(b): return "%s×%d" % [b.g, b.n])))
		if not Spielzustand.boden.is_empty():
			var vorher: int = Spielzustand.inventar.get("plaetze", []).size()
			var p0: Vector2 = Spielzustand.boden.values()[0].pos
			Netz.aufheben(Spielzustand.boden.keys(), Vector2(floor(p0.x) + 0.5, floor(p0.y) + 0.5))
			_pruef(await _warte(func(): return Spielzustand.inventar.get("plaetze", []).size() > vorher, 20.0), "4d Boden/Aufheben: Rucksack %d → %d" % [vorher, Spielzustand.inventar.get("plaetze", []).size()])
	else:
		_pruef(false, "4 Kampf: kein Gegner in Sicht")
	Netz.angreifen(0)
	# 5. Sammeln (nächster Baum; auf Ankerholm vor der Quest gesperrt – dann zählt die Antwort des Servers)
	Netz.sammeln("holz", "ankerholm_kiefer_7", Vector2(5843.5, 3267.5))
	_pruef(await _warte(func(): return sammel.size() > 0, 40.0), "5 Sammeln Holz: Server antwortet %s" % str(sammel))
	sammel.clear()
	Netz.sammeln("berg", "ankerholm_kupfer_2", Vector2(12284.5 - 6400 + 1, 9667 - 6400 + 0.5))   # absichtlich ein gesperrtes Feld: Netz muss trotzdem beginnen
	_pruef(await _warte(func(): return sammel.size() > 0, 40.0), "5b Sammeln Erz: Server antwortet %s – „%s“" % [str(sammel), _system[-1] if _system.size() else ""])
	# 6. Laden, 7. Bank (Antwort des Servers)
	var n0 := _system.size()
	Netz.laden_kaufen("waffen", "holzbeil_training")
	_pruef(await _warte(func(): return _system.size() > n0, 5.0), "6 Laden: „%s“" % (_system[-1] if _system.size() > n0 else ""))
	n0 = _system.size()
	Netz.bank_bitten({"tat": "alles", "was": "rucksack"})
	_pruef(await _warte(func(): return _system.size() > n0, 5.0), "7 Bank: „%s“" % (_system[-1] if _system.size() > n0 else ""))
	# 8. Chat
	Netz.chat_senden("Ablauftest")
	_pruef(await _warte(func(): return chat[0], 5.0), "8 Chat gesendet und empfangen")
	# 9. Abmelden → 10. Wiederanmelden an derselben Stelle
	var hier: Vector2 = Spielzustand.held.pos
	Netz.abmelden()
	_pruef(Spielzustand.verbindung == "getrennt", "9 Abmelden bei %s" % hier)
	await get_tree().create_timer(3.0).timeout
	await Netz.anmelden(_name, _pw)
	Netz.beitreten()
	await _warte(func(): return Spielzustand.verbindung == "im_spiel" and not Spielzustand.held.is_empty(), 30.0)
	var da: Vector2 = Spielzustand.held.get("pos", Vector2.INF)
	var ank: bool = Netz._stand("ankerholm_gestrandet") != "fertig" and hier.distance_to(Vector2(5840, 3300)) < 200
	if ank and da.distance_to(Vector2(5840.5, 3302.5)) < 3.0:
		print("· 10 Wiederanmelden: Ankerholm-Quest läuft – der Server setzt neue Figuren ans Feuer (welt.ts #190, wie im Web): %s" % da)
	else:
		_pruef(da != Vector2.INF and da.distance_to(hier) < 1.6, "10 Wiederanmelden an derselben Stelle: %s (vorher %s)" % [da, hier])
	# 11. Hintergrund und zurück
	var wechsel: Array = []
	var verb := func(v): wechsel.append(v)
	Spielzustand.verbindung_geaendert.connect(verb)
	Netz._notification(Node.NOTIFICATION_APPLICATION_PAUSED)
	await get_tree().create_timer(4.0).timeout
	Netz._notification(Node.NOTIFICATION_APPLICATION_RESUMED)
	await get_tree().create_timer(3.0).timeout
	_pruef(Spielzustand.verbindung == "im_spiel" and not wechsel.has("getrennt"), "11 Hintergrund 4 s und zurück: weiter im Spiel")
	_ende()

func _ende() -> void:
	Netz._kanal({"t": "abreise", "tp": false})
	for a in OS.get_cmdline_user_args():   # --loeschen_server=…: Konto dort löschen (lokaler Test mit Supabase-Attrappe → live löschen)
		if a.begins_with("--loeschen_server="): Netz.server_url = a.substr(18)
	await Netz.konto_loeschen(_pw)
	print(("✓ " if Spielzustand.verbindung == "getrennt" else "✗ ") + "Testkonto gelöscht")
	print("Ergebnis: %d Fehler" % _fehler)
	get_tree().quit(1 if _fehler else 0)
