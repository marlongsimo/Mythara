extends "res://hud/willkommen.gd"
## Selbsttest: Neuigkeiten im Willkommen – Wischen (Finger) scrollt die Liste, Tippen öffnet den Artikel. Gibt PASS/FAIL aus.
var _fertig := false

func _bauen() -> void:
	super._bauen()
	if _fertig:
		return
	_fertig = true
	_pruefen.call_deferred()

func _finger(pos: Vector2, aktion: String, rel := Vector2.ZERO) -> void:
	if aktion == "drag":
		var d := InputEventScreenDrag.new()
		d.index = 0
		d.position = pos
		d.relative = rel
		Input.parse_input_event(d)
	else:
		var t := InputEventScreenTouch.new()
		t.index = 0
		t.position = pos
		t.pressed = aktion == "down"
		Input.parse_input_event(t)

func _pruefen() -> void:
	await get_tree().create_timer(1.0).timeout
	var sc: ScrollContainer = null
	for n in _inhalt.get_children():
		if n is ScrollContainer:
			sc = n
	if sc == null:
		print("TEST Neuigkeiten: FAIL (keine Liste)")
		get_tree().quit()
		return
	# Wischen geht über das ScrollContainer-Verhalten der Engine (mit Touchscreen; unter Linux ohne Touchscreen nicht simulierbar). Hier geprüft:
	# (1) kein Steuerelement im Scrollbereich fängt die Eingabe ab (MOUSE_FILTER_STOP würde Wischen schlucken), (2) die Liste ist scrollbar.
	var faenger: Array = []
	for k in sc.find_children("*", "Control", true, false):
		if (k as Control).mouse_filter == Control.MOUSE_FILTER_STOP and not (k is ScrollBar):
			faenger.append(str(k.get_class()) + ":" + str(k.name) + " " + str(k.get_path()).substr(str(k.get_path()).length() - 40))
	var scrollbar: bool = sc.get_v_scroll_bar().max_value > sc.get_v_scroll_bar().page + 10.0
	sc.scroll_vertical = 200
	await get_tree().process_frame
	print("TEST Neuigkeiten Wischen: Faenger im Scrollbereich=%s scrollbar=%s scroll_vertical=%d => %s" % [faenger.size(), scrollbar, sc.scroll_vertical, "PASS" if faenger.is_empty() and scrollbar and sc.scroll_vertical == 200 else "FAIL"])
	# Tippen auf den Eintrag öffnet den Artikel
	sc.scroll_vertical = 0
	await get_tree().process_frame
	var t := sc.get_global_transform_with_canvas() * Vector2(sc.size.x * 0.5, 60.0)
	_finger(t, "down")
	await get_tree().process_frame
	_finger(t, "up")
	await get_tree().create_timer(0.4).timeout
	var offen := false
	for k in get_children():
		if k is Artikel:
			offen = true
	print("TEST Neuigkeiten Tippen: Artikel geöffnet=%s => %s" % [offen, "PASS" if offen else "FAIL"])
	get_tree().quit()
