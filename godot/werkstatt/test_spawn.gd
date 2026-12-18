extends SceneTree
## Prüfung des Werkstatt-Reiters „Spawn-Gebiete“ (werkstatt/spawn.gd): Datei im Stil (2 Leerzeichen, Umlaute bleiben), Ändern/Zurück,
## Prüfung der Stufenbänder, Artenlisten, Oberfläche baut ohne Absturz. Aufruf: godot --headless --path godot -s res://werkstatt/test_spawn.gd

const Quelle := preload("res://werkstatt/quelle.gd")
const SpawnSeite := preload("res://werkstatt/spawn.gd")
var fehler := 0

class UiAttrappe extends RefCounted:
	var BREITE_REITER := 172
	var HOEHE_OBEN := 56
	var STATUS_HOEHE := 34
	func titel_aktualisieren() -> void:
		pass

class WAttrappe extends Node:
	var quelle
	var ui := UiAttrappe.new()

func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok:
		fehler += 1

func _initialize() -> void:
	var q := Quelle.new()
	var w := WAttrappe.new()
	w.quelle = q
	root.add_child(w)
	var vorher := q.geaendert.has(SpawnSeite.PFAD)
	var s := SpawnSeite.new(w)
	root.add_child(s)
	s.regeln = {"_hinweis": "x", "reichweite": 25, "wegabstand": 14, "radius": {"Stadt": 42, "Gehöft": 18}, "land": {"Das Grenzland": [5, 20]}, "alt": {"waldweg": [1, 5]},
		"wahl": {"wald": ["fuchs", "wildschwein"], "wiese": ["feldhase"]}, "land_wahl": {"Die Hochlande": {"wald": ["hochlandbaer"]}}, "gelaende": {"f": "wald"}}
	s.basis = s.regeln.duplicate(true)
	s._geladen = true
	var soll := '{\n  "_hinweis": "x",\n  "reichweite": 25,\n  "wegabstand": 14,\n  "radius": {\n    "Stadt": 42,\n    "Gehöft": 18\n  },\n  "land": {\n    "Das Grenzland": [\n      5,\n      20\n    ]\n  },'
	_pruef(s.text().begins_with(soll) and s.text().ends_with("}\n"), "Schreibstil wie die Datei: 2 Leerzeichen, Umlaute bleiben, Zeilenende")
	_pruef(JSON.parse_string(s.text()) is Dictionary, "gültiges JSON")
	_pruef(s.pruefen() == "", "Ausgangslage in Ordnung")
	s.setzen(["reichweite"], 30)
	_pruef(s.wert(["reichweite"]) == 30 and s.geaendert(["reichweite"]) and not s.geaendert(["wegabstand"]), "Zahl geändert, nur sie gilt als geändert")
	s.setzen(["land", "Das Grenzland"], [25, 20])
	_pruef(s.pruefen().contains("Das Grenzland"), "Stufenband von > bis wird gemeldet")
	s.setzen(["land", "Das Grenzland"], [5, 25])
	_pruef(s.pruefen() == "" and s.geaendert(["land", "Das Grenzland"]), "Stufenband gültig")
	s.setzen(["wahl", "wald"], [])
	_pruef(s.pruefen().contains("wald"), "Gelände ohne Gegnerart wird gemeldet")
	s.setzen(["wahl", "wald"], SpawnSeite.arten_aus_text(" fuchs, wildschwein ,fuchs, ,wolf "))
	_pruef(s.wert(["wahl", "wald"]) == ["fuchs", "wildschwein", "wolf"], "Artenliste: Leerraum und Doppelte weg, Reihenfolge bleibt")
	s.bekannte_arten = ["fuchs", "wildschwein", "feldhase", "hochlandbaer"]
	_pruef(s.unbekannte(s.wert(["wahl", "wald"])) == ["wolf"], "unbekannte Art erkannt")
	s.bekannte_arten = []
	_pruef(s.unbekannte(["wolf"]).is_empty(), "ohne Artenliste keine Prüfung")
	s.speichern()
	_pruef(q.geaendert.has(SpawnSeite.PFAD) and JSON.parse_string(q.text(SpawnSeite.PFAD))["reichweite"] == 30, "als offene Änderung in der Quelle")
	var echt: String = q.text(SpawnSeite.PFAD)
	if echt != "" and not vorher:
		var e := SpawnSeite.new(w)
		e.regeln = JSON.parse_string(echt)
		_pruef(e.text() == echt, "echte Regeldatei: Zeichen für Zeichen gleich zurückgeschrieben")
		e.free()
	# Oberfläche
	var host := Control.new()
	root.add_child(host)
	s.ui_seite(host)
	s.sichtbar(true)
	_pruef(s._zeilen.size() >= 8, "Oberfläche gebaut (%d Zeilen)" % s._zeilen.size())
	s._alles_zurueck()
	_pruef(not s.geaendert(["reichweite"]) and s.wert(["reichweite"]) == 25, "Alles zurück stellt den Öffnungsstand her")
	if not vorher:
		q.verwerfen(SpawnSeite.PFAD)
	print("WERKSTATT_SPAWN: ", "ok" if fehler == 0 else "FEHLER")
	quit(fehler)
