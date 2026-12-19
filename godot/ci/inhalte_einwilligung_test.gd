extends SceneTree
# Nur mit temporärem XDG_DATA_HOME, verändert die lokale Testeinwilligung.
func _initialize() -> void:
	call_deferred("_test")

func _test() -> void:
	var i = root.get_node("Inhalte")
	i.mess_url = "https://example.invalid/inhalte/messung"
	var z = load("res://hud/test/fenster_zeigen.tscn").instantiate()
	root.add_child(z)
	await create_timer(1.35).timeout  # Minikartenprüfung des HUD (1,2 s) abwarten
	var hud = z._hud
	hud.fenster_oeffnen("einstellungen","einstellungen")
	var w = hud._fenster_rf
	assert(not i.messung_an())
	for aktion in ["abbrechen", "an", "aus"]:
		var knoepfe = w.find_children("*","Button",true,false).filter(func(b): return b.text.to_lower().contains("messung") or b.text.to_lower().contains("reporting"))
		assert(knoepfe.size() == 1)
		knoepfe[0].pressed.emit()
		await process_frame
		var dialog = w.find_children("*","ConfirmationDialog",true,false)[0]
		assert(dialog.dialog_text.contains(i.mess_url))
		if aktion == "abbrechen":
			dialog.get_cancel_button().pressed.emit()
		else:
			dialog.get_ok_button().pressed.emit()
		await process_frame
		await process_frame
		assert(i.messung_an() == (aktion == "an"))
	z.aufraeumen()
	await process_frame
	await process_frame
	print("INHALTE_EINWILLIGUNG: ok")
	quit()
