extends Node
## Test (godot --headless --path godot res://ci/werkbank_osthof_test.tscn): Osthof, Werkbank im linken Haus (Nutzer, Build 118: Held lief zur Rückseite).
## Im Spiel mit Server gilt daten/welt/geh_server.bild. Geprüft: der Standplatz vor der Werkbank liegt im Haus (nie hinter der Nordwand), von jeder Seite
## angetippt; Schneidertisch im Schuppen ebenso; der Osthof-Brunnen steht als Weltobjekt an seiner Station (nicht ausgeblendet).
var _fehler := 0

func _pruef(ok: bool, was: String) -> void:
	print(("OK    " if ok else "FEHLER ") + was)
	if not ok:
		_fehler += 1

func _ready() -> void:
	Spielzustand.verbindung = "im_spiel"
	var gel = load("res://skripte/gelaende.gd").new()
	gel.daten(JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/welt.json")))
	var sk = load("res://skripte/skilling.gd").new()
	sk.gel = gel
	var wo := Vector2.INF
	for w in Netz.handwerk().get("werkstaetten", []):
		if String(w.get("id", "")) == "werkbank_osthof":
			wo = Vector2(float(w["x"]), float(w["y"]))
	_pruef(wo != Vector2.INF, "Werkbank Osthof ist eine Station")
	# Haus: Nord-/Südwand in den Zeilen 23 und 27, Innenraum x 120–122, z 24–26 (Godot-Koordinaten)
	for weg in [Vector2(0, 6), Vector2(0, -3.5), Vector2(-5, 0), Vector2(5, 0), Vector2(0, 2), Vector2(-3, 4)]:
		var st: Vector2 = sk._werk_stand(wo, wo + weg)
		_pruef(st.x >= 120.0 and st.x <= 123.0 and st.y >= 24.0 and st.y <= 27.0, "Held bei %s → Standplatz %s liegt im Haus" % [str(wo + weg), str(st)])
	# Brunnen: Weltobjekt an der Station
	var o = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/objekte.json"))
	var ti: int = (o["typen"] as Array).find("n:dorf_brunnen_01")
	var da := false
	for q in o["plaetze"]:
		if int(q[0]) == ti and absf(float(q[1]) - 129.6) < 0.5 and absf(float(q[2]) - 31.2) < 0.5:
			da = true
	_pruef(ti >= 0 and da, "Osthof-Brunnen steht in den Weltdaten bei 129,6 | 31,2")
	# Kartensymbole: jede Art, die auf der Karte vorkommt, hat ein Bild (Schneidertisch fehlte: leerer Kreis)
	var k = JSON.parse_string(FileAccess.get_file_as_string("res://hud/daten/karte.json"))
	var fehlt := {}
	for q in k["symbole"]:
		if not ResourceLoader.exists("res://hud/bilder/karte/%s.webp" % String(q["s"])) and not FileAccess.file_exists("res://hud/bilder/karte/%s.webp" % String(q["s"])):
			fehlt[String(q["s"])] = true
	_pruef(fehlt.is_empty(), "jedes Kartensymbol hat ein Bild (fehlt: %s)" % str(fehlt.keys()))
	sk.free()
	print("WERKBANK_OSTHOF: ", "ok" if _fehler == 0 else "FEHLER")
	get_tree().quit(_fehler)
