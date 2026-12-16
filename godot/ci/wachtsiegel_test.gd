extends Node
## Test (godot --headless --path godot res://ci/wachtsiegel_test.tscn): Wachtsiegel (#180, Etappe 1) – einmalige Reise
##  - netz/gegenstaende.json trägt „reise“ (Text), Netz schickt dafür {t:inv, tat:reisen, fach} statt benutzen
##  - Rucksack-Menü: „Siegel brechen (Reise)“ als erste Aktion
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	var g: Dictionary = Netz.gegenstand("wachtsiegel")
	_pruef(g.has("reise") and String(g.reise).contains("Grauwacht"), "Wachtsiegel hat ein Reiseziel: %s" % str(g.get("reise")))
	_pruef(not Netz.gegenstand("federsiegel").has("reise"), "Federsiegel ist keine Reise")
	Netz._inventar({"faecher": [{"g": "wachtsiegel", "n": 3}]})
	var hud := Control.new()
	hud.set_script(load("res://ci/menue_attrappe.gd"))
	add_child(hud)
	var r = load("res://hud/fenster_inventar.gd").new()
	hud.add_child(r)
	await get_tree().process_frame
	r._menue(0, "wachtsiegel", false)
	var t: Array = (hud.zuletzt.get("gruppen", [{}])[0].get("aktionen", []) as Array).map(func(a): return String(a["text"]))
	_pruef(t.size() >= 1 and t[0] == Tx.t("Siegel brechen (Reise)"), "Menü: %s" % str(t))
	print("WACHTSIEGEL: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
