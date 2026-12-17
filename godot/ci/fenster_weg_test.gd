extends Node
## Test (godot --headless --path godot res://ci/fenster_weg_test.tscn): Fenster an Figur/Station schließen sich beim Weggehen (17.12.),
## eigene Fenster bleiben offen; Gespräch meldet dem Server das Ende
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	load("res://hud/test/testdaten.gd").fuellen(get_tree().root, "hud")
	var hud = load("res://hud/hud.tscn").instantiate()
	add_child(hud)
	for i in 10:
		await get_tree().process_frame
	Spielzustand.held["pos"] = Vector2(10, 10)
	hud.fenster_oeffnen("laden", "laden", {"id": "waffen"})
	await get_tree().process_frame
	_pruef(hud._offen == "laden", "Laden offen")
	Spielzustand.held["pos"] = Vector2(12.5, 10)
	hud.zu_weit_pruefen()
	_pruef(hud._offen == "laden", "2,5 Felder weg: bleibt offen")
	Spielzustand.held["pos"] = Vector2(13.6, 10)
	hud.zu_weit_pruefen()
	_pruef(hud._offen == "", "3,6 Felder weg: Laden zu")
	# eigenes Fenster bleibt
	Spielzustand.held["pos"] = Vector2(10, 10)
	hud.fenster_oeffnen("inventar", "rucksack")
	await get_tree().process_frame
	Spielzustand.held["pos"] = Vector2(30, 10)
	hud.zu_weit_pruefen()
	_pruef(hud._offen == "rucksack", "Rucksack: bleibt beim Weggehen offen")
	hud.fenster_schliessen()
	# Gespräch: Ende an den Server (Spielzustand.dialog bekommt „ende“)
	Spielzustand.held["pos"] = Vector2(10, 10)
	var d: Dictionary = load("res://hud/fenster_dialog.gd").testdaten("ohne")
	hud.fenster_oeffnen("dialog", "dialog", d)
	await get_tree().process_frame
	_pruef(hud._offen == "dialog", "Gespräch offen")
	var zu := [false]
	Spielzustand.dialog_neu.connect(func(m): if m.get("ende", false): zu[0] = true)
	Spielzustand.held["pos"] = Vector2(10, 14)
	hud.zu_weit_pruefen()
	_pruef(hud._offen == "" and zu[0], "Gespräch: 4 Felder weg → zu und dialogzu")
	Werte.setzen({"fenster": {"zu_weit": 6.0}})
	Spielzustand.held["pos"] = Vector2(10, 10)
	hud.fenster_oeffnen("bank", "bank")
	await get_tree().process_frame
	Spielzustand.held["pos"] = Vector2(14, 10)
	hud.zu_weit_pruefen()
	_pruef(hud._offen == "bank", "fenster.zu_weit = 6 (nachladbar): 4 Felder bleibt offen")
	Werte.setzen(null)
	print("FENSTER_WEG: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
