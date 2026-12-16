extends Node
## Test (godot --headless --path godot res://ci/bank_wand_test.tscn): Bank nicht durch die Wand, gleiche Regel wie der Server
## (shared/bank.ts nahAnBank: ≤ 3,5 Felder UND werkstattErreichbar). Waldmark, Schalter links (Stehplatz 57,6 / 27,1, Südwand in Zeile 28, Tür bei x 58–59):
##  - am_schalter: drinnen ja; vor der Tür ja (wie der Server); draußen hinter der Westwand nein; zu weit nein
##  - Tippen von draußen hinter der Wand: Anzeige oben „Bank öffnen“, Laufziel = Stehplatz des Schalters (drinnen, die Server-Wegsuche führt durch die Tür),
##    die Bank geht NICHT auf, solange der Held draußen steht, und geht am Stehplatz auf
##  - Bankier: öffnet an seinem Schalter (nicht hinter dem Tresen)
##  - Werkstätten: jeder gewählte Stehplatz ist nach der Server-Regel erreichbar (nie draußen hinter einer Wand)
var _fehler := 0

class HudAttrappe extends Control:
	var offen: Array = []
	func fenster_oeffnen(datei: String, _schluessel := "", _daten = null) -> void:
		offen.append(datei)

class HauptAttrappe extends Node:
	var hud_node: Control
	var FIG := {}

func _pruef(ok: bool, was: String) -> void:
	print(("OK    " if ok else "FEHLER ") + was)
	if not ok:
		_fehler += 1

func _ready() -> void:
	var gel = load("res://skripte/gelaende.gd").new()
	gel.daten(JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/welt.json")))
	var o = load("res://skripte/orte.gd").new()
	o.gel = gel
	o.bank = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/bank.json"))
	var s: Dictionary = {}
	for x in o.bank["schalter"]:
		if String(x["id"]) == "bankschalter_links":
			s = x
	_pruef(not s.is_empty(), "Waldmark-Schalter in bank.json")
	var ort := Vector2(float(s.get("x", 57.6)), float(s.get("z", 27.1)))
	var drinnen := Vector2(57.5, 27.5)
	var draussen := Vector2(55.5, 25.5)   # draußen an der Westwand, 2,6 Felder vom Stehplatz, weit von der Tür
	_pruef(o.am_schalter(drinnen, ort), "drinnen am Schalter: Bank geht auf")
	_pruef(not o.am_schalter(draussen, ort), "draußen hinter der Westwand (2,6 Felder): Bank geht nicht auf")
	_pruef(o.am_schalter(Vector2(58.5, 29.5), ort), "in der offenen Tür (58,5/29,5): ja – wie der Server (#572)")
	_pruef(not o.am_schalter(Vector2(57.5, 29.5), ort), "vor der Südwand (57,5/29,5), Mauer dazwischen: nein – wie der Server (#572)")
	_pruef(not o.am_schalter(Vector2(56.5, 29.5), ort), "schräg vor der Tür, Mauer dazwischen: nein")
	_pruef(not o.am_schalter(Vector2(57.5, 31.5), ort), "zu weit weg: nein")
	_pruef(not o.am_schalter(Vector2.INF, ort), "ohne Heldenlage: nein")

	# Tippen von draußen hinter der Wand
	var haupt := HauptAttrappe.new()
	var hud := HudAttrappe.new()
	haupt.hud_node = hud
	o.haupt = haupt
	Spielzustand.verbindung = "im_spiel"
	Spielzustand.held = {"pos": draussen}
	var anzeige := [""]
	Spielzustand.tat_gezeigt.connect(func(t, _a = "", _b = null): anzeige[0] = String(t))
	o._bank_oeffnen(ort, draussen)
	_pruef(anzeige[0] == Tx.t("Bank öffnen"), "Anzeige oben: %s" % anzeige[0])
	var an: Dictionary = Netz._ankunft
	_pruef(not an.is_empty() and (an["stand"] as Vector2).distance_to(ort) < 0.01, "Laufziel = Stehplatz am Schalter (drinnen): %s" % str(an.get("stand")))
	if not an.is_empty():
		Spielzustand.held = {"pos": draussen}       # Server ließ den Helden vor der Wand stehen
		(an["tun"] as Callable).call()
		_pruef(hud.offen.is_empty(), "Held draußen vor der Wand: Bank bleibt zu")
		Spielzustand.held = {"pos": ort}            # durch die Tür am Stehplatz angekommen
		(an["tun"] as Callable).call()
		_pruef(hud.offen == ["bank"], "am Stehplatz: Bank geht auf")
	Netz._ankunft = {}

	# Bankier hinter dem Tresen → sein Schalter
	for b in o.bank["bankiers"]:
		if String(b.get("schalter", "")) == "bankschalter_links":
			_pruef(o.bankier_ort(b).distance_to(ort) < 0.01, "Bankier %s öffnet am Schalter" % String(b["name"]))

	# Werkstätten: Stehplatz immer nach Server-Regel erreichbar
	var sk = load("res://skripte/skilling.gd").new()
	sk.gel = gel
	var gepr := 0
	var schlecht: Array = []
	for w in Netz.handwerk().get("werkstaetten", []):
		var wo := Vector2(float(w["x"]), float(w["y"]))
		for weg in [Vector2(0, 3.5), Vector2(0, -3.5), Vector2(3.5, 0), Vector2(-3.5, 0)]:
			var st: Vector2 = sk._werk_stand(wo, wo + weg)
			if st == Vector2.INF:
				continue
			gepr += 1
			if not gel.erreichbar(st, wo):
				schlecht.append(String(w.get("id", w.get("name", ""))))
	_pruef(gepr > 20 and schlecht.is_empty(), "Werkstätten: %d Stehplätze geprüft, nicht erreichbar: %s" % [gepr, str(schlecht)])
	sk.free()
	o.free()
	haupt.free()
	hud.free()
	print("BANK_WAND: ", "ok" if _fehler == 0 else "FEHLER")
	get_tree().quit(_fehler)
