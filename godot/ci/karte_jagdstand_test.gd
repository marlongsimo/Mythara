extends Node
## Test (Bildschirm nötig: xvfb-run godot --path godot res://ci/karte_jagdstand_test.tscn): Entwurf vom Nutzer freigegeben 17.12.
## Karten-Knopf fest am Kartenring (dreht nicht mit), Tipp öffnet/schließt die Karte; Leiste „Jagd“ öffnet den Jagdauftrag als Seitenfenster
## (wie der Rucksack), zweiter Tipp schließt; die Jagdtafel öffnet weiter die Auswahl (fenster_jagd).
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _tipp(c: Control) -> void:
	for p in [true, false]:
		var e := InputEventMouseButton.new()
		e.button_index = MOUSE_BUTTON_LEFT
		e.pressed = p
		c.gui_input.emit(e)

func _ready() -> void:
	Einstellungen.debug_hud = false
	var hud = load("res://hud/hud.tscn").instantiate()
	add_child(hud)
	await get_tree().create_timer(0.5).timeout
	var k: Control = hud.find_child("KartenKnopf", true, false)
	_pruef(k != null, "Karten-Knopf an der Minikarte")
	if k != null:
		var p := k.get_parent()
		var dreht := false
		while p != null and p != hud:
			if p is Control and absf((p as Control).rotation) > 0.0001:
				dreht = true
			p = p.get_parent()
		var r0 := k.get_global_rect()
		await get_tree().create_timer(0.3).timeout
		_pruef(not dreht and k.get_global_rect() == r0 and absf(k.rotation) < 0.0001, "Karten-Knopf fest (keine Drehung)")
		_tipp(k)
		await get_tree().process_frame
		_pruef(hud._offen == "karte", "Tipp öffnet die Karte")
		_tipp(k)
		await get_tree().process_frame
		_pruef(hud._offen == "", "zweiter Tipp schließt die Karte")
	Spielzustand.jagd = {"auftrag": {"typ": "heidewolf", "name": "Heidewolf", "soll": 12, "ist": 5, "seit": 0}, "marken": 14, "abbruchFrei": false}
	hud._menue("jagd")
	await get_tree().process_frame
	_pruef(hud._offen == "jagd" and hud._fenster_rf != null and String(hud._fenster_rf.get_script().resource_path).ends_with("fenster_jagdstand.gd"), "Leiste „Jagd“ → Seitenfenster Jagdauftrag")
	_pruef(hud._fenster_rf != null and hud._fenster_rf.find_child("*", true, false) != null, "Seitenfenster hat Inhalt")
	hud._menue("jagd")
	await get_tree().process_frame
	_pruef(hud._offen == "", "zweiter Tipp schließt das Seitenfenster")
	Spielzustand.jagd_zeigen.emit(load("res://hud/fenster_jagd.gd").testdaten("angebote"))
	await get_tree().process_frame
	_pruef(hud._offen == "jagd" and hud._fenster_rf != null and String(hud._fenster_rf.get_script().resource_path).ends_with("fenster_jagd.gd"), "Jagdtafel öffnet weiter die Auswahl (drei Angebote)")
	print("KARTE_JAGDSTAND: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
