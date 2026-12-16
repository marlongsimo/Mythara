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
	_pruef(p1.size() == 9 and "hals" in p1 and "ring" in p1 and "haende" in p1 and "fuesse" in p1 and A.zeilen() == 5, "Etappe 1: + Hals, Ring, Hände, Füße (Jagdmarken-Laden, Nutzer 16.12.), 5 Zeilen %s" % str(A.plaetze()))
	A.test_etappen = [1, 2]
	_pruef(A.plaetze().size() == 9 and A.zeilen() == 5, "Etappe 2: dieselben 9 Plätze, 5 Zeilen")
	A.test_etappen = [1]
	_pruef(Netz.reise_rest("amulett_der_wacht", null) == 5, "Amulett ohne Merker: voll (5)")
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
	var r = load("res://hud/fenster_inventar.gd").new()
	hud.add_child(r)
	await get_tree().process_frame
	r._menue(0, "hafenanhaenger", false)
	var t3: Array = (hud.zuletzt.get("gruppen", [{}])[0].get("aktionen", []) as Array).map(func(a): return String(a["text"]))
	_pruef(t3.size() >= 2 and t3[0] == Tx.t("Ausrüsten") and t3[1] == Tx.t("Reiben: %s") % "Kielmund", "Rucksack Hafenanhänger: %s" % str(t3))
	A.test_etappen = []
	print("SCHMUCK: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
