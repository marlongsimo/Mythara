extends Node
## Test (godot --headless --path godot res://ci/schmuck_test.tscn): Etappe 1 – Hals- und Ringplatz, Reise-Schmuck (shared/schmuck.ts)
##  - Ausrüstungskreuz wie im Web: ohne Etappe 5 Plätze in 3 Zeilen; Etappe 1: + Hals, Ring (4 Zeilen); Etappe 2: + Hände, Füße (5 Zeilen)
##  - Ladungen: fehlt reise = voll (5), sonst der Wert; anderer Schmuck: keine Ladungsanzeige
##  - Menü am angelegten Amulett der Wacht: Ablegen + Reiben nach Graufurt/Grauwacht/Passwacht; Rucksack: Ausrüsten + Reiben
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	var A = load("res://hud/fenster_ausruestung.gd")
	A.test_etappen = []
	Spielzustand.etappen = []
	_pruef(A.plaetze().size() == 5 and A.zeilen() == 3, "ohne Etappe: 5 Plätze, 3 Zeilen")
	A.test_etappen = [1]
	var p1: Array = A.plaetze().map(func(p): return p[0])
	_pruef(p1.size() == 7 and "hals" in p1 and "ring" in p1 and A.zeilen() == 4, "Etappe 1: + Hals und Ring, 4 Zeilen %s" % str(A.plaetze()))
	A.test_etappen = [1, 2]
	_pruef(A.plaetze().size() == 9 and A.zeilen() == 5, "Etappe 2: + Hände und Füße, 5 Zeilen")
	A.test_etappen = [1]
	_pruef(Netz.reise_rest("amulett_der_wacht", null) == 0, "Amulett ohne Merker: leer (0) – seit 16.12.")
	_pruef(Netz.reise_rest("amulett_der_wacht", {"frei": true}) == 5, "Altbestand (frei): voll (5)")
	_pruef(Netz.reise_rest("amulett_der_wacht", {"reise": 0}) == 0, "reise 0: leer")
	_pruef(Netz.reise_rest("amulett_der_wacht", {"reise": 2}) == 2, "Amulett mit reise 2: 2")
	_pruef(Netz.reise_rest("soeldnerring", null) == -1, "Söldnerring: keine Ladungen")
	Netz._inventar({"faecher": [{"g": "hafenanhaenger", "n": 1}], "angelegt": {"hals": "amulett_der_wacht", "ring": "soeldnerring"}, "angelegtD": {"hals": {"reise": 3}}})
	var hud := Control.new()
	hud.set_script(load("res://ci/menue_attrappe.gd"))
	add_child(hud)
	var w = A.new()
	hud.add_child(w)
	await get_tree().process_frame
	await get_tree().process_frame
	w._menue("hals")
	var t1: Array = (hud.zuletzt.get("gruppen", [{}])[0].get("aktionen", []) as Array).map(func(a): return String(a["text"]))
	_pruef(t1.size() == 4 and t1[0] == Tx.t("Ablegen") and t1[1] == Tx.t("Reiben: %s") % "Graufurt", "Menü Amulett: %s" % str(t1))
	w._menue("ring")
	var t2: Array = (hud.zuletzt.get("gruppen", [{}])[0].get("aktionen", []) as Array).map(func(a): return String(a["text"]))
	_pruef(t2 == [Tx.t("Ablegen")], "Menü Söldnerring: nur Ablegen")
	var labels: Array = w.find_children("*", "Label", true, false).map(func(l): return l.text)
	_pruef("3" in labels, "Ladungen 3 am Hals sichtbar %s" % str(labels))
	# leer: kein Reiben, Hinweis zum Bindestein (angelegt und im Rucksack)
	Netz._inventar({"faecher": [{"g": "hafenanhaenger", "n": 1}], "angelegt": {"hals": "amulett_der_wacht"}, "angelegtD": {}})
	w._menue("hals")
	var t_leer: Array = (hud.zuletzt.get("gruppen", [{}])[0].get("aktionen", []) as Array).map(func(a): return String(a["text"]))
	_pruef(t_leer.size() == 2 and t_leer[1] == Tx.t("Leer – am Bindestein aufladen"), "leeres Amulett: Hinweis statt Reiben %s" % str(t_leer))
	_pruef(Netz.reise_rest("hafenanhaenger", Netz.fach_daten(0)) == 0, "Hafenanhänger im Rucksack ohne Merker: leer")
	var r = load("res://hud/fenster_inventar.gd").new()
	hud.add_child(r)
	await get_tree().process_frame
	r._menue(0, "hafenanhaenger", false)
	var t3: Array = (hud.zuletzt.get("gruppen", [{}])[0].get("aktionen", []) as Array).map(func(a): return String(a["text"]))
	_pruef(t3.size() >= 2 and t3[0] == Tx.t("Ausrüsten") and t3[1] == Tx.t("Leer – am Bindestein aufladen"), "Rucksack Hafenanhänger leer: Hinweis %s" % str(t3))
	Netz._inventar({"faecher": [{"g": "hafenanhaenger", "n": 1, "d": {"reise": 1}}], "angelegt": {}, "angelegtD": {}})
	r._menue(0, "hafenanhaenger", false)
	var t4: Array = (hud.zuletzt.get("gruppen", [{}])[0].get("aktionen", []) as Array).map(func(a): return String(a["text"]))
	_pruef(t4.size() >= 2 and t4[0] == Tx.t("Ausrüsten") and t4[1] == Tx.t("Reiben: %s") % "Kielmund", "Rucksack Hafenanhänger geladen: Reiben %s" % str(t4))
	A.test_etappen = []
	print("SCHMUCK: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
