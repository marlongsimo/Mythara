extends Node
## Test (godot --headless --path godot res://ci/ladeanzeige_test.tscn): viele Fortschrittsmeldungen ergeben genau EINE Ladeanzeige, und sie verschwindet danach.
## Fehler Build 106: jede Meldung legte eine neue Anzeige an, keine wurde weggeräumt (App blieb bei „Neue Inhalte“ stehen).
func _ready() -> void:
	var fehler := 0
	var s: Node = load("res://start.gd").new()
	for i in 20:
		s._lade_fortschritt(i / 20.0, "Neue Inhalte: %d" % i)
	var anzahl := 0
	for k in s.get_children():
		if k is CanvasLayer:
			anzahl += 1
	if anzahl != 1:
		push_error("LADEANZEIGE: %d Anzeigen statt 1" % anzahl)
		fehler += 1
	s._lade_weg()
	await get_tree().process_frame
	await get_tree().process_frame
	for k in s.get_children():
		if k is CanvasLayer:
			push_error("LADEANZEIGE: bleibt nach dem Laden stehen")
			fehler += 1
	print("LADEANZEIGE: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
