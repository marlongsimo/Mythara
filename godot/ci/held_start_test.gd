extends Node
## Test (godot --headless --path godot res://ci/held_start_test.tscn): kommt die Namensliste VOR dem ersten Zustand, bekommt der eigene Held trotzdem
## sein Aussehen und seine Waffe (Build 106: Standard-Held bis zum ersten An-/Ablegen, Fehlerliste B10).
func _ready() -> void:
	var fehler := 0
	Spielzustand.held = {}
	var a := {"aussehen": {"g": "frau", "frisur": "bob", "bart": "ohne", "haar": "rot", "haut": "hell"}, "waffe": "bogen"}
	Netz._nachricht("K" + JSON.stringify({"t": "namen", "liste": [{"id": 7, "name": "Testa", "stufe": 3, "a": a}]}))
	var w := [7, 1, "", 0, 10.0, 12.0, 0.0, 50, 50, 0, false]
	Netz._zustand({"tick": 1, "ich": {"id": 7}, "w": [w]})
	var h: Dictionary = Spielzustand.held
	if not (h.get("aussehen") is Dictionary) or String((h["aussehen"] as Dictionary).get("g", "")) != "frau":
		push_error("HELDSTART: Aussehen fehlt: %s" % str(h.get("aussehen")))
		fehler += 1
	if String(h.get("waffe", "")) != "bogen":
		push_error("HELDSTART: Waffe fehlt: %s" % str(h.get("waffe")))
		fehler += 1
	print("HELDSTART: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
