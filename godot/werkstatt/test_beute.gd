extends SceneTree
## Prüfung des Werkstatt-Reiters „Beute und Läden“ (werkstatt/beute.gd) mit nachgestelltem Server: Grundwert (ts), Anpassung { wert, ts }, Zurück löscht
## (auch leere Objekte), Dateistil, Prüfung, Drop-Simulation jetzt gegen mit Änderung, Oberfläche. Aufruf: godot --headless --path godot -s res://werkstatt/test_beute.gd

const Quelle := preload("res://werkstatt/quelle.gd")
const BeuteSeite := preload("res://werkstatt/beute.gd")
const ServerZugang := preload("res://werkstatt/server.gd")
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
	var vb := q.geaendert.has(BeuteSeite.PFADE["beute"])
	var vl := q.geaendert.has(BeuteSeite.PFADE["laeden"])
	var s := ServerZugang.new()
	root.add_child(s)
	var b := BeuteSeite.new(w)
	b.server = s
	root.add_child(b)
	b.daten_setzen("beute", {"werte": {"wolf": [{"g": "wolfsfell", "chance": 40.0, "anzahl": [1, 2]}, {"g": "wolfszahn", "chance": 5.0, "anzahl": [1, 1]}], "hase": [{"g": "hasenfell", "chance": 60.0, "anzahl": [1, 1]}]},
		"angepasst": {"wolf.wolfszahn.chance": {"ts": 4.0, "wert": 5.0}}, "rahmen": {"chance": {"min": 0.000001, "max": 100}}})
	b.daten_setzen("laeden", {"werte": {"schmied": [{"g": "eisenbarren", "preis": 120}]}, "angepasst": {}})
	b.anp["beute"] = {"wolf": {"wolfszahn": {"chance": {"wert": 5.0, "ts": 4.0}}}}
	_pruef(b._ids["beute"] == ["hase", "wolf"] and b._ids["laeden"] == ["schmied"], "Listen sortiert")
	_pruef(b.ts_wert("beute", "wolf", "wolfszahn", "chance") == 4.0 and b.aktuell("beute", "wolf", "wolfszahn", "chance") == 5.0, "Grundwert aus ts der Server-Anpassung, Wert der Datei 5")
	_pruef(b.ts_wert("beute", "wolf", "wolfsfell", "anzahl") == [1, 2], "Anzahl: Grundwert")
	_pruef(b.ts_wert("beute", "hase", "hasenfell", "anzahl") == [1, 1], "Anzahl fehlt → [1, 1]")
	b.setzen("beute", "wolf", "wolfsfell", "chance", 50.0)
	var bl = b.blatt("beute", "wolf", "wolfsfell", "chance")
	_pruef(bl is Dictionary and bl["wert"] == 50.0 and bl["ts"] == 40.0, "Anpassung { wert: 50, ts: 40 }")
	b.setzen("beute", "wolf", "wolfsfell", "anzahl", [2, 3])
	_pruef(b.blatt("beute", "wolf", "wolfsfell", "anzahl")["wert"] == [2, 3], "Anzahl [2, 3]")
	b.setzen("beute", "wolf", "wolfszahn", "chance", 4.0)
	_pruef(b.blatt("beute", "wolf", "wolfszahn", "chance") == null, "Wert = Grundwert → Eintrag gelöscht")
	var t := b.datei_text("beute")
	_pruef(t.begins_with("{\n  \"wolf\": {\n    \"wolfsfell\": {\n      \"chance\": {") and t.ends_with("}\n") and JSON.parse_string(t) is Dictionary, "Dateistil: 2 Leerzeichen, Zeilenende, gültig")
	b.setzen("beute", "wolf", "wolfsfell", "chance", 40.0)
	b.setzen("beute", "wolf", "wolfsfell", "anzahl", [1, 2])
	_pruef((b.anp["beute"] as Dictionary).is_empty() and b.datei_text("beute") == "{}\n", "alles zurück: Datei = {} (leere Objekte weg)")
	# Läden
	b.setzen("laeden", "schmied", "eisenbarren", "preis", 150)
	_pruef(b.blatt("laeden", "schmied", "eisenbarren", "preis")["ts"] == 120 and b.ist_angepasst("laeden", "schmied"), "Laden-Preis { wert: 150, ts: 120 }")
	b.speichern("laeden")
	_pruef(q.geaendert.has(BeuteSeite.PFADE["laeden"]) and JSON.parse_string(q.text(BeuteSeite.PFADE["laeden"]))["schmied"]["eisenbarren"]["preis"]["wert"] == 150, "als offene Änderung in der Quelle")
	# Server nachgestellt: Prüfung und Simulation
	var aufrufe: Array = []
	s.anfrage_hook = func(_m, pfad, body):
		aufrufe.append({"pfad": pfad, "body": body})
		if pfad == "/werkstatt/pruefen":
			return {"code": 200, "json": {"ok": body["datei"] == "laeden", "fehler": [] if body["datei"] == "laeden" else [{"pfad": "wolf.x.chance", "text": "Unbekannt | Unknown"}], "warnungen": []}}
		if pfad == "/werkstatt/rechner/beute":
			var mit: bool = body.has("beute")
			return {"code": 200, "json": {"ok": true, "arten": {"wolf": {"name": "Wolf", "eintraege": [
				{"g": "wolfsfell", "chance": 40.0, "proKill": 0.4, "je1000": 400.0 if not mit else 500.0, "medianKills": 2.0},
				{"g": "wolfszahn", "chance": 4.0, "proKill": 0.04, "je1000": 40.0, "medianKills": 17.0}]}}}}
		return {"code": 404, "json": {"ok": false}}
	var p1: Dictionary = await b.pruefen("laeden")
	var p2: Dictionary = await b.pruefen("beute")
	_pruef(p1["ok"] and not p2["ok"] and p2["fehler"][0]["pfad"] == "wolf.x.chance", "Prüfung: Laden ok, Beute-Fehler mit Pfad")
	b._sel = "wolf"
	b.art = "beute"
	await b.simulation_holen()
	_pruef(aufrufe.size() == 3 and not aufrufe[2]["body"].has("beute"), "Simulation ohne Änderungen: ein Aufruf mit den wirksamen Werten")
	b.setzen("beute", "wolf", "wolfsfell", "chance", 50.0)
	aufrufe.clear()
	await b.simulation_holen()
	_pruef(aufrufe.size() == 2 and aufrufe[1]["body"]["beute"]["wolf"]["wolfsfell"]["chance"]["wert"] == 50.0, "mit Änderungen: zweiter Aufruf mit der Anpassung im Body")
	var a0: Dictionary = BeuteSeite.sim_zeilen(b.sim_jetzt, "wolf")[0]
	var a1: Dictionary = BeuteSeite.sim_zeilen(b.sim_neu, "wolf")[0]
	_pruef(a0["je1000"] == 400.0 and a1["je1000"] == 500.0, "Vorher/Nachher unterscheiden sich")
	_pruef(b.name_von("unbekanntes_ding") == "unbekanntes_ding", "unbekannter Gegenstand: Kennung statt Name")
	# Oberfläche
	var host := Control.new()
	root.add_child(host)
	b.ui_seite(host)
	b._seite.visible = true
	b._geladen["beute"] = true
	b._aufbauen()
	b._waehlen("wolf")
	_pruef(b._zeilen.has("wolf.wolfsfell") and b._zeilen.has("wolf.wolfszahn"), "Formular zeigt die Beute des Wolfs")
	b._tab("laeden")
	b._geladen["laeden"] = true
	b._waehlen("schmied")
	_pruef(b._zeilen.has("schmied.eisenbarren"), "Läden: Waren des Schmieds")
	if not vb:
		q.verwerfen(BeuteSeite.PFADE["beute"])
	if not vl:
		q.verwerfen(BeuteSeite.PFADE["laeden"])
	print("WERKSTATT_BEUTE: ", "ok" if fehler == 0 else "FEHLER")
	quit(fehler)
