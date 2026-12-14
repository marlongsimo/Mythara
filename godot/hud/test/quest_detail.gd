extends Control
## Testszene: Questbuch mit geöffnetem Detailblatt (Umgebungsvariable QUEST = Index in quests.json, ART = neu|aktiv|verfolgt|fertig).
func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	var bg := ColorRect.new()
	bg.color = Color("3f6a1c")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	var hud: Control = load("res://hud/hud.tscn").instantiate()
	add_child(hud)
	for i in 4:
		await get_tree().process_frame
	hud.fenster_oeffnen("quests", "quests")
	for i in 3:
		await get_tree().process_frame
	var f: Control = hud._fenster_rf
	var idx := int(OS.get_environment("QUEST")) if OS.get_environment("QUEST") != "" else 1
	var art := OS.get_environment("ART") if OS.get_environment("ART") != "" else "verfolgt"
	var q: Dictionary = f._alle[idx]
	if art != "neu":
		GhHilfe.zustand("quests")[String(q.id)] = art
	q = q.duplicate()
	q["erledigt"] = ["Sprich mit Förster Hartwig.", "Fälle eine Eiche im Nordwald."]
	f._detail = load("res://hud/fenster_quests.gd").QuestDetail.new(q, art, func(): pass, func(_an): pass)
	hud.add_child(f._detail)
