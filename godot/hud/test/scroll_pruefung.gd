extends Control
## Selbsttest: Scrollbereiche der HUD-Fenster – kein Steuerelement darin fängt die Eingabe ab (MOUSE_FILTER_STOP), nur vertikal scrollbar.
## Gibt je Fenster PASS/FAIL aus. Fenster per Umgebungsvariable FENSTER (Liste mit Komma) oder Standardliste.
var _hud: Control

func _ready() -> void:
	Einstellungen.debug_hud = false
	set_anchors_preset(Control.PRESET_FULL_RECT)
	var bg := ColorRect.new()
	bg.color = Color("3f6a1c")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	_hud = load("res://hud/hud.tscn").instantiate()
	add_child(_hud)
	var liste: Array = Array(OS.get_environment("FENSTER").split(",")) if OS.get_environment("FENSTER") != "" else ["quests", "laden", "bank", "skills", "herstellen", "sammelbuch", "spieler", "gruppe", "skillbuch", "blockiert", "einstellungen", "ausruestung"]
	await get_tree().create_timer(1.0).timeout
	for f in liste:
		var skript: GDScript = load("res://hud/fenster_%s.gd" % f)
		var daten = skript.call("testdaten", "") if skript.has_method("testdaten") else null
		_hud.fenster_oeffnen(f, f, daten)
		await get_tree().create_timer(0.8).timeout
		var anzahl := 0
		var faenger: Array = []
		var horizontal := false
		for sc in _hud.find_children("*", "ScrollContainer", true, false):
			if not (sc as Control).is_visible_in_tree():
				continue
			anzahl += 1
			if (sc as ScrollContainer).horizontal_scroll_mode != ScrollContainer.SCROLL_MODE_DISABLED:
				horizontal = true
			for k in sc.find_children("*", "Control", true, false):
				if (k as Control).mouse_filter == Control.MOUSE_FILTER_STOP and not (k is ScrollBar):
					faenger.append(str(k.get_class()))
		var klassen := {}
		for k in faenger:
			klassen[k] = int(klassen.get(k, 0)) + 1
		print("TEST Scroll %s: Scrollbereiche=%d Fänger=%s horizontal=%s => %s" % [f, anzahl, klassen, horizontal, "PASS" if (anzahl == 0 or (faenger.is_empty() and not horizontal)) else "FAIL"])
	get_tree().quit()
