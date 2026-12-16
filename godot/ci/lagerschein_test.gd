extends Node
## Test (godot --headless --path godot res://ci/lagerschein_test.tscn): Lagerscheine (Etappe 1, shared/lagerschein.ts)
##  - Netz liest den Schein-Merker aus dem Fach {g, n, d:{schein:true}} (und aus der älteren Form inv.daten[i])
##  - Bank: Schalter nur, wenn Lagerscheine an sind; Abheben mit Schalter schickt {schein:true}, Stapelware nicht (Hinweis), ohne Schalter normal
##  - Rucksack: Schein bekommt Pergament + Papierzeichen; „Einlösen“ nur an der Bank (Nutzer 30.11.): ohne Bank „benutzen auf“ Schalter/Bankier/Kiste,
##    an der offenen Bank gleich „Wie viele umwandeln?“ → {t:bank, tat:einloesen, fach, menge}
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	# 1) Netz: Merker
	Netz._inventar({"faecher": [{"g": "stamm_eiche", "n": 40, "d": {"schein": true}}, {"g": "stamm_tanne", "n": 3}, null, "kleiner_heiltrank"]})
	var pl: Array = Spielzustand.inventar.get("plaetze", [])
	_pruef(pl.size() == 3 and pl[0].get("schein") == true and pl[1].get("schein") == false, "Netz: Schein-Merker aus dem Fach %s" % str(pl.map(func(p): return [p.id, p.anzahl, p.schein])))
	Netz._inventar({"faecher": [{"g": "stamm_eiche", "n": 7}], "daten": [{"schein": true}]})
	_pruef(Spielzustand.inventar["plaetze"][0].get("schein") == true, "Netz: ältere Form inv.daten[i]")
	# 2) Bank
	var bank_skript = load("res://hud/fenster_bank.gd")
	var w = load("res://ci/bank_ziehen_fenster.gd").new()
	w.daten = {"bank": [["stamm_eiche", 120], ["splitter", 50]]}
	w.size = Vector2(1800, 900)
	bank_skript.test_schein = false
	bank_skript.schein_modus = true
	add_child(w)
	await get_tree().process_frame
	_pruef(w.find_children("*", "Button", true, false).filter(func(b): return b.has_meta("schein_schalter")).is_empty(), "Bank: ohne Etappe 1 kein Schein-Schalter")
	_pruef(not w.nachricht({"tat": "ab", "g": "stamm_eiche", "menge": 40}).has("schein"), "Bank: ohne Etappe 1 kein Schein beim Abheben")
	bank_skript.test_schein = true
	w._neu()
	await get_tree().process_frame
	await get_tree().process_frame
	_pruef(not w.find_children("*", "Button", true, false).filter(func(b): return b.has_meta("schein_schalter")).is_empty(), "Bank: mit Etappe 1 Schein-Schalter da")
	_pruef(w.nachricht({"tat": "ab", "g": "stamm_eiche", "menge": 40}).get("schein") == true, "Bank: Abheben mit Schalter → schein:true")
	_pruef(w.nachricht({"tat": "ab", "g": "splitter", "menge": 10}).is_empty(), "Bank: Stapelware wird kein Schein (Hinweis statt Senden)")
	_pruef(not w.nachricht({"tat": "ein", "g": "stamm_eiche", "menge": 1}).has("schein"), "Bank: Einzahlen ohne Schein-Merker")
	bank_skript.schein_modus = false
	_pruef(not w.nachricht({"tat": "ab", "g": "stamm_eiche", "menge": 40}).has("schein"), "Bank: Schalter aus → normal abheben")
	w.queue_free()
	# 3) Rucksack: Anzeige und Einlösen
	Netz._inventar({"faecher": [{"g": "stamm_eiche", "n": 40, "d": {"schein": true}}, {"g": "stamm_tanne", "n": 3}]})
	var inv = load("res://hud/fenster_inventar.gd")
	_pruef(not inv.new()._schein(0).is_empty() and inv.new()._schein(1).is_empty(), "Rucksack: Fach 0 ist Schein, Fach 1 nicht")
	var frage := [null]
	Spielzustand.menge_fragen.connect(func(d): frage[0] = d)
	var hud := Control.new()
	hud.set_script(load("res://ci/lagerschein_hud.gd"))
	add_child(hud)
	var r = inv.new()
	hud.add_child(r)
	await get_tree().process_frame
	r._menue(0, "stamm_eiche", false)
	var m: Dictionary = hud.zuletzt
	var texte: Array = (m.get("gruppen", [{}])[0].get("aktionen", []) as Array).map(func(a): return String(a["text"]))
	_pruef(texte.size() > 0 and texte[0] == Tx.t("Einlösen") and not texte.has(Tx.t("Benutzen")), "Menü am Schein: %s" % str(texte))
	if texte.size() > 0:
		# ohne Bank: „benutzen auf“ – der Schein wartet auf Bankschalter/Bankier/Kiste, noch keine Mengenfrage
		(m["gruppen"][0]["aktionen"][0]["tat"] as Callable).call()
		_pruef(frage[0] == null and Netz.schein_gewaehlt(), "ohne Bank: Schein gewählt, wartet auf die Bank (keine Frage)")
		_pruef(Netz.schein_nehmen() == 0 and not Netz.schein_gewaehlt(), "Bank angetippt: Fach 0 wird genommen")
		# bei offener Bank (Rucksack neben der Bank): gleich fragen
		r.bank_modus = func(_a, _b, _c): pass
		r._menue(0, "stamm_eiche", false)
		(hud.zuletzt["gruppen"][0]["aktionen"][0]["tat"] as Callable).call()
		var d: Dictionary = frage[0] if frage[0] is Dictionary else {}
		_pruef(String(d.get("titel", "")) == Tx.t("Wie viele umwandeln?") and int(d["ergebnisse"][0]["hoechstens"]) == 40, "an der offenen Bank: „Wie viele umwandeln?“ (höchstens 40)")
	print("LAGERSCHEIN: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
