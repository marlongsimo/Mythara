extends Node
## Aktionsmenü-Netz (Paket 1): Folgen, Gegner untersuchen, Bankorte – live gegen den Server mit FRISCHEM Testkonto (am Ende gelöscht).
## Mitspieler wird simuliert (Spielzustand.spieler), das Laufen des eigenen Helden ist echt (Server).
## Start: godot --headless --path . res://netz/test/aktionsmenue_test.tscn -- --server=ws://localhost:8788/r1   (relais.mjs läuft)
var _name := "GT" + str(randi() % 900000 + 100000)
var _pw := "t-" + str(randi()) + "-" + str(randi())
var _fehler := 0
var _chat: Array = []

func _pruef(ok: bool, text: String) -> void:
	print(("✓ " if ok else "✗ ") + text)
	if not ok: _fehler += 1

func _warte(bed: Callable, s: float) -> bool:
	var t := 0.0
	while not bed.call() and t < s:
		await get_tree().process_frame
		t += get_process_delta_time()
	return bed.call()

## Der Server räumt unbekannte Figuren aus der Liste: der simulierte Mitspieler wird jedes Bild neu eingetragen
var _fp = null
func _process(_dt: float) -> void:
	if _fp != null: _fake(_fp, false)

func _fake(pos: Vector2, merken := true) -> void:
	if merken: _fp = pos
	Spielzustand.spieler[999] = {"id": 999, "name": "GT_Fake", "pos": pos, "typ": "schildwaechter", "lp": 10, "lp_max": 10, "tot": false}

func _ready() -> void:
	Spielzustand.chat_neu.connect(func(z): _chat.append(String(z.text)))
	# Bankorte (offline)
	var bo := Netz.bank_orte()
	_pruef(bo.get("schalter", []).size() >= 10 and bo.get("bankiers", []).size() >= 10, "Bankorte: %d Schalter, %d Bankmitarbeiter" % [bo.get("schalter", []).size(), bo.get("bankiers", []).size()])
	var b := Netz.bank_bei(Vector2(57.7, 25.4))
	_pruef(b.get("art", "") == "bankier" and b.get("id", "") == "lorenz", "bank_bei an Lorenz' Schalter: %s" % str(b.get("name", "")))
	_pruef(Netz.bank_bei(Vector2(10, 10)).is_empty(), "bank_bei weit weg: nichts")
	_pruef(Netz.gegner_info("mooshocker") != "" and Netz.gegner_info("gibt_es_nicht") == "", "gegner_info: Mooshocker hat Text, unbekannte Art keinen")
	await Konto.registrieren(_name, _pw)
	Netz.held_erstellen({"aussehen": {"g": "frau", "frisur": "pferdeschwanz", "bart": "ohne", "haar": "dunkelbraun", "haut": "hell"}, "waffe": "bogen"})
	_pruef(await _warte(func(): return Spielzustand.verbindung == "im_spiel" and not Spielzustand.held.is_empty(), 30.0), "im Spiel")
	await get_tree().create_timer(1.5).timeout
	# Gegner untersuchen
	_chat.clear()
	_pruef(Netz.gegner_untersuchen("mooshocker", "Mooshocker (Lvl 2)"), "gegner_untersuchen: Mooshocker")
	_pruef(_chat.size() == 1 and _chat[0].begins_with("Mooshocker (Lvl 2): "), "Chatzeile: %s" % str(_chat[0] if _chat.size() else "").substr(0, 60))
	_pruef(not Netz.gegner_untersuchen("gibt_es_nicht"), "gegner_untersuchen ohne Text: false")
	await get_tree().create_timer(1.0).timeout
	_pruef(Spielzustand.verbindung == "im_spiel", "Server nimmt „untersucht“ an (Verbindung bleibt)")
	# Folgen
	var start: Vector2 = Spielzustand.held.pos
	_fake(start + Vector2(8, 0))
	_chat.clear()
	Netz.folgen("GT_Fake")
	_pruef(Spielzustand.folgt == "GT_Fake", "folgen: Spielzustand.folgt = GT_Fake")
	await _warte(func(): return Spielzustand.held.pos.distance_to(start) > 4.0, 8.0)
	var weit: float = Spielzustand.held.pos.distance_to(start)
	_pruef(weit > 4.0, "Held läuft dem Mitspieler hinterher (%.1f Felder)" % weit)
	await _warte(func(): return Spielzustand.held.pos.distance_to(start + Vector2(8, 0)) < 3.2, 10.0)
	_pruef(Spielzustand.held.pos.distance_to(start + Vector2(8, 0)) < 3.2, "… bleibt in der Nähe stehen (Abstand %.1f)" % Spielzustand.held.pos.distance_to(start + Vector2(8, 0)))
	Netz.gehe_zu(Spielzustand.held.pos + Vector2(0, 2))   # eigene Eingabe
	_pruef(Spielzustand.folgt == "" and _chat.any(func(t): return t.begins_with("Du folgst GT_Fake nicht mehr")), "eigene Eingabe beendet das Folgen: %s" % str(_chat.back() if _chat.size() else ""))
	# zu weit
	_chat.clear()
	var jetzt: Vector2 = Spielzustand.held.pos
	_fake(jetzt + Vector2(10, 0))
	Netz.folgen("GT_Fake")
	await get_tree().process_frame
	_fake(jetzt + Vector2(10, 0) + Vector2(11, 0))   # Sprung 11: noch erlaubt, aber …
	await get_tree().create_timer(0.1).timeout
	_fake(jetzt + Vector2(10, 0) + Vector2(11, 0) + Vector2(45, 0))   # Sprung 45 → fortgereist
	await get_tree().create_timer(0.3).timeout
	_pruef(Spielzustand.folgt == "" and _chat.any(func(t): return t.contains("fortgereist") or t.contains("zu weit")), "Sprung/zu weit beendet das Folgen: %s" % str(_chat.back() if _chat.size() else ""))
	# Mitspieler weg
	_chat.clear()
	_fake(Spielzustand.held.pos + Vector2(6, 0))
	Netz.folgen("GT_Fake")
	_fp = null
	Spielzustand.spieler.erase(999)
	await get_tree().create_timer(0.3).timeout
	_pruef(Spielzustand.folgt == "" and _chat.any(func(t): return t.contains("nicht mehr hier")), "Mitspieler weg beendet das Folgen: %s" % str(_chat.back() if _chat.size() else ""))
	# Kampf
	_chat.clear()
	_fake(Spielzustand.held.pos + Vector2(6, 0))
	Netz.folgen("GT_Fake")
	Spielzustand.kampf["aktiv"] = true
	await get_tree().create_timer(0.3).timeout
	Spielzustand.kampf["aktiv"] = false
	_pruef(Spielzustand.folgt == "", "Kampf (eigenes Ziel) beendet das Folgen")
	# Unbekannter Name
	_chat.clear()
	Netz.folgen("GT_Nirgends")
	_pruef(Spielzustand.folgt == "" and _chat.any(func(t): return t.contains("nicht mehr hier")), "folgen: unbekannter Name → „nicht mehr hier“")
	_fp = null
	Spielzustand.spieler.erase(999)
	await Netz.konto_loeschen(_pw)
	_pruef(Spielzustand.konto == null and not Konto.angemeldet(), "Testkonto gelöscht")
	_ende()

func _ende() -> void:
	print("Ergebnis: %d Fehler" % _fehler)
	await get_tree().create_timer(0.3).timeout
	get_tree().quit(1 if _fehler else 0)
