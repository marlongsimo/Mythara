extends Node
## Test (godot --headless --path godot res://ci/splat_test.tscn): Trefferflecken nur für Treffer (Build 118: „hieb“ u. a. malten eine blaue 0 neben den roten Schaden).
func _ready() -> void:
	var u = load("res://hud/ueberkopf.gd").new()
	add_child(u)
	var fehler := 0
	for art in ["hieb", "spezial", "ansage", "bossphase", "stufe", "heilung", "aufgabe"]:
		Spielzustand.kampf_ereignis.emit({"art": art, "ziel_id": 5, "wert": 0})
	if u._zahlen.size() != 0:
		print("  FEHLER  andere Ereignisse malten %d Flecken" % u._zahlen.size()); fehler += 1
	else:
		print("  ok  hieb/spezial/ansage/… malen keinen Fleck")
	Spielzustand.kampf_ereignis.emit({"art": "schaden", "ziel_id": 5, "wert": 6})
	Spielzustand.kampf_ereignis.emit({"art": "verfehlt", "ziel_id": 5, "wert": 0})
	if u._zahlen.size() != 2 or int(u._zahlen[0]["n"]) != 6 or int(u._zahlen[1]["n"]) != 0:
		print("  FEHLER  Treffer/Fehlschlag: %s" % str(u._zahlen)); fehler += 1
	else:
		print("  ok  Schaden 6 und Fehlschlag 0 je ein Fleck")
	print("SPLAT: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
