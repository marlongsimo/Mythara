extends SceneTree
## Prüfung des Werkstatt-Reiters „Gegner“ (werkstatt/gegner.gd) mit einem nachgestellten Server (ohne Netz):
##  · TS-Wert, Anpassung, „aktuell“; Setzen schreibt { wert, ts }, Zurück auf den Grundwert löscht den Eintrag (und leere Objekte)
##  · Datei: 2 Leerzeichen, Zeilenende, leer = {}; ganze Zahlen ohne „.0“
##  · Prüfung über POST /werkstatt/pruefen (Antwort des Servers wird ausgewertet; Fehler blockieren)
## Aufruf: godot --headless --path godot -s res://werkstatt/test_gegner.gd

const Quelle := preload("res://werkstatt/quelle.gd")
const GegnerSeite := preload("res://werkstatt/gegner.gd")
const ServerZugang := preload("res://werkstatt/server.gd")
var fehler := 0

class UiAttrappe extends RefCounted:
	var BREITE_REITER := 92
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
	var vorher := q.geaendert.has(GegnerSeite.PFAD)
	var s := ServerZugang.new()
	root.add_child(s)
	var g := GegnerSeite.new(w)
	g.server = s
	root.add_child(g)
	g.daten_setzen({"werte": {
		"wolf": {"name": "Wolf", "stufe": 2, "lp": 60, "tempo": 3.5, "v2": {"geschick": 10, "staerke": 12, "defense": 4, "ticks": 4, "abwehr": {"nah": 5, "fern": 3, "magie": 2}}, "widerstand": {"magie": 1.5}},
		"hase": {"name": "Hase", "stufe": 1, "lp": 10, "tempo": 4.0}},
		"angepasst": {"wolf.lp": {"ts": 50, "wert": 60}}})
	g.anp = {"wolf": {"lp": {"wert": 60, "ts": 50}}}   # wie die Datei im Repo: dieselbe Anpassung, die der Server anwendet
	_pruef(g._ids == ["hase", "wolf"], "Gegner nach Stufe sortiert")
	_pruef(g.ts_wert("wolf", ["lp"]) == 50 and g.aktuell("wolf", ["lp"]) == 60, "TS-Wert aus der Server-Anpassung (ts 50), Wert in der Datei: 60")
	_pruef(g.ts_wert("wolf", ["v2", "staerke"]) == 12, "TS-Wert = wirksamer Wert, wenn nicht angepasst")
	_pruef(is_equal_approx(float(g.ts_wert("wolf", ["widerstand", "nah"])), 1.0), "Widerstand fehlt → 1")
	_pruef(is_equal_approx(float(g.ts_wert("wolf", ["v2", "fernkampf"])), 0.0), "v2-Feld fehlt → 0")
	# Setzen
	g.setzen("wolf", ["v2", "staerke"], 15.0)
	var b = g.blatt("wolf", ["v2", "staerke"])
	_pruef(b is Dictionary and b["wert"] == 15 and b["ts"] == 12, "Anpassung { wert: 15, ts: 12 }")
	_pruef(typeof(b["wert"]) == TYPE_INT, "ganze Zahl als Ganzzahl")
	g.setzen("wolf", ["v2", "abwehr", "nah"], 8.0)
	g.setzen("wolf", ["widerstand", "nah"], 0.75)
	_pruef(is_equal_approx(float(g.blatt("wolf", ["widerstand", "nah"])["wert"]), 0.75) and g.blatt("wolf", ["widerstand", "nah"])["ts"] == 1.0, "Widerstand 0,75 gegen ts 1")
	g.setzen("wolf", ["lp"], 50)   # = TS-Wert (nicht der wirksame): Eintrag von der Datei gibt es nicht → nichts zu löschen, aber auch kein Eintrag
	_pruef(g.blatt("wolf", ["lp"]) == null, "Wert = TS-Wert → kein Eintrag")
	g.setzen("wolf", ["lp"], 80)
	_pruef(g.blatt("wolf", ["lp"])["ts"] == 50, "lp gegen den TS-Wert 50 geschrieben (nicht gegen 60)")
	var text := g.datei_text()
	_pruef(text.begins_with("{\n  \"wolf\": {\n    \"") and text.ends_with("}\n"), "Schreibstil: 2 Leerzeichen, Zeilenende")
	_pruef(not text.contains(".0") and JSON.parse_string(text) is Dictionary, "ganze Zahlen ohne .0, gültiges JSON")
	# Zurück
	g.setzen("wolf", ["v2", "abwehr", "nah"], 5.0)
	_pruef(g.blatt("wolf", ["v2", "abwehr"]) == null, "Abwehr zurück: leeres Objekt entfernt")
	g.setzen("wolf", ["v2", "staerke"], 12.0)
	_pruef(g.blatt("wolf", ["v2"]) == null, "v2 leer entfernt")
	g.setzen("wolf", ["widerstand", "nah"], 1.0)
	g.setzen("wolf", ["lp"], 50)
	_pruef(g.anp.is_empty() and g.datei_text() == "{}\n", "alles zurück: Datei = {}")
	_pruef(not g.ist_angepasst("wolf"), "nicht mehr angepasst")
	# Speichern in die Quelle
	g.setzen("hase", ["tempo"], 5.5)
	g.speichern()
	_pruef(q.geaendert.has(GegnerSeite.PFAD) and JSON.parse_string(q.text(GegnerSeite.PFAD))["hase"]["tempo"]["wert"] == 5.5, "als offene Änderung in der Quelle")
	# Prüfung beim (nachgestellten) Server
	s.anfrage_hook = func(methode, pfad, body):
		if pfad == "/werkstatt/pruefen" and body["datei"] == "gegner":
			var ok: bool = not body["inhalt"].has("boese")
			return {"code": 200, "json": {"ok": ok, "fehler": [] if ok else [{"pfad": "boese.lp", "text": "Unbekannte Id | Unknown id"}], "warnungen": []}}
		return {"code": 404, "json": {"ok": false}}
	var r: Dictionary = await g.pruefen()
	_pruef(r["ok"], "Prüfung: in Ordnung")
	g.anp["boese"] = {"lp": {"wert": 5, "ts": 1}}
	r = await g.pruefen()
	_pruef(not r["ok"] and r["fehler"].size() == 1 and r["fehler"][0]["pfad"] == "boese.lp", "Prüfung: Fehler blockiert, Pfad kommt zurück")
	s.anfrage_hook = func(_m, _p, _b): return {"code": 503, "json": {"ok": false, "text": "aus"}}
	r = await g.pruefen()
	_pruef(not r["ok"] and String(r["meldung"]).contains("Schnittstelle"), "Server aus (503): verständliche Meldung")
	s.anfrage_hook = func(_m, _p, _b): return {"code": 403, "json": {"ok": false}}
	r = await g.pruefen()
	_pruef(not r["ok"] and String(r["meldung"]).contains("Schlüssel"), "falscher Schlüssel (403): verständliche Meldung")
	# Balance-Rechner (nachgestellt) und Grenzen vom Server
	var aufrufe: Array = []
	s.anfrage_hook = func(_m, pfad, body):
		aufrufe.append({"pfad": pfad, "body": body})
		if pfad == "/werkstatt/rechner/balance":
			var mit: bool = body.has("gegner")
			return {"code": 200, "json": {"ok": true, "arten": {"wolf": {"name": "Wolf", "stufe": 2, "zeilen": [
				{"held": 10, "siegSek": 6.5, "todSek": 30.0 if not mit else 20.0, "verhaeltnis": 0.4 if not mit else 0.6, "farbe": "gruen" if not mit else "gelb", "dpsHeld": 9.0, "dpsGegner": 3.0},
				null,
				{"held": 50, "siegSek": 2.0, "todSek": 90.0, "verhaeltnis": 0.1, "farbe": "gruen", "dpsHeld": 30.0, "dpsGegner": 1.0}]}}}}
		return {"code": 404, "json": {"ok": false}}
	g.anp = {}
	g._sel = "wolf"
	await g.balance_holen()
	_pruef(aufrufe.size() == 1 and not aufrufe[0]["body"].has("gegner") and aufrufe[0]["body"]["arten"] == ["wolf"], "Balance ohne Änderungen: ein Aufruf mit den wirksamen Werten")
	_pruef(GegnerSeite.balance_zeilen(g.bal_jetzt, "wolf").size() == 2, "leere Zeilen werden übersprungen")
	g.setzen("wolf", ["v2", "staerke"], 15.0)
	aufrufe.clear()
	await g.balance_holen()
	_pruef(aufrufe.size() == 2 and aufrufe[1]["body"].has("gegner") and aufrufe[1]["body"]["gegner"]["wolf"]["v2"]["staerke"]["wert"] == 15, "Balance mit Änderungen: zweiter Aufruf mit der Anpassung im Body")
	var vor: Dictionary = GegnerSeite.balance_zeilen(g.bal_jetzt, "wolf")[0]
	var nach: Dictionary = GegnerSeite.balance_zeilen(g.bal_neu, "wolf")[0]
	_pruef(vor["farbe"] == "gruen" and nach["farbe"] == "gelb" and is_equal_approx(float(nach["todSek"]), 20.0), "Vorher/Nachher unterscheiden sich")
	g.rahmen = {"v2.staerke": {"min": 5, "max": 500, "ganz": true}}
	var gr := g.grenzen(["v2.staerke", 0.0, 1000.0, 1.0, false, "", ""])
	_pruef(gr["min"] == 5.0 and gr["max"] == 500.0 and gr["ganz"], "Grenzen kommen vom Server (rahmen)")
	var gr2 := g.grenzen(["lp", 1.0, 99.0, 1.0, true, "", ""])
	_pruef(gr2["max"] == 99.0, "ohne rahmen: Anzeigegrenzen")
	g.anp = {}
	# Oberfläche aufbauen (ohne Absturz)
	var host := Control.new()
	root.add_child(host)
	g.ui_seite(host)
	g._seite.visible = true
	g._aufbauen()
	g._geladen = true
	g._liste_fuellen()
	g._waehlen("wolf")
	_pruef(g._felder.has("lp") and g._felder.has("v2.abwehr.nah") and g._felder.has("widerstand.magie"), "Formular zeigt Felder des Wolfs")
	g._waehlen("hase")
	_pruef(g._felder.has("lp") and not g._felder.has("v2.staerke"), "Hase ohne v2: keine Kampfwerte")
	if not vorher:
		q.verwerfen(GegnerSeite.PFAD)
	print("WERKSTATT_GEGNER: ", "ok" if fehler == 0 else "FEHLER")
	quit(fehler)
