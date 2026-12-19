extends Node
## Test (Bildschirm nötig: xvfb-run godot --path godot res://ci/fenster_laufen_test.tscn): Fehler 19.12. – der Leisten-Reiter „Jagdauftrag“
## (fenster_jagdstand) schloss sich beim Laufen, weil er den Schlüssel „jagd“ der Jagdtafel teilt. Fenster an Figuren/Stationen schließen beim
## Weggehen weiter; welche, steht nachladbar in einstellungen fenster.zu_weit_fenster (Fenster-Datei).
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _laufen(hud, weit: float) -> void:
	Spielzustand.held["pos"] = Vector2(100.0 + weit, 100.0)
	hud.zu_weit_pruefen()
	await get_tree().process_frame

func _ready() -> void:
	Einstellungen.debug_hud = false
	var hud = load("res://hud/hud.tscn").instantiate()
	add_child(hud)
	await get_tree().create_timer(0.5).timeout
	Spielzustand.jagd = {"auftrag": {"typ": "heidewolf", "name": "Heidewolf", "soll": 12, "ist": 5, "seit": 0}, "marken": 14, "abbruchFrei": false}
	Spielzustand.held["pos"] = Vector2(100.0, 100.0)
	hud._menue("jagd")
	await get_tree().process_frame
	_pruef(hud._offen == "jagd", "Leiste „Jagdauftrag“ offen")
	await _laufen(hud, 10.0)
	_pruef(hud._offen == "jagd", "Jagdauftrag bleibt offen, wenn der Held 10 Felder läuft")
	hud._menue("jagd")
	await get_tree().process_frame
	_pruef(hud._offen == "", "schließt nur per Tipp")
	await _laufen(hud, 0.0)
	Spielzustand.jagd_zeigen.emit(load("res://hud/fenster_jagd.gd").testdaten("angebote"))
	await get_tree().process_frame
	_pruef(hud._offen == "jagd", "Jagdtafel-Auswahl offen")
	await _laufen(hud, 10.0)
	_pruef(hud._offen == "", "Jagdtafel-Auswahl schließt beim Weggehen (wie bisher)")
	# nachladbar: Liste leer → auch die Tafel bleibt offen
	Werte.setzen({"fenster": {"zu_weit_fenster": []}})
	await _laufen(hud, 0.0)
	Spielzustand.jagd_zeigen.emit(load("res://hud/fenster_jagd.gd").testdaten("angebote"))
	await get_tree().process_frame
	await _laufen(hud, 10.0)
	_pruef(hud._offen == "jagd", "fenster.zu_weit_fenster nachladbar: leere Liste → Tafel bleibt offen")
	Werte.setzen(null)
	print("FENSTER_LAUFEN: " + ("ok" if fehler == 0 else "FEHLER"))
	get_tree().quit(1 if fehler else 0)
