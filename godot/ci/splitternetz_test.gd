extends Node
## Test (godot --headless --path godot res://ci/splitternetz_test.tscn): Etappe 1 – Splitternetz (shared/splitternetz.ts, splitternetzfrei.ts)
##  - ohne Etappe: Wegstein-Ziele = freigeschaltete alte Ziele (Quest fertig)
##  - mit Etappe 1: freie Steine = Quest-Steine (Quest fertig), gebundene (Merker splitterstein_<id>), Übergang vom alten Ziel (ersetzt)
##  - Stein in der Welt: Tipp auf einen ungebundenen Stein → Anzeige „Splitterstein binden“, hinlaufen; gebunden → Hinweis, kein Laufen
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ids(a: Array) -> Array:
	return a.map(func(z): return String(z["id"]))

func _ready() -> void:
	var d: Dictionary = Netz.splitternetz()
	_pruef((d.get("steine", []) as Array).size() == 13 and int(d.get("preis", 0)) == 250, "Daten: 13 Steine, Preis 250")
	Netz._quest_roh = {"weidenhain_der_wegstein": "fertig", "osthof_die_muehle_steht_still": "fertig"}
	Spielzustand.inventar = {"plaetze": [], "roh": {"merker": ["splitterstein_graufurt"]}}
	Spielzustand.etappen = []
	var alt := _ids(Netz.wegziele())
	_pruef(alt == ["weidenhain_linde", "osthof_muehle"], "ohne Etappe: alte Ziele %s" % str(alt))
	Spielzustand.etappen = [1]
	var neu := _ids(Netz.wegziele())
	_pruef("weidenhain_linde" in neu and "graufurt" in neu and "nordsaum" in neu and not "osthof_muehle" in neu, "Etappe 1: Steine %s" % str(neu))
	_pruef(not "kielmund" in neu, "Kielmund-Stein ohne Quest gesperrt")
	# Welt: Stein antippen
	var gel = load("res://skripte/gelaende.gd").new()
	gel.daten(JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/welt.json")))
	var o = load("res://skripte/orte.gd").new()
	o.gel = gel
	var ia: Array = []
	var ia_frei: Array = []
	for e in JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/interaktionen.json")):
		if String(e[0]) == "splitterstein_hochpass": ia = e
		if String(e[0]) == "splitterstein_graufurt": ia_frei = e
	_pruef(not ia.is_empty() and not ia_frei.is_empty(), "Steine stehen in den Weltdaten")
	var anzeige := [""]
	Spielzustand.tat_gezeigt.connect(func(t, _a = "", _b = null): anzeige[0] = String(t))
	Spielzustand.held = {"pos": Vector2(float(ia[2]) + 20.0, float(ia[3]))}
	Netz._ankunft = {}
	_pruef(o._stein_tun(ia, Spielzustand.held.pos) and anzeige[0] == Tx.t("Splitterstein binden") and not Netz._ankunft.is_empty(), "ungebundener Stein: Anzeige „Splitterstein binden“, Held läuft hin")
	if not Netz._ankunft.is_empty():
		_pruef((Netz._ankunft["stand"] as Vector2).distance_to(Vector2(float(ia[2]), float(ia[3]))) <= 3.0, "Stehplatz höchstens 3 Felder vom Stein")
	Netz._ankunft = {}
	Spielzustand.chat.clear()
	_pruef(o._stein_tun(ia_frei, Spielzustand.held.pos) and Netz._ankunft.is_empty(), "gebundener Stein: kein Laufen")
	Spielzustand.etappen = []
	_pruef(not o._stein_tun(ia, Spielzustand.held.pos), "ohne Etappe: Stein bleibt ein Schild zum Lesen")
	o.free()
	print("SPLITTERNETZ: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
