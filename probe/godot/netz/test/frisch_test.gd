extends Node
## Ende-zu-Ende mit FRISCHEM Konto (Apple-Ablauf, Wunsch der Lead 11.12.):
## registrieren → Held erstellen → Welt → laufen → Gegner angreifen → Chat → Abmelden/Wiederanmelden → Konto löschen
## (erst falsches Passwort, dann Netzfehler, dann richtig) → zurück zur Anmeldung, alte Zugangsdaten gehen nicht mehr.
## Name und Passwort entstehen zufällig im Test (nirgends gespeichert). Start: godot --headless --path . res://netz/test/frisch_test.tscn -- --server=…
var _name := "GT" + str(randi() % 900000 + 100000)
var _pw := "t-" + str(randi()) + "-" + str(randi())
var _fehler := 0
var _log: Array = []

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
	Spielzustand.meldung_neu.connect(func(m): _log.append(m.text); print("meldung: ", m.text))
	Spielzustand.verbindung_geaendert.connect(func(v): print("verbindung: ", v))
	var treffer := [0]
	Spielzustand.kampf_ereignis.connect(func(e): if e.get("a") in ["hieb", "schaden", "null", "block"]: treffer[0] += 1)
	var chat := [false]
	Spielzustand.chat_neu.connect(func(z): if z.text == "Hallo aus Godot (frisch)": chat[0] = true)
	# 1. registrieren
	await Konto.registrieren(_name, _pw)
	_pruef(Spielzustand.verbindung == "angemeldet" and Spielzustand.konto != null, "registriert als %s" % _name)
	_pruef(Spielzustand.helden.is_empty(), "frisches Konto ohne Helden → Heldenerstellung")
	# 2. Held erstellen → Welt
	Netz.held_erstellen({"aussehen": {"g": "frau", "frisur": FRISUR, "bart": "ohne", "haar": "dunkelbraun", "haut": "hell"}, "waffe": "bogen"})
	_pruef(await _warte(func(): return Spielzustand.verbindung == "im_spiel" and not Spielzustand.held.is_empty(), 30.0), "Held erstellt, in der Welt (%s)" % str(Spielzustand.held.get("pos", "")))
	if Spielzustand.held.is_empty(): _ende(); return
	_pruef(Spielzustand.helden.size() == 1 and Spielzustand.helden[0].klasse == "kopfgeldjaeger", "Heldenliste: Bogen → Kopfgeldjäger")
	# 3. laufen
	var start: Vector2 = Spielzustand.held.pos
	Netz.gehe_zu(start + Vector2(3, 0))
	await _warte(func(): return Spielzustand.held.pos.distance_to(start) > 2.0, 6.0)
	_pruef(Spielzustand.held.pos.distance_to(start) > 2.0, "gelaufen %s → %s" % [start, Spielzustand.held.pos])
	# 4. Gegner
	var ziel := -1
	var nah := INF
	for id in Spielzustand.gegner:
		var g: Dictionary = Spielzustand.gegner[id]
		if not ("zielscheibe" in g.typ or "puppe" in g.typ) and not g.tot and g.pos.distance_to(Spielzustand.held.pos) < nah: ziel = id; nah = g.pos.distance_to(Spielzustand.held.pos)
	print("Gegner in Sicht: ", Spielzustand.gegner.values().map(func(g): return "%s@%s" % [g.typ, g.pos]), ", nächster ", ziel, " in %.1f Feldern" % nah)
	if ziel >= 0:
		Netz.angreifen(ziel)
		await _warte(func(): return treffer[0] > 0, 60.0)
		print("Held jetzt ", Spielzustand.held.pos, ", Ziel ", Spielzustand.kampf.get("ziel_id"))
		_pruef(treffer[0] > 0, "Gegner angegriffen: %d Treffer-Ereignisse" % treffer[0])
	else:
		print("· kein angreifbarer Gegner in Sicht")
	# 5. Chat
	Netz.chat_senden("Hallo aus Godot (frisch)")
	_pruef(await _warte(func(): return chat[0], 5.0), "Chat gesendet und empfangen")
	# 6. abmelden → wieder anmelden
	Netz._kanal({"t": "abreise", "tp": false})
	Netz.abmelden()
	_pruef(Spielzustand.verbindung == "getrennt" and Spielzustand.konto == null and not Konto.angemeldet(), "abgemeldet → Anmeldebildschirm")
	await Netz.anmelden(_name, _pw)
	_pruef(Spielzustand.verbindung == "angemeldet" and Spielzustand.helden.size() == 1, "wieder angemeldet, Held da")
	# 6b. Sitzung ungültig (abgelaufen/widerrufen) → zurück zur Anmeldung mit Meldung, kein Absturz
	Konto._sitzung["refresh_token"] = "ungueltig"
	Konto._sitzung["laeuft_ab"] = 0
	_log.clear()
	Netz.beitreten()
	await _warte(func(): return Spielzustand.verbindung == "getrennt", 10.0)
	_pruef(Spielzustand.verbindung == "getrennt" and not Konto.angemeldet() and _log.size() > 0, "ungültige Sitzung → Anmeldung: „%s“" % (_log[-1] if _log.size() else ""))
	await Netz.anmelden(_name, _pw)
	_pruef(Spielzustand.verbindung == "angemeldet", "danach wieder angemeldet")
	# 7. Konto löschen: falsches Passwort
	_log.clear()
	await Netz.konto_loeschen("falsch-" + _pw)
	_pruef(Konto.angemeldet() and _log.size() > 0, "falsches Passwort abgelehnt: „%s“" % (_log[-1] if _log.size() else ""))
	# 8. Netzfehler
	var echt := Netz.server_url
	Netz.server_url = "ws://127.0.0.1:9"
	_log.clear()
	await Netz.konto_loeschen(_pw)
	Netz.server_url = echt
	_pruef(Konto.angemeldet() and _log.size() > 0, "Netzfehler gemeldet: „%s“" % (_log[-1] if _log.size() else ""))
	# 9. richtig löschen
	_log.clear()
	await Netz.konto_loeschen(_pw)
	_pruef(Spielzustand.verbindung == "getrennt" and Spielzustand.konto == null and not Konto.angemeldet(), "Konto gelöscht → Anmeldebildschirm: „%s“" % (_log[-1] if _log.size() else ""))
	_log.clear()
	await Netz.anmelden(_name, _pw)
	_pruef(Spielzustand.verbindung == "getrennt", "gelöschtes Konto meldet sich nicht mehr an: „%s“" % (_log[-1] if _log.size() else ""))
	_ende()

const FRISUR := "pferdeschwanz"

func _ende() -> void:
	print("Ergebnis: %d Fehler" % _fehler)
	await get_tree().create_timer(0.3).timeout
	get_tree().quit(1 if _fehler else 0)
