extends Node
## Test (godot --headless --path godot res://ci/quest_ziel_test.tscn): die verfolgte Quest liefert Ziele für das „!“ der Minikarte, eine nicht verfolgte nicht.
func _ready() -> void:
	var fehler := 0
	var q: Dictionary = Netz.quests_daten()[0]
	var geber := String(q.geber)
	Spielzustand.npcs[geber] = {"pos": Vector2(12, 34)}
	Netz.set("_quest_roh", {})
	Netz.set("_verfolgt", "")
	if not Netz.verfolgt_ziele().is_empty():
		push_error("QUESTZIEL: ohne verfolgte Quest gibt es Ziele"); fehler += 1
	Netz.set("_verfolgt", String(q.id))
	var z: Array = Netz.verfolgt_ziele()
	if not z.has(Vector2(12, 34)):
		push_error("QUESTZIEL: Auftraggeber der verfolgten Quest fehlt: %s" % str(z)); fehler += 1
	print("QUESTZIEL: ", "ok" if fehler == 0 else "FEHLER", " ", z)
	get_tree().quit(fehler)
