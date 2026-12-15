extends Node
## Prüfung: QuestText gegen den Stand einer Quest (Aufruf: godot --headless res://hud/test/quest_text_pruefung.tscn)
func _ready() -> void:
	var id := "die_gesperrte_strasse"
	for st in ["", "angeboten", "auftrag_3", "auftrag_15", "auftrag_63", "abholbereit", "fertig"]:
		print("STAND ", st, " | jetzt: ", QuestText.jetzt(id, st).left(70), " | erledigt: ", QuestText.erledigt(id, st))
	get_tree().quit()
