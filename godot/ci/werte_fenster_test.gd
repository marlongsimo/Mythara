extends Node
## Test (godot --headless --path godot res://ci/werte_fenster_test.tscn): Werte der Ausrüstung (Knopf „i“, Wunsch des Nutzers 16.12.)
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1
func _ready() -> void:
	var F = load("res://hud/fenster_werte.gd")
	var s: Dictionary = F.summen({"waffe": "ritterschwert", "brust": "lederpanzer"})
	_pruef(int(s.angriff.geschick) == 7 and int(s.angriff.staerke) == 6 and int(s.abwehr.nah) == 9 and int(s.waffe.ticks) == 4, "Summen: Schwert + Lederpanzer (%s)" % str(s.angriff))
	var r: Dictionary = F.summen({"kopf": "rabenkapuze", "brust": "rabenpanzer", "beine": "rabenbeinschuetzer"})
	_pruef((r.besonders as Array).any(func(t): return String(t).begins_with("Rabenset")), "volles Rabenset: Set-Bonus unter Besonderheiten")
	var r2: Dictionary = F.summen({"kopf": "rabenkapuze", "brust": "rabenpanzer"})
	_pruef((r2.besonders as Array).is_empty(), "halbes Set: kein Set-Bonus")
	_pruef(F.summen({}).waffe.is_empty(), "ohne Waffe: Fäuste")
	Spielzustand.inventar = {"ausgeruestet": {"waffe": "ritterschwert", "kopf": "rabenkapuze"}}
	var hud := Control.new()
	hud.set_script(load("res://ci/menue_attrappe.gd"))
	hud.size = Vector2(1997, 923)
	add_child(hud)
	var f = F.new()
	f.daten = {"ohne_rucksack": true}
	hud.add_child(f)
	await get_tree().process_frame
	var k: Array = f.find_children("*", "Button", true, false).filter(func(b): return b.has_meta("werte_platz"))
	_pruef(k.size() == 2, "Fenster: angelegte Plätze antippbar (ablegen)")
	print("WERTE_FENSTER: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
